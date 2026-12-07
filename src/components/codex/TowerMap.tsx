import { useEffect, useRef } from 'react'
import floorsRaw from '../../content/floors.json'
import type { Floor, FloorsFile, Mood } from '../../content/types'
import { registerShot } from '../../lib/shots'
import { floorRings } from '../scene/setpieces/floorRings'
import SceneWindow from '../strip/SceneWindow'
import { episodeBadge } from './badge'
import { towerStopShot } from './shots'

/*
 * The Tower (codex, bonus page 5): a vertical floor map over a tall window onto the stage.
 * Each stop is a shot key, so scrolling down climbs the camera up the procedural Tower from
 * one stop to the next, and the FloorRings set piece rings every stop's floor and lights the
 * one being read.
 *
 * Only floors that are certain within Seasons 1–2 carry a number (the Second Floor); the
 * rest stay generic ("The way in", "Higher floors", "The top"). Data: src/content/floors.json;
 * `ring` is the procedural Tower floor the stop sits on, not a story floor number.
 */
const floors = (floorsRaw as unknown as FloorsFile).floors

// Tell the set piece which rings to draw, and which shot lights which ring
floorRings.marks = floors.map((f) => f.ring)
floorRings.byShot = Object.fromEntries(floors.map((f) => [`tower:${f.id}`, f.ring]))

function Stop({ floor, index, mood }: { floor: Floor; index: number; mood: Mood }) {
  const ref = useRef<HTMLLIElement>(null)
  useEffect(
    () => (ref.current ? registerShot(`tower:${floor.id}`, ref.current, towerStopShot(floor.ring, mood, index), { anchor: 'center' }) : undefined),
    [floor, index, mood],
  )
  return (
    <li ref={ref} className="tower-stop" data-side={index % 2 === 0 ? 'right' : 'left'}>
      <span className="tower-stop__node" aria-hidden="true" />
      <div className="tower-stop__card">
        <p className="tower-stop__floor">{floor.floor !== null ? `Floor ${floor.floor}` : 'No floor number'}</p>
        <h3 className="tower-stop__name display">{floor.name}</h3>
        <p className="tower-stop__line">{floor.line}</p>
        <p className="tower-stop__badges">
          <span className="badge">Season {floor.season}</span>
          <span className="badge" data-unverified={!floor.verified || undefined}>
            {episodeBadge(floor)}
          </span>
        </p>
      </div>
    </li>
  )
}

export default function TowerMap({ mood }: { mood: Mood }) {
  return (
    <>
      <div className="cell">
        <p className="codex-intro">
          Scroll down to climb. The camera rises up the Tower and a ring marks each stop on Baam’s way within Seasons 1 and 2. Only floors that are
          certain carry a number; the rest stay unlabelled until they’re checked.
        </p>
      </div>
      <SceneWindow
        className="tower-map"
        alt="The Tower seen from beside it, the camera climbing from its foot toward the top as the map scrolls, with glowing rings around the marked floors."
      >
        <ol className="tower-map__stops" aria-label="Stops on the climb, bottom to top">
          {floors.map((f, i) => (
            <Stop key={f.id} floor={f} index={i} mood={mood} />
          ))}
        </ol>
      </SceneWindow>
    </>
  )
}
