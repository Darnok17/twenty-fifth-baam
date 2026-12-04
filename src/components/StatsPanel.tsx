import { useState } from 'react'
import { baam as data } from '../content'
import { getState, setState, useStore, type Era } from '../lib/store'

/*
 * The character sheet. Laid out like a printed page: one big glyph, a condensed name,
 * real paragraphs, and facts separated by thin rules instead of boxes.
 * The Part 1 / Part 2 switch swaps the content (and the page theme, via <html data-era>).
 */
// Staggered entrance on first load; after an era switch, sections re-animate immediately
const delay = (i: number) => ({ animationDelay: getState().eraSwitched ? '0s' : `${0.15 + i * 0.08}s` })

function Label({ children }: { children: React.ReactNode }) {
  return <h4 className="text-[13px] font-semibold text-muted">{children}</h4>
}

function EraSwitch() {
  const era = useStore((s) => s.era)
  return (
    <div role="group" aria-label="Story part" className="flex gap-1 rounded-full border border-rule p-0.5">
      {(Object.keys(data.eras) as Era[]).map((key) => {
        const active = era === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => setState({ era: key, eraSwitched: true })}
            className={
              'rounded-full px-3 py-1 text-[13px] transition-colors focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-vermilion ' +
              (active ? 'bg-paper text-ink' : 'text-muted hover:text-paper')
            }
          >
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
  return (
    <section className="rise mt-12 flex flex-col gap-4" style={delay(6)}>
      <Label>Position</Label>
      <div role="tablist" aria-label="Positions" className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
        {data.positions.map((p, i) => {
          const active = i === selected
          return (
            <button
              key={p.name}
              role="tab"
              aria-selected={active}
              aria-controls="position-panel"
              onClick={() => setSelected(i)}
              className={
                'flex items-center gap-2 border-b pb-1 transition-colors focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-vermilion ' +
                (active ? 'border-paper text-paper' : 'border-transparent text-faint hover:text-muted')
              }
            >
              {p.held && <span className="size-1.5 rounded-full bg-vermilion" aria-hidden="true" />}
              {p.name}
            </button>
          )
        })}
      </div>
      <div id="position-panel" role="tabpanel" className="min-h-[4.5em] text-[15px] leading-relaxed">
        <p key={pos.name} className="rise max-w-[34em] text-paper/90">
          {pos.desc}
        </p>
        <p className="mt-1.5 text-[13px] text-muted">
          {pos.held
            ? `Baam's position. ${data.positionNote.text}`
            : pos.teammate
              ? `${pos.teammate}'s position on Baam's team.`
              : ' '}
        </p>
      </div>
    </section>
  )
}

export default function StatsPanel() {
  const era = useStore((s) => s.era)
  const e = data.eras[era]
  const values = data.stats.map((s) => s[era])
  const top = Math.max(...values)

  return (
    <article className="flex flex-col">
      {/* Masthead */}
      <header className="rise flex items-center justify-between gap-4 border-b border-rule pb-4 text-[13px] text-muted" style={delay(0)}>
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
        <h3 className="rise display self-end text-[2.15rem] leading-[0.92] uppercase sm:text-[3.1rem] xl:text-[3.6rem]" style={delay(2)}>
          {/* U+2011 is a non-breaking hyphen, so "Twenty-Fifth" never splits across lines */}
          Twenty{'‑'}Fifth
          <br />
          Baam
        </h3>
        <p className="rise col-span-2 self-start text-[15px] text-muted sm:col-span-1" style={delay(3)}>
          <span key={era} className="rise inline-block text-paper">{e.title}</span>
          <span className="mx-2 text-faint">/</span>
          <span lang="ko">{data.nativeName}</span>
        </p>
      </div>

      {/* Lede: re-animates when the era changes */}
      <div key={`lede-${era}`} className="rise mt-10 flex max-w-[34em] flex-col gap-4 text-[17px] leading-[1.65] text-pretty text-paper/90" style={delay(4)}>
        {e.lede.map((p) => (
          <p key={p.text.slice(0, 24)}>{p.text}</p>
        ))}
      </div>

      {/* Facts */}
      <section key={`facts-${era}`} className="rise mt-12" style={delay(5)} aria-label="Profile">
        <dl className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-10">
          {e.profile.map((p, i) => (
            <div
              key={p.label}
              className={
                'flex items-baseline justify-between gap-6 border-t border-rule py-3 ' +
                (i === e.profile.length - 1 && e.profile.length % 2 === 1 ? 'sm:col-span-2' : '')
              }
            >
              <dt className="text-[13px] text-muted">{p.label}</dt>
              <dd className="text-right text-[15px]">{p.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Positions />

      {/* Strengths: lines and numbers animate between Part 1 and Part 2 */}
      <section className="rise mt-12 flex flex-col gap-1" style={delay(7)}>
        <div className="flex items-baseline justify-between">
          <Label>Strengths</Label>
          <span className="text-[12px] text-faint">{data.statsNote}</span>
        </div>
        <ul className="mt-3">
          {data.stats.map((s, i) => {
            const v = s[era]
            return (
              <li key={s.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-6 border-t border-rule py-3.5">
                <div className="min-w-0">
                  <p className="text-[15px]">{s.label}</p>
                  <p className="mt-0.5 text-[13px] text-muted">{s.desc}</p>
                  <div className="mt-2.5 h-px w-full bg-rule">
                    <div
                      className="bar h-px origin-left transition-[width,background-color] duration-700 ease-out"
                      style={{
                        width: `${v}%`,
                        background: v === top ? 'var(--accent)' : 'var(--fg)',
                        animationDelay: `${0.9 + i * 0.07}s`,
                      }}
                    />
                  </div>
                </div>
                <span key={`${era}-${v}`} className="rise display text-[2.1rem] leading-none tabular-nums">{v}</span>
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
              <dt className="text-[15px]">{a.name}</dt>
              <dd className="mt-0.5 text-[13px] leading-relaxed text-muted">{a.detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  )
}
