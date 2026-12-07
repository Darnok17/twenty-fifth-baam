import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger'
import { invalidateShots } from './shots'
import { setState } from './store'

/*
 * Scroll → store. ScrollTrigger watches the strip and reports into src/lib/store.ts:
 *   chapter / chapterProgress  which chapter crosses the middle of the viewport, and how far in
 *   stripProgress              how far through the whole strip (the HUD's top line)
 *   windowsVisible             how many scene windows are on screen (the canvas pauses at 0)
 * Nothing here animates; it only measures, so reduced motion needs no special case.
 * Native page scroll is used throughout (no smooth-scroll library), which keeps keyboard,
 * screen-reader and in-page links working and also works inside the artifact iframe.
 * Every helper returns a cleanup function, so components can call it from useEffect.
 *
 * GSAP + ScrollTrigger (~115 KB) load as their own chunk right after the first render, so they
 * stay out of the main bundle; helpers called before it arrives are queued until then.
 */
type ST = typeof ScrollTriggerType
let ScrollTrigger: ST | null = null
const loading = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, s]) => {
  g.gsap.registerPlugin(s.ScrollTrigger)
  ScrollTrigger = s.ScrollTrigger
})

/** Run `create` once ScrollTrigger is loaded; the returned cleanup works before or after that. */
function withScrollTrigger(create: (ScrollTrigger: ST) => () => void) {
  let cleanup: (() => void) | undefined
  let dead = false
  if (ScrollTrigger) cleanup = create(ScrollTrigger)
  else
    loading.then(() => {
      if (!dead) cleanup = create(ScrollTrigger!)
    })
  return () => {
    dead = true
    cleanup?.()
  }
}

/** Report chapter + progress while this chapter crosses the middle of the viewport. */
export function trackChapter(el: Element, id: string) {
  return withScrollTrigger((ScrollTrigger) => {
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (self.isActive) setState({ chapter: id, chapterProgress: self.progress })
      },
      onUpdate: (self) => {
        if (self.isActive) setState({ chapterProgress: self.progress })
      },
    })
    return () => st.kill()
  })
}

/* Scene windows: a set of the ones on screen, so overlapping enter/leave events can't drift */
const visible = new Set<Element>()
const syncWindows = () => setState({ windowsVisible: visible.size })

/** Count this window as visible while any part of it is on screen. */
export function trackWindow(el: Element, onChange?: (on: boolean) => void) {
  return withScrollTrigger((ScrollTrigger) => {
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        if (self.isActive) visible.add(el)
        else visible.delete(el)
        syncWindows()
        onChange?.(self.isActive)
      },
    })
    return () => {
      st.kill()
      visible.delete(el)
      syncWindows()
    }
  })
}

/** Call `fn` once, the first time the element's top passes 85% of the viewport height. */
export function onFirstEnter(el: Element, fn: () => void) {
  return withScrollTrigger((ScrollTrigger) => {
    const st = ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: fn })
    return () => st.kill()
  })
}

/** Report 0..1 progress as the element scrolls from `start` to `end` (ScrollTrigger positions). */
export function trackProgress(el: Element, start: string, end: string, fn: (p: number) => void) {
  return withScrollTrigger((ScrollTrigger) => {
    const st = ScrollTrigger.create({ trigger: el, start, end, onUpdate: (s) => fn(s.progress), onRefresh: (s) => fn(s.progress) })
    fn(st.progress)
    return () => st.kill()
  })
}

/**
 * Overall progress through the strip. Also re-measures every trigger when the strip's height
 * changes (fonts arriving, the Part 1 / Part 2 switch reflowing the codex, images...), because
 * ScrollTrigger only re-measures by itself on window resize.
 */
export function trackStrip(el: HTMLElement) {
  return withScrollTrigger((ScrollTrigger) => {
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => setState({ stripProgress: self.progress }),
    })
    let raf = 0
    let lastHeight = el.offsetHeight
    const ro = new ResizeObserver(() => {
      if (el.offsetHeight === lastHeight) return
      lastHeight = el.offsetHeight
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => ScrollTrigger.refresh())
    })
    ro.observe(el)
    // Shot keys sit at measured scroll positions; measure them again whenever triggers do
    ScrollTrigger.addEventListener('refresh', invalidateShots)
    return () => {
      st.kill()
      ScrollTrigger.removeEventListener('refresh', invalidateShots)
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  })
}

/** Scroll a chapter into view and move keyboard focus to its heading. */
export function goToChapter(id: string, reducedMotion: boolean) {
  const heading = document.getElementById(`${id}-title`)
  if (!heading) return
  heading.focus({ preventScroll: true })
  heading.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
}
