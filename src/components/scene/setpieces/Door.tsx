import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { doorHold, getState, prefersReducedMotion } from '../../../lib/store'
import { setPieceLive } from '../../../lib/shots'
import { useMood } from '../../mood'
import { animTime, softGlow, useDispose, collect, type SetPieceProps } from './common'

/*
 * A door of light standing on the shinsu sea, behind him (prologue). Deliberately plain: a
 * tall frame of light bars, two dark leaves, and the light waiting behind them. It's an
 * abstract doorway, not the comic's door.
 *
 * It follows the prologue's hold-to-open panel: while the reader holds, the leaves strain
 * open a crack (doorHold); once opened (doorOpenAt) they swing toward the camera and light
 * pours out over the water. Reduced motion: no swing and no shimmer; the leaves are simply
 * open and the light fades up.
 * The frame takes the mood's bright line color (warm in the cave). Low tier: unlit leaves
 * and no point light.
 */
const W = 2.3
const H = 4.4
const OPEN_SECONDS = 1.8
const SWING = 1.3 // radians at fully open
const ease = (t: number) => 1 - Math.pow(1 - t, 3)
const BASIC = { toneMapped: false, transparent: true, fog: false } as const

export default function Door({ quality }: SetPieceProps) {
  const group = useRef<THREE.Group>(null)
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const core = useRef<THREE.MeshBasicMaterial>(null)
  const slit = useRef<THREE.MeshBasicMaterial>(null)
  const spill = useRef<THREE.MeshBasicMaterial>(null)
  const frames = useRef(new Set<THREE.MeshBasicMaterial>())
  const outers = useRef(new Set<THREE.MeshBasicMaterial>())
  const leaves = useRef(new Set<THREE.Material>())
  const seams = useRef(new Set<THREE.MeshBasicMaterial>())
  const glow = useMemo(() => softGlow('rgba(255,236,200,1)', 'rgba(255,200,120,0.35)'), [])
  useDispose(glow)

  const line = useRef(new THREE.Color())
  const warm = useRef(new THREE.Color())
  useMood((p) => {
    line.current.copy(p.towerLineBright)
    // warm white light behind the leaves, tinted by the mood's window light
    warm.current.setRGB(1.9, 1.65, 1.25).lerp(p.windowLight, 0.25)
  })

  useFrame(({ clock }) => {
    const g = group.current
    const presence = setPieceLive.door
    if (!g) return
    g.visible = presence > 0.01
    if (!g.visible) return

    const st = getState()
    const age = st.doorOpenAt ? (performance.now() - st.doorOpenAt) / 1000 : 0
    // Reduced motion: the leaves are simply open (no swing) and the light fades up, so the
    // brightness never jumps
    const swing = st.doorOpenAt
      ? prefersReducedMotion
        ? 1
        : ease(Math.min(1, age / OPEN_SECONDS))
      : doorHold.value * 0.16 // straining open a crack while the reader holds
    const open = st.doorOpenAt && prefersReducedMotion ? Math.min(1, age / 1.2) : swing
    const t = animTime(clock.elapsedTime, 0)
    const shimmer = prefersReducedMotion ? 0 : Math.sin(t * 1.3) * 0.08
    const ln = line.current
    const lt = warm.current

    if (left.current) left.current.rotation.y = -swing * SWING
    if (right.current) right.current.rotation.y = swing * SWING
    for (const m of frames.current) {
      m.color.copy(ln).multiplyScalar(1.7 + open * 1.4 + shimmer)
      m.opacity = presence
    }
    for (const m of outers.current) {
      m.color.copy(ln).multiplyScalar(0.9 + open * 0.6)
      m.opacity = presence * (0.35 + open * 0.35)
    }
    for (const m of leaves.current) m.opacity = presence
    for (const m of seams.current) {
      m.color.copy(ln).multiplyScalar(1.2 + shimmer)
      m.opacity = presence * (1 - open * 0.6)
    }
    if (core.current) {
      core.current.color.copy(lt)
      core.current.opacity = presence * (0.06 + open * 0.94)
    }
    if (slit.current) {
      slit.current.color.copy(lt)
      slit.current.opacity = presence * (1 - open) * (0.85 + shimmer)
    }
    if (spill.current) {
      spill.current.color.copy(lt).multiplyScalar(0.55)
      spill.current.opacity = presence * open * 0.9
    }
    if (light.current) light.current.intensity = presence * (0.4 + open * 7)
  })

  const bar = (pos: [number, number, number], size: [number, number, number], set: typeof frames) => (
    <mesh position={pos}>
      <boxGeometry args={size} />
      <meshBasicMaterial ref={collect(set)} {...BASIC} />
    </mesh>
  )

  const leaf = (side: 1 | -1) => (
    // Hinged at the frame edge; the leaf reaches toward the middle
    <>
      <mesh position={[(side * W) / 4, H / 2, 0]}>
        <boxGeometry args={[W / 2 - 0.04, H - 0.06, 0.05]} />
        {quality === 'high' ? (
          <meshStandardMaterial ref={collect(leaves)} color="#0d0b09" metalness={0.55} roughness={0.4} transparent />
        ) : (
          <meshBasicMaterial ref={collect(leaves)} color="#0a0907" transparent />
        )}
      </mesh>
      {/* a light seam along the leaf's inner edge */}
      <mesh position={[side * (W / 2 - 0.06), H / 2, 0.03]}>
        <planeGeometry args={[0.025, H - 0.3]} />
        <meshBasicMaterial ref={collect(seams)} toneMapped={false} transparent />
      </mesh>
    </>
  )

  return (
    <group ref={group} position={[0, -1.15, -5]} visible={false}>
      {/* the frame: two posts and a lintel of light, with a fainter frame around it */}
      {bar([-W / 2, H / 2, 0], [0.07, H, 0.07], frames)}
      {bar([W / 2, H / 2, 0], [0.07, H, 0.07], frames)}
      {bar([0, H, 0], [W + 0.07, 0.07, 0.07], frames)}
      {bar([0, H + 0.28, -0.05], [W + 0.8, 0.03, 0.03], outers)}
      {bar([-W / 2 - 0.4, (H + 0.28) / 2, -0.05], [0.03, H + 0.28, 0.03], outers)}
      {bar([W / 2 + 0.4, (H + 0.28) / 2, -0.05], [0.03, H + 0.28, 0.03], outers)}

      {/* the light behind the leaves, and the slit of it that shows while they're shut */}
      <mesh position={[0, H / 2, -0.06]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial ref={core} {...BASIC} depthWrite={false} />
      </mesh>
      <mesh position={[0, H / 2, 0.04]}>
        <planeGeometry args={[0.035, H - 0.1]} />
        <meshBasicMaterial ref={slit} {...BASIC} depthWrite={false} />
      </mesh>

      <group ref={left} position={[-W / 2, 0, 0]}>
        {leaf(1)}
      </group>
      <group ref={right} position={[W / 2, 0, 0]}>
        {leaf(-1)}
      </group>

      {/* light spilling across the water toward the camera */}
      <mesh position={[0, 0.02, 3.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W * 2.2, 8]} />
        <meshBasicMaterial ref={spill} map={glow} toneMapped={false} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {quality === 'high' && <pointLight ref={light} position={[0, H * 0.45, 0.6]} color="#ffd9a0" distance={14} decay={1.4} intensity={0} />}
    </group>
  )
}
