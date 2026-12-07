import { useId, useRef, useState } from 'react'
import { characters } from '../../content'
import type { Character } from '../../content/types'
import { episodeBadge } from './badge'

/*
 * Relationships (codex, bonus page 2): Baam's ties as a constellation. Data comes from
 * src/content/characters.json; only characters with a `tie` are drawn around him, each with
 * one paraphrased line and an episode-range badge (or "unverified").
 *
 * Built for every way of reading it:
 *   - the lines and star glow are a decorative SVG (aria-hidden); the names are real buttons
 *     in a <ul>, each described by its tie, line and episode badge, so a screen reader hears
 *     a plain list
 *   - Tab or the arrow keys move between names; focusing, hovering or clicking one shows its
 *     card and lights its lines; focus is clearly outlined
 *   - "Read as a list" opens the same facts as plain text, for anyone who prefers it
 * No 3D, and nothing animates beyond a short color change.
 */
const center = characters.find((c) => !c.tie)!
const ties = characters.filter((c) => c.tie)

/** Node positions in percent of the map box: Baam in the middle, the rest on an ellipse. */
const pos = new Map<string, { x: number; y: number }>([[center.id, { x: 50, y: 50 }]])
ties.forEach((c, i) => {
  const a = -Math.PI / 2 + (i / ties.length) * Math.PI * 2
  pos.set(c.id, { x: 50 + Math.cos(a) * 37, y: 50 + Math.sin(a) * 38 })
})

const edges: [string, string][] = [
  ...ties.map((c) => [center.id, c.id] as [string, string]),
  ...ties.flatMap((c) => (c.links ?? []).map((l) => [c.id, l] as [string, string])),
]

const seasonLabel = (c: Character) => `Season ${c.season}`

export default function Relationships() {
  const [selected, setSelected] = useState(ties[0]?.id ?? center.id)
  const list = useRef<HTMLUListElement>(null)
  const uid = useId()
  const current = characters.find((c) => c.id === selected) ?? center

  // Arrow keys step around the map (Tab still works); Home / End jump to the ends
  const onKey = (e: React.KeyboardEvent) => {
    const buttons = [...(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0) return
    const n = buttons.length
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? (i + 1) % n
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? (i - 1 + n) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : -1
    if (next < 0) return
    e.preventDefault()
    buttons[next].focus()
  }

  const nodes = [center, ...ties]
  return (
    <div className="cell ties">
      <p className="codex-intro">
        Who Baam is tied to within Seasons 1 and 2, in one line each. Pick a name to read about them. Each badge says whether its episode range
        has been checked yet.
      </p>

      <div className="ties__map">
        <svg className="ties__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {edges.map(([a, b]) => {
            const p = pos.get(a)!
            const q = pos.get(b)!
            const lit = a === selected || b === selected
            return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} data-lit={lit || undefined} data-side={a !== center.id || undefined} />
          })}
        </svg>
        <ul ref={list} className="ties__nodes" aria-label="Baam's ties" onKeyDown={onKey}>
          {nodes.map((c) => {
            const p = pos.get(c.id)!
            const isCenter = c.id === center.id
            return (
              <li key={c.id} style={{ left: `${p.x}%`, top: `${p.y}%` }} data-center={isCenter || undefined}>
                <button
                  type="button"
                  className="ties__node"
                  aria-pressed={c.id === selected}
                  aria-describedby={`${uid}-${c.id}`}
                  onClick={() => setSelected(c.id)}
                  onFocus={() => setSelected(c.id)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setSelected(c.id)}
                >
                  <span className="ties__star" aria-hidden="true" />
                  <span className="ties__name">{c.name}</span>
                </button>
                <span id={`${uid}-${c.id}`} className="sr-only">
                  {isCenter ? 'Baam himself. ' : `${c.tie}. `}
                  {c.line} {seasonLabel(c)}, {episodeBadge(c).toLowerCase()}.
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      {/* The selected tie, for sighted readers (screen readers get it from each name's description) */}
      <div className="ties__card" aria-hidden="true">
        <p className="ties__card-head">
          <span className="ties__card-name display">{current.name}</span>
          <span className="ties__tie">{current.tie ?? 'Baam himself'}</span>
        </p>
        <p className="ties__line">{current.line}</p>
        <p className="ties__badges">
          <span className="badge">{seasonLabel(current)}</span>
          <span className="badge" data-unverified={!current.verified || undefined}>
            {episodeBadge(current)}
          </span>
        </p>
      </div>

      <details className="ties__list">
        <summary>Read as a list</summary>
        <dl>
          {ties.map((c) => (
            <div key={c.id}>
              <dt>
                {c.name} <span className="ties__tie">{c.tie}</span>
              </dt>
              <dd>
                {c.line}{' '}
                <span className="ties__list-badge">
                  ({seasonLabel(c)}, {episodeBadge(c).toLowerCase()})
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  )
}
