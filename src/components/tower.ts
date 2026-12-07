/* The procedural Tower's layout, shared by TowerWorld.tsx (which builds it) and the
 * FloorRings set piece (which marks floors on it). */
import { TOWER_RINGS } from '../content/types'

/** Where the Tower stands, and its floors (local y of each floor's base, radius, height). */
export const TOWER_ORIGIN: [number, number, number] = [0, -5, -50]
export const TOWER_FLOORS: { y: number; r: number; h: number; bright: boolean }[] = (() => {
  const out: { y: number; r: number; h: number; bright: boolean }[] = []
  let y = 0
  for (let i = 0; i < TOWER_RINGS; i++) {
    const r = 2.3 * Math.pow(0.955, i) + 0.35
    const h = 2.1 + (i % 3 === 0 ? 0.9 : 0)
    out.push({ y, r, h, bright: i % 4 === 1 })
    y += h
  }
  return out
})()
