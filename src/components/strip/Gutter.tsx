import type { GutterPanel } from '../../content/types'

/*
 * Empty space between panels. Its height is the pacing: `tight` for an action stack,
 * `normal` for a beat, `long` for a pause or time passing. `tone` overrides the mood's
 * gutter color with plain black or white.
 */
export default function Gutter({ size, tone }: Pick<GutterPanel, 'size' | 'tone'>) {
  return <div aria-hidden="true" className="gutter" data-size={size} data-tone={tone} />
}
