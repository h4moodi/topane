import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Pitch size in metres. Larger than a real five-a-side cage so the hero shot has room for the players and stands. */
export const PITCH = { length: 44, width: 27 } as const;

/**
 * A 2D canvas drawn on the CPU. A GPU-backed canvas defers its drawing until the
 * pixels are read (here, when the texture is uploaded), so thousands of blades
 * would all be drawn in one long task at the first frame. On the CPU each call is
 * drawn when it is made, inside the small steps of `runInIdle`.
 */
function canvas2d(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return ctx ? [canvas, ctx] : null;
}

/** Small deterministic generator so the turf is identical on every load. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function repeating(texture: CanvasTexture, anisotropy = 1): CanvasTexture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = anisotropy;
  return texture;
}

/**
 * The big textures are built as generators: every `yield` is a point where the
 * work can pause, so `runInIdle` can spread them over many short tasks.
 */
export type Job<T> = Generator<void, T>;

/** Roughly how many canvas calls fit in a couple of milliseconds. */
const CALLS_PER_STEP = 1500;

/**
 * Ends a step. A canvas queues its drawing calls and draws them in one batch later,
 * so a one-pixel read first makes it draw what this step queued, now, while the
 * step is still short. Then the browser gets a turn.
 */
function* pause(...contexts: CanvasRenderingContext2D[]): Job<void> {
  for (const context of contexts) context.getImageData(0, 0, 1, 1);
  yield;
}

/** Fills the whole canvas with the current fill style in horizontal bands, one band per step. */
function* fillInBands(g: CanvasRenderingContext2D, width: number, height: number, bands = 4): Job<void> {
  const band = Math.ceil(height / bands);
  for (let y = 0; y < height; y += band) {
    g.fillRect(0, y, width, Math.min(band, height - y));
    yield* pause(g);
  }
}

type GrassMode = 'overlay' | 'turf' | 'bump';

/**
 * A square of turf that tiles seamlessly: thousands of short blades leaning
 * every way, some catching the light and some in shade. 'overlay' leaves the
 * background clear so it can be laid over the pitch, 'turf' is a solid run-off
 * green, and 'bump' is grey for a height field.
 */
function* drawGrassTile(size: number, mode: GrassMode, seed: number): Job<HTMLCanvasElement | null> {
  const made = canvas2d(size, size);
  if (!made) return null;
  const [canvas, g] = made;
  if (mode === 'turf') {
    g.fillStyle = '#1b6139';
    g.fillRect(0, 0, size, size);
  } else if (mode === 'bump') {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, size, size);
  }
  const light = mode === 'bump' ? '255,255,255' : '196,240,170';
  const dark = mode === 'bump' ? '0,0,0' : '4,30,14';
  const rand = mulberry32(seed);
  g.lineCap = 'round';
  const blades = Math.round(size * size * 0.045);
  for (let i = 0; i < blades; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const len = size * (0.012 + rand() * 0.028);
    const lean = (rand() - 0.5) * 0.9;
    const lit = rand() > 0.45;
    g.strokeStyle = `rgba(${lit ? light : dark},${(lit ? 0.14 : 0.16) + rand() * 0.26})`;
    g.lineWidth = size * (0.003 + rand() * 0.004);
    const tipX = Math.sin(lean) * len;
    const tipY = -Math.cos(lean) * len;
    // Blades near an edge are drawn again on the opposite side, so the tile repeats without seams.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        const sx = x + dx;
        const sy = y + dy;
        if (sx < -len || sx > size + len || sy < -len || sy > size + len) continue;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + tipX, sy + tipY);
        g.stroke();
      }
    }
    if (i % CALLS_PER_STEP === CALLS_PER_STEP - 1) yield* pause(g);
  }
  yield* pause(g);
  return canvas;
}

/** Five-a-side markings: boundary, halfway line, centre circle and spot, semicircular areas with spots. */
function strokeMarkings(g: CanvasRenderingContext2D, W: number, H: number, m: number, inset: number): void {
  g.lineWidth = 0.14 * m;
  g.lineJoin = 'round';
  g.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  g.beginPath();
  g.moveTo(W / 2, inset);
  g.lineTo(W / 2, H - inset);
  g.stroke();
  g.beginPath();
  g.arc(W / 2, H / 2, 3 * m, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(W / 2, H / 2, 0.2 * m, 0, Math.PI * 2);
  g.fill();
  for (const side of [0, 1]) {
    const x = side === 0 ? inset : W - inset;
    g.beginPath();
    g.arc(x, H / 2, 6 * m, side === 0 ? -Math.PI / 2 : Math.PI / 2, side === 0 ? Math.PI / 2 : -Math.PI / 2);
    g.stroke();
    g.beginPath();
    g.arc(side === 0 ? x + 6 * m : x - 6 * m, H / 2, 0.16 * m, 0, Math.PI * 2);
    g.fill();
  }
}

export interface PitchMaps {
  map: CanvasTexture;
  roughnessMap: CanvasTexture;
}

/**
 * The playing surface, drawn once at about 2 cm a pixel: warm and cool mown
 * stripes, uneven patches, worn goalmouths and centre circle, grass blades,
 * black rubber crumb, and painted lines that are scuffed through to the turf.
 * A matching roughness map keeps the fibres matte, gives the crumb a slight
 * sheen and the paint a slightly smoother finish. `width` is the canvas width
 * in pixels: 2048 on desktop, 1024 on phones.
 */
export function* makePitchMaps(width: number): Job<PitchMaps | null> {
  const W = width;
  const H = Math.round((W * PITCH.width) / PITCH.length);
  const colour = canvas2d(W, H);
  const rough = canvas2d(W, H);
  const paint = canvas2d(W, H);
  const paintGrey = canvas2d(W, H);
  if (!colour || !rough || !paint || !paintGrey) return null;
  const [colourCanvas, g] = colour;
  const [roughCanvas, r] = rough;
  const m = W / PITCH.length; // pixels per metre
  const inset = 0.9 * m;

  // Mown stripes, alternating a slightly warmer and a slightly cooler green.
  const stripes = 12;
  for (let i = 0; i < stripes; i += 1) {
    g.fillStyle = i % 2 === 0 ? '#216e3e' : '#195c33';
    g.fillRect((i * W) / stripes, 0, W / stripes + 1, H);
  }
  r.fillStyle = 'rgb(235,235,235)';
  r.fillRect(0, 0, W, H);

  // Soft lighter and darker patches: real turf is never one even green.
  const rand = mulberry32(7);
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    const radius = (1.5 + rand() * 4) * m;
    const tone = rand() > 0.5 ? '255,255,220' : '0,24,10';
    const patch = g.createRadialGradient(x, y, 0, x, y, radius);
    patch.addColorStop(0, `rgba(${tone},${0.03 + rand() * 0.04})`);
    patch.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = patch;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    if (i % 5 === 4) yield* pause(g);
  }

  // Worn, flattened turf where the play is heaviest: both goal areas and the centre circle.
  const worn: ReadonlyArray<readonly [number, number, number]> = [
    [inset + 2.6 * m, H / 2, 3.8 * m],
    [W - inset - 2.6 * m, H / 2, 3.8 * m],
    [W / 2, H / 2, 2.8 * m],
  ];
  for (const [x, y, radius] of worn) {
    const wear = g.createRadialGradient(x, y, 0, x, y, radius);
    wear.addColorStop(0, 'rgba(170,156,96,0.26)');
    wear.addColorStop(0.6, 'rgba(150,150,90,0.1)');
    wear.addColorStop(1, 'rgba(150,150,90,0)');
    g.fillStyle = wear;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    // Flattened fibres are a little shinier.
    const sheen = r.createRadialGradient(x, y, 0, x, y, radius);
    sheen.addColorStop(0, 'rgba(190,190,190,0.6)');
    sheen.addColorStop(1, 'rgba(190,190,190,0)');
    r.fillStyle = sheen;
    r.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Blades: a coarse layer (about 7 m to a tile) for tufts seen from the stands, a fine one (2.5 m) up close.
  const layers: ReadonlyArray<{ seed: number; metres: number; alpha: number }> = [
    { seed: 5, metres: 7, alpha: 0.6 },
    { seed: 11, metres: 2.5, alpha: 1 },
  ];
  const patterns: Array<{ pattern: CanvasPattern | null; alpha: number }> = [];
  for (const layer of layers) {
    const tile = yield* drawGrassTile(256, 'overlay', layer.seed);
    const pattern = tile ? g.createPattern(tile, 'repeat') : null;
    if (pattern && typeof DOMMatrix !== 'undefined') pattern.setTransform(new DOMMatrix().scale((layer.metres * m) / 256));
    patterns.push({ pattern, alpha: layer.alpha });
    yield* pause(g, r);
  }
  for (const { pattern, alpha } of patterns) {
    if (!pattern) continue;
    g.globalAlpha = alpha;
    g.fillStyle = pattern;
    yield* fillInBands(g, W, H);
  }
  g.globalAlpha = 1;

  // Rubber crumb infill: dark granules in the colour map, a little glossier in the roughness map.
  const crumb = Math.round(W * H * 0.012);
  for (let i = 0; i < crumb; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    const s = 1 + rand() * 1.5;
    g.fillStyle = `rgba(14,16,14,${0.35 + rand() * 0.35})`;
    g.fillRect(x, y, s, s);
    r.fillStyle = 'rgb(150,150,150)';
    r.fillRect(x, y, s, s);
    if (i % CALLS_PER_STEP === CALLS_PER_STEP - 1) yield* pause(g, r);
  }

  // Paint: drawn on its own layer, then scuffed with thousands of small holes so the turf shows through.
  const [paintCanvas, p] = paint;
  p.strokeStyle = '#f4f2ea';
  p.fillStyle = '#f4f2ea';
  strokeMarkings(p, W, H, m, inset);
  p.globalCompositeOperation = 'destination-out';
  const scuffs = Math.round(W * H * 0.02);
  for (let i = 0; i < scuffs; i += 1) {
    p.fillStyle = `rgba(0,0,0,${0.25 + rand() * 0.6})`;
    const s = 1 + rand() * 2;
    p.fillRect(rand() * W, rand() * H, s, s);
    if (i % CALLS_PER_STEP === CALLS_PER_STEP - 1) yield* pause(p);
  }
  yield* pause(p);
  g.globalAlpha = 0.92;
  g.drawImage(paintCanvas, 0, 0);
  g.globalAlpha = 1;
  yield* pause(g);
  // The same scuffed paint, in grey, makes the lines slightly smoother than the fibres.
  const [greyCanvas, pg] = paintGrey;
  pg.drawImage(paintCanvas, 0, 0);
  yield* pause(pg);
  pg.globalCompositeOperation = 'source-in';
  pg.fillStyle = 'rgb(184,184,184)';
  yield* fillInBands(pg, W, H);
  r.drawImage(greyCanvas, 0, 0);
  yield* pause(r);

  // Finally a light pass of blades over everything, so the grain runs through the paint too.
  const grain = patterns[1]?.pattern;
  if (grain) {
    g.globalAlpha = 0.35;
    g.fillStyle = grain;
    yield* fillInBands(g, W, H);
    g.globalAlpha = 1;
  }

  const map = new CanvasTexture(colourCanvas);
  map.colorSpace = SRGBColorSpace;
  const roughnessMap = new CanvasTexture(roughCanvas);
  return { map, roughnessMap };
}

/** Turf colour for the run-off around the pitch, repeated across the ground. */
export function* makeTurfTexture(): Job<CanvasTexture | null> {
  const tile = yield* drawGrassTile(256, 'turf', 23);
  if (!tile) return null;
  const texture = repeating(new CanvasTexture(tile));
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export interface TurfDetail {
  normalMap: CanvasTexture;
  aoMap: CanvasTexture;
}

/**
 * Close-up surface detail that repeats about once a metre: a height field of
 * blades and crumb pits turned into a tangent-space normal map (so the fibres
 * catch the floodlights at grazing angles) and an ambient occlusion map (so the
 * gaps between them stay dark).
 */
export function* makeTurfDetailMaps(): Job<TurfDetail | null> {
  const size = 512;
  const heightCanvas = yield* drawGrassTile(size, 'bump', 31);
  const hg = heightCanvas?.getContext('2d');
  const normal = canvas2d(size, size);
  const ao = canvas2d(size, size);
  if (!heightCanvas || !hg || !normal || !ao) return null;

  const rand = mulberry32(41);
  for (let i = 0; i < size * size * 0.01; i += 1) {
    hg.fillStyle = `rgba(0,0,0,${0.3 + rand() * 0.4})`;
    const s = 1 + rand() * 2;
    hg.fillRect(rand() * size, rand() * size, s, s);
    if (i % CALLS_PER_STEP === CALLS_PER_STEP - 1) yield* pause(hg);
  }
  yield* pause(hg);

  const src = hg.getImageData(0, 0, size, size).data;
  yield;
  const height = new Float32Array(size * size);
  for (let i = 0; i < height.length; i += 1) height[i] = (src[i * 4] ?? 128) / 255;
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)] ?? 0.5;
  yield;

  const [normalCanvas, ng] = normal;
  const [aoCanvas, ag] = ao;
  const normals = ng.createImageData(size, size);
  const occlusion = ag.createImageData(size, size);
  const strength = 2.4;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Canvas rows run down while texture v runs up, hence the sign on the y slope.
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5 * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 0.5 * strength;
      const nx = -dx;
      const ny = dy;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      normals.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      normals.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      normals.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      normals.data[i + 3] = 255;
      // Occlusion from a small blur of the height field: low spots between blades are darker.
      let sum = 0;
      for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) sum += at(x + ox, y + oy);
      const value = (0.5 + 0.5 * Math.min(1, (sum / 9) * 1.4)) * 255;
      occlusion.data[i] = value;
      occlusion.data[i + 1] = value;
      occlusion.data[i + 2] = value;
      occlusion.data[i + 3] = 255;
    }
    if (y % 32 === 31) yield;
  }
  ng.putImageData(normals, 0, 0);
  ag.putImageData(occlusion, 0, 0);
  return {
    normalMap: repeating(new CanvasTexture(normalCanvas)),
    aoMap: repeating(new CanvasTexture(aoCanvas)),
  };
}

/** One cell of a goal net: woven cords with a twisted highlight and knots at the corners, tiled across the net. */
export function makeWovenNetTexture(anisotropy = 1): CanvasTexture | null {
  const size = 64;
  const made = canvas2d(size, size);
  if (!made) return null;
  const [canvas, g] = made;
  g.clearRect(0, 0, size, size);
  g.lineCap = 'round';
  const cords = (width: number, style: string) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    g.beginPath();
    for (const edge of [0, size]) {
      g.moveTo(edge, 0);
      g.lineTo(edge, size);
      g.moveTo(0, edge);
      g.lineTo(size, edge);
    }
    g.stroke();
  };
  cords(6, 'rgba(176,184,196,0.95)');
  cords(2, 'rgba(255,255,255,0.95)');
  // Twist: short dark ticks along each cord.
  g.strokeStyle = 'rgba(120,128,140,0.85)';
  g.lineWidth = 1;
  g.beginPath();
  for (const edge of [0, size]) {
    for (let t = 4; t < size; t += 7) {
      g.moveTo(edge - 2.5, t - 2);
      g.lineTo(edge + 2.5, t + 2);
      g.moveTo(t - 2, edge - 2.5);
      g.lineTo(t + 2, edge + 2.5);
    }
  }
  g.stroke();
  g.fillStyle = 'rgba(236,239,243,1)';
  for (const x of [0, size]) {
    for (const y of [0, size]) {
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    }
  }
  const texture = repeating(new CanvasTexture(canvas), anisotropy);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Soft disc used for floodlight halos and contact shadows. */
export function makeGlowTexture(inner: string, outer: string): CanvasTexture | null {
  const made = canvas2d(128, 128);
  if (!made) return null;
  const [canvas, g] = made;
  const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  g.fillStyle = gradient;
  g.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Shirt numbers drawn once into a grid, so each player's number is a single textured quad. */
/** `ink` is one colour, or a colour per number (each side's numbers contrast with its own shirt). */
export function makeShirtNumberAtlas(
  numbers: readonly number[],
  cols: number,
  ink: string | ((n: number) => string),
): CanvasTexture | null {
  const cell = 128;
  const rows = Math.ceil(numbers.length / cols);
  const made = canvas2d(cols * cell, rows * cell);
  if (!made) return null;
  const [canvas, g] = made;
  g.font = `800 ${Math.round(cell * 0.78)}px "Archivo Variable", system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  numbers.forEach((n, i) => {
    g.fillStyle = typeof ink === 'string' ? ink : ink(n);
    g.fillText(String(n), (i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2 + cell * 0.04);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
