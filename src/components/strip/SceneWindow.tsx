import { useEffect, useId, useRef, type ReactNode } from 'react'
import type { Shot } from '../../content/types'
import { trackWindow } from '../../lib/scroll'
import { registerShot } from '../../lib/shots'
import { useLabInput } from './labInput'
import Halftone from './fx/Halftone'
import SpeedLines from './fx/SpeedLines'
import { useImpactLevel } from './fx/impact'

/*
 * A transparent cut-out in the strip that shows the fixed 3D stage behind it. While any window
 * is on screen the canvas renders; with none visible it pauses (see scene/Scene.tsx). The
 * canvas itself is hidden from screen readers, so each window carries its own description.
 *
 * `shot` (with a unique `shotId`) is what the stage shows while this window is centered;
 * ShotDirector blends to it as the window scrolls in.
 *
 * Pointer events pass through ordinary windows, so wheel and touch always scroll the page.
 * An `interactive` window (the shinsu lab) takes pointer and keyboard input instead: drag to
 * turn, click to release, arrows / + / − / Space when focused (see labInput.ts), and shows a
 * visible hint saying so. Anything placed inside a window, like the controls, opts back in.
 *
 * Impact windows (shots with `fx.speedlines`) get radial speed lines and a halftone screen
 * over the stage, fading in as the window reaches the middle of the viewport.
 */
export default function SceneWindow({
  alt,
  size = 'normal',
  className = '',
  shot,
  shotId,
  interactive = false,
  hint,
  children,
}: {
  alt: string
  size?: 'normal' | 'tall' | 'full'
  className?: string
  shot?: Shot
  shotId?: string
  interactive?: boolean
  /** visible usage hint for an interactive window */
  hint?: string
  children?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const hintId = useId()
  useEffect(() => (ref.current ? trackWindow(ref.current) : undefined), [])
  useEffect(
    () => (ref.current && shot && shotId ? registerShot(shotId, ref.current, shot, { anchor: 'center', interactive }) : undefined),
    [shot, shotId, interactive],
  )
  useLabInput(ref, interactive)
  const impact = !!shot?.fx?.speedlines
  useImpactLevel(ref, impact)

  return (
    <div
      ref={ref}
      className={`scene-window ${className}`}
      data-size={size}
      data-interactive={interactive || undefined}
      data-impact={impact || undefined}
      {...(interactive
        ? { tabIndex: 0, role: 'group', 'aria-label': alt, 'aria-describedby': hint ? hintId : undefined }
        : {})}
    >
      {impact && (
        <>
          <Halftone />
          <SpeedLines />
        </>
      )}
      {!interactive && <p className="sr-only">{alt}</p>}
      {interactive && hint && (
        <p id={hintId} className="scene-window__hint">
          {hint}
        </p>
      )}
      {children}
    </div>
  )
}
