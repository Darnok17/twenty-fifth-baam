import type { Mood, Shot } from '../../content/types'
import { TOWER_FLOORS, TOWER_ORIGIN } from '../tower'

/*
 * Shots for the codex's bonus pages. Most take the mood of the character file's Part 1 /
 * Part 2 switch (`mood`); the Thorn and Green April showcases keep the night palettes they
 * have in the story, since both are Part 2 weapons.
 */
export function codexShots(mood: Mood) {
  return {
    /** Character file: the Tower over his shoulder while the dossier scrolls by */
    file: { camera: { pos: [-2.4, 1.6, 9.5], target: [0, 3, -24], fov: 34 }, mood, fx: { ripples: true, particles: true } },
    /** Relationships: looking up past him into the sky, like reading a constellation */
    ties: { camera: { pos: [0.8, -0.6, 7.2], target: [0, 5.5, -30], fov: 42 }, mood, fx: { ripples: true, particles: true } },
    /** Shinsu lab: a little wider as the chapter opens, then the classic front framing */
    labIntro: { camera: { pos: [1.4, 1, 8.6], target: [0, 0.6, 0], fov: 34 }, mood },
    lab: { camera: { pos: [0.3, 0.6, 7.4], target: [0, 0.45, 0], fov: 32 }, mood },
    thorn: {
      camera: { pos: [2.2, 0.5, 4.8], target: [0, 0.9, 0], fov: 34 },
      mood: 'viole',
      setPiece: 'thorn-shards',
      shinsu: { baang: 1, myun: 0.4, soo: 0.8 },
    },
    greenApril: {
      camera: { pos: [-2.6, 1.1, 5.4], target: [0, 1, 0], fov: 34 },
      mood: 'workshop',
      setPiece: 'green-april',
      shinsu: { baang: 1, myun: 0.4, soo: 0.8 },
    },
    /** Position Test: the lighthouse cubes from Khun's position */
    positions: {
      camera: { pos: [2.6, 1.6, 6.4], target: [0, 0.8, 0], fov: 36 },
      mood,
      setPiece: 'lighthouses',
      shinsu: { baang: 1, myun: 0.4, soo: 0.6 },
    },
    /** The Tower: wide on the Tower's foot, with the floor rings already up */
    tower: { camera: { pos: [9, 1, -30], target: [0, 4, -50], fov: 42 }, mood, setPiece: 'floor-rings' },
  } satisfies Record<string, Shot>
}

/** Height (world y) of the middle of a procedural Tower floor. */
export function ringY(ring: number) {
  const f = TOWER_FLOORS[Math.min(TOWER_FLOORS.length - 1, Math.max(0, ring))]
  return TOWER_ORIGIN[1] + f.y + f.h / 2
}

/** Tower map: the camera beside the Tower, level with a floor (slightly above, looking down at the ring). */
export function towerStopShot(ring: number, mood: Mood, i: number): Shot {
  const y = ringY(ring)
  const [ox, , oz] = TOWER_ORIGIN
  // Alternate sides a little so each stop reads as a new angle as the camera climbs
  const side = i % 2 === 0 ? 1 : -1
  return {
    camera: { pos: [ox + side * 7.5, y + 2.2, oz + 13], target: [ox, y + 0.6, oz], fov: 40 },
    mood,
    setPiece: 'floor-rings',
    fx: { ripples: false, particles: true },
  }
}
