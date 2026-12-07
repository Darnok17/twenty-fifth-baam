// Validates src/content/*.json against the spoiler and content rules (see src/content/types.ts).
//   - no episode over 450 (Webtoon global numbering); content stays within Seasons 1 and 2
//   - every story-bearing entry has `episodes` ([from, to] or null) and `verified`;
//     `episodes: null` is allowed only while `verified` is false
//   - required fields exist
// Prints a VERIFY summary of entries whose episode range is not verified yet.
// Runs before `build` and `build:artifact`; exits 1 on any error.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const MAX_EPISODE = 450 // keep in sync with MAX_EPISODE in src/content/types.ts
const SEASONS = [1, 2]
const DIR = 'src/content'
const STORY_PANEL_KINDS = ['narration', 'bubble', 'window']
const SET_PIECES = ['door', 'lighthouses', 'thorn-shards', 'green-april', 'train', 'floor-rings']
const PANEL_KINDS = ['narration', 'bubble', 'sfx', 'window', 'interactive', 'gutter']
const PARTS = ['prologue', 'p1', 'last-test', 'gap', 'p2']
const TOWER_RINGS = 34 // keep in sync with TOWER_RINGS in src/content/types.ts
const INTERACTIVE_ACTIONS = ['hold-door', 'release', 'shinsu-lab', 'position-test', 'tower-climb']
// Keep in sync with SFX_HANGUL in src/content/types.ts and the README's subset command
const SFX_HANGUL = '쿠웅파앗쏴아'

const errors = []
const unverified = []
const fail = (where, msg) => errors.push(`${where}: ${msg}`)

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

function requireFields(where, obj, fields) {
  if (!isObj(obj)) return fail(where, 'expected an object')
  for (const [name, type] of Object.entries(fields)) {
    const v = obj[name]
    const ok = type === 'array' ? Array.isArray(v) : type === 'object' ? isObj(v) : typeof v === type && v !== ''
    if (!ok) fail(where, `missing or invalid "${name}" (expected ${type})`)
  }
}

function label(obj) {
  return obj.label ?? obj.name ?? obj.title ?? obj.id ?? (typeof obj.text === 'string' ? obj.text.slice(0, 50) + '…' : '')
}

/** Checks the Sourced fields on a story-bearing entry. */
function sourced(where, obj) {
  if (!isObj(obj)) return fail(where, 'expected an object')
  if (!('episodes' in obj)) fail(where, 'story-bearing entry has no "episodes" (use [from, to], or null while unverified)')
  if (typeof obj.verified !== 'boolean') fail(where, 'missing boolean "verified"')
  if (!SEASONS.includes(obj.season)) fail(where, `"season" must be one of ${SEASONS.join(', ')} (content scope is Seasons 1–2)`)
  const ep = obj.episodes
  if (ep === null) {
    if (obj.verified === true) fail(where, '"episodes" is null but "verified" is true')
  } else if ('episodes' in obj) {
    if (!Array.isArray(ep) || ep.length !== 2 || !ep.every((n) => Number.isInteger(n) && n >= 1)) {
      fail(where, `"episodes" must be [from, to] with whole numbers >= 1, got ${JSON.stringify(ep)}`)
    } else {
      if (ep[0] > ep[1]) fail(where, `"episodes" range is reversed: ${JSON.stringify(ep)}`)
      if (Math.max(...ep) > MAX_EPISODE) fail(where, `episode ${Math.max(...ep)} is past the ${MAX_EPISODE} cutoff`)
    }
  }
  if (obj.verified !== true) {
    const range = Array.isArray(ep) ? `ep ${ep[0]}–${ep[1]}, unverified` : 'episode range unknown'
    unverified.push(`${where} (S${obj.season ?? '?'}, ${range}) ${label(obj)}`)
  }
}

function eachArray(where, arr, fn) {
  if (!Array.isArray(arr)) return fail(where, 'expected an array')
  arr.forEach((item, i) => fn(`${where}[${i}]`, item))
}

const checkers = {
  'baam.json'(d) {
    requireFields('baam', d, {
      name: 'string', glyph: 'string', nativeName: 'string', scope: 'string', statsNote: 'string',
      model: 'object', credit: 'object', stats: 'array', positions: 'array', positionNote: 'object', eras: 'object', shinsu: 'object',
    })
    if (isObj(d.model) && typeof d.model.scale !== 'number') fail('baam.model', 'missing number "scale"')
    requireFields('baam.credit', d.credit, { title: 'string', author: 'string', authorUrl: 'string', source: 'string', license: 'string', licenseUrl: 'string' })
    eachArray('baam.stats', d.stats, (w, s) => {
      requireFields(w, s, { label: 'string', desc: 'string', p1: 'number', p2: 'number' })
      for (const k of ['p1', 'p2']) if (typeof s?.[k] === 'number' && (s[k] < 0 || s[k] > 100)) fail(w, `"${k}" must be 0–100`)
    })
    eachArray('baam.positions', d.positions, (w, p) => {
      requireFields(w, p, { name: 'string', desc: 'string' })
      sourced(w, p)
    })
    requireFields('baam.positionNote', d.positionNote, { text: 'string' })
    sourced('baam.positionNote', d.positionNote)
    for (const key of ['p1', 'p2']) {
      const w = `baam.eras.${key}`
      const e = d.eras?.[key]
      requireFields(w, e, { tab: 'string', title: 'string', aka: 'string', lede: 'array', profile: 'array', abilities: 'array' })
      if (!isObj(e)) continue
      eachArray(`${w}.lede`, e.lede, (w2, p) => { requireFields(w2, p, { text: 'string' }); sourced(w2, p) })
      eachArray(`${w}.profile`, e.profile, (w2, p) => { requireFields(w2, p, { label: 'string', value: 'string' }); sourced(w2, p) })
      eachArray(`${w}.abilities`, e.abilities, (w2, a) => { requireFields(w2, a, { name: 'string', detail: 'string' }); sourced(w2, a) })
    }
    for (const key of ['baang', 'myun', 'soo']) {
      const w = `baam.shinsu.${key}`
      requireFields(w, d.shinsu?.[key], { ko: 'string', name: 'string', desc: 'string' })
      sourced(w, d.shinsu?.[key])
    }
  },

  'chapters.json'(d) {
    const MOODS = ['cave', 'floor-2', 'tests', 'last-test', 'viole', 'workshop', 'hidden-floor', 'train']
    const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n))
    // Shot shape (see `Shot` in src/content/types.ts): what the 3D stage shows for a chapter or window
    const shot = (w, s) => {
      if (!isObj(s)) return fail(w, 'expected an object')
      if (!isObj(s.camera) || !isVec3(s.camera.pos) || !isVec3(s.camera.target) || typeof s.camera.fov !== 'number')
        fail(w, 'camera needs pos [x, y, z], target [x, y, z] and a numeric fov')
      if (!MOODS.includes(s.mood)) fail(w, `"mood" must be one of ${MOODS.join(' | ')}`)
      if (s.shinsu !== undefined && !(isObj(s.shinsu) && ['baang', 'myun', 'soo'].every((k) => typeof s.shinsu[k] === 'number')))
        fail(w, 'shinsu needs numeric baang, myun and soo')
      if (s.fx !== undefined && !isObj(s.fx)) fail(w, 'fx must be an object')
      if (s.setPiece !== undefined && !SET_PIECES.includes(s.setPiece)) fail(w, `"setPiece" must be one of ${SET_PIECES.join(' | ')}`)
    }
    let speakers = new Set()
    try {
      speakers = new Set(JSON.parse(readFileSync(join(DIR, 'characters.json'), 'utf8')).characters.map((c) => c.id))
    } catch {
      // characters.json reports its own errors
    }
    requireFields('chapters', d, { chapters: 'array' })
    const ids = new Set()
    for (const c of d?.chapters ?? []) {
      if (ids.has(c?.id)) fail('chapters', `duplicate chapter id "${c.id}"`)
      ids.add(c?.id)
    }
    if (d?.version !== 1) fail('chapters', '"version" must be 1')
    eachArray('chapters.chapters', d?.chapters, (w, c) => {
      requireFields(w, c, { id: 'string', title: 'string', part: 'string', mood: 'string', panels: 'array' })
      sourced(w, c)
      if (c?.mood !== undefined && !MOODS.includes(c.mood)) fail(w, `"mood" must be one of ${MOODS.join(' | ')}`)
      if (c?.part !== undefined && !PARTS.includes(c.part)) fail(w, `"part" must be one of ${PARTS.join(' | ')}`)
      if (c?.shot !== undefined) shot(`${w}.shot`, c.shot)
      eachArray(`${w}.panels`, c?.panels, (w2, p) => {
        if (!PANEL_KINDS.includes(p?.kind)) return fail(w2, `"kind" must be one of ${PANEL_KINDS.join(' | ')}`)
        const req = {
          narration: { text: 'string' },
          bubble: { speaker: 'string', text: 'string' },
          sfx: { ko: 'string', en: 'string' },
          window: { shot: 'object', alt: 'string' },
          interactive: { action: 'string', label: 'string' },
          gutter: { size: 'string' },
        }[p.kind]
        requireFields(w2, p, req)
        if (STORY_PANEL_KINDS.includes(p.kind)) sourced(w2, p)
        if (p.kind === 'window' && isObj(p.shot)) shot(`${w2}.shot`, p.shot)
        if (p.kind === 'window' && p.size !== undefined && !['normal', 'tall'].includes(p.size)) fail(w2, '"size" must be normal | tall')
        if (p.kind === 'interactive' && !INTERACTIVE_ACTIONS.includes(p.action)) fail(w2, `"action" must be one of ${INTERACTIVE_ACTIONS.join(' | ')}`)
        if (p.kind === 'gutter' && !['tight', 'normal', 'long'].includes(p.size)) fail(w2, '"size" must be tight | normal | long')
        if (p.kind === 'gutter' && p.transition !== undefined && p.transition !== 'tear') fail(w2, '"transition" must be tear')
        if (p.kind === 'sfx' && p.after !== undefined && p.after !== 'door-open') fail(w2, '"after" must be door-open')
        if (p.kind === 'sfx' && typeof p.ko === 'string') {
          const missing = [...p.ko].filter((ch) => /[\uAC00-\uD7A3]/.test(ch) && !SFX_HANGUL.includes(ch))
          if (missing.length) fail(w2, `hangul ${missing.join('')} is not in the Black Han Sans subset (${SFX_HANGUL}); regenerate it (README) and update SFX_HANGUL`)
        }
        if (p.spoiler !== undefined && typeof p.spoiler !== 'boolean') fail(w2, '"spoiler" must be a boolean')
        if (p.spoiler && c?.veiled !== true) fail(w2, 'spoiler panels are only allowed in a chapter with "veiled": true')
        if (p.kind === 'bubble' && !speakers.has(p.speaker)) fail(w2, `speaker "${p.speaker}" is not in characters.json`)
      })
    })
  },

  'characters.json'(d) {
    requireFields('characters', d, { characters: 'array' })
    if (d?.version !== 1) fail('characters', '"version" must be 1')
    const ids = new Set((d?.characters ?? []).map((c) => c?.id))
    if (ids.size !== (d?.characters ?? []).length) fail('characters', 'duplicate character id')
    eachArray('characters.characters', d?.characters, (w, c) => {
      requireFields(w, c, { id: 'string', name: 'string', line: 'string' })
      sourced(w, c)
      if (c?.tie !== undefined && (typeof c.tie !== 'string' || !c.tie)) fail(w, '"tie" must be a non-empty string')
      if (c?.links !== undefined) {
        if (!Array.isArray(c.links)) fail(w, '"links" must be an array of character ids')
        else for (const l of c.links) if (!ids.has(l) || l === c.id) fail(w, `link "${l}" is not another character in characters.json`)
      }
    })
  },

  'floors.json'(d) {
    requireFields('floors', d, { floors: 'array' })
    if (d?.version !== 1) fail('floors', '"version" must be 1')
    const ids = new Set()
    eachArray('floors.floors', d?.floors, (w, f) => {
      requireFields(w, f, { id: 'string', name: 'string', line: 'string', ring: 'number' })
      sourced(w, f)
      if (ids.has(f?.id)) fail(w, `duplicate floor id "${f.id}"`)
      ids.add(f?.id)
      // Floor numbers are only given where certain; everything else stays generic (null)
      if (!('floor' in (f ?? {})) || !(f.floor === null || (Number.isInteger(f.floor) && f.floor >= 1)))
        fail(w, '"floor" must be a whole number >= 1, or null for an unnumbered stop')
      if (!(Number.isInteger(f?.ring) && f.ring >= 0 && f.ring < TOWER_RINGS)) fail(w, `"ring" must be a whole number 0–${TOWER_RINGS - 1}`)
    })
    // The map climbs: stops go bottom to top
    const rings = (d?.floors ?? []).map((f) => f?.ring)
    if (rings.some((r, i) => i > 0 && !(r > rings[i - 1]))) fail('floors', 'stops must be listed bottom to top (rising "ring")')
  },

  'quiz.json'(d) {
    requireFields('quiz', d, { intro: 'string', questions: 'array' })
    if (d?.version !== 1) fail('quiz', '"version" must be 1')
    let positions = []
    try {
      positions = JSON.parse(readFileSync(join(DIR, 'baam.json'), 'utf8')).positions.map((p) => p.name)
    } catch {
      // baam.json reports its own errors
    }
    const ids = new Set()
    eachArray('quiz.questions', d?.questions, (w, q) => {
      requireFields(w, q, { id: 'string', text: 'string', options: 'array' })
      if (ids.has(q?.id)) fail(w, `duplicate question id "${q.id}"`)
      ids.add(q?.id)
      if (Array.isArray(q?.options) && q.options.length < 2) fail(w, 'needs at least 2 options')
      eachArray(`${w}.options`, q?.options, (w2, o) => {
        requireFields(w2, o, { text: 'string', position: 'string' })
        if (typeof o?.position === 'string' && !positions.includes(o.position)) fail(w2, `position "${o.position}" is not in baam.json positions`)
      })
    })
    if (Array.isArray(d?.questions) && (d.questions.length < 3 || d.questions.length > 6)) fail('quiz', 'keep the test to 3–6 questions')
  },
}

const files = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
for (const name of Object.keys(checkers)) if (!files.includes(name)) fail(name, 'file is missing')
for (const file of files) {
  let data
  try {
    data = JSON.parse(readFileSync(join(DIR, file), 'utf8'))
  } catch (e) {
    fail(file, `invalid JSON: ${e.message}`)
    continue
  }
  const check = checkers[file]
  if (!check) fail(file, 'unknown content file (add a checker in scripts/check-content.mjs)')
  else check(data)
}

if (unverified.length) {
  console.log(`VERIFY: ${unverified.length} entries have no verified episode range yet (see src/content/ledger.md):`)
  for (const u of unverified) console.log(`  - ${u}`)
}
if (errors.length) {
  console.error(`\ncheck-content: ${errors.length} error(s)`)
  for (const e of errors) console.error(`  ✗ ${e}`)
  process.exit(1)
}
console.log(`\ncheck-content: ${files.length} files OK (max episode ${MAX_EPISODE}, Seasons ${SEASONS.join('–')})`)
