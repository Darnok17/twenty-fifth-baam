import { setShowSpoilers, useStore } from '../../lib/store'

/* HUD switch: "Show spoilers" lifts every spoiler veil in the strip (remembered per browser). */
export default function SpoilerToggle() {
  const on = useStore((s) => s.showSpoilers)
  return (
    <button
      type="button"
      className="hud-btn hud-toggle"
      aria-pressed={on}
      aria-label="Show spoilers"
      onClick={() => setShowSpoilers(!on)}
    >
      <span className="hud-toggle__dot" aria-hidden="true" />
      <span className="hud-toggle__long">Show spoilers</span>
      <span className="hud-toggle__short">Spoilers</span>
    </button>
  )
}
