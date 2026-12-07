import { useEffect, type RefObject } from 'react'

/*
 * How "on" an impact panel is: 1 while its center is near the middle of the viewport, easing
 * to 0 as it scrolls away. Written as the CSS variable --impact on the element, which the
 * speed lines and halftone fade with. It only runs (one rAF loop per panel) while the panel
 * is on screen, and it's plain measurement, so reduced motion needs no special case.
 */
export function useImpactLevel(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let raf = 0
    let last = -1
    const tick = () => {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const off = Math.abs(r.top + r.height / 2 - vh / 2) / (vh * 0.7)
      const x = Math.min(1, Math.max(0, 1 - off))
      const v = Math.round(x * x * (3 - 2 * x) * 100) / 100
      if (v !== last) el.style.setProperty('--impact', String((last = v)))
      raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting) raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [ref, enabled])
}
