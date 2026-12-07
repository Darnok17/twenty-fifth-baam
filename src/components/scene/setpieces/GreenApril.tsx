import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { setPieceLive } from '../../../lib/shots'
import { useMood } from '../../mood'
import { animTime, useDispose, type SetPieceProps } from './common'

/*
 * Green April as an abstract streak (Part 2 money panel): a thin emerald needle of light that
 * loops around him, trailing a fading ribbon. Just a stretched octahedron and a strip of
 * triangles; no attempt at the weapon's in-story design.
 *
 * The trail is not a history buffer: each ribbon point is the needle's path sampled a little
 * further in the past, so it's frame-rate independent and works as a still. Mood: the
 * emerald leans toward the palette's line color. Low tier: a shorter, coarser ribbon.
 * Reduced motion: a still pose with the trail drawn behind it.
 */
const TRAIL_SECONDS = 1.5

/** The needle's path around him (a slow, tilted Lissajous loop); `wide` narrows it on portrait screens. */
function path(t: number, out: THREE.Vector3, wide = 1) {
  return out.set(Math.sin(t * 0.9) * 1.35 * wide, 1.05 + Math.sin(t * 1.4) * 0.5, Math.cos(t * 0.9) * 1.0 + 0.1)
}

export default function GreenApril({ quality }: SetPieceProps) {
  const samples = quality === 'high' ? 64 : 28
  const needle = useRef<THREE.Mesh>(null)
  const group = useRef<THREE.Group>(null)

  const ribbon = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(samples * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(samples * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage))
    const index: number[] = []
    for (let i = 0; i < samples - 1; i++) {
      const a = i * 2
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    g.setIndex(index)
    return g
  }, [samples])
  useDispose(ribbon)

  const needleMat = useRef<THREE.MeshBasicMaterial>(null)

  const tint = useRef(new THREE.Color())
  useMood((p) => {
    tint.current.setRGB(0.25, 1.0, 0.55).lerp(p.towerLineBright, 0.15)
  })

  const v = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Vector3(), d: new THREE.Vector3(), side: new THREE.Vector3(), view: new THREE.Vector3() }), [])

  useFrame(({ clock, camera, size }) => {
    const presence = setPieceLive['green-april']
    if (!group.current) return
    group.current.visible = presence > 0.01
    if (!group.current.visible) return
    const t = animTime(clock.elapsedTime, 1.9)
    const color = tint.current
    const wide = size.width / size.height < 0.8 ? 0.6 : 1

    // needle: at the head of the path, pointing along it
    const n = needle.current
    if (n) {
      path(t, n.position, wide)
      path(t + 0.02, v.q, wide)
      n.lookAt(v.q)
      n.scale.set(0.028, 0.028, 0.42).multiplyScalar(0.4 + presence * 0.6)
    }
    if (needleMat.current) {
      needleMat.current.color.copy(color).multiplyScalar(2.2)
      needleMat.current.opacity = presence
    }

    // ribbon: two vertices per sample, spread across the path and facing the camera
    const pos = ribbon.getAttribute('position') as THREE.BufferAttribute
    const col = ribbon.getAttribute('color') as THREE.BufferAttribute
    for (let i = 0; i < samples; i++) {
      const k = i / (samples - 1) // 0 at the needle, 1 at the tail
      const ts = t - k * TRAIL_SECONDS
      path(ts, v.p, wide)
      path(ts - 0.02, v.q, wide)
      v.d.subVectors(v.p, v.q).normalize()
      v.view.subVectors(camera.position, v.p).normalize()
      v.side.crossVectors(v.d, v.view).normalize()
      // thin at the needle, widest a little behind it, then fading out (a ribbon, not an arrowhead)
      const w = 0.05 * Math.min(1, k * 8) * (1 - k) * (0.6 + 0.4 * Math.sin(ts * 3 + k * 6) ** 2) * presence
      pos.setXYZ(i * 2, v.p.x + v.side.x * w, v.p.y + v.side.y * w, v.p.z + v.side.z * w)
      pos.setXYZ(i * 2 + 1, v.p.x - v.side.x * w, v.p.y - v.side.y * w, v.p.z - v.side.z * w)
      const a = (1 - k) * presence
      const g = 1.3 * (1 - k * 0.5)
      col.setXYZW(i * 2, color.r * g, color.g * g, color.b * g, a)
      col.setXYZW(i * 2 + 1, color.r * g, color.g * g, color.b * g, a)
    }
    pos.needsUpdate = true
    col.needsUpdate = true
  })

  return (
    <group ref={group} visible={false}>
      <mesh ref={needle}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial ref={needleMat} toneMapped={false} transparent />
      </mesh>
      <mesh geometry={ribbon} frustumCulled={false}>
        <meshBasicMaterial vertexColors toneMapped={false} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  )
}
