import { useState } from 'react'
import EpisodeList from './EpisodeList'
import ProgressLine, { ProgressBar } from './ProgressLine'
import SpoilerToggle from './SpoilerToggle'

/*
 * Reader HUD, fixed at the top: progress line, current chapter, and the episode list.
 * "Show spoilers" lifts the spoiler veils. The audio toggle joins it in M6.
 */
export default function Hud() {
  const [open, setOpen] = useState(false)
  return (
    <header className="hud">
      <ProgressBar />
      <div className="hud__bar">
        <p className="hud__brand">
          <span lang="ko" className="font-kr font-black">신의 탑</span>
          <span className="sr-only">Tower of God fan page</span>
        </p>
        <ProgressLine />
        <SpoilerToggle />
        <button type="button" className="hud-btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          Episodes
        </button>
      </div>
      <EpisodeList open={open} onClose={() => setOpen(false)} />
    </header>
  )
}
