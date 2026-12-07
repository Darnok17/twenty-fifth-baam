import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setPieceLive } from '../../../lib/shots'
import { useMood } from '../../mood'
import { animTime, seeded, useDispose, type SetPieceProps } from './common'

/*
 * Light Bearer imagery for the Position Test (tests chapter): floating cubes of light in a
 * loose ring around him, like lighthouses marking a field. Each is a framed glass shell with
 * a bright core and a faint beam of light under it; they bob and turn slowly. Abstract
 * cubes only, not any particular in-story device.
 *
 * Mood: the shells take the palette's bright line color and glow more at night.
 * Low tier: 6 cubes instead of 10, and no beams. Reduced motion: a still arrangement.
 */

/** A square outline with a faint fill: on a box's faces (UVs 0..1 per face) it draws clean edges. */
function frameTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(255,255,255,0.14)'
  g.fillRect(0, 0, 64, 64)
  g.strokeStyle = 'rgba(255,255,255,1)'
  g.lineWidth = 6
  g.strokeRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const CYAN = new THREE.Color(0.25, 0.85, 1.25)

export default function Lighthouses({ quality }: SetPieceProps) {
  const count = quality === 'high' ? 10 : 6
  const group = useRef<THREE.Group>(null)
  const shells = useRef<THREE.InstancedMesh>(null)
  const cores = useRef<THREE.InstancedMesh>(null)
  const beams = useRef<THREE.InstancedMesh>(null)
  const shellMat = useRef<THREE.MeshBasicMaterial>(null)
  const coreMat = useRef<THREE.MeshBasicMaterial>(null)
  const beamMat = useRef<THREE.MeshBasicMaterial>(null)
  const frame = useMemo(() => frameTexture(), [])
  useDispose(frame)

  const seeds = useMemo(() => {
    const rand = seeded(11)
    return Array.from({ length: count }, (_, i) => ({
      // a loose ring, opened up on the far side so most cubes sit in front of the camera
      a: -0.9 + (i / (count - 1)) * Math.PI * 1.6 + (rand() - 0.5) * 0.3,
      r: 1.4 + rand() * 1.0,
      y: 0.1 + rand() * 1.9,
      size: 0.16 + rand() * 0.12,
      spin: (rand() - 0.5) * 0.8,
      phase: rand() * Math.PI * 2,
    }))
  }, [count])

  const line = useRef(new THREE.Color())
  const night = useRef(0)
  useMood((p) => {
    // cyan shinsu light; by day it leans fully cyan so the cubes stand out against pale skies
    line.current.copy(p.towerLineBright).lerp(CYAN, 0.45 + (1 - p.night) * 0.5)
    night.current = p.night
  })

  const dummy = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    // the beams hang under the cubes; they barely move, so they're placed once
    const b = beams.current
    if (!b) return
    seeds.forEach((s, i) => {
      dummy.position.set(Math.cos(s.a) * s.r, (s.y - 1.15) / 2 - 0.6, Math.sin(s.a) * s.r)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(0.035, s.y + 0.6, 0.035)
      dummy.updateMatrix()
      b.setMatrixAt(i, dummy.matrix)
    })
    b.instanceMatrix.needsUpdate = true
  }, [seeds, dummy, quality])

  useFrame(({ clock }) => {
    const g = group.current
    const presence = setPieceLive.lighthouses
    if (!g) return
    g.visible = presence > 0.01
    if (!g.visible) return
    const t = animTime(clock.elapsedTime, 2)
    const shell = shells.current
    const core = cores.current
    const grow = 0.6 + presence * 0.4
    seeds.forEach((s, i) => {
      const bob = Math.sin(t * 0.7 + s.phase) * 0.08
      const rise = (1 - presence) * -0.6 // they rise out of the water as the shot arrives
      dummy.position.set(Math.cos(s.a) * s.r, s.y + bob + rise, Math.sin(s.a) * s.r)
      dummy.rotation.set(0.4 + s.phase * 0.1, t * s.spin + s.phase, 0.3)
      dummy.scale.setScalar(s.size * grow)
      dummy.updateMatrix()
      shell?.setMatrixAt(i, dummy.matrix)
      dummy.scale.setScalar(s.size * 0.42 * grow)
      dummy.updateMatrix()
      core?.setMatrixAt(i, dummy.matrix)
    })
    if (shell) shell.instanceMatrix.needsUpdate = true
    if (core) core.instanceMatrix.needsUpdate = true

    const n = night.current
    const ln = line.current
    if (shellMat.current) {
      shellMat.current.color.copy(ln).multiplyScalar(1.5 + n * 0.9)
      shellMat.current.opacity = presence * (0.75 + n * 0.25)
    }
    if (coreMat.current) {
      coreMat.current.color.setRGB(1.6, 2.2, 2.4).lerp(ln, 0.3)
      coreMat.current.opacity = presence
    }
    if (beamMat.current) {
      beamMat.current.color.copy(ln).multiplyScalar(0.8)
      beamMat.current.opacity = presence * (0.08 + n * 0.12)
    }
  })

  return (
    <group ref={group} visible={false}>
      <instancedMesh ref={shells} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        {/* glowing edges and a faint face: the frame texture does both */}
        <meshBasicMaterial ref={shellMat} map={frame} toneMapped={false} transparent depthWrite={false} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={cores} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial ref={coreMat} toneMapped={false} transparent />
      </instancedMesh>
      {quality === 'high' && (
        <instancedMesh ref={beams} args={[undefined, undefined, count]} frustumCulled={false}>
          <cylinderGeometry args={[1, 0.2, 1, 8, 1, true]} />
          <meshBasicMaterial ref={beamMat} toneMapped={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </instancedMesh>
      )}
    </group>
  )
}
