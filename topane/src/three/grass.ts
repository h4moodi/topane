import { BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3, type MeshStandardMaterial } from 'three';

// Physical turf depth for the close-up camera: thousands of small tufts of
// tapered blades, drawn as one instanced mesh, swaying in a light breeze. The
// flat turf maps underneath carry the density; the tufts add real height where
// the camera drops to pitch level.

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** One tuft of five blades leaning different ways: dark at the root, light at the tip. World metres. */
export function makeTuftGeometry(seed = 3): BufferGeometry {
  const rand = lcg(seed);
  const positions: number[] = [];
  const colours: number[] = [];
  const normals: number[] = [];
  const root = new Color('#0f3a20');
  const tip = new Color('#5fa863');
  const blades = 5;
  for (let b = 0; b < blades; b += 1) {
    const angle = (b / blades) * Math.PI * 2 + rand() * 0.6;
    const lean = 0.25 + rand() * 0.35;
    const height = 0.07 + rand() * 0.06;
    const half = 0.006 + rand() * 0.003;
    const ox = (rand() - 0.5) * 0.04;
    const oz = (rand() - 0.5) * 0.04;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    positions.push(
      ox + dz * half, 0, oz - dx * half,
      ox - dz * half, 0, oz + dx * half,
      ox + dx * height * lean, height, oz + dz * height * lean,
    );
    colours.push(root.r, root.g, root.b, root.r, root.g, root.b, tip.r, tip.g, tip.b);
    // Normals point up so the blades take the same light as the turf they grow from.
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

export interface Area {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Placement for every tuft: random spot, turn and size inside the area. */
export function scatterTufts(count: number, area: Area, seed = 9): Matrix4[] {
  const rand = lcg(seed);
  const out: Matrix4[] = [];
  for (let i = 0; i < count; i += 1) {
    const scale = 0.8 + rand() * 0.55;
    out.push(
      new Matrix4().compose(
        new Vector3(area.x0 + rand() * (area.x1 - area.x0), 0, area.z0 + rand() * (area.z1 - area.z0)),
        new Quaternion().setFromEuler(new Euler(0, rand() * Math.PI * 2, 0)),
        new Vector3(scale, scale * (0.85 + rand() * 0.3), scale),
      ),
    );
  }
  return out;
}

/** Sways the blade tips with a time uniform; roots stay planted. Each tuft gets its own phase from where it stands. */
export function withWind<T extends MeshStandardMaterial>(material: T, time: { value: number }): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 tuftRoot = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #else
          vec2 tuftRoot = vec2(0.0);
        #endif
        float sway = position.y * position.y * 2.2;
        float phase = dot(tuftRoot, vec2(0.37, 0.23));
        transformed.x += sin(uWindTime * 1.6 + phase) * sway;
        transformed.z += cos(uWindTime * 1.1 + phase * 1.4) * sway * 0.6;`,
      );
  };
  material.customProgramCacheKey = () => 'turf-wind';
  return material;
}
