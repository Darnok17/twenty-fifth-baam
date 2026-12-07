import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setPieceLive } from '../../../lib/shots'
import { getState } from '../../../lib/store'
import { TOWER_FLOORS, TOWER_ORIGIN } from '../../tower'
import { useMood } from '../../mood'
import { animTime, type SetPieceProps } from './common'
import { floorRings } from './floorRings'

/*
 * Glowing rings marking floors on the procedural Tower, for the codex's Tower map;
 * floorRings.ts says which floors are marked and which shot lights which one. The lit ring
 * follows the shot nearer the middle of the viewport, so it moves up as the map scrolls: it
 * is brighter, pulses and (high tier) carries a soft halo.
 *
 * Mood: rings take the palette's bright line color. Low tier: thinner, coarser rings and no
 * halo. Reduced motion: no pulse.
 */
export default function FloorRings({ quality }: SetPieceProps) {
  const group = useRef<THREE.Group>(null)
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const haloMat = useRef<THREE.MeshBasicMaterial>(null)
  const halo = useRef<THREE.Group>(null)
  const marks = floorRings.marks.filter((i) => i >= 0 && i < TOWER_FLOORS.length)
  const segs = quality === 'high' ? 128 : 64
  const tube = quality === 'high' ? 0.05 : 0.035
  const ringY = (i: number) => TOWER_FLOORS[i].y + TOWER_FLOORS[i].h + 0.15

  const line = useRef(new THREE.Color())
  useMood((p) => {
    line.current.copy(p.towerLineBright)
  })

  useFrame(({ clock }) => {
    const g = group.current
    const presence = setPieceLive['floor-rings']
    if (!g) return
    g.visible = presence > 0.01
    if (!g.visible) return
    // The lit ring belongs to whichever blended shot is nearer (none outside the map)
    const st = getState()
    const near = st.shotMix < 0.5 ? st.shotFrom : st.shotTo
    const active = floorRings.byShot[near] ?? -1
    const t = animTime(clock.elapsedTime, 0)
    const pulse = 0.5 + 0.5 * Math.sin(t * 2)
    const ln = line.current
    marks.forEach((ring, k) => {
      const m = mats.current[k]
      if (!m) return
      const lit = ring === active
      m.color.copy(ln).multiplyScalar(lit ? 2.6 + pulse * 0.8 : 1.6)
      m.opacity = presence * (lit ? 1 : 0.8)
    })
    const h = halo.current
    if (h) {
      h.visible = active >= 0 && marks.includes(active)
      if (h.visible) {
        const f = TOWER_FLOORS[active]
        h.position.y = ringY(active)
        h.scale.setScalar((f.r * 1.3) * (1.04 + pulse * 0.05))
      }
    }
    if (haloMat.current) {
      haloMat.current.color.copy(ln).multiplyScalar(0.9)
      haloMat.current.opacity = presence * (0.25 + pulse * 0.25)
    }
  })

  return (
    <group ref={group} position={TOWER_ORIGIN} visible={false}>
      {marks.map((i, k) => {
        const f = TOWER_FLOORS[i]
        return (
          <group key={i} position={[0, ringY(i), 0]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <torusGeometry args={[f.r * 1.3, tube, 6, segs]} />
              <meshBasicMaterial
                ref={(m) => {
                  mats.current[k] = m
                }}
                toneMapped={false}
                transparent
                fog={false}
              />
            </mesh>
          </group>
        )
      })}
      {/* Halo for the lit ring: a unit torus, moved and scaled onto it every frame */}
      {quality === 'high' && (
        <group ref={halo} rotation={[Math.PI / 2, 0, 0]} visible={false}>
          <mesh>
            <torusGeometry args={[1, 0.05, 8, segs]} />
            <meshBasicMaterial ref={haloMat} toneMapped={false} transparent fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      )}
    </group>
  )
}
