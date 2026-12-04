import { useEffect, useRef, type ReactNode } from 'react'
import type { Mood } from '../../content/types'
import { trackChapter } from '../../lib/scroll'

/*
 * A chapter of the strip with an episode-style header: a small kicker ("Ch. 01", never a
 * claimed episode number) and the arc title. The section carries its own data-mood, so its
 * panels keep their palette even while the next chapter is already on screen.
 * The heading is focusable (tabIndex -1) so the episode list and skip link can land on it.
 */
export default function Chapter({
  id,
  kicker,
  title,
  mood,
  header = true,
  children,
}: {
  id: string
  kicker: string
  title: string
  mood: Mood
  /** false for chapters that draw their own title (the cover) */
  header?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => (ref.current ? trackChapter(ref.current, id) : undefined), [id])
  return (
    <section ref={ref} id={id} data-mood={mood} className="chapter" aria-labelledby={`${id}-title`}>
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
