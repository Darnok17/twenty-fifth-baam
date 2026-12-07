import { useMemo } from 'react'

/*
 * Radial speed lines over an impact window (shots with `fx.speedlines`): thin ink wedges
 * converging on the middle, which stays clear. Pure SVG, faded by the window's --impact
 * (see impact.ts). They drift slowly (a gentle zoom, never a flicker); with reduced motion
 * they hold still.
 */
function wedges(count: number, seed: number) {
  let s = seed
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  let d = ''
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.08
    const w = 0.006 + rand() * 0.016 // half-width at the outer end, radians
    const inner = 52 + rand() * 30
    const outer = 150
    const p = (r: number, t: number) => `${(Math.cos(t) * r).toFixed(1)},${(Math.sin(t) * r).toFixed(1)}`
    d += `M${p(inner, a)}L${p(outer, a - w)}L${p(outer, a + w)}Z`
  }
  return d
}

export default function SpeedLines() {
  const d = useMemo(() => wedges(72, 25), [])
  return (
    <svg className="fx-speedlines" viewBox="-100 -100 200 200" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
