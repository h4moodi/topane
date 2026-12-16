/** "Topane" comes from "top", ball. The mark is a ball split into checkered quarters,
 *  the same checker that rolls across the confirm button. In the wordmark the ball
 *  stands in for the "o". */
export function BallMark({ size = 28 }: { size?: number | string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="shrink-0">
      <circle cx="50" cy="50" r="50" fill="var(--action)" />
      <path d="M50 50V9A41 41 0 0 0 9 50zM50 50v41a41 41 0 0 0 41-41z" fill="var(--base)" />
    </svg>
  )
}

/**
 * The wordmark: "topane" in lowercase Noto Sans SemiBold with the ball as the "o".
 * Always set in Latin letters, whatever the language, like any brand name.
 * Screen readers get the plain word.
 */
export function Logo() {
  return (
    <span lang="en" dir="ltr" className="inline-flex items-baseline text-[1.75rem] font-semibold leading-none tracking-tight">
      <span className="sr-only">Topane</span>
      <span aria-hidden className="inline-flex items-baseline">
        t
        <span className="mx-[0.035em] inline-block h-[0.545em] w-[0.545em] translate-y-[0.01em] self-baseline">
          <BallMark size="100%" />
        </span>
        pane
      </span>
    </span>
  )
}
