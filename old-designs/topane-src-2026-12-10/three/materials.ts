import type { MeshStandardMaterial } from 'three';

/**
 * Lets a float attribute scale a standard material's roughness, per vertex (one
 * merged mesh holding skin, fabric and boots) or per instance (rows of seats).
 * The material's own `roughness` multiplies the attribute, so set it to 1 to
 * use the attribute's values directly.
 */
export function withAttributeRoughness<T extends MeshStandardMaterial>(material: T, attribute = 'aRoughness'): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float ${attribute};\nvarying float vRoughnessScale;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRoughnessScale = ${attribute};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRoughnessScale;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vRoughnessScale;');
  };
  material.customProgramCacheKey = () => `attribute-roughness:${attribute}`;
  return material;
}
