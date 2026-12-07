import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Mood } from '../content/types'
import { getState, prefersReducedMotion } from '../lib/store'

/*
 * Moods for the 3D stage: one named palette per arc (the same eight moods index.css themes
 * the strip with), and blending between any two of them.
 *
 *   moodTarget        { from, to, t }: what the stage should look like. ShotDirector sets it
 *                     every frame from the two shots it is blending (t = shot mix).
 *   <MoodController/> eases the live palette toward that blend, updates the sky and fog, and
 *                     calls every `useMood` listener while the palette is still changing.
 *   useMood(fn)       run `fn(palette)` now and on every change; scene parts update their own
 *                     materials from it (no React renders).
 *
 * era.ts keeps the old day/night `useEra(t)` API on top of this: `t` is the palette's
 * `night` value (0 = Part 1 daylight, 1 = Part 2 night).
 */

type MoodDef = {
  /** sky and fog color */
  sky: string
  fogNear: number
  fogFar: number
  ambient: string
  ambientIntensity: number
  /** the character's inverted-hull outline */
  outline: string
  /** the Tower: body, ledges, glowing floor lines */
  towerBody: string
  towerLedge: string
  towerMetal: number
  towerLine: string
  towerLineBright: string
  towerLineOpacity: number
  towerGlow: number
  towerHaze: number
  /** the Tower's lit windows: HDR color (values over 1 bloom) and how many are on (0..1) */
  windowLight: [number, number, number]
  windowsOn: number
  /** the shinsu sea */
  water: string
  /** glow card behind the character */
  backGlow: number
  vignette: number
  /** 0 = daylight, 1 = night; what the useEra compatibility wrapper reports */
  night: number
}

const NIGHT_WINDOWS: [number, number, number] = [1.35, 0.95, 0.6]

/** Part 2 night (the original night look); the variants below start from it. */
const viole: MoodDef = {
  sky: '#0a0d12', fogNear: 10, fogFar: 70,
  ambient: '#ffffff', ambientIntensity: 0.15,
  outline: '#54829e',
  towerBody: '#0c1628', towerLedge: '#101d33', towerMetal: 0.75,
  towerLine: '#294f7f', towerLineBright: '#73bff5', towerLineOpacity: 1,
  towerGlow: 1, towerHaze: 1,
  windowLight: NIGHT_WINDOWS, windowsOn: 1,
  water: '#07131f', backGlow: 1, vignette: 0.75, night: 1,
}

/** Part 1 daylight (the original day look) */
const floor2: MoodDef = {
  sky: '#a9c7dc', fogNear: 10, fogFar: 70,
  ambient: '#eaf3ff', ambientIntensity: 1.3,
  outline: '#1b2129',
  towerBody: '#7891a8', towerLedge: '#90a7bb', towerMetal: 0.1,
  towerLine: '#dce8f2', towerLineBright: '#ffffff', towerLineOpacity: 0.55,
  towerGlow: 0.9, towerHaze: 1.6,
  windowLight: NIGHT_WINDOWS, windowsOn: 0,
  water: '#88a9c0', backGlow: 0.25, vignette: 0.28, night: 0,
}

export const MOODS: Record<Mood, MoodDef> = {
  // Near-black, one warm point of light; the Tower barely there
  cave: {
    ...viole,
    sky: '#030304', fogNear: 4, fogFar: 34,
    ambient: '#ffe7c2', ambientIntensity: 0.08,
    outline: '#7a6136',
    towerBody: '#050608', towerLedge: '#07080a', towerMetal: 0.6,
    towerLine: '#1a1408', towerLineBright: '#f2c36b', towerLineOpacity: 0.45,
    towerGlow: 0.15, towerHaze: 0.25,
    windowLight: [1.6, 1.1, 0.5], windowsOn: 0.15,
    water: '#040507', backGlow: 0.55, vignette: 0.88,
  },
  'floor-2': floor2,
  // Warmer paper daylight for the tests
  tests: {
    ...floor2,
    sky: '#bccdd2',
    ambient: '#fff4e2', ambientIntensity: 1.2,
    outline: '#2a1d17',
    towerBody: '#8394a3', towerLedge: '#9aabb8', towerMetal: 0.15,
    towerLine: '#f1e6d4', towerLineOpacity: 0.6,
    towerGlow: 0.8, towerHaze: 1.4,
    water: '#8fb0bd', backGlow: 0.35, vignette: 0.32, night: 0.1,
  },
  // Desaturated blue-grey on its way to black
  'last-test': {
    ...viole,
    sky: '#3c4652', fogNear: 8, fogFar: 55,
    ambient: '#c9d4e2', ambientIntensity: 0.55,
    outline: '#2a3440',
    towerBody: '#2e3a48', towerLedge: '#36444f', towerMetal: 0.45,
    towerLine: '#6c7e92', towerLineBright: '#aebdcc', towerLineOpacity: 0.7,
    towerGlow: 0.5, towerHaze: 1,
    windowsOn: 0.2,
    water: '#1d2731', backGlow: 0.5, vignette: 0.6, night: 0.55,
  },
  viole,
  // Night variants: cyan, violet, sodium orange
  workshop: {
    ...viole,
    sky: '#071114', ambient: '#d6fbff', ambientIntensity: 0.2,
    outline: '#3fb6c0',
    towerBody: '#0a1a20', towerLedge: '#0e232a',
    towerLine: '#1d5a63', towerLineBright: '#3fd6e0',
    windowLight: [0.6, 1.4, 1.5],
    water: '#051316',
  },
  'hidden-floor': {
    ...viole,
    sky: '#0d0a14', ambient: '#e8dcff', ambientIntensity: 0.18,
    outline: '#8f6ad8',
    towerBody: '#120c22', towerLedge: '#171030',
    towerLine: '#3b2a63', towerLineBright: '#a57cff',
    windowLight: [1.1, 0.8, 1.6],
    water: '#0c0816',
  },
  train: {
    ...viole,
    sky: '#120d08', ambient: '#ffe2c4', ambientIntensity: 0.2,
    outline: '#b07a3c',
    towerBody: '#1a120b', towerLedge: '#21170d',
    towerLine: '#5a3a1a', towerLineBright: '#ff9a3c',
    windowLight: [1.6, 0.9, 0.35],
    water: '#120b05',
  },
}

/* ---------- Live palette: colors as THREE.Color so blending allocates nothing ---------- */
const COLOR_KEYS = ['sky', 'ambient', 'outline', 'towerBody', 'towerLedge', 'towerLine', 'towerLineBright', 'water'] as const
const NUMBER_KEYS = [
  'fogNear', 'fogFar', 'ambientIntensity', 'towerMetal', 'towerLineOpacity', 'towerGlow', 'towerHaze',
  'windowsOn', 'backGlow', 'vignette', 'night',
] as const
type ColorKey = (typeof COLOR_KEYS)[number]
type NumberKey = (typeof NUMBER_KEYS)[number]

export type Palette = Record<ColorKey, THREE.Color> & Record<NumberKey, number> & { windowLight: THREE.Color }

function makePalette(def?: MoodDef): Palette {
  const p = {} as Palette
  for (const k of COLOR_KEYS) p[k] = new THREE.Color(def ? def[k] : '#000')
  for (const k of NUMBER_KEYS) p[k] = def ? def[k] : 0
  const [r, g, b] = def ? def.windowLight : [0, 0, 0]
  p.windowLight = new THREE.Color().setRGB(r, g, b)
  return p
}

const resolved = Object.fromEntries(Object.entries(MOODS).map(([k, d]) => [k, makePalette(d)])) as Record<Mood, Palette>

/** out = a + (b - a) * t, key by key. */
function blendInto(out: Palette, a: Palette, b: Palette, t: number) {
  for (const k of COLOR_KEYS) out[k].copy(a[k]).lerp(b[k], t)
  for (const k of NUMBER_KEYS) out[k] = a[k] + (b[k] - a[k]) * t
  out.windowLight.copy(a.windowLight).lerp(b.windowLight, t)
}

/** Largest difference between two palettes (to know when blending has settled). */
function distance(a: Palette, b: Palette) {
  let d = 0
  for (const k of COLOR_KEYS) d = Math.max(d, Math.abs(a[k].r - b[k].r), Math.abs(a[k].g - b[k].g), Math.abs(a[k].b - b[k].b))
  for (const k of NUMBER_KEYS) d = Math.max(d, Math.abs(a[k] - b[k]) / (k === 'fogNear' || k === 'fogFar' ? 50 : 1))
  return d
}

/** Palette of a single mood (read-only). */
export const paletteOf = (m: Mood): Readonly<Palette> => resolved[m]

/** What the stage is heading toward; ShotDirector writes it every frame. */
export const moodTarget: { from: Mood; to: Mood; t: number; snap: boolean } = {
  from: getState().mood,
  to: getState().mood,
  t: 0,
  snap: false, // jump straight there (reduced-motion cuts, resuming after a pause)
}

/** The palette the stage shows right now. */
export const live: Palette = makePalette(MOODS[getState().mood])
const target = makePalette()

type Listener = { fn: (p: Palette) => void }
const listeners = new Set<Listener>()

/** Run `fn(palette)` now and every time the stage palette changes. */
export function useMood(fn: (p: Palette) => void) {
  const latest = useRef(fn)
  useLayoutEffect(() => {
    latest.current = fn
  })
  useEffect(() => {
    const l: Listener = { fn: (p) => latest.current(p) }
    listeners.add(l)
    l.fn(live)
    return () => {
      listeners.delete(l)
    }
  }, [])
}

/* ---------- Shorthands shared with era.ts ---------- */
const tmpA = new THREE.Color()
const tmpB = new THREE.Color()
/** Blend a THREE.Color between two CSS colors */
export function mixColor(out: THREE.Color, a: string, b: string, t: number) {
  out.copy(tmpA.set(a)).lerp(tmpB.set(b), t)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Eases the live palette toward `moodTarget` and applies sky + fog. Mount once in the Canvas. */
export function MoodController() {
  const first = useRef(true)
  useFrame(({ scene }, dt) => {
    blendInto(target, resolved[moodTarget.from], resolved[moodTarget.to], moodTarget.t)
    const d = distance(live, target)
    if (d < 0.0005 && !first.current) return
    // The mood follows the shot mix closely while scrolling, and settles over ~0.4 s after a
    // jump (the Part 1 / Part 2 switch). Reduced motion and cuts jump straight there.
    const k = first.current || moodTarget.snap || prefersReducedMotion ? 1 : Math.min(1, dt * 6)
    first.current = false
    moodTarget.snap = false
    blendInto(live, live, target, k)
    if (scene.background instanceof THREE.Color) scene.background.copy(live.sky)
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(live.sky)
      scene.fog.near = live.fogNear
      scene.fog.far = live.fogFar
    }
    listeners.forEach((l) => l.fn(live))
  })
  return null
}
