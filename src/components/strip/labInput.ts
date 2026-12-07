import { useEffect, type RefObject } from 'react'
import { nudgeLab } from '../../lib/shots'
import { releaseWave, setState } from '../../lib/store'

/*
 * Input for an interactive scene window (the shinsu lab). The 3D stage itself never takes
 * pointer input, so the page always scrolls; inside this window only:
 *   drag sideways / up-down   turn the camera around him (ShotDirector applies it)
 *   click or tap              release a shinsu wave (a drag doesn't)
 *   pointer over / focus in   his head follows the pointer
 * and, with the window itself focused:
 *   ← → ↑ ↓                   turn the camera
 *   + / −                     zoom in / out
 *   Space / Enter             release a wave
 * Touch keeps vertical scrolling (touch-action: pan-y); a horizontal swipe turns the camera.
 * The wheel is left alone so it keeps scrolling the page. Clicks on the controls inside the
 * window (the sliders, the Release button) are ignored here.
 */
const STEP = 0.12

export function useLabInput(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let down: { x: number; y: number; lastX: number; lastY: number; id: number; moved: boolean } | null = null
    const onControls = (e: Event) => !!(e.target as Element).closest('input, button, a, select, textarea, label, .lab__controls')

    const pointerDown = (e: PointerEvent) => {
      if (onControls(e) || e.button !== 0) return
      down = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, id: e.pointerId, moved: false }
      if (e.pointerType === 'mouse') el.setPointerCapture(e.pointerId)
    }
    const pointerMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return
      const dx = e.clientX - down.lastX
      const dy = e.clientY - down.lastY
      down.lastX = e.clientX
      down.lastY = e.clientY
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 6) down.moved = true
      nudgeLab(-dx * 0.006, e.pointerType === 'mouse' ? dy * 0.004 : 0)
    }
    const pointerUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return
      if (!down.moved) releaseWave()
      down = null
    }
    const pointerCancel = () => {
      down = null
    }
    const keyDown = (e: KeyboardEvent) => {
      if (e.target !== el || e.altKey || e.ctrlKey || e.metaKey) return
      let handled = true
      switch (e.key) {
        case 'ArrowLeft': nudgeLab(STEP, 0); break
        case 'ArrowRight': nudgeLab(-STEP, 0); break
        case 'ArrowUp': nudgeLab(0, STEP); break
        case 'ArrowDown': nudgeLab(0, -STEP); break
        case '+': case '=': nudgeLab(0, 0, 0.88); break
        case '-': case '_': nudgeLab(0, 0, 1 / 0.88); break
        case ' ': case 'Enter': releaseWave(); break
        default: handled = false
      }
      if (handled) e.preventDefault() // arrows and Space would otherwise scroll the page
    }
    const engage = () => setState({ labEngaged: true })
    const disengage = () => {
      if (!el.matches(':hover') && !el.contains(document.activeElement)) setState({ labEngaged: false })
    }
    const focusOut = (e: FocusEvent) => {
      if (!el.contains(e.relatedTarget as Node | null) && !el.matches(':hover')) setState({ labEngaged: false })
    }

    el.addEventListener('pointerdown', pointerDown)
    el.addEventListener('pointermove', pointerMove)
    el.addEventListener('pointerup', pointerUp)
    el.addEventListener('pointercancel', pointerCancel)
    el.addEventListener('keydown', keyDown)
    el.addEventListener('pointerenter', engage)
    el.addEventListener('pointerleave', disengage)
    el.addEventListener('focusin', engage)
    el.addEventListener('focusout', focusOut)
    return () => {
      el.removeEventListener('pointerdown', pointerDown)
      el.removeEventListener('pointermove', pointerMove)
      el.removeEventListener('pointerup', pointerUp)
      el.removeEventListener('pointercancel', pointerCancel)
      el.removeEventListener('keydown', keyDown)
      el.removeEventListener('pointerenter', engage)
      el.removeEventListener('pointerleave', disengage)
      el.removeEventListener('focusin', engage)
      el.removeEventListener('focusout', focusOut)
      setState({ labEngaged: false })
    }
  }, [ref, enabled])
}
