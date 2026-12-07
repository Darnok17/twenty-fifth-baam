/**
 * Which floors the FloorRings set piece marks on the procedural Tower, and which one is lit.
 * The codex Tower map (codex/TowerMap.tsx) fills it in when its chunk loads:
 *   marks   ring indices to draw (positions on the procedural Tower, 0 = lowest, see
 *           src/components/tower.ts), not story floor numbers
 *   byShot  shot key id → ring index; the ring of whichever of the two blended shots is
 *           nearer is lit, so the light follows the camera's climb
 * The defaults are only for the dev preview (`?setpiece=floor-rings`). FloorRings reads
 * `marks` when it mounts and `byShot` every frame.
 */
export const floorRings: { marks: number[]; byShot: Record<string, number> } = {
  marks: [0, 2, 15, 33],
  byShot: {},
}
