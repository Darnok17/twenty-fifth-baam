import { useEffect, useRef, type ReactNode } from 'react'
import { chapters } from '../../content'
import { trackStrip } from '../../lib/scroll'
import { toc } from '../../lib/toc'
import Chapter from './Chapter'
import Panel from './Panel'

/*
 * The webtoon column: ~720px on desktop, full-bleed on phones, scrolling over the fixed
 * 3D stage. Built-in chapters (cover, codex) are passed in as children around the story
 * chapters from src/content/chapters.json.
 */
export function StoryChapters() {
  return (
    <>
      {chapters.map((c) => {
        const entry = toc.find((t) => t.id === c.id)!
        let bubbles = 0
        return (
          <Chapter key={c.id} id={c.id} kicker={entry.kicker} title={c.title} mood={c.mood} shot={c.shot}>
            {c.panels.map((p, i) => (
              <Panel key={i} id={`${c.id}:${i}`} panel={p} side={p.kind === 'bubble' && bubbles++ % 2 === 1 ? 'right' : 'left'} />
            ))}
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
