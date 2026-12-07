import { chapters } from '../content'
import type { Chapter, Mood } from '../content/types'
import type { Era } from './store'

/*
 * Everything the reader can jump to, in strip order: the built-in cover, the story chapters
 * from src/content/chapters.json (titles and parts come straight from the content), and the
 * built-in codex at the end. Ids double as the element ids of the chapter headings
 * (#cover-title, #codex-title, ...). `group` names the part a chapter belongs to, for the
 * episode list and the cover's contents.
 */
export type TocEntry = { id: string; title: string; kicker: string; mood: Mood | 'era'; group: string }

const GROUPS: Record<Chapter['part'], string> = {
  prologue: 'Prologue',
  p1: 'Part 1 · Season 1',
  'last-test': 'Part 1 · Season 1',
  gap: 'Between the parts',
  p2: 'Part 2 · Season 2',
}

export const toc: TocEntry[] = [
  { id: 'cover', title: 'Cover', kicker: 'Start', mood: 'viole', group: '' },
  ...chapters.map((c, i) => ({
    id: c.id,
    title: c.title,
    kicker: `Ch. ${String(i + 1).padStart(2, '0')}`,
    mood: c.mood,
    group: GROUPS[c.part],
  })),
  // The codex follows the Part 1 / Part 2 switch in the character file
  { id: 'codex', title: 'Codex: character file', kicker: 'Bonus', mood: 'era', group: 'Bonus pages' },
]

/** The toc split into runs of entries that share a group, in strip order. */
export const tocGroups: { group: string; entries: TocEntry[] }[] = toc.reduce<{ group: string; entries: TocEntry[] }[]>((out, t) => {
  const last = out[out.length - 1]
  if (last && last.group === t.group) last.entries.push(t)
  else out.push({ group: t.group, entries: [t] })
  return out
}, [])

export function moodFor(id: string, era: Era): Mood {
  const m = toc.find((t) => t.id === id)?.mood ?? 'viole'
  return m === 'era' ? (era === 'p1' ? 'floor-2' : 'viole') : m
}

export function titleFor(id: string) {
  return toc.find((t) => t.id === id)?.title ?? ''
}
