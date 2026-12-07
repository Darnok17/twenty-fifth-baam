/*
 * A halftone screen: ink dots that thicken toward the panel's edges, like a printed tone on
 * an impact panel. CSS only (see .fx-halftone in index.css); `--impact` fades it on windows,
 * and SFX panels show a light, fixed screen behind the lettering.
 */
export default function Halftone({ variant = 'window' }: { variant?: 'window' | 'sfx' }) {
  return <div className="fx-halftone" data-variant={variant} aria-hidden="true" />
}
