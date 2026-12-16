import { BoxGeometry, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, MathUtils, Shape } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Terraced seating for the two long sides of the pitch, in metres. In a stand's
// own space, x runs away from the pitch, y is height and z runs along its length.

export const STAND = {
  rows: 10,
  /** Depth and height of each step. */
  tread: 0.9,
  rise: 0.46,
  /** Height of the front wall, and of the back wall above the top row. */
  front: 0.7,
  wall: 1.6,
  wallDepth: 0.35,
  /** Seat spacing along a row, with an aisle every so many seats. */
  seatPitch: 0.62,
  aisleEvery: 16,
  aisle: 1.0,
  margin: 0.9,
} as const;

export function rowHeight(row: number): number {
  return STAND.front + row * STAND.rise;
}

export function standDepth(): number {
  return STAND.rows * STAND.tread + STAND.wallDepth;
}

export function standTop(): number {
  return rowHeight(STAND.rows - 1) + STAND.wall;
}

/** The stepped concrete profile, extruded along the length of the stand. */
export function makeTerraceGeometry(length: number): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (let row = 0; row < STAND.rows; row += 1) {
    shape.lineTo(row * STAND.tread, rowHeight(row));
    shape.lineTo((row + 1) * STAND.tread, rowHeight(row));
  }
  const back = STAND.rows * STAND.tread;
  shape.lineTo(back, standTop());
  shape.lineTo(back + STAND.wallDepth, standTop());
  shape.lineTo(back + STAND.wallDepth, 0);
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, steps: 1 });

  // Ambient occlusion baked into vertex colours: each tread darkens towards the
  // corner where it meets the riser behind it, and each riser towards its foot.
  const position = geometry.getAttribute('position');
  const shade = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const row = Math.round(x / STAND.tread) - 1;
    const corner =
      row >= 0 && row < STAND.rows && Math.abs(x - (row + 1) * STAND.tread) < 1e-3 && Math.abs(y - rowHeight(row)) < 1e-3;
    const value = corner ? 0.42 : 1;
    shade[i * 3] = value;
    shade[i * 3 + 1] = value;
    shade[i * 3 + 2] = value;
  }
  geometry.setAttribute('color', new Float32BufferAttribute(shade, 3));
  return geometry;
}

/** One seat facing the pitch (-x): pedestal, pan and back in a single buffer. */
export function makeSeatGeometry(): BufferGeometry {
  const pieces = [
    new BoxGeometry(0.1, 0.3, 0.14).translate(0.08, 0.15, 0),
    new BoxGeometry(0.4, 0.07, 0.46).translate(0.05, 0.33, 0),
    new BoxGeometry(0.07, 0.42, 0.46).translate(0.27, 0.55, 0),
  ];
  const merged = mergeGeometries(pieces, false);
  pieces.forEach((piece) => piece.dispose());
  if (!merged) return new BufferGeometry();
  // Occlusion: the pedestal and the underside of the pan sit in the shadow of the seat.
  const position = merged.getAttribute('position');
  const shade = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const value = 0.5 + 0.5 * MathUtils.smoothstep(position.getY(i), 0.05, 0.6);
    shade[i * 3] = value;
    shade[i * 3 + 1] = value;
    shade[i * 3 + 2] = value;
  }
  merged.setAttribute('color', new Float32BufferAttribute(shade, 3));
  return merged;
}

export interface Seat {
  x: number;
  y: number;
  along: number;
  row: number;
  col: number;
}

/** Every seat in one stand, row by row, leaving an aisle every few seats. */
export function seatLayout(length: number): Seat[] {
  const seats: Seat[] = [];
  for (let row = 0; row < STAND.rows; row += 1) {
    for (let col = 0; ; col += 1) {
      const along = STAND.margin + col * STAND.seatPitch + Math.floor(col / STAND.aisleEvery) * STAND.aisle;
      if (along > length - STAND.margin) break;
      seats.push({ x: row * STAND.tread + STAND.tread * 0.42, y: rowHeight(row), along, row, col });
    }
  }
  return seats;
}
