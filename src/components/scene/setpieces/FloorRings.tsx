import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setPieceLive } from '../../../lib/shots'
import { TOWER_FLOORS, TOWER_ORIGIN } from '../../tower'
import { useMood } from '../../mood'
import { animTime, collect, type SetPieceProps } from './common'
import { floorRings } from './floorRings'

/*
 * Glowing rings marking floors on the procedural Tower, for the codex's Tower map (M5);
 * floorRings.ts says which floors are marked and which one is current. The current floor's
 * ring is brighter, pulses and (high tier) has a soft halo.
 *
 * Mood: rings take the palette's bright line color. Low tier: thinner, coarser rings and no
 * halo. Reduced motion: no pulse.
 */
export default function FloorRings({ quality }: SetPieceProps) {
  const group = useRef<THREE.Group>(null)
  const ringMats = useRef(new Set<THREE.MeshBasicMaterial>())
  const activeMat = useRef<THREE.MeshBasicMaterial>(null)
  const haloMat = useRef<THREE.MeshBasicMaterial>(null)
  const halo = useRef<THREE.Mesh>(null)
  const marks = floorRings.marks.filter((i) => i >= 0 && i < TOWER_FLOORS.length)
  const segs = quality === 'high' ? 128 : 64
  const tube = quality === 'high' ? 0.05 : 0.035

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
    const t = animTime(clock.elapsedTime, 0)
    const pulse = 0.5 + 0.5 * Math.sin(t * 2)
    const ln = line.current
    for (const m of ringMats.current) {
      m.color.copy(ln).multiplyScalar(1.6)
      m.opacity = presence * 0.8
    }
    if (activeMat.current) {
      activeMat.current.color.copy(ln).multiplyScalar(2.6 + pulse * 0.8)
      activeMat.current.opacity = presence
    }
    if (haloMat.current) {
      haloMat.current.color.copy(ln).multiplyScalar(0.9)
      haloMat.current.opacity = presence * (0.25 + pulse * 0.25)
    }
    halo.current?.scale.setScalar(1.04 + pulse * 0.05)
  })

  return (
    <group ref={group} position={TOWER_ORIGIN} visible={false}>
      {marks.map((i) => {
        const f = TOWER_FLOORS[i]
        const active = i === floorRings.active
        return (
          <group key={i} position={[0, f.y + f.h + 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <torusGeometry args={[f.r * 1.3, tube, 6, segs]} />
              {active ? (
                <meshBasicMaterial ref={activeMat} toneMapped={false} transparent fog={false} />
              ) : (
                <meshBasicMaterial ref={collect(ringMats)} toneMapped={false} transparent fog={false} />
              )}
            </mesh>
            {active && quality === 'high' && (
              <mesh ref={halo}>
                <torusGeometry args={[f.r * 1.3, 0.16, 8, segs]} />
                <meshBasicMaterial ref={haloMat} toneMapped={false} transparent fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
              </mesh>
            )}
          </group>
        )
      })}
    </group>
  )
}
