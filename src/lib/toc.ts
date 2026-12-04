import { chapters } from '../content'
import type { Mood } from '../content/types'
import type { Era } from './store'

/*
 * Everything the reader can jump to, in strip order: the built-in cover, the story chapters
 * from src/content/chapters.json, and the built-in codex at the end. Ids double as the
 * element ids of the chapter headings (#cover-title, #codex-title, ...).
 */
export type TocEntry = { id: string; title: string; kicker: string; mood: Mood | 'era' }

export const toc: TocEntry[] = [
  { id: 'cover', title: 'Cover', kicker: 'Start', mood: 'viole' },
  ...chapters.map((c, i) => ({ id: c.id, title: c.title, kicker: `Ch. ${String(i + 1).padStart(2, '0')}`, mood: c.mood })),
  // The codex follows the Part 1 / Part 2 switch in the character file
  { id: 'codex', title: 'Codex: character file', kicker: 'Bonus', mood: 'era' },
]

export function moodFor(id: string, era: Era): Mood {
  const m = toc.find((t) => t.id === id)?.mood ?? 'viole'
  return m === 'era' ? (era === 'p1' ? 'floor-2' : 'viole') : m
}

export function titleFor(id: string) {
  return toc.find((t) => t.id === id)?.title ?? ''
}
