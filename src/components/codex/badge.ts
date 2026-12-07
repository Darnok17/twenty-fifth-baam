import type { Sourced } from '../../content/types'

/** Episode-range badge text for a codex entry: "Ep. 1", "Ep. 3–7 (unverified)" or "Unverified". */
export function episodeBadge(c: Pick<Sourced, 'episodes' | 'verified'>) {
  if (!c.episodes) return 'Unverified'
  const [a, b] = c.episodes
  const range = a === b ? `Ep. ${a}` : `Ep. ${a}–${b}`
  return c.verified ? range : `${range} (unverified)`
}
