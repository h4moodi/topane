/** "Topane" comes from "top", ball. The mark is a ball split into checkered quarters,
 *  the same checker that rolls across the confirm button. */
export function BallMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="13" fill="var(--text)" />
      <path d="M16 3a13 13 0 0 1 13 13H16zM16 29A13 13 0 0 1 3 16h13z" fill="var(--action)" />
      <circle cx="16" cy="16" r="13" fill="none" stroke="var(--base)" strokeWidth="1.5" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <BallMark />
      <span className="text-heading font-semibold tracking-tight">Topane</span>
    </span>
  )
}
