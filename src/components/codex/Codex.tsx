import { lazy, Suspense, useEffect, useMemo, type ReactNode } from 'react'
import { baam as data } from '../../content'
import { useStore } from '../../lib/store'
import { CODEX_PAGES, moodFor, toc } from '../../lib/toc'
import Chapter from '../strip/Chapter'
import Gutter from '../strip/Gutter'
import { codexShots } from './shots'

/*
 * The codex: five "bonus pages" after the story, each its own chapter with an episode-style
 * header and a shot. The chapter shells (headings, shots, the episode list targets) are part
 * of the main bundle, so the skip link and the episode list work at once; each page's body is
 * a lazy chunk, fetched shortly after the first render so it's there long before the reader
 * scrolls down to it.
 *
 *   codex            Character file (the dossier, Part 1 / Part 2 switch)
 *   codex-ties       Relationships (SVG constellation, with a plain list for screen readers)
 *   codex-lab        Shinsu lab (sticky interactive window, explainers, Thorn and Green April)
 *   codex-positions  Position Test (a quiz made for this page)
 *   codex-tower      The Tower (scroll climbs the procedural Tower, floor rings)
 */
const load = {
  file: () => import('./CharacterFile'),
  ties: () => import('./Relationships'),
  lab: () => import('./ShinsuLab'),
  positions: () => import('./PositionTest'),
  tower: () => import('./TowerMap'),
}
const CharacterFile = lazy(load.file)
const Relationships = lazy(load.ties)
const ShinsuLab = lazy(load.lab)
const PositionTest = lazy(load.positions)
const TowerMap = lazy(load.tower)

/** Placeholder while a page's chunk loads; keeps some height so the layout doesn't jump much. */
function Loading({ height = 480 }: { height?: number }) {
  return (
    <div className="cell codex-loading" style={{ minHeight: height }}>
      <p>Loading this page…</p>
    </div>
  )
}

function Page({ id, shot, children, fallback }: { id: string; shot: Parameters<typeof Chapter>[0]['shot']; children: ReactNode; fallback?: number }) {
  const era = useStore((s) => s.era)
  const entry = toc.find((t) => t.id === id)!
  return (
    <Chapter id={id} kicker={entry.kicker} title={entry.title} mood={moodFor(id, era)} shot={shot} part="codex">
      <Suspense fallback={<Loading height={fallback} />}>{children}</Suspense>
    </Chapter>
  )
}

export default function Codex({ has3D }: { has3D: boolean }) {
  const { credit } = data
  const era = useStore((s) => s.era)
  const mood = moodFor('codex', era)
  const shots = useMemo(() => codexShots(mood), [mood])

  // Fetch every page's chunk once the browser is idle after the first render
  useEffect(() => {
    const run = () => Object.values(load).forEach((f) => f().catch(() => {}))
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 2500 })
    else setTimeout(run, 1200)
  }, [])

  const [file, ties, lab, positions, tower] = CODEX_PAGES.map((p) => p.id)
  return (
    <>
      <Page id={file} shot={shots.file} fallback={1800}>
        <div className="cell cell--codex">
          <CharacterFile />
        </div>
      </Page>
      <Gutter size="normal" />
      <Page id={ties} shot={shots.ties} fallback={900}>
        <Relationships />
      </Page>
      <Gutter size="normal" />
      <Page id={lab} shot={shots.labIntro} fallback={1400}>
        <ShinsuLab has3D={has3D} shots={shots} />
      </Page>
      <Gutter size="normal" />
      <Page id={positions} shot={shots.positions} fallback={900}>
        <PositionTest shot={shots.positions} />
      </Page>
      <Gutter size="normal" />
      <Page id={tower} shot={shots.tower} fallback={1600}>
        <TowerMap mood={mood} />
      </Page>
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
    </>
  )
}
