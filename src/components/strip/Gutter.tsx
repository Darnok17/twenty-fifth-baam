import { lazy, Suspense } from 'react'
import type { GutterPanel } from '../../content/types'

// The page tear is used once (end of Part 1), so it loads as its own small chunk
const PageTear = lazy(() => import('./fx/PageTear'))

/*
 * Empty space between panels. Its height is the pacing: `tight` for an action stack,
 * `normal` for a beat, `long` for a pause or time passing. `tone` overrides the mood's
 * gutter color with plain black or white. `transition="tear"` makes it the page tear: the
 * chapter's paper rips open onto black as it scrolls by (see fx/PageTear.tsx).
 */
export default function Gutter({ size, tone, transition }: Pick<GutterPanel, 'size' | 'tone' | 'transition'>) {
  if (transition === 'tear')
    return (
      <div aria-hidden="true" className="gutter gutter--tear" data-size={size}>
        <Suspense fallback={null}>
          <PageTear />
        </Suspense>
      </div>
    )
  return <div aria-hidden="true" className="gutter" data-size={size} data-tone={tone} />
}
