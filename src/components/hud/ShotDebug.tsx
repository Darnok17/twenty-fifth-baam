import { useEffect, useState } from 'react'
import { frameStats, getShotKey } from '../../lib/shots'
import { getState } from '../../lib/store'

/*
 * Dev-only overlay for the shot system (open the page with ?debug=shots). Shows the chapter,
 * the two shots being blended and the mix, and the canvas frame rate. It polls a few times a
 * second instead of subscribing, so it adds no renders while scrolling.
 */
export default function ShotDebug() {
  const read = () => ({ s: getState(), fps: frameStats.fps, stale: performance.now() - frameStats.at > 1200 })
  const [snap, setSnap] = useState(read)
  useEffect(() => {
    const id = window.setInterval(() => setSnap(read()), 250)
    return () => window.clearInterval(id)
  }, [])
  const { s, fps } = snap
  const paused = s.windowsVisible === 0 || snap.stale
  const moodOf = (id: string) => getShotKey(id)?.shot.mood ?? '?'
  return (
    <div className="shot-debug" aria-hidden="true" data-testid="shot-debug">
      <div>chapter <b>{s.chapter}</b> {(s.chapterProgress * 100).toFixed(0)}%</div>
      <div>
        shot <b>{s.shotFrom}</b> ({moodOf(s.shotFrom)}) → <b>{s.shotTo}</b> ({moodOf(s.shotTo)})
      </div>
      <div>mix <b>{s.shotMix.toFixed(2)}</b> · windows {s.windowsVisible}</div>
      <div>fps <b data-testid="shot-debug-fps">{paused ? 'paused' : fps.toFixed(0)}</b></div>
    </div>
  )
}
