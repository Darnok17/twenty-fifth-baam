import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getState } from '../lib/store'

/*
 * Day (Part 1) ↔ night (Part 2) blending for the 3D scene.
 *
 * `eraMix.t` runs from 0 (Part 1, daylight) to 1 (Part 2, night). <EraController/> eases it
 * toward whichever era is selected, and every scene element that cares registers a
 * callback with `useEra` to update its own colors/opacity from `t`.
 */
export const eraMix = { t: getState().era === 'p2' ? 1 : 0 }

type Listener = { fn: (t: number) => void }
const listeners = new Set<Listener>()

/** Run `fn(t)` now and every time the day/night blend changes. */
export function useEra(fn: (t: number) => void) {
  const latest = useRef(fn)
  useLayoutEffect(() => {
    latest.current = fn
  })
  useEffect(() => {
    const l: Listener = { fn: (t) => latest.current(t) }
    listeners.add(l)
    l.fn(eraMix.t)
    return () => {
      listeners.delete(l)
    }
  }, [])
}

/** Shorthand: blend a THREE.Color between a day and a night value */
const tmpA = new THREE.Color()
const tmpB = new THREE.Color()
export function mixColor(target: THREE.Color, day: string, night: string, t: number) {
  target.copy(tmpA.set(day)).lerp(tmpB.set(night), t)
}
export const mix = (day: number, night: number, t: number) => day + (night - day) * t

export const SKY = { day: '#a9c7dc', night: '#0a0d12' }

export function EraController() {
  const { scene } = useThree()
  useFrame((_, dt) => {
    const target = getState().era === 'p2' ? 1 : 0
    const t = eraMix.t
    const done = Math.abs(t - target) < 0.001
    eraMix.t = done ? target : t + (target - t) * Math.min(1, dt * 2.6)

    if (scene.background instanceof THREE.Color) mixColor(scene.background, SKY.day, SKY.night, eraMix.t)
    if (scene.fog) mixColor(scene.fog.color, SKY.day, SKY.night, eraMix.t)
    if (!done) listeners.forEach((l) => l.fn(eraMix.t))
  })
  return null
}
