import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { waveStrength } from '../../lib/store'
import { useMood } from '../mood'

/* Bloom that flashes brighter when a wave is released */
function WaveBloom() {
  const bloom = useRef<{ intensity: number }>(null)
  useFrame(() => {
    if (bloom.current) bloom.current.intensity = 0.75 + waveStrength(0.7) * 1.1
  })
  return <Bloom ref={bloom as never} mipmapBlur intensity={0.75} luminanceThreshold={1} luminanceSmoothing={0.2} />
}

/* Vignette: light on paper-bright moods, heavy at night and in the cave */
function MoodVignette() {
  const v = useRef<{ darkness: number }>(null)
  useMood((p) => {
    if (v.current) v.current.darkness = p.vignette
  })
  return <Vignette ref={v as never} offset={0.25} darkness={0.75} />
}

/** Post-processing: this is where the "cinematic" look comes from. */
export default function Post() {
  return (
    <EffectComposer multisampling={0}>
      <WaveBloom />
      <MoodVignette />
      <Noise opacity={0.018} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <SMAA />
    </EffectComposer>
  )
}
