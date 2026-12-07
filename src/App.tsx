import { lazy, Suspense, useEffect, useMemo } from 'react'
import StatsPanel from './components/StatsPanel'
import { baam as data } from './content'
import glbUrl from './assets/baam.glb?url'
import { fetchModel } from './lib/model'
import { prefersReducedMotion, setState, useStore } from './lib/store'
import { moodFor, toc } from './lib/toc'
import { goToChapter } from './lib/scroll'
import { webglAvailable } from './lib/webgl'
import { SceneErrorBoundary, StaticScene } from './components/SceneFallback'
import ShinsuControls from './components/ShinsuControls'
import Strip, { StoryChapters } from './components/strip/Strip'
import Chapter from './components/strip/Chapter'
import SceneWindow from './components/strip/SceneWindow'
import Gutter from './components/strip/Gutter'
import Hud from './components/hud/Hud'
import ShotDebug from './components/hud/ShotDebug'
import type { Mood, Shot } from './content/types'

// The 3D scene (three.js etc.) is the heaviest code on the page, so it loads as a separate
// chunk. The text renders immediately while it downloads.
const Scene = lazy(() => import('./components/scene/Scene'))

// The artifact-preview build overrides this with a text-encoded copy (see .env.artifact)
const modelUrl: string = import.meta.env.VITE_MODEL_URL || glbUrl

const has3D = webglAvailable()

// Start downloading the model right away, in parallel with the 3D code
if (has3D) fetchModel(modelUrl).catch(() => {})
else setState({ modelReady: true })

/* Thin loading line across the top of the scene; follows the real download */
function LoadLine() {
  const progress = useStore((s) => s.progress)
  const ready = useStore((s) => s.modelReady)
  const p = ready ? 1 : Math.max(progress, 0.04)
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]" aria-hidden="true">
      <div
        className="h-full origin-left bg-vermilion transition-[transform,opacity] duration-500"
        style={{ transform: `scaleX(${p})`, opacity: ready ? 0 : 1, transitionDelay: ready ? '0.4s' : '0s' }}
      />
    </div>
  )
}

/*
 * The fixed, full-viewport 3D stage behind the strip. It's decorative for assistive tech
 * (each scene window describes what it shows), and it doesn't take pointer input in the
 * reader, so scrolling and touch never get caught by the canvas. A scrim with a hole the
 * width of the strip dims the stage beside the column on wide screens.
 */
function Stage() {
  const ready = useStore((s) => s.modelReady)
  return (
    <div className="stage" aria-hidden="true">
      <LoadLine />
      <div className="h-full w-full transition-opacity duration-1000" style={{ opacity: ready ? 1 : 0 }}>
        {has3D ? (
          <SceneErrorBoundary>
            <Suspense fallback={null}>
              <Scene model={{ url: modelUrl, scale: data.model.scale }} />
            </Suspense>
          </SceneErrorBoundary>
        ) : (
          <StaticScene reason="Your browser doesn't support WebGL, so the 3D view is off. Everything else still works." />
        )}
      </div>
      <div className="stage__scrim" />
    </div>
  )
}

/*
 * Shots for the built-in chapters (story chapters declare theirs in chapters.json).
 * Cover: low and wide, looking up past him at the Tower. Codex: the Tower over his shoulder
 * while the character file scrolls by, then the classic front framing for the shinsu lab.
 * The codex shots take the mood of the character file's Part 1 / Part 2 switch.
 */
const COVER_SHOT: Shot = {
  camera: { pos: [1.5, -0.45, 8.2], target: [0, 1.5, -6], fov: 36 },
  mood: 'viole',
  shinsu: { baang: 1, myun: 0.45, soo: 0.6 },
}
const codexShots = (mood: Mood): { file: Shot; lab: Shot } => ({
  file: { camera: { pos: [-2.4, 1.6, 9.5], target: [0, 3, -24], fov: 34 }, mood, fx: { ripples: true, particles: true } },
  lab: { camera: { pos: [0.3, 0.6, 7.4], target: [0, 0.45, 0], fov: 32 }, mood },
})

/* Debug overlay for the shot system: dev builds only, opt in with ?debug=shots */
const showShotDebug =
  import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === 'shots'

// "Twenty‑Fifth Baam" as words of letters for the title drop (a non-breaking hyphen keeps "Twenty‑Fifth" whole)
const TITLE_WORDS = ['Twenty‑Fifth', 'Baam']

function Cover() {
  return (
    <Chapter id="cover" kicker="Start" title="Cover" mood="viole" header={false}>
      <SceneWindow size="full" className="cover" shot={COVER_SHOT} shotId="cover" alt="The 3D stage: a figure in a long black coat holding an orb of shinsu, standing on water at night with the Tower rising behind.">
        <div className="cover__title">
          <p lang="ko" className="cover__ko font-kr font-black">{data.nativeName}</p>
          {/* The title letters itself in (CSS, skipped with reduced motion); the h1 keeps one accessible name */}
          <h1 id="cover-title" tabIndex={-1} className="cover__en display uppercase" aria-label="Twenty-Fifth Baam">
            {TITLE_WORDS.map((w, wi) => [
              wi > 0 ? ' ' : null,
              <span key={wi} className="cover__word" aria-hidden="true">
                {[...w].map((ch, ci) => (
                  <span key={ci} className="cover__letter" style={{ animationDelay: `${0.35 + (wi * 7 + ci) * 0.045}s` }}>
                    {ch}
                  </span>
                ))}
              </span>,
            ])}
          </h1>
          <p className="cover__scope">A fan-made scroll through Tower of God. {data.scope}.</p>
        </div>
        <p className="cover__cue" aria-hidden="true">Scroll to read ↓</p>
      </SceneWindow>
      <nav className="cell cover-toc" aria-labelledby="cover-toc-title">
        <h2 id="cover-toc-title" className="cover-toc__title display uppercase">Episodes</h2>
        <ol className="cover-toc__list">
          {toc
            .filter((t) => t.id !== 'cover')
            .map((t) => (
              <li key={t.id}>
                <a
                  href={`#${t.id}`}
                  className="cover-toc__item"
                  onClick={(e) => {
                    e.preventDefault()
                    goToChapter(t.id, prefersReducedMotion)
                  }}
                >
                  <span className="cover-toc__kicker">{t.kicker}</span>
                  <span>{t.title}</span>
                </a>
              </li>
            ))}
        </ol>
        <p className="cover-toc__note">Every line of dialogue here is an original paraphrase, and the story stops at the end of Season 2.</p>
      </nav>
    </Chapter>
  )
}

function Codex() {
  const { credit } = data
  const era = useStore((s) => s.era)
  const mood = moodFor('codex', era)
  const shots = useMemo(() => codexShots(mood), [mood])
  return (
    <Chapter id="codex" kicker="Bonus" title="Codex: character file" mood={mood} shot={shots.file}>
      <div className="cell cell--codex">
        <StatsPanel />
      </div>
      <Gutter size="normal" />
      <SceneWindow
        alt="Shinsu lab: the 3D figure with the orb of shinsu in his hand, which the controls below reshape."
        className="lab"
        shot={shots.lab}
        shotId="codex:lab"
        interactive={has3D}
        hint="Drag to turn, click to release. Focus the panel for keys: arrows turn, + / − zoom, Space releases."
      >
        {has3D ? (
          <div className="lab__controls">
            <ShinsuControls />
          </div>
        ) : (
          <p className="lab__note">The shinsu lab needs WebGL, which this browser doesn't have.</p>
        )}
      </SceneWindow>
      <footer className="cell credits">
        <p>
          3D model:{' '}
          <a href={credit.source} target="_blank" rel="noreferrer">
            {credit.title}
          </a>{' '}
          by{' '}
          <a href={credit.authorUrl} target="_blank" rel="noreferrer">
            {credit.author}
          </a>
          , licensed{' '}
          <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
            {credit.license}
          </a>
          , compressed for the web.
        </p>
        <p className="mt-1">A non-commercial fan page. Tower of God belongs to SIU and Webtoon.</p>
        <p className="mt-1">Lettering fonts: Shantell Sans, Bangers and Black Han Sans, all under the SIL Open Font License.</p>
      </footer>
    </Chapter>
  )
}

export default function App() {
  const era = useStore((s) => s.era)
  const chapter = useStore((s) => s.chapter)
  const mood = moodFor(chapter, era)

  // The page theme hangs off two attributes (see index.css): data-era for the character
  // file's Part 1 / Part 2 switch, data-mood for the chapter currently being read
  useEffect(() => {
    document.documentElement.dataset.era = era
  }, [era])
  useEffect(() => {
    document.documentElement.dataset.mood = mood
    setState({ mood })
  }, [mood])

  return (
    <div className="themed reader">
      <a href="#codex-title" className="skip-link" onClick={skipTo('codex-title')}>
        Skip to the codex
      </a>
      <Stage />
      <Hud />
      {showShotDebug && <ShotDebug />}
      <Strip>
        <Cover />
        <StoryChapters />
        <Codex />
      </Strip>
    </div>
  )
}

/* In-page links move focus as well as scroll, so keyboard users continue from the target */
function skipTo(id: string) {
  return (e: React.MouseEvent) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'start' })
  }
}
