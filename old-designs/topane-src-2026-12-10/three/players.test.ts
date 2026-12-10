import { describe, expect, it } from 'vitest';
import {
  POSE_NAMES,
  buildPlayerBodies,
  buildShirtNumbers,
  contactSpots,
  toeTip,
  type Kit,
  type PlayerSpec,
  type Side,
} from './players';

const KITS: Record<Side, Kit> = {
  home: { shirt: '#ff6b35', trim: '#1a2947', shorts: '#1a2947', socks: '#ff6b35' },
  away: { shirt: '#f1efe6', trim: '#1a2947', shorts: '#1a2947', socks: '#f1efe6' },
};
const base: PlayerSpec = { side: 'home', role: 'MID', number: 8, x: 0, z: 0, yaw: 0, pose: 'stand', skin: 0, hair: 0, boots: 0 };

describe('player models', () => {
  it('builds every pose into one coloured buffer, standing on the turf', () => {
    for (const pose of POSE_NAMES) {
      const body = buildPlayerBodies([{ ...base, pose, role: pose === 'keeper' ? 'GK' : 'MID' }], KITS, '#f5c04a', 1);
      expect(body.getAttribute('position').count, pose).toBeGreaterThan(1000);
      expect(body.getAttribute('color').count, pose).toBe(body.getAttribute('position').count);
      expect(body.getAttribute('aRoughness').count, pose).toBe(body.getAttribute('position').count);
      body.computeBoundingBox();
      // Lowest point within 3 cm of the ground: nothing floats, nothing sinks.
      expect(Math.abs(body.boundingBox?.min.y ?? 1), pose).toBeLessThan(0.03);
      body.dispose();
    }
  });

  it('gives every player a number on the chest and on the back', () => {
    const numbers = buildShirtNumbers([base, { ...base, number: 13 }], 1);
    expect(numbers.getAttribute('position').count).toBe(2 * 2 * 4);
    numbers.dispose();
  });

  it('finds where each player touches the turf, for contact shadows', () => {
    expect(contactSpots({ ...base, pose: 'stand' }, 1.7)).toHaveLength(2);
    expect(contactSpots({ ...base, pose: 'hurdle' }, 1.7).length).toBeGreaterThanOrEqual(1);
    expect(contactSpots({ ...base, pose: 'slide' }, 1.7).length).toBeGreaterThanOrEqual(2);
  });

  it('puts the tackling boot at ball height', () => {
    // The landing scene's ball has a radius of 0.3 m, with players scaled by 1.7.
    const toe = toeTip({ ...base, pose: 'slide', yaw: Math.PI / 2 }, 1.7, 1);
    expect(toe.y).toBeGreaterThan(0.1);
    expect(toe.y).toBeLessThan(0.5);
  });
});
