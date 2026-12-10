import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useTopane } from './store';

function subscribeMedia(query: string) {
  return (onChange: () => void) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const mq = window.matchMedia(query);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  };
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => (typeof window !== 'undefined' && !!window.matchMedia ? window.matchMedia(query).matches : false),
    () => false,
  );
}

/** Touch-first device (phone or tablet). Read once: the 3D scene picks its quality tier from the same query. */
export const COARSE_POINTER = typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches ?? false);

/** True when the system asks for less motion, or the person switched it on in Account. */
export function useReducedMotionPref(): boolean {
  const system = useMediaQuery('(prefers-reduced-motion: reduce)');
  const setting = useTopane((s) => s.motion);
  return system || setting === 'reduced';
}

/** Re-renders on an interval so "passed" slots and "Today" labels stay true while the app is open. */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

type CopyState = 'idle' | 'copied' | 'failed';

/** Clipboard writes can be refused (permissions, sandboxed frames), so the caller gets a state to show. */
export function useCopy(): [CopyState, (text: string) => void] {
  const [state, setState] = useState<CopyState>('idle');
  useEffect(() => {
    if (state !== 'copied') return;
    const id = window.setTimeout(() => setState('idle'), 2200);
    return () => window.clearTimeout(id);
  }, [state]);
  const copy = useCallback((text: string) => {
    try {
      navigator.clipboard.writeText(text).then(
        () => setState('copied'),
        () => setState('failed'),
      );
    } catch {
      setState('failed');
    }
  }, []);
  return [state, copy];
}
