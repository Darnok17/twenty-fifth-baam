import * as THREE from 'three'

/*
 * Procedural "power pose" for a rigged model that ships without animations.
 *
 * Every bone has its own local axes, and they differ between models, so instead of
 * guessing "rotate the arm 70° around local Z" we work in WORLD space:
 *   - aim():         measure where a bone currently points, rotate it to point somewhere else
 *   - rotateWorld(): rotate a bone around a world axis (e.g. world Y = "turn left/right")
 * Each frame we reset to the rest pose, then layer the pose + small sine-wave motions on top.
 */

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

function findBone(root: THREE.Object3D, name: string): THREE.Bone | undefined {
  let found: THREE.Bone | undefined
  root.traverse((o) => {
    if (!found && (o as THREE.Bone).isBone && norm(o.name) === name) found = o as THREE.Bone
  })
  return found
}

const _pq = new THREE.Quaternion()
const _inv = new THREE.Quaternion()
const _q = new THREE.Quaternion()
const _a = new THREE.Vector3()
const _b = new THREE.Vector3()

/** Rotate a bone by a world-space quaternion: local' = parentWorld⁻¹ · q · parentWorld · local */
function applyWorld(bone: THREE.Bone, q: THREE.Quaternion) {
  bone.parent!.getWorldQuaternion(_pq)
  _inv.copy(_pq).invert()
  bone.quaternion.premultiply(_pq).premultiply(q).premultiply(_inv)
  bone.updateMatrixWorld(true)
}

function rotateWorld(bone: THREE.Bone | undefined, axis: THREE.Vector3, angle: number) {
  if (!bone || angle === 0) return
  applyWorld(bone, _q.setFromAxisAngle(axis, angle))
}

/** Rotate `bone` so the segment bone → child points along `dir` (world space). */
function aim(bone: THREE.Bone | undefined, child: THREE.Bone | undefined, dir: THREE.Vector3) {
  if (!bone || !child) return
  bone.getWorldPosition(_a)
  child.getWorldPosition(_b)
  const current = _b.sub(_a).normalize()
  applyWorld(bone, _q.setFromUnitVectors(current, dir))
}

const X = new THREE.Vector3(1, 0, 0)
const Y = new THREE.Vector3(0, 1, 0)

export function createPowerPose(root: THREE.Object3D) {
  const b = {
    hips: findBone(root, 'hips'),
    spine: findBone(root, 'spine'),
    chest: findBone(root, 'chest'),
    neck: findBone(root, 'neck'),
    head: findBone(root, 'head'),
    lArm: findBone(root, 'leftarm'),
    lElbow: findBone(root, 'leftelbow'),
    lWrist: findBone(root, 'leftwrist'),
    rArm: findBone(root, 'rightarm'),
    rElbow: findBone(root, 'rightelbow'),
    rWrist: findBone(root, 'rightwrist'),
    lLeg: findBone(root, 'leftleg'),
    lKnee: findBone(root, 'leftknee'),
    lAnkle: findBone(root, 'leftankle'),
    rLeg: findBone(root, 'rightleg'),
    rKnee: findBone(root, 'rightknee'),
    rAnkle: findBone(root, 'rightankle'),
    rPalm: findBone(root, 'middlefingerr'),
  }
  const bones = Object.values(b).filter(Boolean) as THREE.Bone[]
  const rest = new Map(bones.map((bone) => [bone, bone.quaternion.clone()]))

  // Which side of the body each arm is on (+X or -X), measured from the rest pose
  root.updateMatrixWorld(true)
  const sideOf = (arm?: THREE.Bone, elbow?: THREE.Bone) => {
    if (!arm || !elbow) return 0
    return Math.sign(elbow.getWorldPosition(new THREE.Vector3()).x - arm.getWorldPosition(new THREE.Vector3()).x)
  }
  const lSide = sideOf(b.lArm, b.lElbow)
  const rSide = sideOf(b.rArm, b.rElbow)

  const dir = new THREE.Vector3()
  const hand = new THREE.Vector3() // world position of the raised palm (the orb follows it)

  return {
    hand,
    update(t: number, facing?: THREE.Quaternion, look = { x: 0, y: 0 }) {
      // All directions below are written as if he faces the camera; rotate them by `facing`
      // so the pose follows the body when the whole model turns.
      const f = facing ?? new THREE.Quaternion()
      const d = (x: number, y: number, z: number) => dir.set(x, y, z).normalize().applyQuaternion(f)
      const Xf = X.clone().applyQuaternion(f)
      // 1. Back to the rest (T) pose
      rest.forEach((q, bone) => bone.quaternion.copy(q))
      root.updateMatrixWorld(true)

      const breath = Math.sin(t * 1.6)
      const s = rSide || -1 // which side the raised (right) arm is on

      // 2. Stance: feet a bit wider, raised-arm side leg slightly forward
      aim(b.lLeg, b.lKnee, d(-s * 0.13, -1, -0.04))
      aim(b.lKnee, b.lAnkle, d(-s * 0.07, -1, -0.02))
      aim(b.rLeg, b.rKnee, d(s * 0.1, -1, 0.1))
      aim(b.rKnee, b.rAnkle, d(s * 0.05, -1, 0.02))

      // 3. Torso: turn the raised-arm shoulder toward the viewer, chin down, eyes forward
      rotateWorld(b.hips, Y, s * 0.12)
      rotateWorld(b.chest, Y, -s * 0.28)
      rotateWorld(b.chest, Xf, -0.02 + breath * 0.015)
      rotateWorld(b.neck, Y, s * 0.12)
      // Head: a small idle drift plus wherever the viewer's cursor is (look.x / look.y)
      rotateWorld(b.neck, Y, look.x * 0.12)
      rotateWorld(b.head, Y, s * 0.06 + Math.sin(t * 0.4) * 0.02 + look.x * 0.28)
      rotateWorld(b.head, Xf, 0.16 - look.y * 0.14) // lowered chin = intense look

      // 4. Raised arm: elbow out, forearm pointing forward, palm in front of the chest
      aim(b.rArm, b.rElbow, d(s * 0.5, -0.8, 0.35))
      aim(b.rElbow, b.rWrist, d(-s * 0.25, 0.02 + breath * 0.02, 1))

      // 5. Other arm: relaxed, slightly back and away from the body
      if (lSide) {
        aim(b.lArm, b.lElbow, d(lSide * 0.3, -1, -0.12))
        aim(b.lElbow, b.lWrist, d(lSide * 0.12, -1, 0.12))
      }

      // Where the orb goes: a little above the raised palm
      if (b.rPalm) b.rPalm.getWorldPosition(hand)
      else b.rWrist?.getWorldPosition(hand)
      hand.y += 0.1
    },
  }
}
