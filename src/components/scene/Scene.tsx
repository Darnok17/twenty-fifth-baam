import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, PerformanceMonitor } from '@react-three/drei'
import { prefersReducedMotion, useStore } from '../../lib/store'
import { live, MoodController } from '../mood'
import { RisingShinsu, Shockwave, ShinsuRipples, ShinsuWater, TowerBackdrop } from '../TowerWorld'
import { BackGlow, CharacterModel, ModelErrorBoundary, type ModelConfig } from './Character'
import Lights from './Lights'
import Post from './Post'
import ShotDirector from './ShotDirector'
import SetPieces from './setpieces'

/*
 * The persistent 3D stage behind the strip. This file only composes the parts:
 *   Character.tsx     the model, its outline, the shinsu orb and the glow card
 *   Lights.tsx        key, rim and fill lights plus the mood's ambient
 *   ShotDirector.tsx  camera, mood, shinsu and FX from the scroll position
 *   Post.tsx          bloom, vignette, grain, tone mapping
 *   setpieces/        door, lighthouses, Thorn, Green April, train, floor rings; each is
 *                     mounted only near a shot that names it, and lazy-loaded
 *   ../TowerWorld.tsx the Tower, the shinsu sea and its effects
 *   ../mood.ts        mood palettes (MoodController applies sky and fog)
 * The stage takes no pointer input itself; the shinsu lab window feeds it (see
 * src/components/strip/labInput.ts), so scrolling and touch always reach the page.
 */
export default function Scene({ model }: { model: ModelConfig }) {
  // Quality: start lower on small screens; drop further if the frame rate struggles
  // (dev only: ?quality=low forces the low tier, for checking it on a desktop)
  const [quality, setQuality] = useState<'high' | 'low'>(() =>
    typeof window !== 'undefined' &&
    (window.innerWidth < 700 || (import.meta.env.DEV && new URLSearchParams(window.location.search).get('quality') === 'low'))
      ? 'low'
      : 'high',
  )
  const dpr: [number, number] = quality === 'high' ? [1, 2] : [1, 1.25]

  // The stage is fixed behind the strip and only shows through scene windows, so render only
  // while at least one window is on screen (src/lib/scroll.ts counts them). Opaque panels
  // cover everything else; pausing saves battery on phones.
  const onScreen = useStore((s) => s.windowsVisible > 0)

  return (
    <div className="h-full w-full">
      <Canvas
        frameloop={onScreen ? 'always' : 'never'}
        shadows
        dpr={dpr}
        camera={{ position: [0, 1.7, 9.8], fov: 32 }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[live.sky]} />
        <fog attach="fog" args={[live.sky, live.fogNear, live.fogFar]} />

        {/* ShotDirector sets this frame's mood target before MoodController blends toward it */}
        <ShotDirector />
        <MoodController />
        <Lights />

        <ModelErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <CharacterModel url={model.url} scale={model.scale} />
          </Suspense>
        </ModelErrorBoundary>

        <TowerBackdrop />
        <SetPieces quality={quality} />
        <BackGlow />
        <PerformanceMonitor onDecline={() => setQuality('low')} />
        <ShinsuWater resolution={quality === 'high' ? 512 : 256} />
        {!prefersReducedMotion && <ShinsuRipples />}
        <Shockwave />
        <RisingShinsu count={quality === 'high' ? 70 : 40} />
        <ContactShadows position={[0, -1.149, 0]} opacity={0.7} scale={4} blur={2.4} far={2} />

        <Post />
      </Canvas>
    </div>
  )
}
