import { SET_PIECES, type SetPiece, type Shot } from '../content/types'
import { getState, setState } from './store'

/*
 * Shot keys along the strip. Chapters and scene windows register the shot they want the 3D
 * stage to show (see the Shot type in src/content/types.ts). Each key sits at a scroll
 * position:
 *   anchor 'center'  a window: the shot is fully reached when the window is centered
 *   anchor 'top'     a chapter: reached a little after its header passes the middle
 * On scroll this module finds the two keys around the middle of the viewport and writes
 * `shotFrom`, `shotTo` and `shotMix` (0..1) into the store. ShotDirector (in the canvas)
 * reads them with getState() every frame, so scrolling causes no React renders.
 *
 * This module also holds a few plain objects the canvas and the DOM share every frame:
 * the lab's orbit offsets, the blended shinsu and FX values, and the frame rate.
 */

export type ShotKey = {
  id: string
  el: Element
  anchor: 'top' | 'center'
  /** the shinsu lab: orbit, click-to-release and head tracking work while it is the shot */
  interactive: boolean
  shot: Shot
  y: number // document y of the key, measured lazily
}

const keys = new Map<string, ShotKey>()
let ordered: ShotKey[] = []
let dirty = true

export function getShotKey(id: string) {
  return keys.get(id)
}

/** Register (or update) a shot key. Returns a cleanup that removes it. */
export function registerShot(id: string, el: Element, shot: Shot, opts: { anchor?: 'top' | 'center'; interactive?: boolean } = {}) {
  const key: ShotKey = { id, el, shot, anchor: opts.anchor ?? 'center', interactive: !!opts.interactive, y: 0 }
  keys.set(id, key)
  dirty = true
  schedule()
  return () => {
    if (keys.get(id) === key) keys.delete(id)
    dirty = true
    schedule()
  }
}

function measure() {
  const vh = window.innerHeight
  for (const k of keys.values()) {
    const r = k.el.getBoundingClientRect()
    const top = r.top + window.scrollY
    k.y = k.anchor === 'center' ? top + r.height / 2 : top + Math.min(vh * 0.3, r.height / 2)
  }
  ordered = [...keys.values()].sort((a, b) => a.y - b.y)
  dirty = false
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Find the keys around the middle of the viewport and report them to the store. */
export function updateShots() {
  if (dirty) measure()
  if (!ordered.length) return
  const probe = window.scrollY + window.innerHeight / 2
  let from = ordered[0]
  let to = ordered[0]
  let m = 0
  if (probe >= ordered[ordered.length - 1].y) from = to = ordered[ordered.length - 1]
  else if (probe > ordered[0].y) {
    let i = 0
    while (ordered[i + 1].y <= probe) i++
    from = ordered[i]
    to = ordered[i + 1]
    // Hold each shot for a while around its key, then move through the middle of the gap
    m = smoothstep(0.15, 0.85, (probe - from.y) / Math.max(1, to.y - from.y))
  }
  setState({ shotFrom: from.id, shotTo: to.id, shotMix: m })
}

let raf = 0
function schedule() {
  if (typeof window === 'undefined' || raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    updateShots()
  })
}

if (typeof window !== 'undefined') {
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', () => {
    dirty = true
    schedule()
  })
}

/** Layout changed (ScrollTrigger refresh, fonts, the codex reflowing): measure again. */
export function invalidateShots() {
  dirty = true
  schedule()
}

/* ---------- Shared per-frame values ---------- */

/** Orbit offsets for the shinsu lab. The lab's input handlers move the targets (t*);
 *  ShotDirector eases the current values toward them. Radians and a distance factor. */
export const labOrbit = { yaw: 0, pitch: 0, zoom: 1, tYaw: 0, tPitch: 0, tZoom: 1 }
export const LAB_LIMITS = { yaw: 0.6, pitchMin: -0.2, pitchMax: 0.45, zoomMin: 0.55, zoomMax: 1.6 }

export function nudgeLab(dYaw: number, dPitch: number, zoomFactor = 1) {
  const o = labOrbit
  o.tYaw = Math.min(LAB_LIMITS.yaw, Math.max(-LAB_LIMITS.yaw, o.tYaw + dYaw))
  o.tPitch = Math.min(LAB_LIMITS.pitchMax, Math.max(LAB_LIMITS.pitchMin, o.tPitch + dPitch))
  o.tZoom = Math.min(LAB_LIMITS.zoomMax, Math.max(LAB_LIMITS.zoomMin, o.tZoom * zoomFactor))
}

/** Shinsu in his hand, blended between shots (the lab uses the sliders instead). */
export const shinsuLive = { baang: getState().baang, myun: getState().myun, soo: getState().soo }

/** FX levels, 0..1, blended between shots. speedlines also drives the DOM speed lines' 3D echo
 *  (particles rush upward); the radial lines themselves are drawn in the window (strip/fx). */
export const fxLive = { ripples: 1, particles: 1, speedlines: 0 }

/* ---------- Set pieces ---------- */

/** How much of each set piece is in the current blend, 0..1 (ShotDirector writes it every frame). */
export const setPieceLive = Object.fromEntries(SET_PIECES.map((p) => [p, 0])) as Record<SetPiece, number>

/** Dev only: `?setpiece=train,floor-rings` shows set pieces no chapter references yet. */
export const forcedSetPieces: SetPiece[] =
  import.meta.env.DEV && typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('setpiece') ?? '')
        .split(',')
        .filter((p): p is SetPiece => (SET_PIECES as readonly string[]).includes(p))
    : []

/**
 * Set pieces to keep mounted: those named by the two shots being blended and by one key on
 * either side, so a piece is built (and its lazy chunk fetched) before its window arrives and
 * dropped once the reader has moved on. Returns a stable string ("door,lighthouses") so a
 * store selector only re-renders when the set changes.
 */
export function nearbySetPieces(fromId: string, toId: string) {
  if (dirty && typeof window !== 'undefined') measure()
  const near = new Set<SetPiece>(forcedSetPieces)
  const i = ordered.findIndex((k) => k.id === fromId)
  const j = ordered.findIndex((k) => k.id === toId)
  if (i >= 0 || j >= 0) {
    const lo = Math.max(0, Math.min(i < 0 ? j : i, j < 0 ? i : j) - 1)
    const hi = Math.min(ordered.length - 1, Math.max(i, j) + 1)
    for (let k = lo; k <= hi; k++) {
      const p = ordered[k].shot.setPiece
      if (p) near.add(p)
    }
  }
  return SET_PIECES.filter((p) => near.has(p)).join(',')
}

/** Frame rate measured by ShotDirector (0 while the canvas is paused). Read by the debug overlay. */
export const frameStats = { fps: 0, at: 0 }
