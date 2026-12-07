import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setPieceLive } from '../../../lib/shots'
import { useMood } from '../../mood'
import { animTime, seeded, smoothstep, type SetPieceProps } from './common'

/*
 * Thorn as an abstract swarm (Part 2 money panel): dark, glassy crimson-black splinters whirl
 * around him, then snap into one line in front of him, hold, and scatter again. Thin
 * elongated octahedra only; no attempt at the weapon's in-story look.
 *
 * Mood: the glow follows the palette's night level. Low tier: 40 shards instead of 96 and a
 * flat unlit material. Reduced motion: frozen mid-formation.
 */
const CYCLE = 7 // seconds: swarm → line → hold → scatter
const up = new THREE.Vector3(0, 1, 0)

export default function ThornShards({ quality }: SetPieceProps) {
  const count = quality === 'high' ? 96 : 40
  const mesh = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(() => {
    const rand = seeded(33)
    return Array.from({ length: count }, (_, i) => ({
      r: 0.75 + rand() * 1.1,
      speed: (0.6 + rand() * 0.9) * (rand() < 0.5 ? -1 : 1),
      phase: rand() * Math.PI * 2,
      tilt: (rand() - 0.5) * 1.2,
      y: 0.15 + rand() * 1.6,
      len: 0.12 + rand() * 0.16,
      line: i / (count - 1), // slot along the line
      lag: rand() * 0.08, // shards don't all snap at once
    }))
  }, [count])

  const mat = useRef<THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>(null)
  const night = useRef(1)
  useMood((p) => {
    night.current = p.night
  })

  const s = useMemo(
    () => ({ dummy: new THREE.Object3D(), swarm: new THREE.Vector3(), line: new THREE.Vector3(), dir: new THREE.Vector3(), lineDir: new THREE.Vector3(), tmp: new THREE.Vector3() }),
    [],
  )

  useFrame(({ clock }) => {
    const m = mesh.current
    const presence = setPieceLive['thorn-shards']
    if (!m) return
    m.visible = presence > 0.01
    if (!m.visible) return
    const t = animTime(clock.elapsedTime, CYCLE * 0.62)
    const phase = (t % CYCLE) / CYCLE
    // the line: a gentle arc in front of him, a little above his hand
    s.lineDir.set(1, 0.18, 0.35).normalize()
    seeds.forEach((d, i) => {
      const form = smoothstep(0.42 + d.lag, 0.56 + d.lag, phase) * (1 - smoothstep(0.86, 0.97, phase))
      // swarm: tilted orbits around him
      const a = d.phase + t * d.speed
      s.swarm.set(Math.cos(a) * d.r, d.y + Math.sin(a * 1.3) * 0.25 + d.tilt * Math.sin(a) * 0.4, Math.sin(a) * d.r)
      s.dir.set(-Math.sin(a) * d.speed, d.tilt * Math.cos(a) * 0.4, Math.cos(a) * d.speed).normalize()
      // line slot
      const u = (d.line - 0.5) * 3.0
      s.line.set(0.1 + u, 1.05 + u * 0.18 - u * u * 0.04, 0.55 + u * 0.35)
      s.dummy.position.lerpVectors(s.swarm, s.line, form)
      // gather in from further out as the shot arrives
      s.dummy.position.multiplyScalar(1 + (1 - presence) * 0.8)
      s.tmp.lerpVectors(s.dir, s.lineDir, form).normalize()
      s.dummy.up.copy(up)
      s.dummy.lookAt(s.tmp.add(s.dummy.position))
      s.dummy.scale.set(0.022, 0.022, d.len * (1 + form * 0.6)).multiplyScalar(presence)
      s.dummy.updateMatrix()
      m.setMatrixAt(i, s.dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    const mt = mat.current
    if (mt) {
      if (mt instanceof THREE.MeshStandardMaterial) mt.emissiveIntensity = 0.18 + night.current * 0.22
      mt.opacity = Math.min(1, presence * 1.4)
    }
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} visible={false}>
      <octahedronGeometry args={[1, 0]} />
      {quality === 'high' ? (
        <meshStandardMaterial ref={mat} color="#0b0204" metalness={0.85} roughness={0.22} emissive="#8a0014" emissiveIntensity={0.3} transparent />
      ) : (
        <meshBasicMaterial ref={mat} color="#5a0610" transparent />
      )}
    </instancedMesh>
  )
}
