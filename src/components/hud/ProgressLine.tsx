import { useStore } from '../../lib/store'
import { titleFor } from '../../lib/toc'

/*
 * Thin line across the top showing how far through the strip the reader is (same style as
 * the model's LoadLine), plus the current chapter's name. The name is plain text, not a
 * live region: announcing every chapter change while scrolling would be noise.
 */
export function ProgressBar() {
  const p = useStore((s) => s.stripProgress)
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px]" aria-hidden="true">
      <div className="hud-progress h-full origin-left" style={{ transform: `scaleX(${p})` }} />
    </div>
  )
}

export default function ProgressLine() {
  const chapter = useStore((s) => s.chapter)
  return (
    <p className="hud__chapter">
      <span className="sr-only">Current chapter: </span>
      {titleFor(chapter)}
    </p>
  )
}
