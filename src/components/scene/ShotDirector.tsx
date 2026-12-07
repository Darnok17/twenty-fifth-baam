import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Shot } from '../../content/types'
import { getState, prefersReducedMotion } from '../../lib/store'
import { forcedSetPieces, frameStats, fxLive, getShotKey, labOrbit, setPieceLive, shinsuLive, type ShotKey } from '../../lib/shots'
import { live, moodTarget } from '../mood'

/*
 * Drives the camera, the mood, the shinsu and the FX levels from the strip's shot keys.
 *
 * Every frame it reads `shotFrom`, `shotTo` and `shotMix` from the store (src/lib/shots.ts
 * computes them from the scroll position) and blends the two shots: camera position, target
 * and field of view, the mood palette (via moodTarget), the shinsu in his hand and the FX.
 *
 *   - Framing adapts to the screen shape: on portrait and square screens the camera backs
 *     off along its line of sight, like the old CameraRig did.
 *   - The cover gets a short intro: the camera starts higher and further back and eases in
 *     once the model has loaded.
 *   - In the shinsu lab, the reader's orbit (drag or arrow keys, +/- to zoom) is layered on
 *     top of the shot, weighted by how much of the lab shot is in the mix.
 *   - Reduced motion: no scrubbed moves. The stage hard-cuts to the nearer shot and covers
 *     the cut with a short fade from the sky color.
 *   - Light damping smooths scroll steps; after a pause (no window on screen) it snaps.
 */

const DEFAULT_SHOT: Shot = { camera: { pos: [0, 0.5, 6.6], target: [0, 0.2, 0], fov: 32 }, mood: 'viole' }
const INTRO_OFFSET = new THREE.Vector3(0, 1.2, 3.2)
const INTRO_SECONDS = 2.2
const FADE_SECONDS = 0.35
const ease = (t: number) => 1 - Math.pow(1 - t, 3)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const has = (flag: boolean | undefined, fallback: boolean) => ((flag ?? fallback) ? 1 : 0)

/** Back the camera off on narrow screens so he stays in frame (portrait phones, tablets). */
function framingScale(aspect: number) {
  return aspect < 0.8 ? 1.3 : aspect < 1.1 ? 1.18 : 1
}

export default function ShotDirector() {
  const fade = useRef<THREE.Mesh>(null)
  // Scratch vectors and per-frame state (a ref, so mutating it every frame is fine)
  const state = useRef({
    pos: new THREE.Vector3(),
      target: new THREE.Vector3(),
      offset: new THREE.Vector3(),
      desired: new THREE.Vector3(),
      look: new THREE.Vector3(),
      tmp: new THREE.Vector3(),
      sph: new THREE.Spherical(),
      intro: prefersReducedMotion ? 1 : 0,
      cut: '', // reduced motion: id of the shot currently cut to
      fade: 0,
    cutFrame: false,
      first: true,
      frames: 0,
      elapsed: 0,
  })

  useFrame(({ camera, size }, rawDt) => {
    const s = state.current
    const st = getState()
    const dt = Math.min(rawDt, 0.1)
    let a: ShotKey | undefined = getShotKey(st.shotFrom)
    let b: ShotKey | undefined = getShotKey(st.shotTo)
    let m = st.shotMix
    // Big frame gaps mean the canvas was paused (no window on screen): jump, don't swoop
    let snap = s.first || rawDt > 0.2

    if (prefersReducedMotion) {
      const pick = m < 0.5 ? a : b
      a = b = pick
      m = 0
      const id = pick?.id ?? ''
      if (id !== s.cut) {
        if (s.cut) {
          s.fade = 1 // cover the cut with a quick fade
          s.cutFrame = true
        }
        s.cut = id
      }
      snap = true
    }

    const sa = a?.shot ?? DEFAULT_SHOT
    const sb = b?.shot ?? DEFAULT_SHOT

    // --- Camera: blend the two shots ---
    s.pos.set(...sa.camera.pos).lerp(s.tmp.set(...sb.camera.pos), m)
    s.target.set(...sa.camera.target).lerp(s.tmp.set(...sb.camera.target), m)
    const fov = lerp(sa.camera.fov, sb.camera.fov, m)
    s.offset.subVectors(s.pos, s.target).multiplyScalar(framingScale(size.width / size.height))

    // Shinsu lab orbit, eased toward what the reader asked for
    const o = labOrbit
    const k = 1 - Math.exp(-dt * 8)
    o.yaw += (o.tYaw - o.yaw) * k
    o.pitch += (o.tPitch - o.pitch) * k
    o.zoom += (o.tZoom - o.zoom) * k
    const labWeight = (a?.interactive ? 1 - m : 0) + (b?.interactive ? m : 0)
    if (labWeight > 0.001) {
      s.sph.setFromVector3(s.offset)
      s.sph.theta += o.yaw * labWeight
      s.sph.phi = THREE.MathUtils.clamp(s.sph.phi - o.pitch * labWeight, 0.3, Math.PI - 0.3)
      s.sph.radius *= 1 + (o.zoom - 1) * labWeight
      s.offset.setFromSpherical(s.sph)
    }

    // Cover intro: ease in from higher and further back once the model is there
    if (st.modelReady && s.intro < 1) s.intro = Math.min(1, s.intro + dt / INTRO_SECONDS)
    const coverWeight = (a?.id === 'cover' ? 1 - m : 0) + (b?.id === 'cover' ? m : 0)
    s.desired.copy(s.target).add(s.offset)
    if (s.intro < 1) s.desired.addScaledVector(INTRO_OFFSET, (1 - ease(s.intro)) * coverWeight)

    if (snap) {
      camera.position.copy(s.desired)
      s.look.copy(s.target)
    } else {
      const d = 1 - Math.exp(-dt * 7)
      camera.position.lerp(s.desired, d)
      s.look.lerp(s.target, d)
    }
    camera.lookAt(s.look)
    const cam = camera as THREE.PerspectiveCamera
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
    s.first = false

    // --- Mood ---
    moodTarget.from = sa.mood
    moodTarget.to = sb.mood
    moodTarget.t = m
    if (snap) moodTarget.snap = true

    // --- Shinsu: the lab uses the sliders; other shots may set their own values ---
    const shA = a?.interactive || !sa.shinsu ? st : sa.shinsu
    const shB = b?.interactive || !sb.shinsu ? st : sb.shinsu
    shinsuLive.baang = lerp(shA.baang, shB.baang, m)
    shinsuLive.myun = lerp(shA.myun, shB.myun, m)
    shinsuLive.soo = lerp(shA.soo, shB.soo, m)

    // --- FX levels (ripples and particles default on, speed lines off) ---
    fxLive.ripples = lerp(has(sa.fx?.ripples, true), has(sb.fx?.ripples, true), m)
    fxLive.particles = lerp(has(sa.fx?.particles, true), has(sb.fx?.particles, true), m)
    fxLive.speedlines = lerp(has(sa.fx?.speedlines, false), has(sb.fx?.speedlines, false), m)

    // --- Set pieces: how much of each is in the blend (they fade and scale with it) ---
    for (const k in setPieceLive) setPieceLive[k as keyof typeof setPieceLive] = 0
    if (sa.setPiece) setPieceLive[sa.setPiece] += 1 - m
    if (sb.setPiece) setPieceLive[sb.setPiece] += m
    for (const p of forcedSetPieces) setPieceLive[p] = 1

    // --- Reduced-motion cut: a quick fade from the sky color, drawn just in front of the lens ---
    const f = fade.current
    if (f) {
      // Hold full cover on the cut frame itself, then fade; the step is capped so slow devices
      // still show the fade instead of skipping it in one long frame
      if (s.fade > 0 && !s.cutFrame) s.fade = Math.max(0, s.fade - Math.min(rawDt, 1 / 30) / FADE_SECONDS)
      s.cutFrame = false
      f.visible = s.fade > 0
      if (f.visible) {
        f.position.copy(camera.position).add(s.tmp.set(0, 0, -0.2).applyQuaternion(camera.quaternion))
        f.quaternion.copy(camera.quaternion)
        const mat = f.material as THREE.MeshBasicMaterial
        mat.color.copy(live.sky)
        mat.opacity = s.fade
      }
    }

    // --- Frame rate for the debug overlay ---
    s.frames++
    s.elapsed += rawDt
    if (s.elapsed >= 0.5) {
      frameStats.fps = s.frames / s.elapsed
      frameStats.at = performance.now()
      s.frames = 0
      s.elapsed = 0
    }
  })

  return (
    <mesh ref={fade} visible={false} renderOrder={10000} frustumCulled={false}>
      <planeGeometry args={[4, 4]} />
      <meshBasicMaterial transparent opacity={0} depthTest={false} depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
  )
}
