import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { getState } from '../lib/store'
import { fxLive } from '../lib/shots'
import { useMood } from './mood'

/* A soft radial glow texture (fades on every edge, so planes never show hard borders) */
function useSoftGlow(inner: string, mid: string) {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grad.addColorStop(0, inner)
    grad.addColorStop(0.45, mid)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [inner, mid])
}

/* The Tower's materials. There is only one Tower, so they live at module level, which also
 * lets the day/night blend update them in place. */
const bodyMat = new THREE.MeshStandardMaterial({ color: '#0c1628', metalness: 0.7, roughness: 0.5, fog: false })
const ledgeMat = new THREE.MeshStandardMaterial({ color: '#101d33', metalness: 0.8, roughness: 0.35, fog: false })
const lineMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, transparent: true })
const lineBrightMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, transparent: true })

/* ---------- The Tower: a tiered spire rising out of the haze, far behind Baam ----------
 * Built from stacked cylinders. Each floor is a body + a wider ledge with a glowing edge.
 * fog={false} on the materials so the distance fog doesn't erase it. */
export function TowerBackdrop() {
  const floors = useMemo(() => {
    const out: { y: number; r: number; h: number; bright: boolean }[] = []
    let y = 0
    for (let i = 0; i < 34; i++) {
      const r = 2.3 * Math.pow(0.955, i) + 0.35
      const h = 2.1 + (i % 3 === 0 ? 0.9 : 0)
      out.push({ y, r, h, bright: i % 4 === 1 })
      y += h
    }
    return out
  }, [])

  const backGlow = useSoftGlow('rgba(80,160,230,0.32)', 'rgba(40,90,160,0.12)')
  const baseHaze = useSoftGlow('rgba(110,180,235,0.35)', 'rgba(60,120,190,0.12)')

  const glowMat = useRef<THREE.MeshBasicMaterial>(null)
  const hazeMat = useRef<THREE.MeshBasicMaterial>(null)

  // The mood paints it: by day a pale blue-grey Tower in atmospheric haze, like the bright
  // Part 1 covers; at night a dark silhouette with lit windows (see mood.ts).
  useMood((p) => {
    bodyMat.color.copy(p.towerBody)
    ledgeMat.color.copy(p.towerLedge)
    bodyMat.metalness = ledgeMat.metalness = p.towerMetal
    lineMat.color.copy(p.towerLine)
    lineBrightMat.color.copy(p.towerLineBright)
    lineMat.opacity = lineBrightMat.opacity = p.towerLineOpacity
    if (glowMat.current) glowMat.current.opacity = p.towerGlow
    if (hazeMat.current) hazeMat.current.opacity = p.towerHaze
  })

  return (
    <group position={[0, -5, -50]}>
      {/* Backlight so the silhouette separates from the sky */}
      <mesh position={[0, 16, -6]}>
        <planeGeometry args={[30, 70]} />
        <meshBasicMaterial ref={glowMat} map={backGlow} transparent depthWrite={false} fog={false} toneMapped={false} />
      </mesh>

      {floors.map((f, i) => (
        <group key={i} position={[0, f.y, 0]}>
          <mesh material={bodyMat} position={[0, f.h / 2, 0]}>
            <cylinderGeometry args={[f.r * 0.92, f.r, f.h, 48, 1]} />
          </mesh>
          <mesh material={ledgeMat} position={[0, f.h, 0]}>
            <cylinderGeometry args={[f.r * 1.14, f.r * 1.08, 0.28, 48, 1]} />
          </mesh>
          {/* Glowing floor line */}
          <mesh position={[0, f.h + 0.15, 0]} rotation={[Math.PI / 2, 0, 0]} material={f.bright ? lineBrightMat : lineMat}>
            <torusGeometry args={[f.r * 1.14, 0.018, 6, 96]} />
          </mesh>
        </group>
      ))}

      <TowerWindows floors={floors} />

      {/* Haze hiding the base, like the Tower rising out of a sea */}
      <mesh position={[0, 4.2, 8]}>
        <planeGeometry args={[80, 12]} />
        <meshBasicMaterial ref={hazeMat} map={baseHaze} transparent depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ---------- Scattered lit windows: what makes the Tower feel inhabited and huge ---------- */
function TowerWindows({ floors }: { floors: { y: number; r: number; h: number }[] }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const count = 260
  const matrices = useMemo(() => {
    const rand = mulberry32(7)
    const m = new THREE.Object3D()
    const out: THREE.Matrix4[] = []
    for (let i = 0; i < count; i++) {
      const f = floors[Math.floor(rand() * floors.length)]
      const a = (rand() - 0.5) * Math.PI * 0.9 // only the side facing us
      const y = f.y + 0.4 + rand() * (f.h - 0.8)
      const r = f.r * 0.97
      m.position.set(Math.sin(a) * r, y, Math.cos(a) * r + 0.02)
      m.rotation.set(0, a, 0)
      const s = 0.05 + rand() * 0.06
      m.scale.set(s, s * 1.6, 1)
      m.updateMatrix()
      out.push(m.matrix.clone())
    }
    return out
  }, [floors])
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useMood((p) => {
    if (mat.current) {
      mat.current.opacity = p.windowsOn * p.windowsOn // lights come on only as night falls
      mat.current.color.copy(p.windowLight)
    }
    if (mesh.current) mesh.current.visible = p.windowsOn > 0.02
  })
  useLayoutEffect(() => {
    matrices.forEach((mx, i) => mesh.current?.setMatrixAt(i, mx))
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true
  }, [matrices])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial ref={mat} color={[1.35, 0.95, 0.6]} toneMapped={false} fog={false} transparent />
    </instancedMesh>
  )
}

/* ---------- Shinsu water: a dark, blurred mirror ---------- */
export function ShinsuWater({ resolution = 512 }: { resolution?: number }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useMood((p) => {
    if (mat.current) mat.current.color.copy(p.water)
  })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.152, 0]}>
      <planeGeometry args={[240, 240]} />
      <MeshReflectorMaterial
        ref={mat as never}
        resolution={resolution}
        mirror={0.55}
        mixBlur={1}
        mixStrength={2.2}
        blur={[400, 120]}
        depthScale={1.1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color="#07131f"
        metalness={0.6}
        roughness={0.85}
      />
    </mesh>
  )
}

/* ---------- Ripples spreading from his feet (he's a Wave Controller) ---------- */
export function ShinsuRipples({ count = 4, period = 4.5 }) {
  const rings = useRef<THREE.Mesh[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const level = fxLive.ripples // the shot can turn ripples down
    rings.current.forEach((m, i) => {
      if (!m) return
      m.visible = level > 0.01
      const p = ((t / period + i / count) % 1 + 1) % 1 // 0 → 1
      const s = 0.4 + p * 5.5
      m.scale.set(s, s, s)
      ;(m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (1 - p) * 0.22 * level
    })
  })
  return (
    <group position={[0, -1.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(m) => { if (m) rings.current[i] = m }}>
          <ringGeometry args={[0.985, 1, 128]} />
          <meshBasicMaterial color={[0.55, 0.95, 1.3]} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/* ---------- Shinsu drifting upward like bubbles in water ---------- */
/* Small seeded random generator: same "random" layout every render (pure, unlike Math.random) */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeSeeds(count: number) {
  const rand = mulberry32(25)
  return Array.from({ length: count }, () => ({
    a: rand() * Math.PI * 2,
    r: 0.8 + rand() * 4.2,
    y: rand() * 6,
    speed: 0.12 + rand() * 0.35,
    size: 0.004 + rand() * 0.011,
    wobble: rand() * Math.PI * 2,
  }))
}

export function RisingShinsu({ count = 110 }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(() => makeSeeds(count), [count])
  const heights = useRef<Float32Array | null>(null) // current height of each particle
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }, dt) => {
    if (!mesh.current) return
    const t = clock.elapsedTime
    const at = getState().waveAt
    const age = at ? (performance.now() - at) / 1000 : 99
    const surge = age < 1.6 ? 1 + (1 - age / 1.6) * 7 : 1 // particles rush upward after a wave
    if (!heights.current || heights.current.length !== count) {
      heights.current = Float32Array.from(seeds, (s) => s.y)
    }
    const ys = heights.current
    seeds.forEach((s, i) => {
      ys[i] += s.speed * dt * surge
      if (ys[i] > 6) ys[i] = 0
      const y = ys[i]
      dummy.position.set(
        Math.cos(s.a) * s.r + Math.sin(t * 0.8 + s.wobble) * 0.08,
        -1.1 + y,
        Math.sin(s.a) * s.r - 1,
      )
      // fade in at the bottom, out at the top, by scaling
      const fade = Math.min(1, y / 0.6) * Math.min(1, (6 - y) / 1.5) * fxLive.particles
      dummy.scale.setScalar(s.size * fade)
      dummy.updateMatrix()
      mesh.current!.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial color={[0.45, 0.95, 1.5]} toneMapped={false} transparent opacity={0.7} />
    </instancedMesh>
  )
}

/* ---------- Shockwave across the water when a shinsu wave is released ---------- */
export function Shockwave() {
  const rings = useRef<THREE.Mesh[]>([])
  useFrame(() => {
    const at = getState().waveAt
    const age = at ? (performance.now() - at) / 1000 : 99
    rings.current.forEach((m, i) => {
      if (!m) return
      const a = age - i * 0.18 // second ring trails the first
      const visible = a >= 0 && a < 1.6
      m.visible = visible
      if (!visible) return
      const p = a / 1.6
      const s = 0.3 + (1 - Math.pow(1 - p, 3)) * 10
      m.scale.set(s, s, s)
      ;(m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8
    })
  })
  return (
    <group position={[0, -1.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {[0].map((i) => (
        <mesh key={i} visible={false} ref={(m) => { if (m) rings.current[i] = m }}>
          <ringGeometry args={[0.9, 1, 160]} />
          <meshBasicMaterial
            color={[1.0, 2.0, 2.8]}
            transparent
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}
