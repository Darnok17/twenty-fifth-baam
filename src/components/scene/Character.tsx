import { Component, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshDistortMaterial, useAnimations } from '@react-three/drei'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { suspend } from 'suspend-react'
import { fetchModel } from '../../lib/model'
import { flashStrength, getState, pointer, prefersReducedMotion, setState, waveStrength } from '../../lib/store'
import { shinsuLive } from '../../lib/shots'
import { createPowerPose } from '../pose'
import { useMood } from '../mood'

/*
 * The character: the rigged model with its procedural pose, the anime-style outline, the
 * shinsu orb in his raised hand, and the glow card behind him. Moved out of Scene.tsx for
 * the shot system; the logic is unchanged except that colors follow the mood palette, the
 * shinsu values come from the current shot (or the lab sliders), and the head only follows
 * the pointer while the reader is in the shinsu lab.
 */

/* ---------- Model loading ----------
 * The bytes come from fetchModel (src/lib/model.ts), which starts downloading as soon as
 * the page opens. Here we just hand them to GLTFLoader.parse.
 * Textures use an <img>-based loader because strict hosts block fetch() on blob: URLs. */
async function loadModel(url: string) {
  const buffer = await fetchModel(url)
  const loader = new GLTFLoader()
  loader.register((parser) => {
    ;(parser as unknown as { textureLoader: THREE.TextureLoader }).textureLoader =
      new THREE.TextureLoader(parser.options.manager)
    return { name: 'img_texture_loader' } as never
  })
  return loader.parseAsync(buffer, '')
}

export type ModelConfig = { url: string; scale: number }

/* ---------- If the model fails to load, show the placeholder instead of crashing ---------- */
export class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.error('Model failed to load:', err)
    setState({ modelReady: true })
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/* ---------- Anime-style outline ("inverted hull") ----------
 * For each skinned mesh, add a copy that shares its skeleton (so it follows every pose),
 * pushed slightly outward along its normals and drawn inside-out. Only the rim peeks out
 * behind the original, giving a thin glowing silhouette that separates the black coat
 * from the dark scene. */
const OUTLINE = 0.01 // in the model's own (quantized) units, where he's about 2 units tall

/* This model ships without normals (it's unlit), so build smooth ones for the outline.
 * Vertices that share a position (UV seams) get the same averaged normal, otherwise the
 * pushed-out hull would split open along every seam. */
function smoothNormals(source: THREE.BufferGeometry) {
  const g = source.clone()
  g.computeVertexNormals()
  const pos = g.getAttribute('position')
  const nor = g.getAttribute('normal')
  const key = (i: number) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`
  const sums = new Map<string, THREE.Vector3>()
  for (let i = 0; i < pos.count; i++) {
    const k = key(i)
    const v = sums.get(k) ?? new THREE.Vector3()
    v.x += nor.getX(i); v.y += nor.getY(i); v.z += nor.getZ(i)
    sums.set(k, v)
  }
  for (let i = 0; i < pos.count; i++) {
    const v = sums.get(key(i))!.clone().normalize()
    nor.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

// One shared outline material: dark ink by day, a cool blue rim at night
const outlineMaterial = new THREE.MeshBasicMaterial({
  color: '#54829e',
  side: THREE.BackSide,
  toneMapped: false,
  // Push the outline slightly back in depth so it can't poke through thin layers of the coat
  polygonOffset: true,
  polygonOffsetFactor: 4,
  polygonOffsetUnits: 40,
})
outlineMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <skinning_vertex>',
    `#include <skinning_vertex>
     transformed += normalize(objectNormal) * ${OUTLINE.toFixed(4)};`,
  )
}

function addOutlines(root: THREE.Object3D) {
  const meshes: THREE.SkinnedMesh[] = []
  root.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh && !o.userData.outline) meshes.push(o as THREE.SkinnedMesh)
  })
  const material = outlineMaterial
  for (const m of meshes) {
    const outline = m.clone()
    outline.geometry = smoothNormals(m.geometry)
    outline.material = material
    outline.userData.outline = true
    outline.frustumCulled = false
    outline.renderOrder = -1
    m.parent!.add(outline)
  }
}

/* ---------- The real model (used once model.url is set) ---------- */
export function CharacterModel({ url, scale }: { url: string; scale: number }) {
  const { scene, animations } = suspend(() => loadModel(url), [url])
  const group = useRef<THREE.Group>(null)
  const { actions } = useAnimations(animations, group)

  // Normalize: whatever size the file was exported at, make it `scale` units tall
  // and stand its feet on y = 0. Saves fiddling with numbers per model.
  const normalized = useMemo(() => {
    // The loaded scene is cached and shared, and this can run more than once (React
    // StrictMode runs it twice in dev), so reset first; otherwise the second pass measures
    // the already-scaled model, computes a factor of 1, and undoes the scaling.
    scene.scale.setScalar(1)
    scene.position.set(0, 0, 0)
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const s = scale / size.y
    scene.scale.setScalar(s)
    const box2 = new THREE.Box3().setFromObject(scene)
    const center = box2.getCenter(new THREE.Vector3())
    scene.position.set(-center.x, -box2.min.y, -center.z)
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        // This model is "unlit" (anime-style flat colors). Skip tone mapping on it so
        // the colors stay exactly as the artist painted them, and so bloom ignores it.
        mesh.frustumCulled = false // posed arms move outside the T-pose bounds
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => { m.toneMapped = false })
      }
    })
    addOutlines(scene)
    return scene
  }, [scene, scale])

  // If the file has animations, play the first one (usually an idle).
  // Otherwise animate the skeleton in code (see pose.ts).
  useEffect(() => {
    const first = Object.values(actions)[0]
    first?.reset().fadeIn(0.5).play()
  }, [actions])

  const pose = useMemo(
    () => (animations.length === 0 ? createPowerPose(normalized) : null),
    [normalized, animations.length],
  )
  const orb = useRef<THREE.Group>(null)
  useEffect(() => setState({ modelReady: true }), [])
  useMood((p) => outlineMaterial.color.copy(p.outline))

  const facing = useMemo(() => new THREE.Quaternion(), [])
  const look = useRef({ x: 0, y: 0 })
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // Slow turntable sway instead of orbiting the camera, so the Tower stays behind him
    if (group.current) {
      group.current.rotation.y = prefersReducedMotion ? 0.15 : Math.sin(t * 0.22) * 0.38
      group.current.updateMatrixWorld(true)
      facing.setFromEuler(group.current.rotation)
    }
    if (!pose) return
    // Ease toward the cursor so the head turns smoothly instead of snapping. He only follows
    // the pointer inside the shinsu lab; elsewhere he looks ahead.
    const l = look.current
    const engaged = getState().labEngaged
    l.x += ((engaged ? pointer.x : 0) - l.x) * 0.05
    l.y += ((engaged ? pointer.y : 0) - l.y) * 0.05
    pose.update(t, facing, l)
    // The orb lives in the scene root, so world position = its position
    orb.current?.position.copy(pose.hand)
  })

  return (
    <>
      <group ref={group} position={[0, -1.15, 0]}>
        <primitive object={normalized} />
      </group>
      {pose && <ShinsuOrb ref={orb} />}
    </>
  )
}

/* ---------- Shinsu in the raised hand ----------
 * Driven by the three controls from the series:
 *   Baang (방): how many separate units he holds (1 to 5)
 *   Myun  (면): how large each unit is
 *   Soo   (수): how dense each unit is (brighter core, thicker water)
 * One Baang sits in his palm; several orbit around it. Shinsu behaves like water in
 * Tower of God, so each unit is a wobbling translucent sphere with a bright core. */
const MAX_BAANG = 5

function Baang({ index, parentRef }: { index: number; parentRef: React.RefObject<THREE.Group | null> }) {
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const water = useRef<THREE.Mesh>(null)
  const coreMat = useRef<THREE.MeshBasicMaterial>(null)
  const waterMat = useRef<THREE.MeshStandardMaterial>(null)
  const shown = useRef(index === 0 ? 1 : 0) // eases in/out when the Baang count changes

  useFrame(({ clock }, dt) => {
    if (!group.current || !parentRef.current) return
    const { baang, myun, soo } = shinsuLive
    const t = clock.elapsedTime
    const w = waveStrength(1.1)

    const on = index < Math.round(baang) ? 1 : 0
    shown.current += (on - shown.current) * Math.min(1, dt * 6)
    group.current.visible = shown.current > 0.01

    // Orbit: a single Baang rests in the palm; more spread into a ring around it
    const n = Math.max(1, Math.round(baang))
    const ring = n === 1 ? 0 : 0.16 + myun * 0.14
    const a = (index / n) * Math.PI * 2 + t * 0.9
    const out = ring * (1 + w * 2.2) // a released wave throws them outward
    // The ring is tilted to mostly face the viewer, so several Baangs read as a circle, not a row
    group.current.position.set(
      Math.cos(a) * out,
      Math.sin(a) * out * 0.8 + (n > 1 ? 0.05 : 0),
      Math.sin(a) * out * 0.35 + Math.sin(a * 2 + index) * 0.01,
    )

    const size = (0.05 + myun * 0.09) * (n > 1 ? 0.7 : 1) * shown.current
    group.current.scale.setScalar(size / 0.1)
    core.current?.scale.setScalar(0.35 + soo * 0.35 + Math.sin(t * 2.2 + index) * 0.03 + w * 0.5)
    water.current?.scale.setScalar(1 + w * 0.3)
    if (coreMat.current) coreMat.current.color.setRGB(0.6 + soo * 1.4, 1.1 + soo * 2.0, 1.6 + soo * 2.4)
    if (waterMat.current) {
      waterMat.current.opacity = 0.25 + soo * 0.45
      waterMat.current.emissiveIntensity = 0.3 + soo * 1.1
    }
  })

  return (
    <group ref={group}>
      <mesh ref={core}>
        <sphereGeometry args={[0.1, 24, 24]} />
        <meshBasicMaterial ref={coreMat} toneMapped={false} />
      </mesh>
      <mesh ref={water}>
        <sphereGeometry args={[0.1, 48, 48]} />
        <MeshDistortMaterial
          ref={waterMat as never}
          color="#1d5f8f"
          emissive="#2f8fcf"
          transparent
          roughness={0.05}
          metalness={0.1}
          distort={0.32}
          speed={2.4}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

function ShinsuOrb({ ref }: { ref: React.RefObject<THREE.Group | null> }) {
  const light = useRef<THREE.PointLight>(null)
  const burst = useRef<THREE.Mesh>(null)
  useFrame(({ camera }) => {
    const w = waveStrength(1)
    const { soo, baang } = shinsuLive
    // The light spike is the flash part of a wave: rate-capped, and off with reduced motion
    if (light.current) light.current.intensity = 1.5 + soo * 3 + baang * 0.4 + flashStrength(1) * 30
    // A ring of light expanding outward when a wave is released, always facing the camera
    const age = 1 - Math.sqrt(w)
    if (burst.current) {
      burst.current.visible = w > 0.01
      burst.current.scale.setScalar(0.15 + age * 1.4)
      burst.current.quaternion.copy(camera.quaternion)
      ;(burst.current.material as THREE.MeshBasicMaterial).opacity = w * 0.8
    }
  })
  return (
    <group ref={ref}>
      {Array.from({ length: MAX_BAANG }, (_, i) => (
        <Baang key={i} index={i} parentRef={ref} />
      ))}
      <mesh ref={burst} visible={false}>
        <ringGeometry args={[0.97, 1, 96]} />
        <meshBasicMaterial color={[1.0, 1.9, 2.6]} transparent opacity={0} toneMapped={false} depthWrite={false}
          blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      <pointLight ref={light} color="#6cc4ff" intensity={3} distance={2.2} />
    </group>
  )
}

/* ---------- Soft glow card behind the character so the dark coat reads ---------- */
export function BackGlow() {
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grad.addColorStop(0, 'rgba(90,170,230,0.32)')
    grad.addColorStop(0.35, 'rgba(50,95,150,0.14)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useMood((p) => {
    if (mat.current) mat.current.opacity = p.backGlow
  })
  return (
    <mesh position={[0, 0.2, -1.6]}>
      <planeGeometry args={[4.2, 4.2]} />
      <meshBasicMaterial ref={mat} map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
