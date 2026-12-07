import { useEffect, useRef } from 'react'
import { prefersReducedMotion, releaseWave, useStore } from '../../lib/store'
import { onFirstEnter } from '../../lib/scroll'
import Halftone from './fx/Halftone'

/*
 * Sound-effect lettering in two layers: big skewed hangul behind, English in front, both
 * with an ink stroke and a colored drop, over a light halftone screen. It's an impact panel:
 * the first time it scrolls into view it pops in (scale + rotate), the panel gives a small
 * shake, and the 3D stage releases a shinsu wave (shockwave, particles, a capped bloom swell;
 * see releaseWave). With reduced motion it simply sits there: no pop, no shake, no wave.
 * It starts visible and is only hidden once this component knows it can animate it in.
 *
 * `after="door-open"`: the KRRM of the prologue door. It keeps its space but stays hidden
 * until the reader opens the door, then pops (the door's own opening releases the wave).
 */
export default function Sfx({ ko, en, after }: { ko: string; en: string; after?: 'door-open' }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const cell = useRef<HTMLDivElement>(null)
  const doorOpen = useStore((s) => s.doorOpenAt > 0)
  const waiting = after === 'door-open' && !doorOpen

  useEffect(() => {
    const el = ref.current
    const box = cell.current
    if (!el || !box || waiting || prefersReducedMotion) return
    const hit = () => {
      el.dataset.pop = 'in'
      box.dataset.shake = 'in'
    }
    if (after === 'door-open') {
      // revealed by the door opening, right where the reader is
      hit()
      return
    }
    el.dataset.pop = 'wait'
    const stop = onFirstEnter(el, () => {
      hit()
      releaseWave()
    })
    return () => {
      stop()
      delete el.dataset.pop
    }
  }, [waiting, after])

  return (
    <div ref={cell} className="cell cell--sfx" data-waiting={waiting || undefined}>
      <Halftone variant="sfx" />
      <p ref={ref} className="sfx">
        <span lang="ko" className="sfx__ko">{ko}</span>
        <span className="sfx__en">{en}</span>
      </p>
    </div>
  )
}
