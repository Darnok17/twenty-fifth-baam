import { useEffect, useRef, type ReactNode } from 'react'
import type { Mood, Shot } from '../../content/types'
import { trackChapter } from '../../lib/scroll'
import { registerShot } from '../../lib/shots'

/*
 * A chapter of the strip with an episode-style header: a small kicker ("Ch. 01", never a
 * claimed episode number) and the arc title. The section carries its own data-mood, so its
 * panels keep their palette even while the next chapter is already on screen.
 * An optional `shot` is what the 3D stage shows as the chapter opens (see src/lib/shots.ts).
 * The heading is focusable (tabIndex -1) so the episode list and skip link can land on it.
 */
export default function Chapter({
  id,
  kicker,
  title,
  mood,
  header = true,
  shot,
  part,
  children,
}: {
  id: string
  kicker: string
  title: string
  mood: Mood
  /** false for chapters that draw their own title (the cover) */
  header?: boolean
  shot?: Shot
  /** story part (prologue, p1, last-test, gap, p2); lets the CSS pace each part differently */
  part?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => (ref.current ? trackChapter(ref.current, id) : undefined), [id])
  useEffect(() => (ref.current && shot ? registerShot(id, ref.current, shot, { anchor: 'top' }) : undefined), [id, shot])
  return (
    <section ref={ref} id={id} data-mood={mood} data-part={part} className="chapter" aria-labelledby={`${id}-title`}>
      {header && (
        <header className="chapter__head">
          <p className="chapter__kicker">{kicker}</p>
          <h2 id={`${id}-title`} tabIndex={-1} className="chapter__title display">
            {title}
          </h2>
        </header>
      )}
      {children}
    </section>
  )
}
