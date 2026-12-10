import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, HalfFloatType, PMREMGenerator, Vector2, WebGLRenderTarget, type Material, type Mesh } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * A dim, slate-blue reflection environment, prefiltered once with PMREM, so painted
 * metal and plastic pick up believable highlights at night.
 */
export function NightEnvironment({ intensity, tint = '#4a5f86' }: { intensity: number; tint?: string }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const shade = new Color(tint);
    room.traverse((object) => {
      const material = (object as Mesh).material as (Material & { color?: Color }) | undefined;
      material?.color?.multiply(shade);
    });
    const env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      if (scene.environment === env) scene.environment = null;
      env.dispose();
    };
  }, [gl, scene, intensity, tint]);
  return null;
}

export interface BloomSettings {
  strength: number;
  radius: number;
  threshold: number;
}

/**
 * Bloom is a wide blur, so its mip chain does not need full resolution. Running it
 * at half the composer's size (a quarter of the pixels) looks the same and costs far less.
 */
class LightBloomPass extends UnrealBloomPass {
  override setSize(width: number, height: number): void {
    super.setSize(Math.max(1, Math.round(width / 2)), Math.max(1, Math.round(height / 2)));
  }
}

/**
 * Keeps the frame rate up on slower GPUs by lowering the pixel ratio a step at a
 * time while frames run slow, and raising it again when there is plenty of
 * headroom. A fast machine stays sharp; an integrated GPU settles lower.
 * The scene renders on demand, so only frames drawn back to back are timed:
 * a pause between scroll gestures is not a slow frame.
 */
export function AdaptiveResolution({ min, max }: { min: number; max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const dpr = useThree((s) => s.viewport.dpr);
  const meter = useRef({ frames: 0, time: 0, settle: 2, fast: 0 });
  useFrame((_, delta) => {
    if (delta > 0.1) return;
    const w = meter.current;
    w.frames += 1;
    w.time += delta;
    if (w.time < 1) return;
    const fps = w.frames / w.time;
    w.frames = 0;
    w.time = 0;
    // Ignore the first windows after a change while shaders and targets warm up.
    if (w.settle > 0) {
      w.settle -= 1;
      return;
    }
    // On a 60 Hz display a GPU with headroom reads ~60; anything under 57 means frames are being missed.
    if (fps < 57 && dpr > min + 0.01) {
      setDpr(Math.max(min, Math.round((dpr - 0.25) * 100) / 100));
      w.settle = 2;
      w.fast = 0;
    } else if (fps > 80 && dpr < max - 0.01) {
      w.fast += 1;
      if (w.fast >= 3) {
        setDpr(Math.min(max, Math.round((dpr + 0.25) * 100) / 100));
        w.settle = 2;
        w.fast = 0;
      }
    } else {
      w.fast = 0;
    }
  });
  return null;
}

/**
 * Takes over the frame: scene -> bloom -> output (ACES tone mapping and sRGB, read
 * from the renderer). The scene renders into a multisampled half-float target, so
 * edges stay antialiased and highlights keep their range until tone mapping.
 */
export function PostEffects({ bloom, samples }: { bloom: BloomSettings; samples: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const composer = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new LightBloomPass(new Vector2(256, 256), bloom.strength, bloom.radius, bloom.threshold));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, samples, bloom]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size.width, size.height, dpr]);

  useEffect(
    () => () => {
      for (const pass of composer.passes) pass.dispose();
      composer.dispose();
    },
    [composer],
  );

  // Priority 1: runs after the camera rig, and tells the canvas not to render on its own.
  useFrame((_, delta) => composer.render(delta), 1);
  return null;
}
