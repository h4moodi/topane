import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Each player is a jointed figure built from primitives, in metres, facing +z.
// A pose bends the skeleton (hips, knees, shoulders, elbows, spine, neck), the
// figure is dropped until its lowest point touches the turf, and every part is
// baked into one shared buffer with its colour per vertex. The whole squad is
// drawn in one call for the bodies and one for the shirt numbers.

export type Role = 'GK' | 'DEF' | 'MID' | 'FWD';
export type Side = 'home' | 'away';
export type PoseName = 'stand' | 'run' | 'sprint' | 'slide' | 'hurdle' | 'keeper' | 'call' | 'appeal';

export interface PlayerSpec {
  side: Side;
  role: Role;
  number: number;
  x: number;
  z: number;
  /** Rotation around the vertical axis, in radians. 0 faces +z, the front of the figure. */
  yaw: number;
  pose: PoseName;
  /** Indices into the skin, hair-style and boot-colour lists. */
  skin: number;
  hair: number;
  boots: number;
  /** Wears the armband. */
  captain?: boolean;
}

export interface Kit {
  shirt: string;
  trim: string;
  shorts: string;
  socks: string;
}

/** Every shirt number that can appear on the pitch. Order fixes each number's cell in the atlas. */
export const SHIRT_NUMBERS: readonly number[] = [1, 3, 4, 5, 6, 8, 9, 10, 11, 13];
export const ATLAS_COLS = 5;

const SKIN_TONES: readonly string[] = ['#f2cba7', '#d8a27b', '#b07a52', '#7d5033'];
const HAIR_TONES: readonly string[] = ['#1b1410', '#3b2617', '#5b3b22', '#0f0d0c'];
const BOOT_ACCENTS: readonly string[] = ['#d7ff3a', '#ff3b6b', '#f1efe6', '#38d1ff'];
const EYE_WHITE = '#f3eee4';
const PUPIL = '#15110f';
const BOOT = '#11161f';
const STUDS = '#cfd3da';
const GLOVES = '#f1efe6';
const ARMBAND = '#f5c04a';
const TAPE = '#f1efe6';

// Body proportions, in metres.
const HIP_W = 0.1;
const THIGH = 0.44;
const SHIN = 0.44;
const SPINE = 0.52;
const NECK = 0.1;
const SHOULDER_W = 0.215;
const UPPER = 0.29;
const FORE = 0.27;
/** Depth of the stud tips below the ankle joint: the lowest point of a planted boot. */
const STUD_TIP = 0.124;

type Tint =
  | 'shirt'
  | 'trim'
  | 'shorts'
  | 'socks'
  | 'skin'
  | 'lips'
  | 'hair'
  | 'eyeWhite'
  | 'pupil'
  | 'boots'
  | 'sole'
  | 'studs'
  | 'gloves'
  | 'armband'
  | 'tape';

/** Surface finish per part: matte fabric kits, soft skin, glossier boots and eyes. Written per vertex. */
const ROUGHNESS: Record<Tint, number> = {
  shirt: 0.85,
  trim: 0.8,
  shorts: 0.85,
  socks: 0.9,
  skin: 0.55,
  lips: 0.45,
  hair: 0.7,
  eyeWhite: 0.3,
  pupil: 0.2,
  boots: 0.35,
  sole: 0.5,
  studs: 0.4,
  gloves: 0.75,
  armband: 0.8,
  tape: 0.85,
};

// --- Poses -------------------------------------------------------------------

/** One limb: swing forward from the hip or shoulder, spread out to the side, bend at the knee or elbow. */
interface Limb {
  swing: number;
  spread: number;
  bend: number;
}

interface Pose {
  /** Whole body tipped forward (+) or back (-) around the hips. */
  pitch: number;
  /** Whole body tipped towards the figure's right (+). */
  roll: number;
  /** Extra forward bend of the upper body. */
  lean: number;
  /** Upper body turned against the hips. */
  twist: number;
  /** Head tipped down (+) and turned. */
  nod: number;
  turn: number;
  /** Figure's right side first, then the left. */
  legs: readonly [Limb, Limb];
  arms: readonly [Limb, Limb];
  /** Extra point of each foot: + drives the toes down. */
  toes?: readonly [number, number];
}

const limb = (swing: number, spread: number, bend: number): Limb => ({ swing, spread, bend });

const POSES: Record<PoseName, Pose> = {
  stand: {
    pitch: 0.04, roll: 0, lean: 0, twist: 0, nod: 0.05, turn: 0,
    legs: [limb(0.06, 0.07, 0.14), limb(-0.04, 0.07, 0.12)],
    arms: [limb(0.12, 0.16, 0.35), limb(0.08, 0.16, 0.3)],
  },
  // Mid-stride, closing down the ball.
  run: {
    pitch: 0.24, roll: 0, lean: 0.08, twist: 0.18, nod: -0.25, turn: 0,
    legs: [limb(0.8, 0.04, 1.2), limb(-0.45, 0.05, 0.6)],
    arms: [limb(-0.65, 0.18, 1.3), limb(0.8, 0.12, 1.4)],
  },
  // Flat out: deeper lean, longer stride, high knee.
  sprint: {
    pitch: 0.4, roll: 0, lean: 0.12, twist: 0.22, nod: -0.4, turn: 0,
    legs: [limb(1.1, 0.03, 1.55), limb(-0.6, 0.04, 0.4)],
    arms: [limb(-0.85, 0.14, 1.5), limb(1.0, 0.1, 1.6)],
  },
  // The tackle: leaning back on one hand, one leg folded flat to the side, the other stretched into the ball.
  slide: {
    pitch: -0.95, roll: 0.42, lean: 0.36, twist: 0.25, nod: 0.62, turn: 0,
    legs: [limb(0.15, 1.05, 2.1), limb(0.08, -0.04, 0.05)],
    arms: [limb(0.5, 0.95, 0.15), limb(1.15, 0.95, 0.55)],
    toes: [0.3, -0.25],
  },
  // The player losing the ball: leaping the tackle, arms flung out, eyes on the ball.
  hurdle: {
    pitch: -0.14, roll: -0.12, lean: 0.06, twist: -0.35, nod: 0.5, turn: -0.15,
    legs: [limb(-0.25, 0.08, 0.4), limb(1.2, 0.16, 1.75)],
    arms: [limb(0.45, 1.3, 0.5), limb(0.9, 1.05, 0.7)],
  },
  // Set and on the toes, gloves ready.
  keeper: {
    pitch: 0.34, roll: 0, lean: 0.14, twist: 0, nod: -0.35, turn: 0,
    legs: [limb(0.6, 0.3, 1.1), limb(0.6, 0.3, 1.1)],
    arms: [limb(0.65, 0.75, 0.75), limb(0.65, 0.75, 0.75)],
  },
  // Jogging into space, one arm up calling for it.
  call: {
    pitch: 0.1, roll: 0, lean: 0, twist: -0.25, nod: -0.25, turn: -0.3,
    legs: [limb(0.4, 0.05, 0.6), limb(-0.25, 0.05, 0.35)],
    arms: [limb(0.3, 0.35, 0.6), limb(2.75, 0.25, 0.15)],
  },
  // Both arms up, appealing for a foul.
  appeal: {
    pitch: -0.06, roll: 0, lean: -0.05, twist: 0.1, nod: -0.25, turn: 0,
    legs: [limb(0.12, 0.1, 0.15), limb(-0.18, 0.1, 0.22)],
    arms: [limb(2.3, 0.6, 0.45), limb(2.3, 0.6, 0.45)],
  },
};

export const POSE_NAMES = Object.keys(POSES) as PoseName[];

// --- Skeleton ----------------------------------------------------------------

interface LimbFrames {
  side: number;
  thigh: Matrix4;
  shin: Matrix4;
  foot: Matrix4;
  upper: Matrix4;
  fore: Matrix4;
  hand: Matrix4;
}

interface Skeleton {
  pelvis: Matrix4;
  chest: Matrix4;
  head: Matrix4;
  limbs: LimbFrames[];
}

const rotX = (a: number) => new Matrix4().makeRotationX(a);
const rotY = (a: number) => new Matrix4().makeRotationY(a);
const rotZ = (a: number) => new Matrix4().makeRotationZ(a);
const move = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);
const grow = (s: number) => new Matrix4().makeScale(s, s, s);

/** Left-to-right product: chain(a, b, c) = a * b * c. */
function chain(...parts: Matrix4[]): Matrix4 {
  const out = new Matrix4();
  for (const part of parts) out.multiply(part);
  return out;
}

function at(frame: Matrix4, x: number, y: number, z: number): Vector3 {
  return new Vector3(x, y, z).applyMatrix4(frame);
}

/** Joint frames for a pose, with the pelvis at the origin. Every limb frame points down its bone (-y). */
function skeleton(pose: Pose): Skeleton {
  const pelvis = chain(rotX(pose.pitch), rotZ(pose.roll));
  const chest = chain(pelvis, rotY(pose.twist), rotX(pose.lean));
  const head = chain(chest, move(0, SPINE + NECK, 0), rotY(pose.turn), rotX(pose.nod));
  const sides = [
    { side: -1, leg: pose.legs[0], arm: pose.arms[0], toe: pose.toes?.[0] ?? 0 },
    { side: 1, leg: pose.legs[1], arm: pose.arms[1], toe: pose.toes?.[1] ?? 0 },
  ];
  const limbs = sides.map(({ side, leg, arm, toe }) => {
    const thigh = chain(pelvis, move(side * HIP_W, -0.04, 0), rotZ(side * leg.spread), rotX(-leg.swing));
    const shin = chain(thigh, move(0, -THIGH, 0), rotX(leg.bend));
    // Keep the boot roughly level with the turf whatever the leg is doing, then point it.
    const foot = chain(shin, move(0, -SHIN, 0), rotX(leg.swing - leg.bend - pose.pitch + toe));
    const upper = chain(chest, move(side * SHOULDER_W, SPINE - 0.05, 0), rotZ(side * arm.spread), rotX(-arm.swing));
    const fore = chain(upper, move(0, -UPPER, 0), rotX(-arm.bend));
    const hand = chain(fore, move(0, -FORE, 0));
    return { side, thigh, shin, foot, upper, fore, hand };
  });
  return { pelvis, chest, head, limbs };
}

/** How far to raise the pelvis so the lowest stud, knee or shin rests on the turf. */
function groundLift(rig: Skeleton): number {
  let low = at(rig.pelvis, 0, -0.13, 0).y;
  for (const l of rig.limbs) {
    low = Math.min(
      low,
      at(l.shin, 0, 0, 0).y - 0.065,
      at(l.shin, 0, -SHIN / 2, 0).y - 0.06,
      at(l.foot, 0, -STUD_TIP, 0.15).y,
      at(l.foot, 0, -STUD_TIP, -0.04).y,
    );
  }
  return -low;
}

function posed(spec: PlayerSpec, scale: number): { rig: Skeleton; root: Matrix4 } {
  const rig = skeleton(POSES[spec.pose]);
  const root = chain(move(spec.x, 0, spec.z), rotY(spec.yaw), grow(scale), move(0, groundLift(rig), 0));
  return { rig, root };
}

/** Where a player's toe ends up in the world: lets the scene put a tackling boot right on the ball. */
export function toeTip(spec: PlayerSpec, scale: number, side: -1 | 1): Vector3 {
  const { rig, root } = posed(spec, scale);
  const foot = rig.limbs.find((l) => l.side === side)?.foot;
  return foot ? at(chain(root, foot), 0, -0.05, 0.2) : new Vector3(spec.x, 0, spec.z);
}

export interface Contact {
  x: number;
  z: number;
  /** Radius of the contact shadow, in world units. */
  r: number;
}

/** Where a posed player actually touches the turf (boot soles, knees, shins, seat), for small dark contact shadows. */
export function contactSpots(spec: PlayerSpec, scale: number): Contact[] {
  const { rig, root } = posed(spec, scale);
  const spots: Contact[] = [];
  const probe = (frame: Matrix4, x: number, y: number, z: number, radius: number, reach: number) => {
    const p = at(chain(root, frame), x, y, z);
    if (p.y < reach * scale) spots.push({ x: p.x, z: p.z, r: radius * scale });
  };
  for (const l of rig.limbs) {
    probe(l.foot, 0, -STUD_TIP, 0.06, 0.2, 0.1);
    probe(l.shin, 0, 0, 0, 0.16, 0.1);
    probe(l.shin, 0, -SHIN / 2, 0, 0.2, 0.1);
  }
  probe(rig.pelvis, 0, -0.13, 0, 0.26, 0.1);
  return spots;
}

// --- Building the meshes -----------------------------------------------------

/** Primitive shapes reused across the squad: indexed, without UVs, so they all merge into one buffer. */
class Shapes {
  private readonly made = new Map<string, BufferGeometry>();

  get(key: string, make: () => BufferGeometry): BufferGeometry {
    const cached = this.made.get(key);
    if (cached) return cached;
    const raw = make();
    raw.deleteAttribute('uv');
    const shape = raw.index ? raw : mergeVertices(raw);
    if (shape !== raw) raw.dispose();
    this.made.set(key, shape);
    return shape;
  }

  dispose(): void {
    this.made.forEach((g) => g.dispose());
    this.made.clear();
  }
}

function place(
  x: number,
  y: number,
  z: number,
  scale: readonly [number, number, number] = [1, 1, 1],
  rotation: readonly [number, number, number] = [0, 0, 0],
): Matrix4 {
  return new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(rotation[0], rotation[1], rotation[2])),
    new Vector3(scale[0], scale[1], scale[2]),
  );
}

const IDENTITY = new Matrix4();
const STUD_SPOTS: ReadonlyArray<readonly [number, number]> = [
  [-0.03, 0.15],
  [0.03, 0.15],
  [-0.032, 0.07],
  [0.032, 0.07],
  [-0.026, -0.04],
  [0.026, -0.04],
];

type Add = (geometry: BufferGeometry, tint: Tint, frame: Matrix4, local?: Matrix4) => void;

/** Every part of one player, hung off the skeleton's joints. */
function dress(spec: PlayerSpec, rig: Skeleton, shapes: Shapes, add: Add): void {
  const sphere = (r: number, w = 12, h = 10) => shapes.get(`sphere:${r}:${w}:${h}`, () => new SphereGeometry(r, w, h));
  const tube = (top: number, bottom: number, length: number, segments = 12) =>
    shapes.get(`tube:${top}:${bottom}:${length}:${segments}`, () => new CylinderGeometry(top, bottom, length, segments));
  const block = (w: number, h: number, d: number, r: number) =>
    shapes.get(`block:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
  const slab = (w: number, h: number, d: number) => shapes.get(`slab:${w}:${h}:${d}`, () => new BoxGeometry(w, h, d));
  const ring = (r: number, t: number) =>
    shapes.get(`ring:${r}:${t}`, () => new TorusGeometry(r, t, 6, 16).rotateX(Math.PI / 2));
  const dome = (r: number, lower: boolean) =>
    shapes.get(`dome:${r}:${lower}`, () => new SphereGeometry(r, 18, 9, 0, Math.PI * 2, lower ? Math.PI / 2 : 0, Math.PI / 2));

  const keeper = spec.role === 'GK';
  const armTint: Tint = keeper ? 'shirt' : 'skin';
  const { pelvis, chest, head } = rig;

  // Shorts, rounded at the seat.
  add(block(0.37, 0.24, 0.25, 0.08), 'shorts', pelvis, place(0, -0.02, 0));
  for (const s of [-1, 1]) add(sphere(0.105), 'shorts', pelvis, place(s * 0.085, -0.07, -0.055, [1, 0.9, 0.95]));

  // Shirt: narrow waist under a broad chest, sloping trapezius, round shoulders,
  // side panels, collar and a crest over the heart.
  add(block(0.34, 0.27, 0.215, 0.08), 'shirt', chest, place(0, 0.16, 0));
  add(block(0.44, 0.3, 0.25, 0.1), 'shirt', chest, place(0, 0.38, 0));
  for (const s of [-1, 1]) {
    add(sphere(0.088, 14, 10), 'shirt', chest, place(s * 0.205, 0.468, 0));
    add(sphere(0.09), 'shirt', chest, place(s * 0.1, 0.515, -0.012, [1.25, 0.55, 0.95]));
    add(slab(0.014, 0.26, 0.15), 'trim', chest, place(s * 0.221, 0.38, 0));
  }
  add(ring(0.07, 0.02), 'trim', chest, place(0, 0.535, 0.01));
  add(block(0.05, 0.06, 0.012, 0.012), 'trim', chest, place(0.11, 0.46, 0.127));
  add(tube(0.05, 0.056, 0.15), 'skin', chest, place(0, 0.585, 0));

  // Head and face: eyes with pupils, brows, nose, mouth, ears.
  add(sphere(0.125, 20, 14), 'skin', head, place(0, 0.1, 0, [0.92, 1.08, 1]));
  add(sphere(0.024, 8, 6), 'skin', head, place(0, 0.085, 0.118, [0.9, 1, 1.1]));
  add(slab(0.042, 0.008, 0.012), 'lips', head, place(0, 0.052, 0.112));
  for (const s of [-1, 1]) {
    add(sphere(0.032, 8, 6), 'skin', head, place(s * 0.112, 0.095, -0.005, [0.55, 1, 0.8]));
    add(sphere(0.019, 10, 8), 'eyeWhite', head, place(s * 0.042, 0.115, 0.108, [1, 0.75, 0.7]));
    add(sphere(0.0095, 8, 6), 'pupil', head, place(s * 0.042, 0.115, 0.12));
    add(slab(0.045, 0.012, 0.014), 'hair', head, place(s * 0.042, 0.142, 0.107, [1, 1, 1], [0, 0, s * -0.12]));
  }
  // Hair: a crop for everyone, tilted back so it clears the brow, plus a quiff, curls or a beard.
  add(dome(0.132, false), 'hair', head, place(0, 0.115, -0.008, [0.95, 1.06, 1.03], [-0.4, 0, 0]));
  const style = spec.hair % 4;
  if (style === 1) add(sphere(0.075), 'hair', head, place(0, 0.225, 0.035, [1.25, 0.65, 1.1]));
  if (style === 2) add(sphere(0.15, 16, 12), 'hair', head, place(0, 0.155, -0.025));
  if (style === 3) add(dome(0.121, true), 'hair', head, place(0, 0.095, 0.014, [0.93, 0.95, 0.98]));

  for (const l of rig.limbs) {
    // Arm: short sleeve with a trim cuff (keepers wear long sleeves and gloves), hand with a thumb.
    add(tube(0.07, 0.064, 0.16), 'shirt', l.upper, place(0, -0.07, 0));
    if (!keeper) add(ring(0.066, 0.012), 'trim', l.upper, place(0, -0.148, 0));
    add(tube(0.054, 0.05, 0.17), armTint, l.upper, place(0, -0.2, 0));
    if (spec.captain && l.side === 1) add(ring(0.059, 0.022), 'armband', l.upper, place(0, -0.2, 0));
    add(sphere(0.052), armTint, l.fore);
    add(tube(0.05, 0.04, FORE), armTint, l.fore, place(0, -FORE / 2, 0));
    if (keeper) add(ring(0.044, 0.012), 'trim', l.fore, place(0, -FORE + 0.025, 0));
    else if (spec.boots % 2 === 0 && l.side === -1) add(ring(0.046, 0.014), 'tape', l.fore, place(0, -FORE + 0.04, 0));
    const hand: Tint = keeper ? 'gloves' : 'skin';
    add(sphere(keeper ? 0.068 : 0.05), hand, l.hand, place(0, -0.045, 0.008, [0.85, 1.25, 0.62]));
    add(sphere(keeper ? 0.03 : 0.022, 8, 6), hand, l.hand, place(-l.side * 0.035, -0.03, 0.03, [0.8, 1.3, 0.8]));

    // Leg: shorts with a trim hem and side stripe, bare knee, calf and shin pad under a
    // banded sock, boot with stripes, laces, a coloured sole and studs.
    add(tube(0.104, 0.096, 0.26), 'shorts', l.thigh, place(0, -0.09, 0));
    add(ring(0.097, 0.011), 'trim', l.thigh, place(0, -0.21, 0));
    add(slab(0.012, 0.22, 0.05), 'trim', l.thigh, place(l.side * 0.1, -0.09, 0));
    add(tube(0.08, 0.064, 0.25), 'skin', l.thigh, place(0, -0.31, 0));
    add(sphere(0.064), 'skin', l.shin);
    add(tube(0.062, 0.06, 0.12), 'skin', l.shin, place(0, -0.06, 0));
    add(sphere(0.068), 'socks', l.shin, place(0, -0.22, -0.03, [0.9, 1.5, 0.95]));
    add(block(0.08, 0.2, 0.035, 0.014), 'socks', l.shin, place(0, -0.25, 0.045));
    add(tube(0.064, 0.047, 0.32), 'socks', l.shin, place(0, -0.28, 0));
    add(ring(0.064, 0.016), 'trim', l.shin, place(0, -0.13, 0));
    add(sphere(0.05), 'socks', l.foot);
    add(block(0.11, 0.085, 0.27, 0.035), 'boots', l.foot, place(0, -0.05, 0.06));
    add(slab(0.114, 0.022, 0.262), 'sole', l.foot, place(0, -0.095, 0.06));
    add(slab(0.04, 0.012, 0.1), 'sole', l.foot, place(0, -0.006, 0.12));
    for (const s of [-1, 1]) add(slab(0.004, 0.024, 0.12), 'sole', l.foot, place(s * 0.056, -0.047, 0.07, [1, 1, 1], [-0.45, 0, 0]));
    for (const [sx, sz] of STUD_SPOTS) add(tube(0.012, 0.009, 0.018, 6), 'studs', l.foot, place(sx, -0.115, sz));
  }
}

function tintsFor(spec: PlayerSpec, kits: Record<Side, Kit>, keeperShirt: string): Record<Tint, Color> {
  const kit = kits[spec.side];
  const keeper = spec.role === 'GK';
  const skin = new Color(SKIN_TONES[spec.skin % SKIN_TONES.length] ?? '#d8a27b');
  return {
    shirt: new Color(keeper ? keeperShirt : kit.shirt),
    trim: new Color(kit.trim),
    shorts: new Color(kit.shorts),
    socks: new Color(keeper ? keeperShirt : kit.socks),
    skin,
    lips: skin.clone().multiply(new Color(0.55, 0.32, 0.3)),
    hair: new Color(HAIR_TONES[(spec.hair + spec.skin) % HAIR_TONES.length] ?? '#1b1410'),
    eyeWhite: new Color(EYE_WHITE),
    pupil: new Color(PUPIL),
    boots: new Color(BOOT),
    sole: new Color(BOOT_ACCENTS[spec.boots % BOOT_ACCENTS.length] ?? '#f1efe6'),
    studs: new Color(STUDS),
    gloves: new Color(GLOVES),
    armband: new Color(ARMBAND),
    tape: new Color(TAPE),
  };
}

function paint(geometry: BufferGeometry, colour: Color, roughness: number): void {
  const count = geometry.getAttribute('position').count;
  const rgb = new Float32Array(count * 3);
  const rough = new Float32Array(count).fill(roughness);
  for (let i = 0; i < count; i += 1) {
    rgb[i * 3] = colour.r;
    rgb[i * 3 + 1] = colour.g;
    rgb[i * 3 + 2] = colour.b;
  }
  geometry.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  geometry.setAttribute('aRoughness', new Float32BufferAttribute(rough, 1));
}

/** Every part of every player, merged into one buffer with its kit colour per vertex. */
export function buildPlayerBodies(specs: readonly PlayerSpec[], kits: Record<Side, Kit>, keeperShirt: string, scale: number): BufferGeometry {
  const shapes = new Shapes();
  const parts: BufferGeometry[] = [];
  for (const spec of specs) {
    const { rig, root } = posed(spec, scale);
    const tints = tintsFor(spec, kits, keeperShirt);
    dress(spec, rig, shapes, (geometry, tint, frame, local = IDENTITY) => {
      const part = geometry.clone().applyMatrix4(chain(root, frame, local));
      paint(part, tints[tint], ROUGHNESS[tint]);
      parts.push(part);
    });
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  shapes.dispose();
  return merged ?? new BufferGeometry();
}

/** A small number on the chest and a big one on the back of every player, mapped into the number atlas. */
export function buildShirtNumbers(specs: readonly PlayerSpec[], scale: number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const rows = Math.ceil(SHIRT_NUMBERS.length / ATLAS_COLS);
  for (const spec of specs) {
    const cell = Math.max(0, SHIRT_NUMBERS.indexOf(spec.number));
    const col = cell % ATLAS_COLS;
    const row = Math.floor(cell / ATLAS_COLS);
    const { rig, root } = posed(spec, scale);
    for (const face of [
      { y: 0.39, z: 0.127, yaw: 0, size: 0.15 },
      { y: 0.38, z: -0.127, yaw: Math.PI, size: 0.22 },
    ]) {
      const plane = new PlaneGeometry(face.size, face.size);
      const uv = plane.getAttribute('uv');
      for (let i = 0; i < uv.count; i += 1) {
        // Map the square onto its atlas cell. The canvas is drawn top-down, so row 0 is the top.
        uv.setXY(i, (col + uv.getX(i)) / ATLAS_COLS, 1 - (row + (1 - uv.getY(i))) / rows);
      }
      plane.applyMatrix4(chain(root, rig.chest, place(0, face.y, face.z, [1, 1, 1], [0, face.yaw, 0])));
      parts.push(plane);
    }
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  return merged ?? new BufferGeometry();
}
