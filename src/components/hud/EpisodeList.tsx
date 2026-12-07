import { useEffect, useRef } from 'react'
import { goToChapter } from '../../lib/scroll'
import { prefersReducedMotion, useStore } from '../../lib/store'
import { tocGroups } from '../../lib/toc'

/*
 * The chapter list drawer. A native modal <dialog>: everything behind it is inert, so focus
 * stays inside (Tab cycles through the list and the close button), Esc closes it, and focus
 * returns to the button that opened it. Picking a chapter closes the drawer, scrolls there
 * and moves focus to that chapter's heading.
 */
export default function EpisodeList({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const current = useStore((s) => s.chapter)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="episodes-title"
      onClose={onClose}
      // Keep Tab inside the drawer (a modal dialog alone would let focus leave to the browser UI)
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>('a[href], button')]
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }}
      // A click on the backdrop (outside the panel) closes the drawer
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="drawer__panel">
        <div className="flex items-center justify-between gap-4">
          <h2 id="episodes-title" className="display text-[1.6rem] uppercase">
            Episodes
          </h2>
          <button type="button" className="hud-btn" onClick={onClose}>
            Close<span className="sr-only"> episode list</span>
          </button>
        </div>
        <nav aria-label="Chapters" className="mt-6">
          {tocGroups.map((g) => (
            <div key={g.group} className="drawer__group">
              {g.group && <h3 className="drawer__group-title">{g.group}</h3>}
              <ol className="flex flex-col">
                {g.entries.map((t) => (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      className="drawer__item"
                      aria-current={t.id === current ? 'location' : undefined}
                      onClick={(e) => {
                        e.preventDefault()
                        onClose()
                        // Wait for the dialog to close (it restores focus to its opener first)
                        requestAnimationFrame(() => goToChapter(t.id, prefersReducedMotion))
                      }}
                    >
                      <span className="drawer__kicker">{t.kicker}</span>
                      <span>{t.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </nav>
      </div>
    </dialog>
  )
}
