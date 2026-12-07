import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { invalidateShots } from '../../lib/shots'
import { setShowSpoilers, useStore } from '../../lib/store'

/*
 * Optional spoiler veil (plan Q6) over a run of panels marked `spoiler` in chapters.json.
 *
 * While veiled, the panels keep their place in the strip (so scroll length, shots and the
 * chapter's pacing don't jump when it lifts) but are covered by an opaque card, and they are
 * `inert`: hidden from screen readers and out of the Tab order. The card holds one real
 * button, so tap, click, Enter and Space all reveal. After revealing, focus moves to the
 * revealed panels so screen-reader users continue reading from there.
 * The HUD's "Show spoilers" switch lifts every veil at once and is remembered.
 */
export default function SpoilerVeil({ children, label }: { children: ReactNode; label: string }) {
  const global = useStore((s) => s.showSpoilers)
  const [revealed, setRevealed] = useState(false)
  const shown = global || revealed
  const content = useRef<HTMLDivElement>(null)
  const moveFocus = useRef(false)
  const titleId = useId()

  useEffect(() => {
    if (shown && moveFocus.current) {
      moveFocus.current = false
      content.current?.focus({ preventScroll: true })
    }
    // Layout under the card is unchanged, but measure shots again to be safe
    invalidateShots()
  }, [shown])

  return (
    <div className="veil" data-shown={shown || undefined}>
      {!shown && (
        <div className="veil__card" role="group" aria-labelledby={titleId}>
          <div className="veil__sticky">
            <p id={titleId} className="veil__title">
              Spoiler: {label}
            </p>
            <p className="veil__text">These panels show the big turn at the end of Part 1. Read them now, or scroll past.</p>
            <div className="veil__actions">
              <button
                type="button"
                className="veil__btn"
                onClick={() => {
                  moveFocus.current = true
                  setRevealed(true)
                }}
              >
                Show these panels
              </button>
              <button type="button" className="veil__btn veil__btn--quiet" onClick={() => setShowSpoilers(true)}>
                Always show spoilers
              </button>
            </div>
          </div>
        </div>
      )}
      <div
        ref={content}
        className="veil__content"
        tabIndex={-1}
        aria-label={shown ? `Spoiler: ${label}` : undefined}
        role={shown ? 'region' : undefined}
        // inert hides the panels from assistive tech and the Tab order until revealed
        inert={!shown}
      >
        {children}
      </div>
    </div>
  )
}
