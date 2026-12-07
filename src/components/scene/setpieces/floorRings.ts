/**
 * Which floors the FloorRings set piece marks on the procedural Tower, and which one is
 * current. The codex Tower map (M5) sets it. Indices are positions on the procedural Tower
 * (0 = lowest, see src/components/tower.ts), not story floor numbers; mapping verified floors
 * onto them is the map's job. Read when FloorRings mounts.
 */
export const floorRings: { marks: number[]; active: number } = {
  marks: [1, 2, 5, 9, 14, 20],
  active: 2,
}
