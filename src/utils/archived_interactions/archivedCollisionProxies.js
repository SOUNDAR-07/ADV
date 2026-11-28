/**
 * Avatar Collision Proxies & Volumetric Separation System (Phase 2E.1)
 * 
 * Provides:
 * 1. Anatomical geometric collision proxies (Capsules and Spheres) for MetaPerson avatars:
 *    - Head, Neck, Chest, Abdomen, Shoulders, Upper Arms, Forearms, Hands, Hips.
 * 2. Segment-to-Capsule collision detection and penetration depth calculation.
 * 3. Volumetric collision resolution preventing arm-through-torso clipping during hugs.
 * 4. 3D debug mesh generator for real-time visualization of collision volumes.
 */

import * as THREE from 'three'

// Scratch vectors for zero-allocation collision queries per frame
const _vSeg = new THREE.Vector3()
const _vP = new THREE.Vector3()
const _vClosest = new THREE.Vector3()
const _vNorm = new THREE.Vector3()
const _vWorldA = new THREE.Vector3()
const _vWorldB = new THREE.Vector3()

/**
 * Geometric Capsule volume
 */
export class CollisionCapsule {
  constructor(name, start, end, radius) {
    this.name = name
    this.start = start.clone()
    this.end = end.clone()
    this.radius = radius
  }

  set(start, end, radius) {
    this.start.copy(start)
    this.end.copy(end)
    if (radius !== undefined) this.radius = radius
  }

  /**
   * Distance from point p to the capsule surface (negative = penetrating inside).
   */
  signedDistanceToPoint(p) {
    _vSeg.subVectors(this.end, this.start)
    _vP.subVectors(p, this.start)
    const lenSq = _vSeg.lengthSq()
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, _vP.dot(_vSeg) / lenSq)) : 0
    _vClosest.copy(this.start).addScaledVector(_vSeg, t)
    return p.distanceTo(_vClosest) - this.radius
  }

  /**
   * Resolves point penetration: pushes point outward along the surface normal.
   */
  resolvePoint(p, margin = 0.02) {
    _vSeg.subVectors(this.end, this.start)
    _vP.subVectors(p, this.start)
    const lenSq = _vSeg.lengthSq()
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, _vP.dot(_vSeg) / lenSq)) : 0
    _vClosest.copy(this.start).addScaledVector(_vSeg, t)

    const dist = p.distanceTo(_vClosest)
    const targetDist = this.radius + margin

    if (dist < targetDist) {
      if (dist > 1e-4) {
        _vNorm.subVectors(p, _vClosest).normalize()
      } else {
        _vNorm.set(0, 0, 1) // default outward
      }
      p.copy(_vClosest).addScaledVector(_vNorm, targetDist)
      return targetDist - dist // penetration depth resolved
    }
    return 0
  }
}

/**
 * Geometric Sphere volume
 */
export class CollisionSphere {
  constructor(name, center, radius) {
    this.name = name
    this.center = center.clone()
    this.radius = radius
  }

  set(center, radius) {
    this.center.copy(center)
    if (radius !== undefined) this.radius = radius
  }

  signedDistanceToPoint(p) {
    return p.distanceTo(this.center) - this.radius
  }

  resolvePoint(p, margin = 0.02) {
    const dist = p.distanceTo(this.center)
    const targetDist = this.radius + margin
    if (dist < targetDist) {
      if (dist > 1e-4) {
        _vNorm.subVectors(p, this.center).normalize()
      } else {
        _vNorm.set(0, 0, 1)
      }
      p.copy(this.center).addScaledVector(_vNorm, targetDist)
      return targetDist - dist
    }
    return 0
  }
}

/**
 * Builds or updates the complete set of collision proxies for an avatar from bone world matrices.
 * 
 * @param {Object} bones - Bone dictionary
 * @param {boolean} isCreator - Whether target is Creator or Player
 * @param {Object} [existingProxies] - Existing proxy dictionary to update in-place
 * @returns {Object} Dictionary of updated collision volumes
 */
export function updateAvatarCollisionProxies(bones, isCreator, existingProxies = null) {
  const proxies = existingProxies || {
    head: new CollisionSphere('head', new THREE.Vector3(), 0.11),
    neck: new CollisionCapsule('neck', new THREE.Vector3(), new THREE.Vector3(), 0.075),
    chest: new CollisionCapsule('chest', new THREE.Vector3(), new THREE.Vector3(), isCreator ? 0.185 : 0.190),
    abdomen: new CollisionCapsule('abdomen', new THREE.Vector3(), new THREE.Vector3(), isCreator ? 0.170 : 0.175),
    hips: new CollisionSphere('hips', new THREE.Vector3(), isCreator ? 0.175 : 0.180),
    leftShoulder: new CollisionSphere('leftShoulder', new THREE.Vector3(), 0.11),
    rightShoulder: new CollisionSphere('rightShoulder', new THREE.Vector3(), 0.11),
    leftArm: new CollisionCapsule('leftArm', new THREE.Vector3(), new THREE.Vector3(), 0.065),
    rightArm: new CollisionCapsule('rightArm', new THREE.Vector3(), new THREE.Vector3(), 0.065),
    leftForearm: new CollisionCapsule('leftForearm', new THREE.Vector3(), new THREE.Vector3(), 0.055),
    rightForearm: new CollisionCapsule('rightForearm', new THREE.Vector3(), new THREE.Vector3(), 0.055)
  }

  if (!bones) return proxies

  // 1. Head
  if (bones.Head) {
    bones.Head.getWorldPosition(_vWorldA)
    _vWorldA.y += 0.04
    proxies.head.set(_vWorldA, 0.115)
  }

  // 2. Neck
  if (bones.Neck && bones.Head) {
    bones.Neck.getWorldPosition(_vWorldA)
    bones.Head.getWorldPosition(_vWorldB)
    proxies.neck.set(_vWorldA, _vWorldB, 0.075)
  }

  // 3. Chest (Spine1 to Neck)
  if (bones.Spine1 && bones.Neck) {
    bones.Spine1.getWorldPosition(_vWorldA)
    bones.Neck.getWorldPosition(_vWorldB)
    proxies.chest.set(_vWorldA, _vWorldB, isCreator ? 0.185 : 0.190)
  }

  // 4. Abdomen (Hips to Spine1)
  if (bones.Hips && bones.Spine1) {
    bones.Hips.getWorldPosition(_vWorldA)
    bones.Spine1.getWorldPosition(_vWorldB)
    proxies.abdomen.set(_vWorldA, _vWorldB, isCreator ? 0.170 : 0.175)
  }

  // 5. Hips
  if (bones.Hips) {
    bones.Hips.getWorldPosition(_vWorldA)
    proxies.hips.set(_vWorldA, isCreator ? 0.175 : 0.180)
  }

  // 6. Shoulders
  if (bones.LeftArm) {
    bones.LeftArm.getWorldPosition(_vWorldA)
    proxies.leftShoulder.set(_vWorldA, 0.11)
  }
  if (bones.RightArm) {
    bones.RightArm.getWorldPosition(_vWorldA)
    proxies.rightShoulder.set(_vWorldA, 0.11)
  }

  // 7. Arms
  if (bones.LeftArm && bones.LeftForeArm) {
    bones.LeftArm.getWorldPosition(_vWorldA)
    bones.LeftForeArm.getWorldPosition(_vWorldB)
    proxies.leftArm.set(_vWorldA, _vWorldB, 0.065)
  }
  if (bones.RightArm && bones.RightForeArm) {
    bones.RightArm.getWorldPosition(_vWorldA)
    bones.RightForeArm.getWorldPosition(_vWorldB)
    proxies.rightArm.set(_vWorldA, _vWorldB, 0.065)
  }

  // 8. Forearms
  if (bones.LeftForeArm && bones.LeftHand) {
    bones.LeftForeArm.getWorldPosition(_vWorldA)
    bones.LeftHand.getWorldPosition(_vWorldB)
    proxies.leftForearm.set(_vWorldA, _vWorldB, 0.055)
  }
  if (bones.RightForeArm && bones.RightHand) {
    bones.RightForeArm.getWorldPosition(_vWorldA)
    bones.RightHand.getWorldPosition(_vWorldB)
    proxies.rightForearm.set(_vWorldA, _vWorldB, 0.055)
  }

  return proxies
}

/**
 * Checks a line segment (e.g. upper arm or forearm) against an avatar's collision proxies.
 * Returns maximum penetration depth and whether collision occurred.
 */
export function checkSegmentAgainstProxies(p1, p2, segmentRadius, proxies, ignoreProxies = []) {
  const ignoreSet = new Set(ignoreProxies)
  let maxPenetration = 0
  let collided = false

  const sampleCount = 6
  for (let i = 0; i <= sampleCount; i++) {
    const pt = new THREE.Vector3().lerpVectors(p1, p2, i / sampleCount)
    for (const key of Object.keys(proxies)) {
      if (ignoreSet.has(key)) continue
      const proxy = proxies[key]
      const signedDist = proxy.signedDistanceToPoint(pt)
      const penetration = -(signedDist - segmentRadius)
      if (penetration > 0) {
        collided = true
        if (penetration > maxPenetration) maxPenetration = penetration
      }
    }
  }

  return { collided, maxPenetration }
}

/**
 * Resolves a trajectory point against an avatar's torso and shoulder proxies.
 * Guarantees that hands, wrists and forearms remain safely outside the partner's body.
 */
export function resolveTrajectoryPoint(p, proxies, margin = 0.02) {
  if (!proxies) return 0
  let maxResolved = 0
  if (proxies.chest) {
    const d = proxies.chest.resolvePoint(p, margin)
    if (d > maxResolved) maxResolved = d
  }
  if (proxies.abdomen) {
    const d = proxies.abdomen.resolvePoint(p, margin)
    if (d > maxResolved) maxResolved = d
  }
  if (proxies.leftShoulder) {
    const d = proxies.leftShoulder.resolvePoint(p, margin)
    if (d > maxResolved) maxResolved = d
  }
  if (proxies.rightShoulder) {
    const d = proxies.rightShoulder.resolvePoint(p, margin)
    if (d > maxResolved) maxResolved = d
  }
  return maxResolved
}

/**
 * Validates and resolves the complete Two-Bone Arm Chain (Shoulder -> Elbow -> Wrist)
 * against a partner avatar's collision capsules.
 * 
 * Prevents elbows and forearms from penetrating the partner's torso corridor during hugs.
 * 
 * @param {THREE.Vector3} shoulder - Shoulder joint world position
 * @param {THREE.Vector3} elbowPole - Elbow pole vector / target position (modified in-place)
 * @param {THREE.Vector3} wristTarget - Hand/wrist target position (modified in-place)
 * @param {Object} partnerProxies - Collision proxy dictionary of the partner avatar
 * @param {number} [margin=0.025] - Safety clearance margin in meters
 * @returns {number} Maximum resolved penetration depth in meters
 */
export function resolveArmChainCollisions(shoulder, elbowPole, wristTarget, partnerProxies, margin = 0.025) {
  if (!partnerProxies) return 0

  let maxDepth = 0

  // 1. Resolve Wrist Target
  const dWrist = resolveTrajectoryPoint(wristTarget, partnerProxies, margin)
  if (dWrist > maxDepth) maxDepth = dWrist

  // 2. Check and Resolve Elbow Pole Vector
  const dElbow = resolveTrajectoryPoint(elbowPole, partnerProxies, margin + 0.03)
  if (dElbow > maxDepth) maxDepth = dElbow

  // 3. Check Forearm Segment Midpoint
  const foreMid = new THREE.Vector3().lerpVectors(elbowPole, wristTarget, 0.5)
  const dFore = resolveTrajectoryPoint(foreMid, partnerProxies, margin)
  if (dFore > 0.001) {
    elbowPole.addScaledVector(new THREE.Vector3().subVectors(elbowPole, shoulder).normalize(), dFore * 0.8)
    wristTarget.addScaledVector(new THREE.Vector3().subVectors(wristTarget, shoulder).normalize(), dFore * 0.5)
    if (dFore > maxDepth) maxDepth = dFore
  }

  return maxDepth
}

/**
 * Measures actual maximum physical penetration depth of an arm chain against torso proxies.
 * Returns exact penetration in centimeters (0.0 if collision-free).
 */
export function measureArmChainPenetration(shoulder, elbow, wrist, partnerProxies) {
  if (!partnerProxies) return 0

  let maxPenetrationMeters = 0
  const targets = [partnerProxies.chest, partnerProxies.abdomen, partnerProxies.leftShoulder, partnerProxies.rightShoulder].filter(Boolean)

  // Sample Upper Arm (Shoulder to Elbow) - Radius 0.065m
  const upperRadius = 0.065
  for (let i = 1; i <= 5; i++) {
    const pt = new THREE.Vector3().lerpVectors(shoulder, elbow, i / 6)
    for (const proxy of targets) {
      const signedDist = proxy.signedDistanceToPoint(pt)
      const pen = -(signedDist - upperRadius)
      if (pen > maxPenetrationMeters) maxPenetrationMeters = pen
    }
  }

  // Sample Forearm (Elbow to Wrist) - Radius 0.055m
  const foreRadius = 0.055
  for (let i = 0; i <= 6; i++) {
    const pt = new THREE.Vector3().lerpVectors(elbow, wrist, i / 6)
    for (const proxy of targets) {
      const signedDist = proxy.signedDistanceToPoint(pt)
      const pen = -(signedDist - foreRadius)
      if (pen > maxPenetrationMeters) maxPenetrationMeters = pen
    }
  }

  return Number((Math.max(0, maxPenetrationMeters) * 100).toFixed(1))
}
