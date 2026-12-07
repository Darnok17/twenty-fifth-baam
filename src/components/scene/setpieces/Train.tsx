import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setPieceLive } from '../../../lib/shots'
import { useMood } from '../../mood'
import { animTime, seeded, softGlow, useDispose, type SetPieceProps } from './common'

/*
 * A generic night train crossing the far water: a row of dark boxy carriages on a faint line
 * of light, with lit windows and a headlamp. A plain silhouette, not any in-story train.
 * No chapter names it yet; it mounts only when a shot does (dev: ?setpiece=train).
 *
 * Mood: windows take the palette's window light and brighten with its night level.
 * Low tier: 4 carriages instead of 7. Reduced motion: it stands still on the horizon.
 */
const CAR = { w: 3.2, h: 0.62, d: 0.55, gap: 0.22 }
const PER_CAR = 8 // windows per carriage
const SPEED = 2.2 // units per second
const SPAN = 90 // it loops across this stretch of horizon

export default function Train({ quality }: SetPieceProps) {
  const cars = quality === 'high' ? 7 : 4
  const group = useRef<THREE.Group>(null)
  const train = useRef<THREE.Group>(null)
  const bodies = useRef<THREE.InstancedMesh>(null)
  const windows = useRef<THREE.InstancedMesh>(null)
  const bodyMat = useRef<THREE.MeshBasicMaterial>(null)
  const windowMat = useRef<THREE.MeshBasicMaterial>(null)
  const railMat = useRef<THREE.MeshBasicMaterial>(null)
  const lampMat = useRef<THREE.MeshBasicMaterial>(null)
  const lamp = useMemo(() => softGlow('rgba(255,240,210,1)', 'rgba(255,180,90,0.3)'), [])
  useDispose(lamp)

  const light = useRef(new THREE.Color())
  const line = useRef(new THREE.Color())
  const on = useRef(1)
  useMood((p) => {
    light.current.copy(p.windowLight)
    line.current.copy(p.towerLineBright)
    on.current = Math.max(0.35, p.windowsOn)
  })

  const length = cars * (CAR.w + CAR.gap)
  useLayoutEffect(() => {
    const d = new THREE.Object3D()
    const rand = seeded(5)
    for (let c = 0; c < cars; c++) {
      const x = -c * (CAR.w + CAR.gap)
      d.position.set(x, CAR.h / 2, 0)
      d.scale.set(CAR.w, CAR.h, CAR.d)
      d.updateMatrix()
      bodies.current?.setMatrixAt(c, d.matrix)
      for (let k = 0; k < PER_CAR; k++) {
        const lit = rand() > 0.18 // a few windows stay dark
        d.position.set(x - CAR.w / 2 + (k + 0.5) * (CAR.w / PER_CAR), CAR.h * 0.6, CAR.d / 2 + 0.005)
        d.scale.set(lit ? CAR.w / PER_CAR - 0.12 : 0, CAR.h * 0.32, 1)
        d.updateMatrix()
        windows.current?.setMatrixAt(c * PER_CAR + k, d.matrix)
      }
    }
    if (bodies.current) bodies.current.instanceMatrix.needsUpdate = true
    if (windows.current) windows.current.instanceMatrix.needsUpdate = true
  }, [cars])

  useFrame(({ clock }) => {
    const g = group.current
    const presence = setPieceLive.train
    if (!g) return
    g.visible = presence > 0.01
    if (!g.visible) return
    const t = animTime(clock.elapsedTime, SPAN / 2 / SPEED) // the still pose has it mid-horizon
    if (train.current) train.current.position.x = ((t * SPEED) % SPAN) - SPAN / 2 + length / 2
    if (bodyMat.current) bodyMat.current.opacity = presence
    if (windowMat.current) {
      windowMat.current.color.copy(light.current).multiplyScalar(1.2 * on.current)
      windowMat.current.opacity = presence
    }
    if (railMat.current) {
      railMat.current.color.copy(line.current).multiplyScalar(0.7)
      railMat.current.opacity = presence * 0.5
    }
    if (lampMat.current) lampMat.current.opacity = presence * on.current
  })

  return (
    <group ref={group} position={[0, -1.05, -26]} rotation={[0, 0.12, 0]} visible={false}>
      <group ref={train}>
        <instancedMesh ref={bodies} args={[undefined, undefined, cars]} frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial ref={bodyMat} color="#050403" transparent />
        </instancedMesh>
        <instancedMesh ref={windows} args={[undefined, undefined, cars * PER_CAR]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={windowMat} toneMapped={false} transparent />
        </instancedMesh>
        <mesh position={[CAR.w / 2 + 0.3, CAR.h * 0.45, CAR.d / 2 + 0.05]}>
          <planeGeometry args={[1.6, 1.6]} />
          <meshBasicMaterial ref={lampMat} map={lamp} toneMapped={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
      {/* the line it runs on */}
      <mesh position={[0, 0.01, 0]}>
        <boxGeometry args={[SPAN + 20, 0.025, 0.025]} />
        <meshBasicMaterial ref={railMat} toneMapped={false} transparent />
      </mesh>
    </group>
  )
}
