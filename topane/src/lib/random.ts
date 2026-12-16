// Deterministic "random" numbers, so a pitch shows the same booked slots every visit.

export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  // Final mix (MurmurHash3 fmix32). Without it, seeds that differ only in the last
  // characters ("…|20", "…|21") give nearly equal numbers, so whole days came out
  // all booked or all free.
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}

export function rand01(seed: string): number {
  return hash(seed) / 4294967296
}
