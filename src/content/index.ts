import raw from './baam.json'
import chaptersRaw from './chapters.json'
import charactersRaw from './characters.json'
import type { BaamContent, ChaptersFile, CharactersFile } from './types'

// JSON imports infer `number[]` for episode ranges; the shape is checked by scripts/check-content.mjs.
export const baam = raw as BaamContent
export const chapters = (chaptersRaw as unknown as ChaptersFile).chapters
export const characters = (charactersRaw as unknown as CharactersFile).characters

/** Display name for a bubble's speaker id (read by screen readers only). */
export function speakerName(id: string) {
  return characters.find((c) => c.id === id)?.name ?? id.replace(/-/g, ' ')
}
