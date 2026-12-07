import { useEffect, type RefObject } from 'react'
import * as THREE from 'three'
import { prefersReducedMotion } from '../../../lib/store'

/*
 * Shared bits for the set pieces. Each piece is procedural (primitives and simple materials,
 * no external art), reads how present it is from `setPieceLive` (ShotDirector writes it from
 * the shot blend), takes its colors from the mood palette, and gets cheaper on the low tier.
 */
export type Quality = 'high' | 'low'
export type SetPieceProps = { quality: Quality }

/** Animation time: the scene clock, or a fixed moment with reduced motion (a still pose). */
export const animTime = (elapsed: number, still: number) => (prefersReducedMotion ? still : elapsed)

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Small seeded random generator, so layouts are the same on every mount. */
export function seeded(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Soft radial glow texture (transparent at every edge). */
export function softGlow(inner: string, mid: string, size = 128) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const h = size / 2
  const grad = g.createRadialGradient(h, h, 0, h, h, h)
  grad.addColorStop(0, inner)
  grad.addColorStop(0.45, mid)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Scale an HDR color (values over 1 bloom) from a palette color. */
export function hdr(out: THREE.Color, from: THREE.Color, gain: number) {
  return out.copy(from).multiplyScalar(gain)
}

type Disposable = { dispose(): void }

/** Dispose a hand-made texture or geometry on unmount or when it is replaced (R3F disposes
 *  what JSX creates, including the materials, but not objects built in useMemo). */
export function useDispose(thing: Disposable) {
  useEffect(() => () => thing.dispose(), [thing])
}

/**
 * Collect several JSX materials (one per mesh) so a frame update can set them all:
 * `const frames = useRef(new Set<THREE.MeshBasicMaterial>())`, then
 * `<meshBasicMaterial ref={collect(frames)} />` on each mesh, and loop over `frames.current`.
 */
export function collect<T extends THREE.Material>(set: RefObject<Set<T>>) {
  return (m: T | null) => {
    if (!m) return
    set.current.add(m)
    return () => {
      set.current.delete(m)
    }
  }
}
