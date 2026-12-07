import { useEffect, useMemo, useRef } from 'react'
import { trackProgress } from '../../../lib/scroll'
import { prefersReducedMotion } from '../../../lib/store'

/*
 * The page tear between Part 1 and Part 2. The chapter's paper ends in a ragged edge over
 * black; as the reader scrolls (the scroll scrubs --tear, 0..1) the sheet tears further and
 * further up the page while a torn-off strip falls away, until only black is left for the
 * Gap. The sheet and the strip are SVG paths cut along two random ragged lines, with pale
 * fibers along the torn edges. Reduced motion: a still torn edge, nothing scrubbed.
 */
const STILL = 0.18

/** A ragged line across the page: a random walk with the odd sharper notch. */
function ragged(seed: number, base: number, slope: number, n = 46) {
  let s = seed
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  const pts: [number, number][] = []
  let wobble = 0
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 100
    wobble = wobble * 0.55 + (rand() - 0.5) * 2.6
    const notch = rand() < 0.12 ? (rand() - 0.3) * 4 : 0
    pts.push([x, base + (x / 100) * slope + wobble + notch])
  }
  return pts
}
const fmt = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')

export default function PageTear() {
  const ref = useRef<HTMLDivElement>(null)
  const paths = useMemo(() => {
    const a = ragged(41, 76, 8) // where the sheet ends
    const b = ragged(97, 84, 9).map(([x, y], i) => [x, Math.max(y, a[i][1] + 2.5)] as [number, number]) // the strip's lower edge
    return {
      sheet: `M0,0 L100,0 L${fmt([...a].reverse())} Z`,
      strip: `M${fmt(a)} L${fmt([...b].reverse())} Z`,
      edgeA: `M${fmt(a)}`,
      edgeB: `M${fmt(b)}`,
    }
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (prefersReducedMotion) {
      el.style.setProperty('--tear', String(STILL))
      return
    }
    return trackProgress(el, 'top 75%', 'bottom 40%', (p) => el.style.setProperty('--tear', p.toFixed(3)))
  }, [])

  return (
    <div ref={ref} className="fx-tear" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <g className="fx-tear__sheet">
          <path className="fx-tear__paper" d={paths.sheet} />
          <path className="fx-tear__fiber" d={paths.edgeA} />
        </g>
        <g className="fx-tear__strip">
          <path className="fx-tear__paper" d={paths.strip} />
          <path className="fx-tear__fiber" d={paths.edgeA} />
          <path className="fx-tear__fiber" d={paths.edgeB} />
        </g>
      </svg>
    </div>
  )
}
