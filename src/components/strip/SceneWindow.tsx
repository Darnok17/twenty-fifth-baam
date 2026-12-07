import { useEffect, useRef, type ReactNode } from 'react'
import { trackWindow } from '../../lib/scroll'

/*
 * A transparent cut-out in the strip that shows the fixed 3D stage behind it. While any window
 * is on screen the canvas renders; with none visible it pauses (see Scene.tsx). The canvas
 * itself is hidden from screen readers, so each window carries its own description.
 * Pointer events pass through the empty window (the stage doesn't take input in the reader
 * yet); anything placed inside, like the shinsu controls, opts back in.
 */
export default function SceneWindow({
  alt,
  size = 'normal',
  className = '',
  children,
}: {
  alt: string
  size?: 'normal' | 'tall' | 'full'
  className?: string
  children?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => (ref.current ? trackWindow(ref.current) : undefined), [])
  return (
    <div ref={ref} className={`scene-window ${className}`} data-size={size}>
      <p className="sr-only">{alt}</p>
      {children}
    </div>
  )
}
