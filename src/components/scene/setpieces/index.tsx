import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import type { SetPiece } from '../../../content/types'
import { nearbySetPieces } from '../../../lib/shots'
import { useStore } from '../../../lib/store'
import type { SetPieceProps } from './common'

/*
 * Mounts the procedural set pieces the strip is near. A shot names its piece (`setPiece` in
 * chapters.json); only pieces named by the shots being blended, or by the shot just before or
 * after them, are mounted (see nearbySetPieces), and each loads as its own small chunk the
 * first time it's needed. Leaving the area unmounts it, which frees its GPU resources.
 *
 * `train` and `floor-rings` are built but no chapter names them yet (FloorRings is for the
 * codex Tower map). In dev, `?setpiece=train,floor-rings` shows them anyway.
 */
const PIECES: Record<SetPiece, LazyExoticComponent<ComponentType<SetPieceProps>>> = {
  door: lazy(() => import('./Door')),
  lighthouses: lazy(() => import('./Lighthouses')),
  'thorn-shards': lazy(() => import('./ThornShards')),
  'green-april': lazy(() => import('./GreenApril')),
  train: lazy(() => import('./Train')),
  'floor-rings': lazy(() => import('./FloorRings')),
}

export default function SetPieces({ quality }: SetPieceProps) {
  const near = useStore((s) => nearbySetPieces(s.shotFrom, s.shotTo))
  if (!near) return null
  return (
    <>
      {(near.split(',') as SetPiece[]).map((name) => {
        const Piece = PIECES[name]
        return (
          <Suspense key={name} fallback={null}>
            <Piece quality={quality} />
          </Suspense>
        )
      })}
    </>
  )
}
