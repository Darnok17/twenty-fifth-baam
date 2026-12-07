import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { prefersReducedMotion, releaseWave, setDoorHold, setState } from '../../lib/store'

/*
 * "Press and hold to open the door" (prologue). A plain DOM panel driving the 3D door set
 * piece (scene/setpieces/Door.tsx): it writes the hold progress into `doorHold` every frame
 * and `doorOpenAt` into the store once open. The KRRM after it waits for that (Sfx `after`).
 *
 * How it opens:
 *   - mouse, pen or touch: hold the button for HOLD_MS; letting go early drains it back
 *   - keyboard: hold Space or Enter (key repeat is ignored; releasing the key lets go)
 *   - assistive tech that activates the button with a synthetic click (screen readers,
 *     switch access, voice control): one activation opens it, so no one gets stuck
 *   - reduced motion: the fill steps instead of glowing and the opened door doesn't pulse;
 *     the hold itself stays, since it's the reader's own action, not an animation
 * Nothing below the panel waits for it: the strip reads on whether the door is open or not.
 */
const HOLD_MS = 1200
const DRAIN_MS = 500

export default function HoldDoor({ label }: { label: string }) {
  const [progress, setProgress] = useState(0)
  const [open, setOpen] = useState(false)
  const holding = useRef(false)
  const value = useRef(0)
  const raf = useRef(0)
  const last = useRef(0)
  const keyDown = useRef(false)
  const hintId = useId()

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  function finish() {
    holding.current = false
    cancelAnimationFrame(raf.current)
    value.current = 1
    setDoorHold(1)
    setProgress(1)
    setOpen(true)
    setState({ doorOpenAt: performance.now() })
    releaseWave()
  }

  function tick(now: number) {
    const dt = now - last.current
    last.current = now
    const v = holding.current ? value.current + dt / HOLD_MS : value.current - dt / DRAIN_MS
    value.current = Math.min(1, Math.max(0, v))
    setDoorHold(value.current)
    // Reduced motion: show the fill in quarter steps rather than a continuous sweep
    setProgress(prefersReducedMotion ? Math.floor(value.current * 4) / 4 : value.current)
    if (value.current >= 1) return finish()
    if (holding.current || value.current > 0) raf.current = requestAnimationFrame(tick)
  }

  function start() {
    if (open || holding.current) return
    holding.current = true
    cancelAnimationFrame(raf.current)
    last.current = performance.now()
    raf.current = requestAnimationFrame(tick)
  }

  function stop() {
    if (!holding.current) return
    holding.current = false
    cancelAnimationFrame(raf.current)
    last.current = performance.now()
    raf.current = requestAnimationFrame(tick)
  }

  return (
    <div className="cell hold-door" data-open={open || undefined}>
      <button
        type="button"
        className="hold-door__btn"
        aria-describedby={hintId}
        aria-disabled={open || undefined}
        style={{ '--hold': progress } as CSSProperties}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start()
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        // Long-press on touch would otherwise open the context menu or select text
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return
          e.preventDefault() // no synthetic click, no page scroll on Space
          if (e.repeat || keyDown.current) return
          keyDown.current = true
          start()
        }}
        onKeyUp={(e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return
          e.preventDefault()
          keyDown.current = false
          stop()
        }}
        onBlur={() => {
          keyDown.current = false
          stop()
        }}
        // A click with no pointer press behind it (detail 0) comes from assistive tech
        onClick={(e) => {
          if (e.detail === 0 && !keyDown.current && !open) finish()
        }}
      >
        <span className="hold-door__frame" aria-hidden="true">
          <span className="hold-door__light" />
        </span>
        {/* Both labels share one grid cell, so the button keeps the width of the longer one when
            the label switches; the hidden one is visibility: hidden, so it isn't read either */}
        <span className="hold-door__label">
          <span data-shown={!open || undefined}>{label}</span>
          <span data-shown={open || undefined}>The door is open</span>
        </span>
        <span className="hold-door__meter" aria-hidden="true">
          <span className="hold-door__fill" />
        </span>
      </button>
      <p id={hintId} className="hold-door__hint">
        {open ? 'Keep scrolling.' : 'Hold the button, or hold Space or Enter while it has focus.'}
      </p>
      <p className="sr-only" role="status">
        {open ? 'The door swings open.' : ''}
      </p>
    </div>
  )
}
