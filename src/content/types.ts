/*
 * Content model for the site. Every JSON file in src/content/ follows these types,
 * and scripts/check-content.mjs enforces the rules the types can't express.
 *
 * Spoiler rule: nothing past episode 450 of the Webtoon (global numbering), and content
 * stays within Seasons 1 and 2. Every story-bearing entry says where it comes from:
 *   episodes  [from, to] in global Webtoon numbering, or null if not pinned down yet
 *   verified  true only when that episode range has been checked against the source.
 *             `episodes: null` is allowed only while `verified` is false.
 * Unverified entries are listed in ledger.md under VERIFY and printed by `npm run check:content`.
 */

/** Highest episode any content may reference (Webtoon global numbering). */
export const MAX_EPISODE = 450

/** Inclusive episode range, global Webtoon numbering. */
export type EpisodeRange = [from: number, to: number]

/** Content scope is Season 1 and Season 2 only. */
export type Season = 1 | 2

/** Fields every story-bearing entry carries. */
export interface Sourced {
  episodes: EpisodeRange | null
  verified: boolean
  season: Season
  /** Optional reviewer note, e.g. why a range is still open. */
  note?: string
}

// ---------------------------------------------------------------------------
// Character profile (src/content/baam.json)
// ---------------------------------------------------------------------------

/** Part 1 = Season 1, Part 2 = Season 2. Same keys as `Era` in src/lib/store.ts. */
export type EraKey = 'p1' | 'p2'

export interface Credit {
  title: string
  author: string
  authorUrl: string
  source: string
  license: string
  licenseUrl: string
}

/** Fan rating out of 100 for each part. Not canon, so not story-bearing. */
export interface Stat {
  label: string
  desc: string
  p1: number
  p2: number
}

export interface Position extends Sourced {
  name: string
  desc: string
  /** Teammate whose position this is (shown as a hint). */
  teammate?: string
  /** True for Baam's own position. */
  held?: boolean
}

export interface SourcedText extends Sourced {
  text: string
}

export interface ProfileFact extends Sourced {
  label: string
  value: string
}

export interface Ability extends Sourced {
  name: string
  detail: string
}

export interface EraContent {
  tab: string
  title: string
  aka: string
  lede: SourcedText[]
  profile: ProfileFact[]
  abilities: Ability[]
}

export type ShinsuKey = 'baang' | 'myun' | 'soo'

export interface ShinsuTerm extends Sourced {
  ko: string
  name: string
  desc: string
}

export interface BaamContent {
  name: string
  glyph: string
  nativeName: string
  /** Masthead line describing the content scope. */
  scope: string
  model: { scale: number }
  credit: Credit
  statsNote: string
  stats: Stat[]
  positions: Position[]
  positionNote: SourcedText
  eras: Record<EraKey, EraContent>
  shinsu: Record<ShinsuKey, ShinsuTerm>
}

// ---------------------------------------------------------------------------
// Story strip (src/content/chapters.json), filled in from M3
// ---------------------------------------------------------------------------

/** Named palettes; generalizes today's `data-era` (plan §1). */
export type Mood = 'cave' | 'floor-2' | 'tests' | 'last-test' | 'viole' | 'workshop' | 'hidden-floor' | 'train'

export type Vec3 = [x: number, y: number, z: number]

/** What the 3D stage shows while a chapter or window is on screen (plan §2). */
export interface Shot {
  camera: { pos: Vec3; target: Vec3; fov: number }
  mood: Mood
  setPiece?: 'door' | 'lighthouses' | 'thorn-shards' | 'green-april' | 'train' | 'floor-rings'
  shinsu?: { baang: number; myun: number; soo: number }
  fx?: { ripples?: boolean; particles?: boolean; speedlines?: boolean }
}

/** Caption box. Story-bearing. */
export interface NarrationPanel extends Sourced {
  kind: 'narration'
  text: string
}

/** Speech bubble. Original paraphrase only, never a quoted translation line. Story-bearing. */
export interface BubblePanel extends Sourced {
  kind: 'bubble'
  /** Character id from characters.json; read by screen readers only. */
  speaker: string
  text: string
  style?: 'speech' | 'shout' | 'whisper' | 'thought'
}

/** Sound-effect lettering, hangul over English. */
export interface SfxPanel {
  kind: 'sfx'
  ko: string
  en: string
}

/** Transparent cut-out onto the 3D stage. Story-bearing (its description tells the beat). */
export interface WindowPanel extends Sourced {
  kind: 'window'
  shot: Shot
  /** Screen-reader description of what the window shows. */
  alt: string
}

/** Something the reader does: hold to open the door, Release, etc. */
export interface InteractivePanel {
  kind: 'interactive'
  action: 'hold-door' | 'release' | 'shinsu-lab' | 'position-test' | 'tower-climb'
  label: string
}

/** Empty space between panels; its height sets the pacing. */
export interface GutterPanel {
  kind: 'gutter'
  size: 'tight' | 'normal' | 'long'
  tone?: 'black' | 'white'
}

export type Panel = NarrationPanel | BubblePanel | SfxPanel | WindowPanel | InteractivePanel | GutterPanel

/** Panel kinds that must carry Sourced fields. */
export const STORY_PANEL_KINDS = ['narration', 'bubble', 'window'] as const

export interface Chapter extends Sourced {
  id: string
  /** Arc name only; no claimed episode number until verified. */
  title: string
  part: 'prologue' | 'p1' | 'last-test' | 'gap' | 'p2'
  mood: Mood
  shot?: Shot
  /** Optional tap-to-reveal veil for in-range twists (Q6). */
  veiled?: boolean
  panels: Panel[]
}

export interface ChaptersFile {
  version: 1
  chapters: Chapter[]
}

// ---------------------------------------------------------------------------
// Codex (src/content/characters.json, src/content/floors.json), filled in from M5
// ---------------------------------------------------------------------------

export interface Character extends Sourced {
  id: string
  name: string
  /** One paraphrased line about their tie to Baam, limited to facts established in range. */
  line: string
  position?: string
}

export interface CharactersFile {
  version: 1
  characters: Character[]
}

export interface Floor extends Sourced {
  /** Floor number in the Tower (verified before it ships). */
  floor: number
  name: string
  line: string
}

export interface FloorsFile {
  version: 1
  floors: Floor[]
}
