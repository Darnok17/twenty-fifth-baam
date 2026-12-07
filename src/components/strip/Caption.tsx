import { useEffect, useRef } from 'react'
import { onFirstEnter } from '../../lib/scroll'
import { prefersReducedMotion } from '../../lib/store'

/*
 * Narration box: a rectangular caption, color-keyed by the chapter's mood (see index.css).
 * `enter="fade"` fades it in the first time it scrolls into view (the Gap uses it). Like the
 * SFX pop, it starts visible and is only hidden once it can be animated in; with reduced
 * motion it simply sits there.
 */
export default function Caption({ text, enter }: { text: string; enter?: 'fade' }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !enter || prefersReducedMotion) return
    el.dataset.enter = 'wait'
    const stop = onFirstEnter(el, () => {
      el.dataset.enter = 'in'
    })
    return () => {
      stop()
      delete el.dataset.enter
    }
  }, [enter])
  return (
    <div className="cell">
      <p ref={ref} className="caption">
        {text}
      </p>
    </div>
  )
}
