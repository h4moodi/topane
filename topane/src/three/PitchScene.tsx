import { use, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  HalfFloatType,
  InstancedBufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  SphereGeometry,
  Vector3,
  WebGLRenderTarget,
  type CanvasTexture,
  type Texture,
  type WebGLRenderer,
  type DirectionalLight,
  type Group,
  type InstancedMesh,
  type Matrix4,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  PITCH,
  makeGlowTexture,
  makePitchMaps,
  makeShirtNumberAtlas,
  makeTurfDetailMaps,
  makeTurfTexture,
  makeWovenNetTexture,
  type Job,
  type PitchMaps,
  type TurfDetail,
} from './textures';
import {
  ATLAS_COLS,
  SHIRT_NUMBERS,
  buildPlayerBodies,
  buildShirtNumbers,
  contactSpots,
  type Contact,
  type Kit,
  type PlayerSpec,
  type Side,
} from './players';
import { STAND, makeSeatGeometry, makeTerraceGeometry, seatLayout, standDepth, standTop, type Seat } from './stands';
import { makeTuftGeometry, scatterTufts, withWind } from './grass';
import { withAttributeRoughness } from './materials';
import { AdaptiveResolution, NightEnvironment, PostEffects, type BloomSettings } from './effects';
import { runInIdle } from './idle';

// --- Look ----------------------------------------------------------------------

const NIGHT = '#0B1220'; // Floodlit Night base
const BIB = '#2F6BDF'; // was orange in the 10 Dec design; home kit blue fits the Floodlit palette
const CHALK = '#f1efe6';
const FOG_DENSITY = 0.012;
const EXPOSURE = 1.1;
const BLOOM: BloomSettings = { threshold: 0.85, strength: 0.28, radius: 0.6 };
/**
 * The shadow-casting floodlights run at full strength; the others are a fill.
 * If all four were equal they would light each other's shadows away.
 */
const FLOOD = { colour: '#fff4e0', intensity: 2.2, fill: 0.7 };
const RIM = { colour: '#6fa8ff', intensity: 1.6 };
const ENVIRONMENT_INTENSITY = 0.35;

/**
 * Phones and tablets get a lighter scene so it holds its frame rate on a
 * mid-range GPU: no bloom pass (the canvas antialiases instead), one shadow
 * caster with a small map, fewer grass tufts, half-size pitch textures, a lower
 * pixel-ratio ceiling, and no idle camera drift, so a still screen draws nothing.
 */
const LITE = typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches ?? false);
const TIER = LITE
  ? { dpr: 1.5, minDpr: 0.75, shadowMap: 512, shadowCasters: [0], tufts: 2500, samples: 2, bloom: false, pitchTexture: 1024, drift: false }
  : { dpr: 1.75, minDpr: 0.8, shadowMap: 2048, shadowCasters: [0, 3], tufts: 16000, samples: 2, bloom: true, pitchTexture: 2048, drift: true };

// --- Ground --------------------------------------------------------------------

const BALL_R = 0.3; // still a little big on purpose: it has to read from the aerial shot

// Open grass around the pitch, in metres from the centre spot. The run-off
// behind each goal leaves room for the net; the stands start past the sides.
const RUNOFF = { x: PITCH.length / 2 + 2.6, z: PITCH.width / 2 + 1.6 };
const GOAL_X = PITCH.length / 2 - 0.9;
const GOAL = { width: 8.2, height: 3.7, depth: 2.4, post: 0.14 };
const MASTS: ReadonlyArray<readonly [number, number]> = [
  [-RUNOFF.x - 2.2, -RUNOFF.z - 2.2],
  [RUNOFF.x + 2.2, -RUNOFF.z - 2.2],
  [-RUNOFF.x - 2.2, RUNOFF.z + 2.2],
  [RUNOFF.x + 2.2, RUNOFF.z + 2.2],
];
/** Each floodlight shines from its mast's corner, from high enough that shadows stay about a body length. */
const FLOODS = MASTS.map(([x, z]) => [x * 0.9, 30, z * 0.9] as [number, number, number]);
/** On desktop the two floodlights on one diagonal cast the shadows, so every player has two crossing shadows. */
const SHADOW_CASTERS = new Set(TIER.shadowCasters);

/** Close-up turf detail repeats about once every TURF_TILE metres. */
const TURF_TILE = 1.2;
/** Grass tufts only where the camera comes down to pitch level. */
const TUFT_AREA = { x0: -12, x1: GOAL_X + 0.6, z0: -10, z1: 10 };
/** Above this camera height the tufts are under a pixel, so they are not drawn at all. */
const TUFTS_BELOW = 9;

// Stands run the length of the ground on both touchlines. Home colours fill the
// left half, away colours the right, with a navy block on halfway.
const STAND_GAP = 1.4;
const STAND_LENGTH = RUNOFF.x * 2 - 1;
const TURF_Z = RUNOFF.z + STAND_GAP;
const SEATS = { home: '#2a5cc0', middle: '#22355c', away: '#bdb9ad' };

// --- Players -------------------------------------------------------------------

// Players are about 3.2 m tall: big enough to read as footballers from the aerial shot.
const PLAYER_SCALE = 1.7;
const KEEPER = '#f5c04a';
const NAVY = '#1a2947';
/** The same kits as the 2D lineup: home blue with navy trim, away chalk with navy edging. Orange is for actions. */
const HOME_BLUE = '#2f6bdf';
const KITS: Record<Side, Kit> = {
  home: { shirt: HOME_BLUE, trim: NAVY, shorts: NAVY, socks: HOME_BLUE },
  away: { shirt: CHALK, trim: NAVY, shorts: NAVY, socks: CHALK },
};

type Slot = Omit<PlayerSpec, 'side' | 'yaw'>;

/** Turn to face a point on the pitch. Yaw 0 faces +z. */
const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z);

/** Where the move ends: over the line and in the back of the far net, away from the keeper. */
const NET_SPOT = { x: GOAL_X + 0.9, z: 1.8 };

// The moment: the home side plays it out from the back. They stand in their
// 1-1-2-1, the same shape as the lineup screens, pushed up the pitch for an
// attack: keeper, defender, the two midfielders (left then right) and the
// forward, who finishes. Each player faces the team-mate he is about to pass to.
const HOME_MOVE: readonly Slot[] = [
  { role: 'GK', number: 1, x: -19.2, z: 0, pose: 'stand', skin: 0, hair: 0, boots: 0 },
  { role: 'DEF', number: 4, x: -11, z: 0.8, pose: 'run', skin: 1, hair: 3, boots: 2, captain: true },
  { role: 'MID', number: 8, x: -2, z: -7, pose: 'call', skin: 3, hair: 2, boots: 3 },
  { role: 'MID', number: 6, x: -2, z: 7, pose: 'run', skin: 0, hair: 1, boots: 0 },
  { role: 'FWD', number: 9, x: 8.5, z: -0.8, pose: 'sprint', skin: 2, hair: 1, boots: 1 },
];
const HOME: readonly PlayerSpec[] = HOME_MOVE.map((s, i) => ({
  ...s,
  side: 'home',
  yaw: facing(s, HOME_MOVE[i + 1] ?? NET_SPOT),
}));

/** The away side defends: pressing the ball, tracking the runners, the keeper set for the shot. Clear of every pass. */
const AWAY: readonly PlayerSpec[] = [
  { side: 'away', role: 'GK', number: 13, x: 19.6, z: -1, pose: 'keeper', skin: 2, hair: 3, boots: 2, yaw: facing({ x: 19.6, z: -1 }, { x: 8.5, z: -0.8 }) },
  { side: 'away', role: 'DEF', number: 3, x: 12.5, z: -3.2, pose: 'run', skin: 0, hair: 0, boots: 3, yaw: facing({ x: 12.5, z: -3.2 }, { x: 8.5, z: -0.8 }) },
  { side: 'away', role: 'MID', number: 5, x: 0.8, z: 9.6, pose: 'sprint', skin: 3, hair: 1, boots: 1, yaw: facing({ x: 0.8, z: 9.6 }, { x: -2, z: 7 }) },
  { side: 'away', role: 'MID', number: 10, x: -6, z: 0.8, pose: 'run', skin: 1, hair: 2, boots: 0, yaw: facing({ x: -6, z: 0.8 }, { x: -2, z: -7 }) },
  { side: 'away', role: 'FWD', number: 11, x: -14.6, z: -2.6, pose: 'run', skin: 1, hair: 0, boots: 2, captain: true, yaw: facing({ x: -14.6, z: -2.6 }, { x: -11, z: 0.8 }) },
];

const ROSTER: readonly PlayerSpec[] = [...HOME, ...AWAY];

/** Chalk numbers on the blue home shirts; dark numbers on the chalk away shirts and the yellow keepers. */
const CHALK_NUMBERS = new Set(HOME.filter((p) => p.role !== 'GK').map((p) => p.number));
const numberInk = (n: number) => (CHALK_NUMBERS.has(n) ? CHALK : NIGHT);

// --- The passing move ------------------------------------------------------------

/** Scroll progress where the keeper plays the first pass, and where the shot hits the net (the sheet's stop point). */
const MOVE = { start: 0.04, end: 0.96 };
/** Share of each pass spent with the ball at the passer's feet before it is played. */
const HOLD = 0.2;
/** Peak height of each pass: a clipped ball out from the keeper, ground passes, then a rising shot. */
const LIFT = [0.6, 0.25, 0.25, 0.3, 1.5] as const;
/** The ball is met just in front of each player, on the side they are passing to. */
const TOUCH = 0.75;

interface Pass {
  from: Vector3;
  to: Vector3;
  lift: number;
  /** Roll axis: up × direction of travel. */
  axis: Vector3;
  length: number;
  /** The ball's orientation when this pass is played, so scrubbing either way always shows the same spin. */
  spin: Quaternion;
}

const PASSES: readonly Pass[] = (() => {
  const points = HOME.map((p, i) => {
    const next = HOME[i + 1] ?? NET_SPOT;
    const dir = new Vector3(next.x - p.x, 0, next.z - p.z).normalize();
    return new Vector3(p.x, BALL_R, p.z).addScaledVector(dir, TOUCH);
  });
  points.push(new Vector3(NET_SPOT.x, BALL_R, NET_SPOT.z));
  const spin = new Quaternion();
  const turn = new Quaternion();
  const passes: Pass[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i] ?? new Vector3();
    const to = points[i + 1] ?? new Vector3();
    const travel = new Vector3().subVectors(to, from);
    const length = travel.length();
    const axis = new Vector3(0, 1, 0).cross(travel).normalize();
    passes.push({ from, to, lift: LIFT[i] ?? 0.25, axis, length, spin: spin.clone() });
    spin.premultiply(turn.setFromAxisAngle(axis, length / BALL_R));
  }
  return passes;
})();

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

/** Where along the move the ball is: 0 at the keeper's feet, PASSES.length in the net. */
function moveAt(p: number): number {
  const t = MathUtils.clamp((p - MOVE.start) / (MOVE.end - MOVE.start), 0, 1);
  return t * PASSES.length;
}

const ballTurn = new Quaternion();
function placeBall(group: Group, u: number): void {
  const index = Math.min(PASSES.length - 1, Math.floor(u));
  const pass = PASSES[index];
  if (!pass) return;
  const within = u - index;
  const t = within <= HOLD ? 0 : easeOut((within - HOLD) / (1 - HOLD));
  group.position.lerpVectors(pass.from, pass.to, t);
  group.position.y = BALL_R + Math.sin(t * Math.PI) * pass.lift;
  group.quaternion.copy(ballTurn.setFromAxisAngle(pass.axis, (t * pass.length) / BALL_R)).multiply(pass.spin);
}

// --- Camera --------------------------------------------------------------------

// Camera path. Landscape frames watch from the touchline; portrait frames from
// behind a goal so the pitch runs away from the viewer and still fits.
const START_L = new Vector3(0, 23, 33);
const MID_L = new Vector3(-13, 11, 19);
const START_P = new Vector3(-42, 25, 0);
const MID_P = new Vector3(-27, 11, 4);
const END = new Vector3(-6.5, 2.3, 2.4);
const LOOK_START_L = new Vector3(0, 0, 2.5);
const LOOK_START_P = new Vector3(-1, 0, 0);
const LOOK_END = new Vector3(GOAL_X, 1.1, 0);
/** CSS pixels kept clear at the top of wide frames for the navigation bar. Phones have their nav at the bottom. */
const NAV_CLEARANCE = { landscape: 80, portrait: 24 };
/** The camera counts as settled once it is this close to where the scroll position puts it. */
const SETTLED = 0.0005;

/** The ball is the logo's ball: eight checkered sections, lime and navy, so a roll flashes the
 *  same checker as the logo and the confirm button. */
const BALL_LIME = '#B5F23D';
const BALL_NAVY = '#131926';

// --- Assets, built once per session ------------------------------------------------

interface Nets {
  back: CanvasTexture | null;
  side: CanvasTexture | null;
  roof: CanvasTexture | null;
}

interface SceneAssets {
  pitch: PitchMaps | null;
  turf: CanvasTexture | null;
  detail: TurfDetail | null;
  runoffDetail: TurfDetail | null;
  nets: Nets;
  contactSpot: CanvasTexture | null;
  halo: CanvasTexture | null;
  atlas: CanvasTexture | null;
  bodies: BufferGeometry;
  numbers: BufferGeometry;
  contacts: Contact[];
  terrace: BufferGeometry;
  seat: BufferGeometry;
  seats: Seat[];
  tuft: BufferGeometry;
  tuftPlacements: Matrix4[];
  /** The eight sections of the ball: the first four lime, the last four navy. */
  ballOctants: BufferGeometry[];
}

/**
 * Every texture and merged geometry in the scene, built in small steps (each
 * `yield` lets the browser breathe). The result is kept for the whole session,
 * so coming back to Home reuses it instead of drawing it all again; nothing here
 * is disposed when the scene unmounts.
 */
function* buildSceneAssets(): Job<SceneAssets> {
  const pitch = yield* makePitchMaps(TIER.pitchTexture);
  yield;
  const turf = yield* makeTurfTexture();
  turf?.repeat.set((RUNOFF.x * 2) / 2.5, (TURF_Z * 2) / 2.5);
  yield;
  const detail = yield* makeTurfDetailMaps();
  detail?.normalMap.repeat.set(PITCH.length / TURF_TILE, PITCH.width / TURF_TILE);
  detail?.aoMap.repeat.set(PITCH.length / TURF_TILE, PITCH.width / TURF_TILE);
  const runoffDetail = detail ? { normalMap: detail.normalMap.clone(), aoMap: detail.aoMap.clone() } : null;
  runoffDetail?.normalMap.repeat.set((RUNOFF.x * 2) / TURF_TILE, (TURF_Z * 2) / TURF_TILE);
  runoffDetail?.aoMap.repeat.set((RUNOFF.x * 2) / TURF_TILE, (TURF_Z * 2) / TURF_TILE);
  yield;

  const back = makeWovenNetTexture();
  const nets: Nets = { back, side: back?.clone() ?? null, roof: back?.clone() ?? null };
  const cell = 0.3;
  nets.back?.repeat.set(GOAL.width / cell, GOAL.height / cell);
  nets.side?.repeat.set(GOAL.depth / cell, GOAL.height / cell);
  nets.roof?.repeat.set(GOAL.depth / cell, GOAL.width / cell);
  const contactSpot = makeGlowTexture('rgba(0,0,0,0.9)', 'rgba(0,0,0,0)');
  const halo = makeGlowTexture('rgba(255,244,214,1)', 'rgba(255,244,214,0)');
  const atlas = makeShirtNumberAtlas(SHIRT_NUMBERS, ATLAS_COLS, numberInk);
  yield;

  // The squad is baked into one body buffer and one number buffer, so it is drawn in two calls.
  // Each player is built in a step of its own, then the ten are merged.
  const players: BufferGeometry[] = [];
  for (const spec of ROSTER) {
    players.push(buildPlayerBodies([spec], KITS, KEEPER, PLAYER_SCALE));
    yield;
  }
  const bodies = mergeGeometries(players, false) ?? new BufferGeometry();
  players.forEach((g) => g.dispose());
  yield;
  const numbers = buildShirtNumbers(ROSTER, PLAYER_SCALE);
  const contacts = ROSTER.flatMap((p) => contactSpots(p, PLAYER_SCALE));
  yield;

  const terrace = makeTerraceGeometry(STAND_LENGTH);
  const seats = seatLayout(STAND_LENGTH);
  const seat = makeSeatGeometry();
  // Moulded plastic, each seat a touch glossier or more worn than its neighbour.
  const rough = new Float32Array(seats.length);
  for (let i = 0; i < seats.length; i += 1) rough[i] = 0.32 + 0.16 * ((i * 0.618034) % 1);
  seat.setAttribute('aRoughness', new InstancedBufferAttribute(rough, 1));
  yield;

  const tuft = makeTuftGeometry();
  const tuftPlacements = scatterTufts(TIER.tufts, TUFT_AREA);
  yield;

  // The ball in eight sections: four quarters round, top half and bottom half. Neighbours
  // alternate, so it reads as a checker from any side.
  const octant = (q: number, lower: number) =>
    new SphereGeometry(BALL_R, 10, 7, (q * Math.PI) / 2, Math.PI / 2, (lower * Math.PI) / 2, Math.PI / 2);
  const ballOctants = [
    ...[0, 1, 2, 3].map((q) => octant(q, q % 2)),
    ...[0, 1, 2, 3].map((q) => octant(q, 1 - (q % 2))),
  ];

  return {
    pitch,
    turf,
    detail,
    runoffDetail,
    nets,
    contactSpot,
    halo,
    atlas,
    bodies,
    numbers,
    contacts,
    terrace,
    seat,
    seats,
    tuft,
    tuftPlacements,
    ballOctants,
  };
}

let assetsOnce: Promise<SceneAssets | null> | null = null;

/** Starts building on first call and hands back the same promise every time after. Never rejects: on failure the poster stays. */
export function loadSceneAssets(): Promise<SceneAssets | null> {
  if (!assetsOnce) {
    // The shirt numbers are drawn in the brand font, so wait for it (briefly) before building.
    const font = document.fonts?.load('800 100px "Archivo Variable"').catch(() => undefined) ?? Promise.resolve();
    assetsOnce = font
      .then(() => runInIdle(buildSceneAssets()))
      .catch((error: unknown) => {
        console.error('Topane: the 3D scene could not be built', error);
        return null;
      });
  }
  return assetsOnce;
}

// --- Lights --------------------------------------------------------------------

function Floodlight({ position, shadows }: { position: [number, number, number]; shadows: boolean }) {
  const light = useRef<DirectionalLight>(null);
  useLayoutEffect(() => {
    const cam = light.current?.shadow.camera;
    if (!cam) return;
    // Framed tightly around the pitch so the shadow map's texels go where the players are.
    cam.left = -27;
    cam.right = 27;
    cam.top = 27;
    cam.bottom = -27;
    cam.near = 5;
    cam.far = 90;
    cam.updateProjectionMatrix();
  }, []);
  return (
    <directionalLight
      ref={light}
      position={position}
      intensity={shadows ? FLOOD.intensity : FLOOD.fill}
      color={FLOOD.colour}
      castShadow={shadows}
      shadow-mapSize={[TIER.shadowMap, TIER.shadowMap]}
      shadow-bias={-0.0005}
      shadow-normalBias={0.035}
      shadow-radius={4}
    />
  );
}

/**
 * Night-match lighting: a cool midnight sky with a green bounce from the turf,
 * warm white floodlights from the four corners, and a cold rim light from
 * behind the far stand that edges the players and goal frames.
 */
function Lighting() {
  return (
    <>
      <hemisphereLight args={['#1a2e4c', '#0f2417', 0.6]} />
      {FLOODS.map((position, i) => (
        <Floodlight key={i} position={position} shadows={SHADOW_CASTERS.has(i)} />
      ))}
      <directionalLight position={[10, 9, -40]} intensity={RIM.intensity} color={RIM.colour} />
    </>
  );
}

// --- Ball and players ----------------------------------------------------------

function Ball({ groupRef, octants }: { groupRef: RefObject<Group | null>; octants: BufferGeometry[] }) {
  return (
    <group ref={groupRef} position={[0, BALL_R, 0]}>
      {octants.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          {i < 4 ? (
            <meshStandardMaterial color={BALL_LIME} emissive={BALL_LIME} emissiveIntensity={0.18} roughness={0.4} />
          ) : (
            <meshStandardMaterial color={BALL_NAVY} roughness={0.45} />
          )}
        </mesh>
      ))}
    </group>
  );
}

function Players({ assets }: { assets: SceneAssets }) {
  // Each vertex carries its part's colour and finish: matte kit fabric, softer skin, glossier boots.
  const material = useMemo(() => withAttributeRoughness(new MeshStandardMaterial({ vertexColors: true, roughness: 1 })), []);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <>
      <mesh geometry={assets.bodies} material={material} castShadow receiveShadow />
      <mesh geometry={assets.numbers} receiveShadow>
        <meshStandardMaterial
          map={assets.atlas}
          alphaTest={0.5}
          roughness={0.7}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      <ContactShadows spots={assets.contacts} texture={assets.contactSpot} />
    </>
  );
}

/** Small soft dark patches where boots and knees meet the turf, so nobody floats. */
function ContactShadows({ spots, texture }: { spots: readonly Contact[]; texture: CanvasTexture | null }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const dummy = new Object3D();
    spots.forEach((s, i) => {
      dummy.position.set(s.x, 0.015, s.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(s.r * 2, s.r * 2, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [spots]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, spots.length]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} transparent opacity={0.7} depthWrite={false} />
    </instancedMesh>
  );
}

// --- Goals ---------------------------------------------------------------------

/** Satin painted aluminium: catches the floodlights and the environment without looking chrome. */
function goalFrame(): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: '#f0f4f8', metalness: 0.45, roughness: 0.3 });
}

function Goal({ side, nets }: { side: 1 | -1; nets: Nets }) {
  const { width: w, height: h, depth: d, post: r } = GOAL;
  const back = side * d;
  const frame = useMemo(goalFrame, []);
  const support = useMemo(() => new MeshStandardMaterial({ color: '#c7cbd4', metalness: 0.45, roughness: 0.4 }), []);
  useEffect(
    () => () => {
      frame.dispose();
      support.dispose();
    },
    [frame, support],
  );
  // Woven cord, semi-translucent; the cut-out cells also cut out of the net's shadow.
  const net = (map: CanvasTexture | null) => (
    <meshStandardMaterial
      map={map}
      color="#c4ccd6"
      transparent
      alphaTest={0.2}
      roughness={0.8}
      side={DoubleSide}
      depthWrite={false}
    />
  );
  return (
    <group position={[side * GOAL_X, 0, 0]}>
      {[-w / 2, w / 2].map((z) => (
        <mesh key={z} position={[0, h / 2, z]} material={frame} castShadow receiveShadow>
          <cylinderGeometry args={[r, r, h, 20]} />
        </mesh>
      ))}
      <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={frame} castShadow receiveShadow>
        <cylinderGeometry args={[r, r, w + r * 2, 20]} />
      </mesh>
      {/* the frame that holds the net: back uprights, top and ground bars */}
      {[-w / 2, w / 2].map((z) => (
        <group key={`frame${z}`}>
          <mesh position={[back, h / 2, z]} material={support} castShadow>
            <cylinderGeometry args={[0.05, 0.05, h, 8]} />
          </mesh>
          <mesh position={[back / 2, h, z]} rotation={[0, 0, Math.PI / 2]} material={support} castShadow>
            <cylinderGeometry args={[0.05, 0.05, d, 8]} />
          </mesh>
          <mesh position={[back / 2, 0.05, z]} rotation={[0, 0, Math.PI / 2]} material={support}>
            <cylinderGeometry args={[0.05, 0.05, d, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[back, h / 2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <planeGeometry args={[w, h]} />
        {net(nets.back)}
      </mesh>
      {[-w / 2, w / 2].map((z) => (
        <mesh key={`side${z}`} position={[back / 2, h / 2, z]} castShadow>
          <planeGeometry args={[d, h]} />
          {net(nets.side)}
        </mesh>
      ))}
      <mesh position={[back / 2, h, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        <planeGeometry args={[d, w]} />
        {net(nets.roof)}
      </mesh>
    </group>
  );
}

function Goals({ nets }: { nets: Nets }) {
  return (
    <>
      <Goal side={-1} nets={nets} />
      <Goal side={1} nets={nets} />
    </>
  );
}

// --- Stands --------------------------------------------------------------------

function Stand({
  side,
  terrace,
  seat,
  seats,
  seatMaterial,
}: {
  side: 1 | -1;
  terrace: BufferGeometry;
  seat: BufferGeometry;
  seats: readonly Seat[];
  seatMaterial: MeshStandardMaterial;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    const dummy = new Object3D();
    const colour = new Color();
    seats.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.along);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
      // Where the seat sits along the pitch decides its colour.
      const worldX = side === 1 ? STAND_LENGTH / 2 - s.along : s.along - STAND_LENGTH / 2;
      colour.set(Math.abs(worldX) < 4 ? SEATS.middle : worldX < 0 ? SEATS.home : SEATS.away);
      // A little unevenness so the blocks read as rows of moulded seats, not flat paint.
      colour.multiplyScalar(0.84 + 0.04 * ((s.row * 7 + s.col * 13) % 5));
      instanced.setColorAt(i, colour);
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  }, [seats, side]);

  // In the stand's own space x runs away from the pitch and z along it, so the
  // group turns that onto the touchline it sits behind.
  return (
    <group position={[(side * STAND_LENGTH) / 2, 0, side * TURF_Z]} rotation={[0, (-side * Math.PI) / 2, 0]}>
      <mesh geometry={terrace} receiveShadow>
        <meshStandardMaterial vertexColors color="#2b364f" roughness={0.92} />
      </mesh>
      <mesh position={[standDepth() - STAND.wallDepth / 2, standTop() + 0.06, STAND_LENGTH / 2]}>
        <boxGeometry args={[STAND.wallDepth + 0.04, 0.12, STAND_LENGTH]} />
        <meshBasicMaterial color={BIB} />
      </mesh>
      <instancedMesh ref={mesh} args={[seat, seatMaterial, seats.length]} />
    </group>
  );
}

function Stands({ assets }: { assets: SceneAssets }) {
  const seatMaterial = useMemo(
    () => withAttributeRoughness(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0.05 })),
    [],
  );
  useEffect(() => () => seatMaterial.dispose(), [seatMaterial]);
  return (
    <>
      <Stand side={1} terrace={assets.terrace} seat={assets.seat} seats={assets.seats} seatMaterial={seatMaterial} />
      <Stand side={-1} terrace={assets.terrace} seat={assets.seat} seats={assets.seats} seatMaterial={seatMaterial} />
    </>
  );
}

function Floodlights({ halo }: { halo: CanvasTexture | null }) {
  const mastHeight = 13;
  return (
    <group>
      {MASTS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, mastHeight / 2, 0]}>
            <cylinderGeometry args={[0.13, 0.2, mastHeight, 8]} />
            <meshStandardMaterial color="#2a3856" metalness={0.5} roughness={0.5} />
          </mesh>
          {/* The lamp bank is brighter than white, so bloom picks it up. */}
          <mesh position={[0, mastHeight, 0]} rotation={[0, Math.atan2(-x, -z), 0]}>
            <boxGeometry args={[2.6, 1.1, 0.35]} />
            <meshBasicMaterial color={[3.2, 3.0, 2.6]} />
          </mesh>
          <sprite position={[0, mastHeight, 0]} scale={[11, 11, 1]}>
            <spriteMaterial
              map={halo}
              transparent
              opacity={0.5}
              blending={AdditiveBlending}
              depthWrite={false}
              fog={false}
            />
          </sprite>
        </group>
      ))}
    </group>
  );
}

// --- Turf ------------------------------------------------------------------------

/** Instanced tufts of blades that give the turf real height near the low camera, swaying in a breeze. */
function TurfTufts({ reduced, assets }: { reduced: boolean; assets: SceneAssets }) {
  const mesh = useRef<InstancedMesh>(null);
  const time = useMemo(() => ({ value: 0 }), []);
  const material = useMemo(
    () => withWind(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide }), time),
    [time],
  );
  const placements = assets.tuftPlacements;
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const tint = new Color();
    placements.forEach((matrix, i) => {
      m.setMatrixAt(i, matrix);
      tint.setScalar(0.8 + 0.35 * ((i * 0.618034) % 1));
      m.setColorAt(i, tint);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [placements]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((state, delta) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = state.camera.position.y < TUFTS_BELOW;
    // The breeze only moves while frames are being drawn anyway (scrolling, or the desktop drift).
    if (m.visible && !reduced) time.value += Math.min(delta, 0.05);
  });
  return <instancedMesh ref={mesh} args={[assets.tuft, material, placements.length]} receiveShadow />;
}

// --- Rig -----------------------------------------------------------------------

interface RigProps {
  /** 0 at the top of the page, 1 once the hero has scrolled away. Written by ScrollTrigger. */
  progress: RefObject<number>;
  /** When true the gentle idle drift is held still. */
  paused: RefObject<boolean>;
  /** The page calls this when the scroll position changes, to ask for a frame. Set by the scene. */
  requestFrame: RefObject<(() => void) | null>;
  reduced: boolean;
  onFirstFrame: () => void;
}

function Rig({
  progress,
  paused,
  requestFrame,
  reduced,
  running,
  visit,
  onFirstFrame,
  assets,
}: RigProps & { running: boolean; visit: number; assets: SceneAssets }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const anisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const ball = useRef<Group>(null);
  const eased = useRef(0);
  /** Start each visit at the page's scroll position rather than easing over from the previous visit. */
  const snap = useRef(true);
  useLayoutEffect(() => {
    snap.current = true;
    invalidate();
  }, [visit, invalidate]);
  const driftClock = useRef(0);
  const announced = useRef(false);
  const viewShift = useRef('');
  // Everything that casts a shadow stands still except the ball, so the shadow maps are
  // only redrawn while it moves (plus a few frames at the start while the scene loads).
  const lastMove = useRef(-1);
  const warmShadows = useRef(30);
  const scratch = useMemo(
    () => ({ pos: new Vector3(), look: new Vector3(), a: new Vector3(), b: new Vector3(), probe: new Vector3() }),
    [],
  );
  const { pitch, turf, detail, runoffDetail } = assets;

  // The cached textures were built before this renderer existed; give them its filtering before the first upload.
  useLayoutEffect(() => {
    const textures = [
      pitch?.map,
      pitch?.roughnessMap,
      turf,
      detail?.normalMap,
      detail?.aoMap,
      runoffDetail?.normalMap,
      runoffDetail?.aoMap,
      assets.nets.back,
      assets.nets.side,
      assets.nets.roof,
    ];
    for (const texture of textures) if (texture) texture.anisotropy = anisotropy;
  }, [pitch, turf, detail, runoffDetail, assets.nets, anisotropy]);

  // Rendering is on demand: the page asks for a frame when the scroll position moves.
  // Under reduced motion the camera holds still, so scrolling needs no new frames.
  useLayoutEffect(() => {
    if (reduced) return;
    requestFrame.current = () => invalidate();
    return () => {
      requestFrame.current = null;
    };
  }, [requestFrame, invalidate, reduced]);

  // Coming back into view (sheet scrolled away, tab shown, camera resumed): draw the current position.
  useEffect(() => {
    if (!running) return;
    const id = requestAnimationFrame(() => invalidate());
    return () => cancelAnimationFrame(id);
  }, [running, invalidate]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = reduced ? 0 : MathUtils.clamp(progress.current ?? 0, 0, 1);
    if (snap.current) {
      snap.current = false;
      eased.current = target;
    }
    eased.current = MathUtils.damp(eased.current, target, 5, dt);
    if (Math.abs(target - eased.current) < SETTLED) eased.current = target;
    const settling = eased.current !== target;
    const p = eased.current;
    const k = p * p * (3 - 2 * p);

    const { width, height } = state.size;
    const aspect = width / Math.max(1, height);
    const portrait = aspect < 0.95;
    // Back the camera off on squarer frames so the whole pitch stays in shot.
    const reach = portrait ? 1 : MathUtils.clamp(1.9 / aspect, 1, 1.5);

    const start = scratch.a.copy(portrait ? START_P : START_L).multiplyScalar(reach);
    const mid = portrait ? MID_P : MID_L;
    // Quadratic curve: start -> mid -> end.
    scratch.b.lerpVectors(start, mid, k);
    scratch.pos.lerpVectors(mid, END, k);
    scratch.pos.lerpVectors(scratch.b, scratch.pos, k);

    // A slow sideways drift while the hero is in view, on desktop only. Phones hold still.
    const drifting = TIER.drift && !reduced && !paused.current && k < 0.999;
    if (drifting) driftClock.current += dt;
    if (TIER.drift) {
      const drift = (1 - k) * Math.sin(driftClock.current * 0.22) * (portrait ? 3.2 : 5);
      if (portrait) scratch.pos.z += drift;
      else scratch.pos.x += drift;
    }

    const camera = state.camera;
    camera.position.copy(scratch.pos);
    scratch.look.lerpVectors(portrait ? LOOK_START_P : LOOK_START_L, LOOK_END, k);
    camera.lookAt(scratch.look);
    if (camera instanceof PerspectiveCamera) {
      const fov = portrait ? 50 : 37;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      // Guardrail: the far edge of the pitch never slides up under the navigation bar.
      // If it would, the picture is shifted down by exactly the overlap.
      camera.updateMatrixWorld();
      const shifted = camera.view?.enabled ? -camera.view.offsetY : 0;
      scratch.probe.set(portrait ? PITCH.length / 2 : 0, 0, portrait ? 0 : -PITCH.width / 2).project(camera);
      const clearance = portrait ? NAV_CLEARANCE.portrait : NAV_CLEARANCE.landscape;
      const limit = 1 - (2 * clearance) / height;
      const unshiftedY = scratch.probe.y + (2 * shifted) / height;
      const shift = Math.max(0, ((unshiftedY - limit) * height) / 2);
      const key = shift > 0.5 ? `${width}x${height}:${shift.toFixed(1)}` : '';
      if (key !== viewShift.current) {
        viewShift.current = key;
        if (key) camera.setViewOffset(width, height, 0, -shift, width, height);
        else camera.clearViewOffset();
      }
    }

    // The move: keeper, defender, both midfielders, forward, then into the far net, all tied to the scroll.
    // Under reduced motion the ball waits on the centre spot.
    const u = reduced ? -1 : moveAt(p);
    if (warmShadows.current > 0 || Math.abs(u - lastMove.current) > 1e-4) {
      state.gl.shadowMap.needsUpdate = true;
      warmShadows.current = Math.max(0, warmShadows.current - 1);
      lastMove.current = u;
    }
    const group = ball.current;
    if (group) {
      if (u < 0) {
        group.position.set(0, BALL_R, 0);
        group.quaternion.identity();
      } else {
        placeBall(group, u);
      }
    }

    // Keep drawing only while something is still moving: the camera catching up with the
    // scroll position, the desktop drift, or the first few frames while shadows settle.
    if (settling || drifting || warmShadows.current > 0) state.invalidate();

    if (!announced.current) {
      announced.current = true;
      onFirstFrame();
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={[NIGHT, FOG_DENSITY]} />
      <Lighting />

      {/* ground beyond the stands, the grass run-off, then the playing surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <planeGeometry args={[600, 600]} />
        {/* Unlit: a lit plane this far out picks up a grey grazing-angle sheen from the environment. */}
        <meshBasicMaterial color={NIGHT} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[RUNOFF.x * 2, TURF_Z * 2]} />
        <meshStandardMaterial
          map={turf}
          color={turf ? '#ffffff' : '#17603b'}
          normalMap={runoffDetail?.normalMap ?? null}
          normalScale={[0.9, 0.9]}
          aoMap={runoffDetail?.aoMap ?? null}
          aoMapIntensity={0.8}
          roughness={0.95}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[PITCH.length, PITCH.width]} />
        <meshStandardMaterial
          map={pitch?.map ?? null}
          color={pitch ? '#ffffff' : '#1c7446'}
          roughnessMap={pitch?.roughnessMap ?? null}
          roughness={1}
          metalness={0}
          normalMap={detail?.normalMap ?? null}
          normalScale={[0.9, 0.9]}
          aoMap={detail?.aoMap ?? null}
          aoMapIntensity={0.8}
        />
      </mesh>
      <TurfTufts reduced={reduced} assets={assets} />

      <Stands assets={assets} />
      <Goals nets={assets.nets} />
      <Floodlights halo={assets.halo} />
      <Players assets={assets} />
      <Ball groupRef={ball} octants={assets.ballOctants} />
    </>
  );
}

export interface PitchSceneProps extends RigProps {
  /** False while the hero is covered, the tab is hidden or the camera is paused: nothing is drawn at all. */
  running: boolean;
  onContextLost: () => void;
}

interface SceneCanvasProps extends PitchSceneProps {
  assets: SceneAssets;
  /** Changes on every visit to Home, so the camera starts where the page is instead of easing back from the last visit. */
  visit: number;
}

/** Uploads the big textures to the GPU, one per step, so the first frame does not do it all at once. */
function* uploadTextures(gl: WebGLRenderer, textures: ReadonlyArray<Texture | null | undefined>): Job<void> {
  for (const texture of textures) {
    if (!texture) continue;
    gl.initTexture(texture);
    yield;
  }
}

/**
 * Gets the scene ready before its first frame, without freezing the page: every
 * material's shaders compile in parallel (KHR_parallel_shader_compile, through
 * `compileAsync`), including objects not yet in view such as the grass tufts, then
 * the big textures are uploaded one per task. Until then the poster stays up.
 */
function Prepare({ assets, onReady }: { assets: SceneAssets; onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const done = useRef(onReady);
  useLayoutEffect(() => {
    done.current = onReady;
  });
  // A passive effect: it runs after the environment map is in place, so the compiled shaders match the real frame.
  useEffect(() => {
    let cancelled = false;
    // With bloom, the scene is drawn into the composer's off-screen target (no tone mapping, linear colour),
    // and shaders are compiled per output, so compile for that kind of target.
    const offscreen = TIER.bloom ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null;
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(offscreen);
    const compiling = gl.compileAsync(scene, camera);
    gl.setRenderTarget(previous);
    const { pitch, turf, detail, runoffDetail, nets, atlas } = assets;
    compiling
      .then(() =>
        runInIdle(
          uploadTextures(gl, [
            pitch?.map,
            pitch?.roughnessMap,
            detail?.normalMap,
            detail?.aoMap,
            runoffDetail?.normalMap,
            runoffDetail?.aoMap,
            turf,
            nets.back,
            nets.side,
            nets.roof,
            atlas,
          ]),
        ),
      )
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) done.current();
      });
    return () => {
      cancelled = true;
      offscreen?.dispose();
    };
  }, [gl, scene, camera, assets]);
  return null;
}

function SceneCanvas({ running, onContextLost, assets, ...rig }: SceneCanvasProps) {
  // Shaders and textures are prepared once per session, before the first frame.
  const [prepared, setPrepared] = useState(host.prepared);
  const live = running && prepared;
  return (
    <Canvas
      dpr={[1, TIER.dpr]}
      // PCF with a filter radius: three r187 removed PCFSoftShadowMap, and this is its replacement.
      shadows="percentage"
      // On demand: a frame is drawn only when the scroll moves or the camera is still catching up.
      frameloop={live ? 'demand' : 'never'}
      camera={{ fov: 37, near: 0.5, far: 500, position: [0, 23, 33] }}
      // With bloom, antialiasing happens in the composer's multisampled target, so the canvas needs none.
      // Phones skip the composer, so the canvas antialiases itself.
      gl={{ antialias: !TIER.bloom, stencil: false, powerPreference: 'high-performance' }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = EXPOSURE;
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
        scene.background = new Color(NIGHT);
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          onContextLost();
        });
      }}
    >
      <NightEnvironment intensity={ENVIRONMENT_INTENSITY} />
      <AdaptiveResolution min={TIER.minDpr} max={TIER.dpr} />
      <Rig {...rig} running={live} assets={assets} />
      {TIER.bloom && <PostEffects bloom={BLOOM} samples={TIER.samples} />}
      {!prepared && (
        <Prepare
          assets={assets}
          onReady={() => {
            host.prepared = true;
            setPrepared(true);
          }}
        />
      )}
    </Canvas>
  );
}

/**
 * One WebGL scene for the whole session. It lives in its own small React root on
 * a detached element: Home attaches it when it mounts and detaches it (with
 * rendering stopped) when it leaves. Coming back reuses the same context, so the
 * shaders, uploaded textures and reflection map are not rebuilt on every visit.
 */
const host: {
  element: HTMLDivElement | null;
  root: Root | null;
  prepared: boolean;
  drawn: boolean;
  lost: boolean;
  visits: number;
} = {
  element: null,
  root: null,
  prepared: false,
  drawn: false,
  lost: false,
  visits: 0,
};

export default function PitchScene(props: PitchSceneProps) {
  // Suspends (the poster shows) until the textures and geometry exist; instant on every later visit.
  const assets = use(loadSceneAssets());
  const slot = useRef<HTMLDivElement>(null);
  const [visit] = useState(() => (host.visits += 1));
  const latest = useRef(props);

  // Attach on arrival, detach (and stop drawing) on leaving. Declared first: it creates the
  // scene's root, which the effect below renders into on the same commit.
  useLayoutEffect(() => {
    const target = slot.current;
    if (!target || !assets) return;
    if (host.lost) {
      latest.current.onContextLost();
      return;
    }
    if (!host.element) {
      host.element = document.createElement('div');
      host.element.style.cssText = 'position:absolute;inset:0';
      host.root = createRoot(host.element);
    }
    const element = host.element;
    target.appendChild(element);
    // Already drawn in an earlier visit: the picture is there straight away.
    if (host.drawn) latest.current.onFirstFrame();
    return () => {
      element.remove();
      host.root?.render(
        <SceneCanvas {...latest.current} running={false} assets={assets} visit={visit} />,
      );
    };
  }, [assets, visit]);

  // Render the long-lived scene with this page's current inputs, on every render.
  useLayoutEffect(() => {
    latest.current = props;
    if (!assets || !host.root || host.lost) return;
    host.root.render(
      <SceneCanvas
        {...props}
        assets={assets}
        visit={visit}
        onFirstFrame={() => {
          host.drawn = true;
          latest.current.onFirstFrame();
        }}
        onContextLost={() => {
          host.lost = true;
          latest.current.onContextLost();
        }}
      />,
    );
  });

  if (!assets) return null;
  return <div ref={slot} className="absolute inset-0" />;
}
