import { useSyncExternalStore } from 'react'
import type { Mood } from '../content/types'

/*
 * A tiny shared store (no library needed). Different parts of the page talk through it:
 *   - the model loader reports download progress and when the model is ready
 *   - the page and 3D camera wait for that before revealing the scene
 *   - the Part 1 / Part 2 switch changes the theme of both the page and the 3D scene
 *   - the Baang / Myun / Soo controls reshape the shinsu in his hand
 *   - clicking the scene fires a "shinsu wave" that the 3D effects listen for
 *   - the reader (src/lib/scroll.ts) reports the chapter on screen, how far through it the
 *     reader is, and how many scene windows are visible (the canvas pauses at zero)
 *   - src/lib/shots.ts reports which two shots the stage is blending, and how far
 *   - the prologue's hold-to-open panel reports when the door opens (M4's door set piece reads it)
 *   - the HUD's "Show spoilers" switch lifts every spoiler veil at once (remembered per browser)
 */
export type Era = 'p1' | 'p2'

type State = {
  progress: number // 0..1, or -1 if the size is unknown
  modelReady: boolean
  waveAt: number // performance.now() of the last wave, 0 = never
  era: Era // Part 1 (Season 1, daylight) or Part 2 (Season 2, night)
  eraSwitched: boolean // true after the first switch (sections then re-animate without delays)
  baang: number // 1..5 separate units of shinsu
  myun: number // 0..1 size of each unit
  soo: number // 0..1 density of each unit
  chapter: string // id of the chapter crossing the middle of the viewport (see src/lib/toc.ts)
  chapterProgress: number // 0..1 through that chapter
  stripProgress: number // 0..1 through the whole strip (top progress line)
  windowsVisible: number // scene windows at least partly on screen; 0 pauses the canvas
  mood: Mood // palette of the current chapter, mirrored on <html data-mood>
  shotFrom: string // shot key behind the middle of the viewport (see src/lib/shots.ts)
  shotTo: string // next shot key ahead of it
  shotMix: number // 0..1 blend from shotFrom to shotTo
  labEngaged: boolean // pointer over, or focus inside, the shinsu lab window (head tracking on)
  doorOpenAt: number // performance.now() when the reader opened the prologue door, 0 = still shut
  showSpoilers: boolean // HUD switch: every spoiler veil starts lifted
}

/* "Show spoilers" is remembered in localStorage. Storage can be missing or throw (private
 * windows, blocked site data, sandboxed iframes), so every access is guarded. */
const SPOILER_KEY = 'baam:show-spoilers'
function readSpoilerPref() {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(SPOILER_KEY) === '1'
  } catch {
    return false
  }
}
export function setShowSpoilers(on: boolean) {
  setState({ showSpoilers: on })
  try {
    window.localStorage.setItem(SPOILER_KEY, on ? '1' : '0')
  } catch {
    // not remembered, but the switch still works for this visit
  }
}

let state: State = {
  progress: 0,
  modelReady: false,
  waveAt: 0,
  era: 'p2',
  eraSwitched: false,
  baang: 1,
  myun: 0.45,
  soo: 0.6,
  chapter: 'cover',
  chapterProgress: 0,
  stripProgress: 0,
  windowsVisible: 0,
  mood: 'viole',
  shotFrom: 'cover',
  shotTo: 'cover',
  shotMix: 0,
  labEngaged: false,
  doorOpenAt: 0,
  showSpoilers: readSpoilerPref(),
}
const listeners = new Set<() => void>()

export function setState(patch: Partial<State>) {
  // Scroll updates arrive every frame; skip the copy and the listeners when nothing changed
  let changed = false
  for (const k in patch) if (patch[k as keyof State] !== state[k as keyof State]) changed = true
  if (!changed) return
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export function getState() {
  return state
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** React hook: re-renders when the selected value changes */
export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

export const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Where the pointer is on the page, -1..1 on each axis (not React state: read every frame) */
export const pointer = { x: 0, y: 0 }
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
  })
}

export function releaseWave() {
  setState({ waveAt: performance.now() })
}

/** 1 right when a wave fires, easing to 0 over `seconds` */
export function waveStrength(seconds = 1.2) {
  const at = state.waveAt
  if (!at) return 0
  const age = (performance.now() - at) / 1000 / seconds
  return age >= 1 ? 0 : (1 - age) * (1 - age)
}
