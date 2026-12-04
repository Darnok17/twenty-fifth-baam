import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../lib/store'
import { onFirstEnter } from '../../lib/scroll'

/*
 * Sound-effect lettering in two layers: big skewed hangul behind, English in front, both
 * with an ink stroke and a colored drop. Pops in (scale + rotate) the first time it scrolls
 * into view; with reduced motion it simply sits there. It starts visible and is only hidden
 * once this component knows it can animate it in, so it never stays invisible.
 */
export default function Sfx({ ko, en }: { ko: string; en: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion) return
    el.dataset.pop = 'wait'
    const stop = onFirstEnter(el, () => {
      el.dataset.pop = 'in'
    })
    return () => {
      stop()
      delete el.dataset.pop
    }
  }, [])
  return (
    <div className="cell cell--sfx">
      <p ref={ref} className="sfx">
        <span lang="ko" className="sfx__ko">{ko}</span>
        <span className="sfx__en">{en}</span>
      </p>
    </div>
  )
}
