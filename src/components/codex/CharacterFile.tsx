import { useState } from 'react'
import { baam as data } from '../../content'
import { getState, setState, useStore, type Era } from '../../lib/store'

/*
 * The character file (codex, bonus page 1). Styled as a dossier in the strip's ink-and-paper
 * look: a folder tab, a "fan file" stamp, one big glyph, a condensed name, real paragraphs,
 * and facts separated by thin rules. The Part 1 / Part 2 switch swaps the content (and the
 * page theme, via <html data-era>); the stats are fan ratings and say so.
 *
 * Type sizes: reading text is 16px or more; only the small uppercase labels (section titles,
 * fact labels) are 14px, in the full ink color or the muted one (both ≥ 4.5:1 on either paper).
 */
// Staggered entrance on first view; after an era switch, sections re-animate immediately
const delay = (i: number) => ({ animationDelay: getState().eraSwitched ? '0s' : `${0.15 + i * 0.08}s` })

function Label({ children }: { children: React.ReactNode }) {
  return <h4 className="dossier__label">{children}</h4>
}

function EraSwitch() {
  const era = useStore((s) => s.era)
  return (
    <div role="group" aria-label="Story part" className="dossier__switch">
      {(Object.keys(data.eras) as Era[]).map((key) => {
        const active = era === key
        return (
          <button key={key} type="button" aria-pressed={active} onClick={() => setState({ era: key, eraSwitched: true })}>
            {data.eras[key].tab}
          </button>
        )
      })}
    </div>
  )
}

function Positions() {
  const heldIndex = data.positions.findIndex((p) => p.held)
  const [selected, setSelected] = useState(heldIndex)
  const pos = data.positions[selected]
  // Arrow keys move between tabs (the usual tablist pattern); Tab leaves the list
  const onKey = (e: React.KeyboardEvent) => {
    const n = data.positions.length
    const next = e.key === 'ArrowRight' ? (selected + 1) % n : e.key === 'ArrowLeft' ? (selected - 1 + n) % n : -1
    if (next < 0) return
    e.preventDefault()
    setSelected(next)
    document.getElementById(`position-tab-${next}`)?.focus()
  }
  return (
    <section className="rise mt-12 flex flex-col gap-4" style={delay(6)}>
      <Label>Position</Label>
      <div role="tablist" aria-label="Positions" className="dossier__tabs" onKeyDown={onKey}>
        {data.positions.map((p, i) => {
          const active = i === selected
          return (
            <button
              key={p.name}
              id={`position-tab-${i}`}
              role="tab"
              aria-selected={active}
              aria-controls="position-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(i)}
            >
              {p.held && <span className="dossier__dot" aria-hidden="true" />}
              {p.name}
            </button>
          )
        })}
      </div>
      <div id="position-panel" role="tabpanel" aria-labelledby={`position-tab-${selected}`} className="min-h-[5em]">
        <p key={pos.name} className="rise dossier__text max-w-[34em]">
          {pos.desc}
        </p>
        <p className="dossier__note mt-2">
          {pos.held ? `Baam's position. ${data.positionNote.text}` : pos.teammate ? `${pos.teammate}'s position on Baam's team.` : ' '}
        </p>
      </div>
    </section>
  )
}

export default function CharacterFile() {
  const era = useStore((s) => s.era)
  const e = data.eras[era]
  const values = data.stats.map((s) => s[era])
  const top = Math.max(...values)

  return (
    <article className="dossier" aria-labelledby="dossier-name">
      <p className="dossier__tab" aria-hidden="true">File 25 · {e.aka}</p>
      <p className="dossier__stamp" aria-hidden="true">Fan file</p>

      {/* Masthead */}
      <header className="rise dossier__mast" style={delay(0)}>
        <span>{data.scope}</span>
        <EraSwitch />
      </header>

      {/* Name block */}
      <div className="mt-10 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-4 sm:gap-x-8">
        <span
          lang="ko"
          aria-hidden="true"
          className="rise font-kr text-[6.2rem] leading-[0.85] font-black text-vermilion sm:row-span-2 sm:text-[9.5rem]"
          style={delay(1)}
        >
          {data.glyph}
        </span>
        <h3 id="dossier-name" className="rise display self-end text-[2.15rem] leading-[0.92] uppercase sm:text-[3.1rem]" style={delay(2)}>
          {/* U+2011 is a non-breaking hyphen, so "Twenty-Fifth" never splits across lines */}
          Twenty{'‑'}Fifth
          <br />
          Baam
        </h3>
        <p className="rise col-span-2 self-start text-[17px] sm:col-span-1" style={delay(3)}>
          <span key={era} className="rise inline-block font-semibold">{e.title}</span>
          <span className="mx-2 text-muted" aria-hidden="true">/</span>
          <span lang="ko" className="font-kr text-muted">{data.nativeName}</span>
        </p>
      </div>

      {/* Lede: re-animates when the era changes */}
      <div key={`lede-${era}`} className="rise mt-10 flex max-w-[34em] flex-col gap-4 text-[17px] leading-[1.65] text-pretty" style={delay(4)}>
        {e.lede.map((p) => (
          <p key={p.text.slice(0, 24)}>{p.text}</p>
        ))}
      </div>

      {/* Facts */}
      <section key={`facts-${era}`} className="rise mt-12" style={delay(5)} aria-labelledby="dossier-profile">
        <Label>
          <span id="dossier-profile">Profile</span>
        </Label>
        <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 sm:gap-x-10">
          {e.profile.map((p, i) => (
            <div
              key={p.label}
              className={
                'flex items-baseline justify-between gap-6 border-t border-rule py-3 ' +
                (i === e.profile.length - 1 && e.profile.length % 2 === 1 ? 'sm:col-span-2' : '')
              }
            >
              <dt className="dossier__key">{p.label}</dt>
              <dd className="text-right text-[17px]">{p.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Positions />

      {/* Strengths: lines and numbers animate between Part 1 and Part 2 */}
      <section className="rise mt-12 flex flex-col gap-1" style={delay(7)}>
        <Label>Strengths: fan ratings</Label>
        <p className="dossier__note">{data.statsNote}</p>
        <ul className="mt-3">
          {data.stats.map((s, i) => {
            const v = s[era]
            return (
              <li key={s.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-6 border-t border-rule py-3.5">
                <div className="min-w-0">
                  <p className="text-[17px] font-medium">{s.label}</p>
                  <p className="dossier__note mt-0.5">{s.desc}</p>
                  <div className="dossier__bar-track mt-2.5" aria-hidden="true">
                    <div
                      className="bar dossier__bar transition-[width,background-color] duration-700 ease-out"
                      style={{
                        width: `${v}%`,
                        background: v === top ? 'var(--accent)' : 'var(--fg)',
                        animationDelay: `${0.9 + i * 0.07}s`,
                      }}
                    />
                  </div>
                </div>
                <span key={`${era}-${v}`} className="rise display text-[2.1rem] leading-none tabular-nums">
                  {v}
                  <span className="sr-only"> out of 100 (fan rating)</span>
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Abilities */}
      <section key={`abilities-${era}`} className="rise mt-12 flex flex-col gap-3" style={delay(8)}>
        <Label>Abilities</Label>
        <dl className="grid sm:grid-cols-2 sm:gap-x-10">
          {e.abilities.map((a) => (
            <div key={a.name} className="border-t border-rule py-3.5">
              <dt className="text-[17px] font-medium">{a.name}</dt>
              <dd className="dossier__note mt-0.5 leading-relaxed">{a.detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  )
}
