import { lazy, Suspense, useEffect } from 'react'
import StatsPanel from './components/StatsPanel'
import { baam as data } from './content'
import glbUrl from './assets/baam.glb?url'
import { fetchModel } from './lib/model'
import { setState, useStore } from './lib/store'
import { moodFor } from './lib/toc'
import { webglAvailable } from './lib/webgl'
import { SceneErrorBoundary, StaticScene } from './components/SceneFallback'
import ShinsuControls from './components/ShinsuControls'
import Strip, { StoryChapters } from './components/strip/Strip'
import Chapter from './components/strip/Chapter'
import SceneWindow from './components/strip/SceneWindow'
import Gutter from './components/strip/Gutter'
import Hud from './components/hud/Hud'

// The 3D scene (three.js etc.) is the heaviest code on the page, so it loads as a separate
// chunk. The text renders immediately while it downloads.
const Scene = lazy(() => import('./components/Scene'))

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

function Cover() {
  return (
    <Chapter id="cover" kicker="Start" title="Cover" mood="viole" header={false}>
      <SceneWindow size="full" className="cover" alt="The 3D stage: a figure in a long black coat holding an orb of shinsu, standing on water at night with the Tower rising behind.">
        <div className="cover__title">
          <p lang="ko" className="cover__ko font-kr font-black">{data.nativeName}</p>
          <h1 id="cover-title" tabIndex={-1} className="cover__en display uppercase">
            Twenty{'‑'}Fifth Baam
          </h1>
          <p className="cover__scope">A fan-made scroll through Tower of God. {data.scope}.</p>
        </div>
        <p className="cover__cue" aria-hidden="true">Scroll to read ↓</p>
      </SceneWindow>
    </Chapter>
  )
}

function Codex() {
  const { credit } = data
  const era = useStore((s) => s.era)
  return (
    <Chapter id="codex" kicker="Bonus" title="Codex: character file" mood={moodFor('codex', era)}>
      <div className="cell cell--codex">
        <StatsPanel />
      </div>
      <Gutter size="normal" />
      <SceneWindow alt="Shinsu lab: the 3D figure with the orb of shinsu in his hand, which the controls below reshape." className="lab">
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
