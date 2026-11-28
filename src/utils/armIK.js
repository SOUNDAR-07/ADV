/**
 * Biomechanical Two-Bone Arm Inverse Kinematics (IK), Hand Grasp & Interaction Solver
 * Phase 2D.4 — Human Animation Reconstruction and Motion-Based Interaction System
 * 
 * Provides:
 * 1. Analytical 3D Two-Bone Arm IK solver with elbow pole vector guidance
 * 2. Biomechanical 15-joint individual finger posture solver (knuckles, splay, grip wrap)
 * 3. Shared contact frame generator with anatomical joint limits for Wave, Clap, Handshake, Hug, High-Five
 * 4. Actual palm center and surface contact telemetry
 */

import * as THREE from 'three'
import {
  resolveTrajectoryPoint,
  updateAvatarCollisionProxies,
  checkSegmentAgainstProxies,
  resolveArmChainCollisions,
  measureArmChainPenetration
} from './collisionProxies.js'

// Biomechanical Wrist-to-Palm Center Offsets derived from knuckle bone hierarchy
export const PALM_OFFSET_PLAYER = new THREE.Vector3(0.012, 0.076, 0.006)
export const PALM_OFFSET_CREATOR = new THREE.Vector3(0.011, 0.071, 0.006)

/**
 * Computes exact world-space position of a hand's palm center after bone matrix updates.
 */
export function getPalmWorldPosition(handBone, isCreator, out = new THREE.Vector3()) {
  if (!handBone) return out.set(0, 0, 0)
  handBone.updateMatrixWorld(true)
  const offset = isCreator ? PALM_OFFSET_CREATOR : PALM_OFFSET_PLAYER
  return out.copy(offset).applyMatrix4(handBone.matrixWorld)
}

/**
 * Solves anatomically calibrated individual finger joints (15 bones per hand).
 * Prevents stiff flat board fingers and implements authentic grasping and relaxing.
 */
export function solveHandFingerPosture(bones, restTransforms, side = 'Right', poseType = 'relaxed', blendWeight = 1.0) {
  if (!bones || !restTransforms) return

  const prefix = side === 'Right' ? 'RightHand' : 'LeftHand'
  const sign = side === 'Right' ? 1.0 : -1.0

  // Calibrated joint flexion angles [knuckle (Joint1), middle (Joint2), tip (Joint3)]
  let fingerAngles = {
    Index: [0.18, 0.22, 0.16],
    Middle: [0.22, 0.28, 0.20],
    Ring: [0.26, 0.35, 0.24],
    Pinky: [0.32, 0.44, 0.28],
    Thumb: [0.18, 0.24, 0.18]
  }

  // Lateral knuckle splay (abduction / adduction around local Z)
  let splayAngles = {
    Index: 0.04 * sign,
    Middle: 0.0,
    Ring: -0.03 * sign,
    Pinky: -0.08 * sign
  }

  if (poseType === 'point') {
    // Index finger extended straight forward, remaining fingers curled
    fingerAngles = {
      Index: [0.04, 0.05, 0.04],
      Middle: [0.75, 1.15, 0.60],
      Ring: [0.75, 1.15, 0.60],
      Pinky: [0.70, 1.10, 0.55],
      Thumb: [0.35, 0.40, 0.25]
    }
  } else if (poseType === 'wave') {
    // Relaxed cascading fingers with soft natural curvature, NEVER rigid boards
    fingerAngles = {
      Index: [0.14, 0.18, 0.14],
      Middle: [0.18, 0.24, 0.18],
      Ring: [0.24, 0.32, 0.22],
      Pinky: [0.30, 0.40, 0.26],
      Thumb: [0.16, 0.20, 0.14]
    }
  } else if (poseType === 'clap') {
    // Cupped fingers at contact, preventing penetration
    fingerAngles = {
      Index: [0.24, 0.32, 0.20],
      Middle: [0.26, 0.36, 0.22],
      Ring: [0.28, 0.38, 0.24],
      Pinky: [0.30, 0.40, 0.26],
      Thumb: [0.26, 0.32, 0.20]
    }
  } else if (poseType === 'handshake') {
    // Biomechanical grip wrap around partner's hand
    fingerAngles = {
      Index: [0.72, 1.10, 0.60],
      Middle: [0.76, 1.18, 0.62],
      Ring: [0.74, 1.14, 0.58],
      Pinky: [0.70, 1.08, 0.54],
      Thumb: [0.40, 0.48, 0.28] // thumb drapes gently over the dorsal grip
    }
  } else if (poseType === 'hug') {
    // Gentle curved fingers following partner back curvature
    fingerAngles = {
      Index: [0.28, 0.36, 0.24],
      Middle: [0.30, 0.40, 0.26],
      Ring: [0.32, 0.42, 0.28],
      Pinky: [0.34, 0.44, 0.30],
      Thumb: [0.22, 0.28, 0.20]
    }
  } else if (poseType === 'highfive') {
    // Flat open hand with natural splay
    fingerAngles = {
      Index: [0.06, 0.08, 0.05],
      Middle: [0.05, 0.07, 0.05],
      Ring: [0.06, 0.08, 0.06],
      Pinky: [0.08, 0.10, 0.08],
      Thumb: [0.12, 0.15, 0.10]
    }
    splayAngles = {
      Index: 0.06 * sign,
      Middle: 0.0,
      Ring: -0.05 * sign,
      Pinky: -0.10 * sign
    }
  }

  const _qFinger = new THREE.Quaternion()
  const _eFinger = new THREE.Euler(0, 0, 0, 'YXZ')

  // Apply to fingers (Index, Middle, Ring, Pinky)
  ;['Index', 'Middle', 'Ring', 'Pinky'].forEach((f) => {
    const curls = fingerAngles[f]
    const splay = splayAngles[f] || 0
    ;['1', '2', '3'].forEach((j, idx) => {
      const b = bones[`${prefix}${f}${j}`]
      const rest = restTransforms[`${prefix}${f}${j}`]
      if (b && rest) {
        const curlX = curls[idx] * blendWeight
        const splayZ = (idx === 0 ? splay : 0) * blendWeight
        _eFinger.set(curlX, 0, splayZ, 'YXZ')
        _qFinger.setFromEuler(_eFinger)
        b.quaternion.copy(rest.quaternion).multiply(_qFinger)
      }
    })
  })

  // Apply to Thumb (Thumb1, Thumb2, Thumb3)
  const thumbCurls = fingerAngles.Thumb
  ;['1', '2', '3'].forEach((j, idx) => {
    const b = bones[`${prefix}Thumb${j}`]
    const rest = restTransforms[`${prefix}Thumb${j}`]
    if (b && rest) {
      const curl = thumbCurls[idx] * blendWeight
      _eFinger.set(curl * 0.7, -curl * 0.4 * sign, -curl * 0.8 * sign, 'YXZ')
      _qFinger.setFromEuler(_eFinger)
      b.quaternion.copy(rest.quaternion).multiply(_qFinger)
    }
  })
}

/**
 * Computes desired hand world orientation for physical contacts (Handshake, High-Five).
 */
export function computeHandContactOrientation(interactionType, isCreator, normD, side) {
  const m = new THREE.Matrix4()
  const x = new THREE.Vector3()
  const y = new THREE.Vector3()
  const z = new THREE.Vector3()

  if (interactionType === 'handshake') {
    // Fingers (local +Y) point along line of sight with slight upward pitch (0.12 rad)
    const dir = isCreator ? normD.clone().negate() : normD.clone()
    y.copy(dir).multiplyScalar(Math.cos(0.12)).addScaledVector(new THREE.Vector3(0, 1, 0), Math.sin(0.12)).normalize()

    // Palm normal (local +Z): Player's palm faces -side; Creator's palm faces +side
    z.copy(side).multiplyScalar(isCreator ? 1.0 : -1.0).normalize()

    // Thumb axis (local +X) = cross(y, z)
    x.crossVectors(y, z).normalize()
    y.crossVectors(z, x).normalize()

    m.makeBasis(x, y, z)
  } else if (interactionType === 'highfive') {
    // Fingers (local +Y) point up
    y.set(0, 1, 0)
    // Palm normal (local +Z) faces partner along normD
    z.copy(normD).multiplyScalar(isCreator ? -1.0 : 1.0).normalize()
    // Thumb axis (local +X) = cross(y, z)
    x.crossVectors(y, z).normalize()
    y.crossVectors(z, x).normalize()

    m.makeBasis(x, y, z)
  }

  const q = new THREE.Quaternion().setFromRotationMatrix(m)
  return { matrix: m, quaternion: q }
}

const _vShoulderWorld = new THREE.Vector3()
const _vElbowRestWorld = new THREE.Vector3()
const _vHandRestWorld = new THREE.Vector3()
const _vDVec = new THREE.Vector3()
const _vDHat = new THREE.Vector3()
const _vClampedTarget = new THREE.Vector3()
const _vVPole = new THREE.Vector3()
const _vProj = new THREE.Vector3()
const _vPHat = new THREE.Vector3()
const _vElbowTargetWorld = new THREE.Vector3()
const _mParentInv = new THREE.Matrix4()
const _vShoulderLocal = new THREE.Vector3()
const _vElbowLocal = new THREE.Vector3()
const _vDesiredUpperDirLocal = new THREE.Vector3()
const _vBoneDirLocal = new THREE.Vector3()
const _qUpper = new THREE.Quaternion()
const _mUpperInv = new THREE.Matrix4()
const _vTargetInUpper = new THREE.Vector3()
const _vDirFromElbowToTarget = new THREE.Vector3()
const _vForeBoneDirLocal = new THREE.Vector3()
const _qFore = new THREE.Quaternion()
const _vSolvedHandWorld = new THREE.Vector3()

/**
 * Solves analytical Two-Bone IK for an arm chain (upperArmBone -> foreArmBone -> handBone).
 */
export function solveTwoBoneArmIK(upperBone, foreBone, handBone, targetWorld, poleWorld, weight = 1.0) {
  if (!upperBone || !foreBone || !handBone || !upperBone.parent) {
    return { solvedHandWorld: new THREE.Vector3(), elbowWorld: new THREE.Vector3(), errorCm: 0 }
  }

  upperBone.parent.updateMatrixWorld(true)

  upperBone.getWorldPosition(_vShoulderWorld)
  foreBone.getWorldPosition(_vElbowRestWorld)
  handBone.getWorldPosition(_vHandRestWorld)

  const L1 = foreBone.position.length()
  const L2 = handBone.position.length()

  _vDVec.subVectors(targetWorld, _vShoulderWorld)
  let d = _vDVec.length()
  const maxReach = (L1 + L2) * 0.998
  const minReach = Math.abs(L1 - L2) * 1.002
  d = Math.max(minReach, Math.min(maxReach, d))

  _vDHat.copy(_vDVec).normalize()
  _vClampedTarget.copy(_vShoulderWorld).addScaledVector(_vDHat, d)

  const cosAlpha = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))
  const alpha = Math.acos(cosAlpha)

  _vVPole.subVectors(poleWorld, _vShoulderWorld)
  const poleDotD = _vVPole.dot(_vDHat)
  _vProj.copy(_vDHat).multiplyScalar(poleDotD)
  _vPHat.subVectors(_vVPole, _vProj)
  if (_vPHat.lengthSq() < 1e-6) {
    _vPHat.set(0, -1, 0)
  } else {
    _vPHat.normalize()
  }

  _vElbowTargetWorld.copy(_vShoulderWorld)
    .addScaledVector(_vDHat, L1 * Math.cos(alpha))
    .addScaledVector(_vPHat, L1 * Math.sin(alpha))

  // 1. Solve Upper Arm rotation in parent bone frame
  _mParentInv.copy(upperBone.parent.matrixWorld).invert()
  _vShoulderLocal.copy(_vShoulderWorld).applyMatrix4(_mParentInv)
  _vElbowLocal.copy(_vElbowTargetWorld).applyMatrix4(_mParentInv)
  _vDesiredUpperDirLocal.subVectors(_vElbowLocal, _vShoulderLocal).normalize()

  _vBoneDirLocal.copy(foreBone.position).normalize()
  _qUpper.setFromUnitVectors(_vBoneDirLocal, _vDesiredUpperDirLocal)

  if (weight < 0.999) {
    upperBone.quaternion.slerp(_qUpper, weight)
  } else {
    upperBone.quaternion.copy(_qUpper)
  }
  upperBone.updateMatrixWorld(true)

  // 2. Solve Forearm rotation in upperArm bone frame
  _mUpperInv.copy(upperBone.matrixWorld).invert()
  _vTargetInUpper.copy(_vClampedTarget).applyMatrix4(_mUpperInv)
  _vDirFromElbowToTarget.subVectors(_vTargetInUpper, foreBone.position).normalize()

  _vForeBoneDirLocal.copy(handBone.position).normalize()
  _qFore.setFromUnitVectors(_vForeBoneDirLocal, _vDirFromElbowToTarget)

  if (weight < 0.999) {
    foreBone.quaternion.slerp(_qFore, weight)
  } else {
    foreBone.quaternion.copy(_qFore)
  }
  foreBone.updateMatrixWorld(true)

  handBone.getWorldPosition(_vSolvedHandWorld)
  const rawDist = _vClampedTarget.distanceTo(_vSolvedHandWorld)
  const errorCm = Number.isFinite(rawDist) ? rawDist * 100 : 0

  return {
    solvedHandWorld: _vSolvedHandWorld.clone(),
    elbowWorld: _vElbowTargetWorld.clone(),
    errorCm
  }
}

/**
 * 10-Stage Waypoint Trajectory Generator for Natural Collision-Free Hug Embrace (Phase 2E.1)
 *
 * Flared lateral corridor prevents arms from penetrating the coronal plane or ribcage.
 */
export function computeHugWristWaypoint(p, isCreator, isRightArm, pPos, cPos) {
  const pVec = new THREE.Vector3(pPos.x, pPos.y, pPos.z)
  const cVec = new THREE.Vector3(cPos.x, cPos.y, cPos.z)
  const forward = new THREE.Vector3().subVectors(isCreator ? pVec : cVec, isCreator ? cVec : pVec)
  const dist = Math.max(0.44, forward.length())
  forward.normalize()

  // Lateral axis to actor's right
  const side = new THREE.Vector3(forward.z, 0, -forward.x)
  const myPos = isCreator ? cVec : pVec

  // Lateral direction: Right arm (+1) goes to actor's right, Left arm (-1) goes to actor's left
  const lateralSign = isRightArm ? 1.0 : -1.0
  const isHighArm = isRightArm // Right arm passes over partner's left shoulder; Left arm wraps under partner's right arm

  // Rest position at actor's flank
  const restY = 0.85
  const restLateral = lateralSign * 0.22
  const restForward = 0.05

  // Clasp position on partner's back:
  // Using dist * 0.82 ensures wrist target is at partner's back without over-extending arm beyond 0.56m (Phase 2F)
  const claspY = isHighArm ? 1.28 : 1.12
  const claspLateral = lateralSign * (isHighArm ? 0.07 : 0.05)
  const claspForward = dist * 0.82 + (isHighArm ? 0.03 : 0.01)

  // Peak lateral flare (exterior clearance corridor well outside partner's ribs)
  const flareY = isHighArm ? 1.24 : 1.08
  const flareLateral = lateralSign * 0.32
  const flareForward = dist * 0.48

  let curY = restY
  let curLat = restLateral
  let curFwd = restForward

  if (p <= 0.15) {
    // 1. Approach & arm lift
    const t = p / 0.15
    curY = THREE.MathUtils.lerp(restY, flareY * 0.9, t)
    curLat = THREE.MathUtils.lerp(restLateral, flareLateral, t)
    curFwd = THREE.MathUtils.lerp(restForward, flareForward * 0.4, t)
  } else if (p <= 0.38) {
    // 2. Lateral corridor flaring (reaching outside partner flanks)
    const t = (p - 0.15) / 0.23
    curY = THREE.MathUtils.lerp(flareY * 0.9, flareY, t)
    curLat = THREE.MathUtils.lerp(flareLateral, flareLateral * 1.02, t)
    curFwd = THREE.MathUtils.lerp(flareForward * 0.4, flareForward, t)
  } else if (p <= 0.50) {
    // 3. Smooth inward curving around partner's flanks onto back
    const t = (p - 0.38) / 0.12
    curY = THREE.MathUtils.lerp(flareY, claspY, t)
    curLat = THREE.MathUtils.lerp(flareLateral * 1.02, claspLateral, t)
    curFwd = THREE.MathUtils.lerp(flareForward, claspForward, t)
  } else if (p <= 0.75) {
    // 4. Clasp hold with subtle breathing sway
    const breath = Math.sin(p * 20.0) * 0.003
    curY = claspY + breath
    curLat = claspLateral
    curFwd = claspForward + breath
  } else if (p <= 0.88) {
    // 5. Release outward back to lateral clearance space
    const t = (p - 0.75) / 0.13
    curY = THREE.MathUtils.lerp(claspY, flareY, t)
    curLat = THREE.MathUtils.lerp(claspLateral, flareLateral, t)
    curFwd = THREE.MathUtils.lerp(claspForward, flareForward, t)
  } else {
    // 6. Return smoothly to rest at actor's flanks
    const t = (p - 0.88) / 0.12
    curY = THREE.MathUtils.lerp(flareY, restY, t)
    curLat = THREE.MathUtils.lerp(flareLateral, restLateral, t)
    curFwd = THREE.MathUtils.lerp(flareForward, restForward, t)
  }

  const wristTarget = new THREE.Vector3().copy(myPos)
    .addScaledVector(forward, curFwd)
    .addScaledVector(side, curLat)
  wristTarget.y = curY

  // Elbow pole vector directs elbow outward naturally around partner's flanks
  const elbowPole = new THREE.Vector3().copy(myPos)
    .addScaledVector(forward, curFwd * 0.45)
    .addScaledVector(side, lateralSign * 0.36)
  elbowPole.y = isHighArm ? 1.22 : 1.06

  return { wristTarget, elbowPole }
}

/**
 * Computes world-space wrist target and elbow pole for a natural, friendly wave beside the ear/shoulder (Phase 2F).
 */
export function computeWaveTarget(actorPos, actorYaw, time) {
  const wavePhase = time * 6.5
  const waveOscX = Math.sin(wavePhase) * 0.042
  const waveOscY = Math.cos(wavePhase * 2.0) * 0.012

  const sinY = Math.sin(actorYaw)
  const cosY = Math.cos(actorYaw)

  // Local wave target: X = -0.34 (to right side of head), Y = 1.62 (ear/temple level), Z = 0.12 (in front of coronal plane)
  const localTargetX = -0.34 + waveOscX
  const localTargetY = 1.62 + waveOscY
  const localTargetZ = 0.12

  const wristTarget = new THREE.Vector3(
    actorPos.x + localTargetX * cosY + localTargetZ * sinY,
    actorPos.y + localTargetY,
    actorPos.z - localTargetX * sinY + localTargetZ * cosY
  )

  // Local elbow pole: flared outward and down to right side
  const localPoleX = -0.45
  const localPoleY = 1.30
  const localPoleZ = 0.04

  const elbowPole = new THREE.Vector3(
    actorPos.x + localPoleX * cosY + localPoleZ * sinY,
    actorPos.y + localPoleY,
    actorPos.z - localPoleX * sinY + localPoleZ * cosY
  )

  const wristTilt = Math.sin(wavePhase) * 0.18

  return { wristTarget, elbowPole, wristTilt }
}

/**
 * Calculates biomechanical contact targets and postures for dual character interactions.
 */
export function calculateInteractionTargets(interactionType, progress, time, pPos, cPos, pBones, cBones, pProxies = null, cProxies = null) {
  const px = Number.isFinite(pPos?.x) ? pPos.x : 0
  const pz = Number.isFinite(pPos?.z) ? pPos.z : 0
  const cx = Number.isFinite(cPos?.x) ? cPos.x : 0
  const cz = Number.isFinite(cPos?.z) ? cPos.z : 0.8

  const midX = (px + cx) * 0.5
  const midZ = (pz + cz) * 0.5

  const dx = cx - px
  const dz = cz - pz
  const dist = Math.hypot(dx, dz) || 0.8
  const normDx = dx / dist
  const normDz = dz / dist

  const sideX = -normDz
  const sideZ = normDx

  const vNormD = new THREE.Vector3(normDx, 0, normDz)
  const vSide = new THREE.Vector3(sideX, 0, sideZ)

  const result = {
    type: interactionType,
    progress,
    sharedContactPoint: new THREE.Vector3(midX, 1.15, midZ),
    player: {
      rightWristTarget: new THREE.Vector3(),
      rightElbowPole: new THREE.Vector3(),
      rightHandWorldRotation: null,
      leftWristTarget: new THREE.Vector3(),
      leftElbowPole: new THREE.Vector3(),
      leftHandWorldRotation: null,
      torsoLeanPitch: 0,
      headPitch: 0,
      headYaw: 0,
      headRoll: 0,
      fingerPose: 'relaxed',
      isContactFrame: false
    },
    creator: {
      rightWristTarget: new THREE.Vector3(),
      rightElbowPole: new THREE.Vector3(),
      rightHandWorldRotation: null,
      leftWristTarget: new THREE.Vector3(),
      leftElbowPole: new THREE.Vector3(),
      leftHandWorldRotation: null,
      torsoLeanPitch: 0,
      headPitch: 0,
      headYaw: 0,
      headRoll: 0,
      fingerPose: 'relaxed',
      isContactFrame: false
    }
  }

  // -------------------------------------------------------------
  // 1. HANDSHAKE: Horizontal extension at belt height (Y = 1.06m) with 2-3 gentle pumps (Phase 2F)
  // -------------------------------------------------------------
  if (interactionType === 'handshake') {
    let pumpY = 0
    if (progress > 0.18 && progress < 0.86) {
      const pumpProgress = (progress - 0.18) / 0.68
      pumpY = Math.sin(pumpProgress * Math.PI * 2 * 2.5) * 0.025
    }

    const contactY = 1.06 + pumpY
    const contactX = midX + sideX * 0.03
    const contactZ = midZ + sideZ * 0.03
    result.sharedContactPoint.set(contactX, contactY, contactZ)

    const rotP = computeHandContactOrientation('handshake', false, vNormD, vSide)
    const rotC = computeHandContactOrientation('handshake', true, vNormD, vSide)

    result.player.rightHandWorldRotation = rotP.quaternion
    result.creator.rightHandWorldRotation = rotC.quaternion

    const offsetP = PALM_OFFSET_PLAYER.clone().applyQuaternion(rotP.quaternion)
    result.player.rightWristTarget.copy(result.sharedContactPoint).sub(offsetP)

    result.player.rightElbowPole.set(
      pPos.x + sideX * 0.28 + normDx * 0.12,
      contactY - 0.20,
      pPos.z + sideZ * 0.28 + normDz * 0.12
    )
    result.player.torsoLeanPitch = 0.05
    result.player.headPitch = 0.06 + Math.sin(time * 5.0) * 0.015
    result.player.fingerPose = 'handshake'
    result.player.isContactFrame = progress > 0.18 && progress < 0.86

    // Relaxed Left Arm posture for Player
    result.player.leftWristTarget.set(pPos.x - sideX * 0.22, 0.88, pPos.z - sideZ * 0.22)
    result.player.leftElbowPole.set(pPos.x - sideX * 0.28, 1.10, pPos.z - sideZ * 0.28 - normDx * 0.08)

    const offsetC = PALM_OFFSET_CREATOR.clone().applyQuaternion(rotC.quaternion)
    result.creator.rightWristTarget.copy(result.sharedContactPoint).sub(offsetC)

    result.creator.rightElbowPole.set(
      cPos.x - sideX * 0.28 - normDx * 0.12,
      contactY - 0.20,
      cPos.z - sideZ * 0.28 - normDz * 0.12
    )
    result.creator.torsoLeanPitch = 0.05
    result.creator.headPitch = 0.06 + Math.sin(time * 5.0) * 0.015
    result.creator.fingerPose = 'handshake'
    result.creator.isContactFrame = progress > 0.18 && progress < 0.86

    // Relaxed Left Arm posture for Creator
    result.creator.leftWristTarget.set(cPos.x + sideX * 0.22, 0.88, cPos.z + sideZ * 0.22)
    result.creator.leftElbowPole.set(cPos.x + sideX * 0.28, 1.10, cPos.z + sideZ * 0.28 + normDx * 0.08)
  }

  // -------------------------------------------------------------
  // 2. HUG: Lateral stagger, zero-gap torso contact, 4-arm wrap around scapula and mid-back
  // -------------------------------------------------------------
  else if (interactionType === 'hug') {
    result.sharedContactPoint.set(midX, 1.30, midZ)

    // Dynamic lean & stagger envelope: ramps in [0, 0.25], holds [0.25, 0.75], uncurls cleanly [0.75, 1.0]
    const hugEnvelope = progress < 0.25
      ? (progress / 0.25)
      : (progress > 0.75 ? Math.max(0, 1.0 - (progress - 0.75) / 0.25) : 1.0)

    const torsoLean = 0.08 * hugEnvelope
    result.player.torsoLeanPitch = torsoLean
    result.creator.torsoLeanPitch = torsoLean

    // Lateral head stagger: heads nestle over opposite shoulders without nose/forehead clashing
    result.player.headRoll = 0.12 * hugEnvelope
    result.player.headPitch = 0.04 * hugEnvelope
    result.creator.headRoll = -0.12 * hugEnvelope
    result.creator.headPitch = 0.04 * hugEnvelope

    // Compute flared, exterior clearance waypoints for all 4 arms
    const pRight = computeHugWristWaypoint(progress, false, true, pPos, cPos)
    const pLeft = computeHugWristWaypoint(progress, false, false, pPos, cPos)
    const cRight = computeHugWristWaypoint(progress, true, true, pPos, cPos)
    const cLeft = computeHugWristWaypoint(progress, true, false, pPos, cPos)

    result.player.rightWristTarget.copy(pRight.wristTarget)
    result.player.rightElbowPole.copy(pRight.elbowPole)
    result.player.leftWristTarget.copy(pLeft.wristTarget)
    result.player.leftElbowPole.copy(pLeft.elbowPole)

    result.creator.rightWristTarget.copy(cRight.wristTarget)
    result.creator.rightElbowPole.copy(cRight.elbowPole)
    result.creator.leftWristTarget.copy(cLeft.wristTarget)
    result.creator.leftElbowPole.copy(cLeft.elbowPole)

    // Volumetric Full Arm-Chain Collision Resolution (Phase 2F)
    // Ensures shoulder-to-elbow, elbow-to-wrist, and hand segments remain outside the partner's torso
    const pShoulderR = new THREE.Vector3(pPos.x + sideX * 0.18, 1.38, pPos.z + sideZ * 0.18)
    const pShoulderL = new THREE.Vector3(pPos.x - sideX * 0.18, 1.38, pPos.z - sideZ * 0.18)
    const cShoulderR = new THREE.Vector3(cPos.x - sideX * 0.18, 1.38, cPos.z - sideZ * 0.18)
    const cShoulderL = new THREE.Vector3(cPos.x + sideX * 0.18, 1.38, cPos.z + sideZ * 0.18)

    if (cProxies) {
      resolveArmChainCollisions(pShoulderR, result.player.rightElbowPole, result.player.rightWristTarget, cProxies, 0.025)
      resolveArmChainCollisions(pShoulderL, result.player.leftElbowPole, result.player.leftWristTarget, cProxies, 0.025)
    }
    if (pProxies) {
      resolveArmChainCollisions(cShoulderR, result.creator.rightElbowPole, result.creator.rightWristTarget, pProxies, 0.025)
      resolveArmChainCollisions(cShoulderL, result.creator.leftElbowPole, result.creator.leftWristTarget, pProxies, 0.025)
    }

    result.player.fingerPose = 'hug'
    result.creator.fingerPose = 'hug'
    result.player.isContactFrame = progress > 0.35 && progress < 0.80
    result.creator.isContactFrame = progress > 0.35 && progress < 0.80
  }

  // -------------------------------------------------------------
  // 3. HIGH-FIVE: Shared overhead contact at Y = 1.66m with recoil impulse & audio trigger (Phase 2F)
  // -------------------------------------------------------------
  else if (interactionType === 'highfive') {
    let recoil = 0
    if (progress > 0.48 && progress < 0.72) {
      recoil = Math.sin((progress - 0.48) / 0.24 * Math.PI) * 0.030
    }

    const contactY = 1.66 + (progress < 0.48 ? (progress / 0.48) * 0.04 : 0)
    const contactX = midX + sideX * 0.03
    const contactZ = midZ + sideZ * 0.03
    result.sharedContactPoint.set(contactX, contactY, contactZ)

    const rotP = computeHandContactOrientation('highfive', false, vNormD, vSide)
    const rotC = computeHandContactOrientation('highfive', true, vNormD, vSide)

    result.player.rightHandWorldRotation = rotP.quaternion
    result.creator.rightHandWorldRotation = rotC.quaternion

    const offsetP = PALM_OFFSET_PLAYER.clone().applyQuaternion(rotP.quaternion)
    result.player.rightWristTarget.copy(result.sharedContactPoint).sub(offsetP)
    result.player.rightWristTarget.x -= normDx * recoil
    result.player.rightWristTarget.z -= normDz * recoil

    result.player.rightElbowPole.set(
      pPos.x + sideX * 0.32 + normDx * 0.14,
      1.40,
      pPos.z + sideZ * 0.32 + normDz * 0.14
    )
    result.player.torsoLeanPitch = -0.02
    result.player.headPitch = -0.12
    result.player.fingerPose = 'highfive'
    result.player.isContactFrame = progress >= 0.47 && progress <= 0.53

    // Dynamic Left Arm counter-balance for Player
    result.player.leftWristTarget.set(pPos.x - sideX * 0.22, 0.86, pPos.z - sideZ * 0.22 - normDx * 0.06)
    result.player.leftElbowPole.set(pPos.x - sideX * 0.28, 1.05, pPos.z - sideZ * 0.28 - normDx * 0.12)

    const offsetC = PALM_OFFSET_CREATOR.clone().applyQuaternion(rotC.quaternion)
    result.creator.rightWristTarget.copy(result.sharedContactPoint).sub(offsetC)
    result.creator.rightWristTarget.x += normDx * recoil
    result.creator.rightWristTarget.z += normDz * recoil

    result.creator.rightElbowPole.set(
      cPos.x - sideX * 0.32 - normDx * 0.14,
      1.40,
      cPos.z - sideZ * 0.32 - normDz * 0.14
    )
    result.creator.torsoLeanPitch = -0.02
    result.creator.headPitch = -0.12
    result.creator.fingerPose = 'highfive'
    result.creator.isContactFrame = progress >= 0.47 && progress <= 0.53

    // Dynamic Left Arm counter-balance for Creator
    result.creator.leftWristTarget.set(cPos.x + sideX * 0.22, 0.86, cPos.z + sideZ * 0.22 + normDx * 0.06)
    result.creator.leftElbowPole.set(cPos.x + sideX * 0.28, 1.05, cPos.z + sideZ * 0.28 + normDx * 0.12)
  }

  return result
}
