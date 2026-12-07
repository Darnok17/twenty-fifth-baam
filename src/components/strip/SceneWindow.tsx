import { useEffect, useId, useRef, type ReactNode } from 'react'
import type { Shot } from '../../content/types'
import { trackWindow } from '../../lib/scroll'
import { registerShot } from '../../lib/shots'
import { useLabInput } from './labInput'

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

  return (
    <div
      ref={ref}
      className={`scene-window ${className}`}
      data-size={size}
      data-interactive={interactive || undefined}
      {...(interactive
        ? { tabIndex: 0, role: 'group', 'aria-label': alt, 'aria-describedby': hint ? hintId : undefined }
        : {})}
    >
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
