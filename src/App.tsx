import { lazy, Suspense, useEffect } from 'react'
import StatsPanel from './components/StatsPanel'
import { baam as data } from './content'
import glbUrl from './assets/baam.glb?url'
import { fetchModel } from './lib/model'
import { setState, useStore } from './lib/store'
import { webglAvailable } from './lib/webgl'
import { SceneErrorBoundary, StaticScene } from './components/SceneFallback'
import ShinsuControls from './components/ShinsuControls'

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

export default function App() {
  const { credit } = data
  const ready = useStore((s) => s.modelReady)
  const era = useStore((s) => s.era)

  // The whole page theme hangs off one attribute (see index.css)
  useEffect(() => {
    document.documentElement.dataset.era = era
  }, [era])

  return (
    <main className="themed min-h-full bg-ink">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Scene */}
        <section className="relative h-[78vh] min-h-[520px] bg-scene lg:sticky lg:top-0 lg:h-screen">
          <LoadLine />
          <div
            className="h-full w-full transition-opacity duration-1000"
            style={{ opacity: ready ? 1 : 0 }}
            role="img"
            aria-label="3D model of Twenty-Fifth Baam holding an orb of shinsu, standing on water with the Tower rising behind him."
          >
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

          <p className="absolute top-5 left-6 text-[13px] text-muted sm:left-8">
            <span lang="ko" className="font-kr font-black text-paper">신의 탑</span>
            <span className="ml-2">Tower of God</span>
          </p>

          {/* Darken the bottom edge so the caption stays readable over the water */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/80 to-transparent" />

          {has3D && (
            <div className="absolute inset-x-4 bottom-4 flex flex-col items-start gap-2 sm:inset-x-8 sm:bottom-6">
              <ShinsuControls />
              <p className="pl-1 text-[12px] text-muted">Drag to look around. Click the scene to release.</p>
            </div>
          )}
        </section>

        {/* Sheet */}
        <section className="border-rule px-6 py-10 sm:px-10 sm:py-14 lg:border-l lg:px-14 xl:px-20">
          <div className="mx-auto max-w-[620px]">
            <StatsPanel />

            <footer className="mt-16 border-t border-rule pt-5 text-[12px] leading-relaxed text-faint">
              <p>
                3D model:{' '}
                <a className="text-muted underline decoration-rule underline-offset-2 hover:text-paper" href={credit.source} target="_blank" rel="noreferrer">
                  {credit.title}
                </a>{' '}
                by{' '}
                <a className="text-muted underline decoration-rule underline-offset-2 hover:text-paper" href={credit.authorUrl} target="_blank" rel="noreferrer">
                  {credit.author}
                </a>
                , licensed{' '}
                <a className="text-muted underline decoration-rule underline-offset-2 hover:text-paper" href={credit.licenseUrl} target="_blank" rel="noreferrer">
                  {credit.license}
                </a>
                , compressed for the web.
              </p>
              <p className="mt-1">A non-commercial fan page. Tower of God belongs to SIU and Webtoon.</p>
            </footer>
          </div>
        </section>
      </div>
    </main>
  )
}
