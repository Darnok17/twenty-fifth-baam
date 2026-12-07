import { useEffect, useRef, useState } from 'react'
import { baam as data } from '../../content'
import type { ShinsuKey, Shot } from '../../content/types'
import { trackProgress, trackWindow } from '../../lib/scroll'
import { registerShot } from '../../lib/shots'
import ShinsuControls from '../ShinsuControls'
import SceneWindow from '../strip/SceneWindow'
import { episodeBadge } from './badge'
import type { codexShots } from './shots'

/*
 * Shinsu lab (codex, bonus page 3).
 *
 * The lab window is sticky: it pins under the HUD while the reader scrolls through a short
 * stretch of the page, and the explainer for Baang, then Myun, then Soo takes its turn in the
 * window, lighting the matching slider. All three explainers are always in the DOM as an
 * ordered list, so screen readers read them in order whatever the scroll position; only the
 * visual emphasis follows the scroll.
 *
 * Interaction is M2's lab input (strip/labInput.ts): drag or arrow keys turn the camera,
 * + / − zoom, click or Space releases a wave, and the sliders reshape the shinsu.
 *
 * Because the window is sticky, its own position moves while it's pinned, so the lab's shot
 * keys and its visibility are measured on the (unpinned) stage around it instead: one key as
 * the stage starts and one as it ends, so the camera holds the lab framing for the whole
 * pinned stretch. Then two small showcases for the Thorn and Green April set pieces.
 */
const TERMS: ShinsuKey[] = ['baang', 'myun', 'soo']

// What to try with each slider: instructions for this page, not claims about the series
const TRY: Record<ShinsuKey, string> = {
  baang: 'Try it: slide Baang from 1 to 5 and the orb splits into separate units.',
  myun: 'Try it: raise Myun and every unit grows.',
  soo: 'Try it: raise Soo and the shinsu gets denser and brighter.',
}

const ability = (name: string) => data.eras.p2.abilities.find((a) => a.name === name)

export default function ShinsuLab({ has3D, shots }: { has3D: boolean; shots: ReturnType<typeof codexShots> }) {
  const stage = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const el = stage.current
    const tail = end.current
    if (!el || !tail) return
    const lab: Shot = shots.lab
    const offs = [
      registerShot('codex:lab', el, lab, { anchor: 'top', interactive: true }),
      registerShot('codex:lab-end', tail, lab, { anchor: 'center', interactive: true }),
      trackWindow(el),
      trackProgress(el, 'top top', 'bottom bottom', (p) => setStep(Math.min(TERMS.length - 1, Math.floor(p * TERMS.length)))),
    ]
    return () => offs.forEach((off) => off())
  }, [shots.lab])

  const thorn = ability('Thorn')
  const april = ability('Green April')

  return (
    <>
      <div className="cell">
        <p className="codex-intro">
          The series measures shinsu three ways, and here they are as live controls. Scroll on through the lab to meet each one, and play with the
          sliders as you go.
        </p>
      </div>

      <div ref={stage} className="lab-stage" data-3d={has3D || undefined}>
        <SceneWindow
          alt="Shinsu lab: the 3D figure with the orb of shinsu in his hand, which the controls reshape."
          className="lab lab--sticky"
          interactive={has3D}
          hint="Drag to turn, click to release. Focus the panel for keys: arrows turn, + / − zoom, Space releases."
        >
          <ol className="lab-notes" aria-label="The three measures of shinsu">
            {TERMS.map((k, i) => {
              const t = data.shinsu[k]
              return (
                <li key={k} className="lab-note" data-active={i === step || undefined}>
                  <p className="lab-note__head">
                    <span lang="ko" className="lab-note__ko ko-sys" aria-hidden="true">
                      {t.ko}
                    </span>
                    <span className="lab-note__name display">{t.name}</span>
                    <span className="sr-only"> ({t.ko})</span>
                  </p>
                  <p className="lab-note__desc">{t.desc}</p>
                  <p className="lab-note__try">{TRY[k]}</p>
                  <p className="sr-only">Season {t.season}, {episodeBadge(t).toLowerCase()}.</p>
                </li>
              )
            })}
          </ol>
          {has3D ? (
            <div className="lab__controls">
              <ShinsuControls highlight={TERMS[step]} />
            </div>
          ) : (
            <p className="lab__note">The shinsu lab needs WebGL, which this browser doesn't have.</p>
          )}
        </SceneWindow>
        <div className="lab-stage__run" aria-hidden="true">
          <div ref={end} className="lab-stage__end" />
        </div>
      </div>

      <div className="cell showcase">
        <p className="showcase__kicker">Part 2 · Season 2</p>
        <h3 className="showcase__title display">Thorn</h3>
        {thorn && <p className="showcase__text">{thorn.detail}</p>}
      </div>
      <SceneWindow
        alt="A swarm of crimson shards whirls around him and snaps into a single line: fragments of the weapon called Thorn."
        shot={shots.thorn}
        shotId="codex:thorn"
      />
      <div className="cell showcase">
        <p className="showcase__kicker">Part 2 · Season 2</p>
        <h3 className="showcase__title display">Green April</h3>
        {april && <p className="showcase__text">{april.detail}</p>}
      </div>
      <SceneWindow
        alt="A thin emerald light trailing a ribbon cuts across the dark: the Ignition Weapon Green April."
        shot={shots.greenApril}
        shotId="codex:green-april"
      />
      <p className="cell showcase__note">Both pieces are abstract stand-ins made of light, not the weapons as drawn in the series.</p>
    </>
  )
}
