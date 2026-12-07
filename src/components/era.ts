import { live, MoodController, useMood } from './mood'

/*
 * Compatibility layer over mood.ts. Before the shot system the stage had two looks, Part 1
 * daylight and Part 2 night, blended by `t` (0 = day, 1 = night). Moods generalise that to
 * eight palettes; `t` is now the current palette's `night` value, so anything still written
 * against useEra keeps working while it migrates to useMood.
 */
export { mix, mixColor } from './mood'

/** Current day (0) → night (1) value of the stage palette. */
export const eraMix = {
  get t() {
    return live.night
  },
}

/** Run `fn(t)` now and every time the stage palette changes. Prefer useMood for new code. */
export function useEra(fn: (t: number) => void) {
  useMood((p) => fn(p.night))
}

export const SKY = { day: '#a9c7dc', night: '#0a0d12' }

/** The mood controller does what the era controller used to (sky, fog, listeners). */
export const EraController = MoodController
