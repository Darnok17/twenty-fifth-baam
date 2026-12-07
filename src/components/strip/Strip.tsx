import { useEffect, useRef, type ReactNode } from 'react'
import { chapters } from '../../content'
import type { Chapter as ChapterData, Panel as PanelData } from '../../content/types'
import { trackStrip } from '../../lib/scroll'
import { toc } from '../../lib/toc'
import Chapter from './Chapter'
import Panel from './Panel'
import SpoilerVeil from './SpoilerVeil'

/*
 * The webtoon column: ~720px on desktop, full-bleed on phones, scrolling over the fixed
 * 3D stage. Built-in chapters (cover, codex) are passed in as children around the story
 * chapters from src/content/chapters.json.
 */

/** A chapter's panels, with each run of consecutive `spoiler` panels wrapped in one veil. */
function ChapterPanels({ chapter }: { chapter: ChapterData }) {
  let bubbles = 0
  const render = (p: PanelData, i: number) => (
    <Panel key={i} id={`${chapter.id}:${i}`} panel={p} side={p.kind === 'bubble' && bubbles++ % 2 === 1 ? 'right' : 'left'} />
  )
  const out: ReactNode[] = []
  let run: ReactNode[] = []
  let runStart = 0
  chapter.panels.forEach((p, i) => {
    if (p.spoiler) {
      if (!run.length) runStart = i
      run.push(render(p, i))
      return
    }
    if (run.length) {
      out.push(<SpoilerVeil key={`veil-${runStart}`} label={chapter.title}>{run}</SpoilerVeil>)
      run = []
    }
    out.push(render(p, i))
  })
  if (run.length) out.push(<SpoilerVeil key={`veil-${runStart}`} label={chapter.title}>{run}</SpoilerVeil>)
  return <>{out}</>
}

export function StoryChapters() {
  return (
    <>
      {chapters.map((c) => {
        const entry = toc.find((t) => t.id === c.id)!
        return (
          <Chapter key={c.id} id={c.id} kicker={entry.kicker} title={c.title} mood={c.mood} shot={c.shot} part={c.part}>
            <ChapterPanels chapter={c} />
          </Chapter>
        )
      })}
    </>
  )
}

export default function Strip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => (ref.current ? trackStrip(ref.current) : undefined), [])
  return (
    <main ref={ref} id="strip" className="strip">
      {children}
    </main>
  )
}
