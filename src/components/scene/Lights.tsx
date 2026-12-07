import { useRef } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { useMood } from '../mood'

/* Ambient light that follows the mood (bright paper days, near-dark nights) */
function MoodAmbient() {
  const ambient = useRef<THREE.AmbientLight>(null)
  useMood((p) => {
    if (!ambient.current) return
    ambient.current.intensity = p.ambientIntensity
    ambient.current.color.copy(p.ambient)
  })
  return <ambientLight ref={ambient} intensity={0.15} />
}

/** Lighting: a soft key from the front-left, a cool blue rim from behind, a warm fill from below. */
export default function Lights() {
  return (
    <>
      <MoodAmbient />
      <spotLight position={[3, 5, 4]} angle={0.4} penumbra={1} intensity={60} castShadow color="#fff1d6" />
      <spotLight position={[-4, 3, -4]} angle={0.5} penumbra={1} intensity={80} color="#5ec8ff" />
      <pointLight position={[0, -0.6, 1.5]} intensity={1.2} color="#e3b866" />

      {/* Studio-style reflections built from light panels (no HDRI download needed) */}
      <Environment resolution={256}>
        <Lightformer intensity={2} position={[0, 4, -6]} scale={[10, 2, 1]} color="#5ec8ff" />
        <Lightformer intensity={1.5} position={[-5, 1, 0]} rotation-y={Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer intensity={1.2} position={[5, 1, 2]} rotation-y={-Math.PI / 2} scale={[8, 1, 1]} color="#e3b866" />
      </Environment>
    </>
  )
}
