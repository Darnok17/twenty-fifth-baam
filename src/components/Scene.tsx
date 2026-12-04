import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshDistortMaterial,
  OrbitControls,
  PerformanceMonitor,
  useAnimations,
} from '@react-three/drei'
import { Bloom, EffectComposer, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { suspend } from 'suspend-react'
import { fetchModel } from '../lib/model'
import { getState, pointer, prefersReducedMotion, releaseWave, setState, useStore, waveStrength } from '../lib/store'
import { createPowerPose } from './pose'
import { EraController, mix, mixColor, useEra } from './era'
import { RisingShinsu, Shockwave, ShinsuRipples, ShinsuWater, TowerBackdrop } from './TowerWorld'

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

type ModelConfig = { url: string; scale: number }

/* ---------- If the model fails to load, show the placeholder instead of crashing ---------- */
class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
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
function CharacterModel({ url, scale }: { url: string; scale: number }) {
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
  useEra((t) => mixColor(outlineMaterial.color, '#1b2129', '#54829e', t))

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
    // Ease toward the cursor so the head turns smoothly instead of snapping
    const l = look.current
    l.x += (pointer.x - l.x) * 0.05
    l.y += (pointer.y - l.y) * 0.05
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
    const { baang, myun, soo } = getState()
    const t = clock.elapsedTime
    const w = waveStrength(1.1)

    const on = index < baang ? 1 : 0
    shown.current += (on - shown.current) * Math.min(1, dt * 6)
    group.current.visible = shown.current > 0.01

    // Orbit: a single Baang rests in the palm; more spread into a ring around it
    const n = Math.max(1, baang)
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
    const { soo, baang } = getState()
    if (light.current) light.current.intensity = 1.5 + soo * 3 + baang * 0.4 + w * 30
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
function BackGlow() {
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
  useEra((t) => {
    if (mat.current) mat.current.opacity = mix(0.25, 1, t)
  })
  return (
    <mesh position={[0, 0.2, -1.6]}>
      <planeGeometry args={[4.2, 4.2]} />
      <meshBasicMaterial ref={mat} map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/* ---------- Camera: frames the model for the screen shape, and sweeps in after the intro ----------
 * Starts a little higher and further back, then eases in once the model has loaded.
 * The orbit controls are switched off during the sweep so they don't fight it. */
const ease = (t: number) => 1 - Math.pow(1 - t, 3)

function CameraRig({ onSettled }: { onSettled: () => void }) {
  const { camera, size } = useThree()
  const ready = useStore((s) => s.modelReady)
  const sweep = useRef({ t: prefersReducedMotion ? 1 : 0, settled: false })
  const target = useMemo(() => {
    const aspect = size.width / size.height
    const z = aspect < 0.8 ? 8.6 : aspect < 1.1 ? 7.8 : 6.6
    return new THREE.Vector3(0, 0.5, z)
  }, [size])
  const start = useMemo(() => target.clone().add(new THREE.Vector3(0, 1.2, 3.2)), [target])

  // On resize after the sweep, snap to the new framing
  useEffect(() => {
    if (sweep.current.settled) camera.position.copy(target)
  }, [camera, target])

  useFrame((_, dt) => {
    const s = sweep.current
    if (s.settled) return
    if (ready) s.t = Math.min(1, s.t + dt / 2.2)
    camera.position.lerpVectors(start, target, ease(s.t))
    camera.lookAt(0, 0.2, 0)
    if (s.t >= 1) {
      s.settled = true
      onSettled()
    }
  })
  return null
}

/* ---------- Light and vignette that follow the day/night blend ---------- */
function EraLights() {
  const ambient = useRef<THREE.AmbientLight>(null)
  useEra((t) => {
    if (ambient.current) {
      ambient.current.intensity = mix(1.3, 0.15, t)
      mixColor(ambient.current.color, '#eaf3ff', '#ffffff', t)
    }
  })
  return <ambientLight ref={ambient} intensity={0.15} />
}

function EraVignette() {
  const v = useRef<{ darkness: number }>(null)
  useEra((t) => {
    if (v.current) v.current.darkness = mix(0.28, 0.75, t)
  })
  return <Vignette ref={v as never} offset={0.25} darkness={0.75} />
}

/* ---------- Bloom that flashes brighter when a wave is released ---------- */
function WaveBloom() {
  const bloom = useRef<{ intensity: number }>(null)
  useFrame(() => {
    if (bloom.current) bloom.current.intensity = 0.75 + waveStrength(0.7) * 1.1
  })
  return <Bloom ref={bloom as never} mipmapBlur intensity={0.75} luminanceThreshold={1} luminanceSmoothing={0.2} />
}

export default function Scene({ model }: { model: ModelConfig }) {
  const [controlsOn, setControlsOn] = useState(false)
  // A click releases a shinsu wave; a drag (looking around) doesn't
  const down = useRef<{ x: number; y: number } | null>(null)

  // Quality: start lower on small screens; drop further if the frame rate struggles
  const [quality, setQuality] = useState<'high' | 'low'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 700 ? 'low' : 'high',
  )
  const dpr: [number, number] = quality === 'high' ? [1, 2] : [1, 1.25]

  // Stop rendering entirely while the scene is scrolled off screen (saves battery on phones)
  const wrap = useRef<HTMLDivElement>(null)
  const [onScreen, setOnScreen] = useState(true)
  useEffect(() => {
    if (!wrap.current) return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.01 })
    io.observe(wrap.current)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className="h-full w-full">
    <Canvas
      frameloop={onScreen ? 'always' : 'never'}
      onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY } }}
      onPointerUp={(e) => {
        const d = down.current
        if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) releaseWave()
        down.current = null
      }}
      shadows
      dpr={dpr}
      camera={{ position: [0, 1.7, 9.8], fov: 32 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={[getState().era === 'p2' ? '#0a0d12' : '#a9c7dc']} />
      <fog attach="fog" args={[getState().era === 'p2' ? '#0a0d12' : '#a9c7dc', 10, 70]} />

      {/* Lighting: a soft key from the front-left, a cool blue rim from behind */}
      <EraController />
      <EraLights />
      <spotLight position={[3, 5, 4]} angle={0.4} penumbra={1} intensity={60} castShadow color="#fff1d6" />
      <spotLight position={[-4, 3, -4]} angle={0.5} penumbra={1} intensity={80} color="#5ec8ff" />
      <pointLight position={[0, -0.6, 1.5]} intensity={1.2} color="#e3b866" />

      {/* Studio-style reflections built from light panels (no HDRI download needed) */}
      <Environment resolution={256}>
        <Lightformer intensity={2} position={[0, 4, -6]} scale={[10, 2, 1]} color="#5ec8ff" />
        <Lightformer intensity={1.5} position={[-5, 1, 0]} rotation-y={Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer intensity={1.2} position={[5, 1, 2]} rotation-y={-Math.PI / 2} scale={[8, 1, 1]} color="#e3b866" />
      </Environment>

      <ModelErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <CharacterModel url={model.url} scale={model.scale} />
        </Suspense>
      </ModelErrorBoundary>

      <CameraRig onSettled={() => setControlsOn(true)} />
      <TowerBackdrop />
      <BackGlow />
      <PerformanceMonitor onDecline={() => setQuality('low')} />
      <ShinsuWater resolution={quality === 'high' ? 512 : 256} />
      {!prefersReducedMotion && <ShinsuRipples />}
      <Shockwave />
      <RisingShinsu count={quality === 'high' ? 70 : 40} />
      <ContactShadows position={[0, -1.149, 0]} opacity={0.7} scale={4} blur={2.4} far={2} />

      <OrbitControls
        enabled={controlsOn}
        target={[0, 0.2, 0]}
        enablePan={false}
        minDistance={3.5}
        maxDistance={11}
        minPolarAngle={Math.PI / 3.2}
        maxPolarAngle={Math.PI / 1.95}
        minAzimuthAngle={-0.6}
        maxAzimuthAngle={0.6}
        enableDamping
      />

      {/* Post-processing: this is where the "cinematic" look comes from */}
      <EffectComposer multisampling={0}>
        <WaveBloom />
        <EraVignette />
        <Noise opacity={0.018} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <SMAA />
      </EffectComposer>
    </Canvas>
    </div>
  )
}
