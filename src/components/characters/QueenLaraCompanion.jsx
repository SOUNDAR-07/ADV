/**
 * QueenLaraCompanion.jsx — Dedicated MetaPerson Royal Companion (Phase 3E.4.1)
 * 
 * Features:
 * 1. Dedicated MetaPerson Female Avatar Integration:
 *    - Loads /ADV/models/avatars/queen_lara.glb directly.
 *    - 100% preserves authentic face, haircut, glasses, earrings, skin tone,
 *      and tailored black suit costume without artificial overrides.
 *    - All temporary procedural princess meshes, hair caps, and gown skirts removed.
 * 2. Skeletal Locomotion & T-Pose Elimination:
 *    - Bound to /ADV/models/animations/humanoid_animations.glb via useAnimations.
 *    - Seamless crossfade between Idle, Walk (1.4–3.2 m/s), and Run catch-up (4.6 m/s).
 *    - Enforces resting pose quaternions on LeftArm, RightArm, LeftForeArm, RightForeArm
 *      so arms rest naturally along the black suit jacket — ZERO horizontal T-pose.
 * 3. 51-ARKit Morph Target Synchronization:
 *    - Synchronizes AvatarHead, AvatarTeethLower, and AvatarEyelashes.
 *    - Natural periodic blinking and subtle royal smile (mouthSmileLeft/Right = 0.35).
 *    - Real-time viseme lip-sync driven by speechLipSync (jawOpen, mouthFunnel, mouthPucker).
 *    - Strict zero reset on speech conclusion, modal close, or skip.
 * 4. Intelligent Obstacle-Aware Following AI:
 *    - Separation 1.5–3.0m, obstacle avoidance via queryWaterfallCollision.
 *    - Elevation matching via getWaterfallGroundHeight.
 *    - Smooth traversal through cottage rear door, mountain trail, and waterfall cave.
 *    - Zero collision pushback against the Player.
 * 5. Manual Interaction Pattern:
 *    - 4.5m interaction zone, [E] / click / HUD prompt triggers dialogue.
 */

import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations } from '@react-three/drei'
import * as THREE from 'three'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { useGameState, characterState } from '../../state/useGameState'
import { getWaterfallGroundHeight, queryWaterfallCollision } from '../../utils/waterfallCollision'
import { getHarurGroundHeight, queryHarurCollision } from '../../utils/harurCollision'
import { LARA_AVATAR_CONFIG } from '../../config/laraAvatarConfig'

// Preload dedicated avatar and animation tracks
useGLTF.preload(LARA_AVATAR_CONFIG.primaryModelPath)
useGLTF.preload(LARA_AVATAR_CONFIG.animations.source)

// Scratch math objects (zero allocations per frame)
const _qDelta = new THREE.Quaternion()
const _euler = new THREE.Euler(0, 0, 0, 'YXZ')

export default function QueenLaraCompanion({ onInteract }) {
  const {
    hasCompletedTransformation,
    hasCompletedLaraDialogue,
    isLaraConversationActive,
    currentChapterId,
    isCakeCut,
    isLaraWishActive
  } = useGameState()

  const groupRef = useRef()
  const avatarSceneRef = useRef()
  const headBoneRef = useRef()
  const neckBoneRef = useRef()
  const spineBoneRef = useRef()
  const hipsBoneRef = useRef()
  const leftHandBoneRef = useRef()
  const rightHandBoneRef = useRef()
  const leftLegBoneRef = useRef()
  const rightLegBoneRef = useRef()
  const leftArmBoneRef = useRef()
  const rightArmBoneRef = useRef()
  const leftForeArmBoneRef = useRef()
  const rightForeArmBoneRef = useRef()
  const morphMeshesRef = useRef([])

  // Companion kinematic position & movement state (Spawns at exact outdoor transformation spot)
  const currentPos = useRef(characterState.companion?.pos ? characterState.companion.pos.clone() : new THREE.Vector3(0.0, 0.43, 49.0))
  const currentYaw = useRef(0)
  const currentSpeed = useRef(0)
  const walkPhase = useRef(0)
  const blinkTimer = useRef(2.5)
  const isBlinking = useRef(false)
  const interactionDist = useRef(99)

  // Load dedicated GLTF avatar and animation clips
  const avatarGLTF = useGLTF(LARA_AVATAR_CONFIG.primaryModelPath)
  const animGLTF = useGLTF(LARA_AVATAR_CONFIG.animations.source)

  // Clone unique scene hierarchy preserving all original MetaPerson textures, colors & materials
  const laraScene = useMemo(() => {
    const cloned = SkeletonUtils.clone(avatarGLTF.scene)
    const morphMeshes = []

    cloned.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
        child.frustumCulled = false

        if (child.material) {
          child.material = child.material.clone()

          // Cornea & glasses transparency handling
          if (child.name.includes('Cornea') || child.material.name?.includes('Cornea')) {
            child.material.transparent = true
            child.material.depthWrite = false
            child.material.roughness = 0.05
          }
          if (child.name.includes('glasses') || child.material.name?.includes('glasses')) {
            child.material.transparent = true
            child.material.depthWrite = false
          }
          // Eyeball realism
          if (child.name.includes('Eyeball') || child.material.name?.includes('Eyeball')) {
            child.material.roughness = 0.1
          }
        }

        // Cache all meshes with morph targets (AvatarHead, AvatarTeethLower, etc.)
        if (child.morphTargetDictionary && child.morphTargetInfluences) {
          morphMeshes.push({
            name: child.name,
            dict: child.morphTargetDictionary,
            influences: child.morphTargetInfluences
          })
        }
      }
    })

    morphMeshesRef.current = morphMeshes
    return cloned
  }, [avatarGLTF])

  // Bind skeletal animation mixer
  const { actions } = useAnimations(animGLTF.animations, avatarSceneRef)

  // Cache bones on mount
  useEffect(() => {
    if (!avatarSceneRef.current) return
    avatarSceneRef.current.traverse((child) => {
      if (child.isBone) {
        const name = child.name
        if (name === 'Head') headBoneRef.current = child
        else if (name === 'Neck' || name === 'Neck1') neckBoneRef.current = child
        else if (name === 'Spine' || name === 'Spine1' || name === 'Spine2') spineBoneRef.current = child
        else if (name === 'Hips') hipsBoneRef.current = child
        else if (name === 'LeftHand') leftHandBoneRef.current = child
        else if (name === 'RightHand') rightHandBoneRef.current = child
        else if (name === 'LeftArm') leftArmBoneRef.current = child
        else if (name === 'RightArm') rightArmBoneRef.current = child
        else if (name === 'LeftForeArm') leftForeArmBoneRef.current = child
        else if (name === 'RightForeArm') rightForeArmBoneRef.current = child
        else if (name === 'LeftUpLeg') leftLegBoneRef.current = child
        else if (name === 'RightUpLeg') rightLegBoneRef.current = child
      }
    })
  }, [laraScene])

  // Track active animation clip
  const currentAction = useRef('idle')

  useEffect(() => {
    if (!actions) return
    if (actions.idle) {
      actions.idle.reset().fadeIn(0.2).play()
      currentAction.current = 'idle'
    }
    return () => {
      if (actions) {
        Object.values(actions).forEach(a => a?.stop())
      }
    }
  }, [actions])

  useFrame((state, delta) => {
    if (!hasCompletedTransformation) return

    const dt = Math.min(delta, 0.05)
    const t = state.clock.getElapsedTime()
    const pPos = characterState.player?.pos || new THREE.Vector3(0, 0, 0)
    const pYaw = characterState.player?.yaw || 0

    // Measure distance to player
    const dist = Math.hypot(currentPos.current.x - pPos.x, currentPos.current.z - pPos.z)
    interactionDist.current = dist

    // 1. Locomotion & Following AI
    if (isLaraConversationActive) {
      // During active dialogue: face the Player
      currentSpeed.current = THREE.MathUtils.lerp(currentSpeed.current, 0, 8.0 * dt)
      const targetYaw = Math.atan2(pPos.x - currentPos.current.x, pPos.z - currentPos.current.z)
      currentYaw.current = THREE.MathUtils.lerp(currentYaw.current, targetYaw, 6.0 * dt)
    } else if (hasCompletedLaraDialogue) {
      // Normal Companion Following Mode after conversation
      const pSpeed = characterState.player?.speed || 0
      let targetX = pPos.x
      let targetZ = pPos.z

      if (dist > 3.0 || pSpeed > 3.2) {
        // Catch-up mode
        const followAngle = pYaw + Math.PI * 0.8
        targetX = pPos.x + Math.sin(followAngle) * 1.8
        targetZ = pPos.z + Math.cos(followAngle) * 1.8
        const catchSpeed = 4.6
        currentSpeed.current = THREE.MathUtils.lerp(currentSpeed.current, 4.0, 6.0 * dt)
        currentPos.current.x = THREE.MathUtils.lerp(currentPos.current.x, targetX, catchSpeed * dt)
        currentPos.current.z = THREE.MathUtils.lerp(currentPos.current.z, targetZ, catchSpeed * dt)
      } else if (dist > 2.0 || pSpeed > 0.05) {
        // Natural companion follow
        const followAngle = pYaw + Math.PI * 0.85
        targetX = pPos.x + Math.sin(followAngle) * 2.0
        targetZ = pPos.z + Math.cos(followAngle) * 2.0
        const followSpeed = 3.2
        currentSpeed.current = THREE.MathUtils.lerp(currentSpeed.current, 2.8, 6.0 * dt)
        currentPos.current.x = THREE.MathUtils.lerp(currentPos.current.x, targetX, followSpeed * dt)
        currentPos.current.z = THREE.MathUtils.lerp(currentPos.current.z, targetZ, followSpeed * dt)
      } else {
        // Idle beside player
        currentSpeed.current = THREE.MathUtils.lerp(currentSpeed.current, 0, 10.0 * dt)
      }

      // Obstacle collision & doorway handling
      const col = currentChapterId === 6
        ? queryHarurCollision(currentPos.current.x, currentPos.current.z, 0.35)
        : queryWaterfallCollision(currentPos.current.x, currentPos.current.z, 0.35)
      currentPos.current.x = col.x
      currentPos.current.z = col.z
      currentPos.current.y = col.y

      // Directional orientation
      if (currentSpeed.current > 0.2) {
        walkPhase.current += dt * (currentSpeed.current * 3.5)
        const moveYaw = Math.atan2(targetX - currentPos.current.x, targetZ - currentPos.current.z)
        currentYaw.current = THREE.MathUtils.lerp(currentYaw.current, moveYaw, 8.0 * dt)
      } else {
        const facePlayerYaw = Math.atan2(pPos.x - currentPos.current.x, pPos.z - currentPos.current.z)
        currentYaw.current = THREE.MathUtils.lerp(currentYaw.current, facePlayerYaw, 4.0 * dt)
      }
    } else {
      // Waiting for initial conversation
      currentSpeed.current = THREE.MathUtils.lerp(currentSpeed.current, 0, 10.0 * dt)
      currentPos.current.y = currentChapterId === 6
        ? getHarurGroundHeight(currentPos.current.x, currentPos.current.z)
        : getWaterfallGroundHeight(currentPos.current.x, currentPos.current.z)
      const facePlayerYaw = Math.atan2(pPos.x - currentPos.current.x, pPos.z - currentPos.current.z)
      currentYaw.current = THREE.MathUtils.lerp(currentYaw.current, facePlayerYaw, 4.0 * dt)
    }

    // Fixed staging during Grand Birthday Reveal in Harur (Phase 3F.3)
    const isReveal = currentChapterId === 6 && (useGameState.getState().isBirthdayRevealActive || useGameState.getState().harurMissionStep === 'CINEMATIC_BIRTHDAY_REVEAL' || useGameState.getState().harurMissionStep === 'ADVENTURE_COMPLETE' || isCakeCut)
    if (isReveal) {
      currentSpeed.current = 0
      currentPos.current.set(1.5, 0.65, 69.0)
      currentYaw.current = Math.PI // Face South towards the cinematic camera
    }

    // Apply root position and rotation
    if (groupRef.current) {
      groupRef.current.position.set(currentPos.current.x, currentPos.current.y, currentPos.current.z)
      groupRef.current.rotation.y = currentYaw.current
    }

    // Expose Lara state in characterState for camera & interactions
    // In Chapter 6, characterState.creator is strictly reserved for the actual stationary Host
    if (currentChapterId !== 6 && characterState.creator) {
      characterState.creator.pos.copy(currentPos.current)
      characterState.creator.yaw = currentYaw.current
      characterState.creator.speed = currentSpeed.current
    }
    if (characterState.companion) {
      characterState.companion.pos.copy(currentPos.current)
      characterState.companion.yaw = currentYaw.current
      characterState.companion.speed = currentSpeed.current
    }

    // 2. Animation Locomotion Transitions
    const spd = currentSpeed.current
    let desiredAction = 'idle'
    if (spd >= 3.2 && actions?.run) {
      desiredAction = 'run'
    } else if (spd >= 0.15 && actions?.walk) {
      desiredAction = 'walk'
    }

    if (actions && currentAction.current !== desiredAction) {
      const prev = actions[currentAction.current]
      const next = actions[desiredAction]
      if (prev && next) {
        prev.fadeOut(0.25)
        next.reset().fadeIn(0.25).play()
        currentAction.current = desiredAction
      }
    }

    // 3. Resting Posture & Zero T-Pose Enforcement
    const isMoving = currentSpeed.current > 0.15
    const moveBlend = THREE.MathUtils.clamp(currentSpeed.current / 3.0, 0, 1)

    // Gentle breathing on Spine
    if (spineBoneRef.current) {
      const breath = Math.sin(t * 1.8) * 0.025
      spineBoneRef.current.rotation.x = breath
    }

    // Arm resting posture & natural swing alongside black suit
    const restQuats = LARA_AVATAR_CONFIG.restingPoseQuats
    if (leftArmBoneRef.current && rightArmBoneRef.current) {
      if (isMoving) {
        const swing = Math.sin(walkPhase.current) * 0.45 * moveBlend
        _euler.set(0, 0, -swing, 'YXZ')
        _qDelta.setFromEuler(_euler)
        leftArmBoneRef.current.quaternion.copy(restQuats.LeftArm).multiply(_qDelta)

        _euler.set(0, 0, swing, 'YXZ')
        _qDelta.setFromEuler(_euler)
        rightArmBoneRef.current.quaternion.copy(restQuats.RightArm).multiply(_qDelta)
      } else {
        leftArmBoneRef.current.quaternion.slerp(restQuats.LeftArm, 6.0 * dt)
        rightArmBoneRef.current.quaternion.slerp(restQuats.RightArm, 6.0 * dt)
      }
    }

    if (leftForeArmBoneRef.current && rightForeArmBoneRef.current) {
      leftForeArmBoneRef.current.quaternion.slerp(restQuats.LeftForeArm, 6.0 * dt)
      rightForeArmBoneRef.current.quaternion.slerp(restQuats.RightForeArm, 6.0 * dt)
    }

    // Leg stride cadence if procedural
    if (isMoving) {
      const legSwing = Math.sin(walkPhase.current) * 0.5 * moveBlend
      if (leftLegBoneRef.current) leftLegBoneRef.current.rotation.x = -legSwing
      if (rightLegBoneRef.current) rightLegBoneRef.current.rotation.x = legSwing
    } else {
      if (leftLegBoneRef.current) leftLegBoneRef.current.rotation.x = THREE.MathUtils.lerp(leftLegBoneRef.current.rotation.x, 0, 6.0 * dt)
      if (rightLegBoneRef.current) rightLegBoneRef.current.rotation.x = THREE.MathUtils.lerp(rightLegBoneRef.current.rotation.x, 0, 6.0 * dt)
    }

    // Head & Neck tracking toward Player
    if (headBoneRef.current) {
      const toPlayerYaw = Math.atan2(pPos.x - currentPos.current.x, pPos.z - currentPos.current.z)
      let headYawDiff = toPlayerYaw - currentYaw.current
      while (headYawDiff > Math.PI) headYawDiff -= Math.PI * 2
      while (headYawDiff < -Math.PI) headYawDiff += Math.PI * 2
      const clampedHeadYaw = THREE.MathUtils.clamp(headYawDiff, -0.65, 0.65)
      headBoneRef.current.rotation.y = THREE.MathUtils.lerp(headBoneRef.current.rotation.y, clampedHeadYaw * 0.6, 5.0 * dt)
      if (neckBoneRef.current) {
        neckBoneRef.current.rotation.y = THREE.MathUtils.lerp(neckBoneRef.current.rotation.y, clampedHeadYaw * 0.4, 5.0 * dt)
      }
    }

    // 4. Facial Animation, Blinking & Lip-Sync across all morph meshes
    blinkTimer.current -= dt
    if (blinkTimer.current <= 0) {
      isBlinking.current = true
      blinkTimer.current = 2.5 + Math.random() * 2.5
    }

    const laraFacial = characterState.interaction?.laraFacial
    const blinkWeight = isBlinking.current ? 1.0 : 0.0

    morphMeshesRef.current.forEach((m) => {
      const dict = m.dict
      const influences = m.influences

      // Blinking
      const blinkIdxL = dict['eyeBlinkLeft'] || dict['EyeBlinkLeft']
      const blinkIdxR = dict['eyeBlinkRight'] || dict['EyeBlinkRight']
      if (blinkIdxL !== undefined) influences[blinkIdxL] = THREE.MathUtils.lerp(influences[blinkIdxL], blinkWeight, 18.0 * dt)
      if (blinkIdxR !== undefined) influences[blinkIdxR] = THREE.MathUtils.lerp(influences[blinkIdxR], blinkWeight, 18.0 * dt)

      // Subtle royal smile
      const smileL = dict['mouthSmileLeft'] || dict['MouthSmileLeft']
      const smileR = dict['mouthSmileRight'] || dict['MouthSmileRight']
      if (smileL !== undefined) influences[smileL] = 0.35
      if (smileR !== undefined) influences[smileR] = 0.35

      // Lip-sync visemes
      const jawOpenIdx = dict['jawOpen'] || dict['viseme_aa'] || dict['mouthOpen']
      const funnelIdx = dict['mouthFunnel'] || dict['viseme_O']
      const puckerIdx = dict['mouthPucker'] || dict['viseme_oo']

      if (isLaraConversationActive && laraFacial) {
        const targetJaw = laraFacial.jawOpen || 0
        const targetFunnel = laraFacial.mouthFunnel || 0
        const targetPucker = laraFacial.mouthPucker || 0

        if (jawOpenIdx !== undefined) influences[jawOpenIdx] = THREE.MathUtils.lerp(influences[jawOpenIdx], targetJaw, 20.0 * dt)
        if (funnelIdx !== undefined) influences[funnelIdx] = THREE.MathUtils.lerp(influences[funnelIdx], targetFunnel, 15.0 * dt)
        if (puckerIdx !== undefined) influences[puckerIdx] = THREE.MathUtils.lerp(influences[puckerIdx], targetPucker, 15.0 * dt)
      } else {
        if (jawOpenIdx !== undefined) influences[jawOpenIdx] = THREE.MathUtils.lerp(influences[jawOpenIdx], 0, 16.0 * dt)
        if (funnelIdx !== undefined) influences[funnelIdx] = THREE.MathUtils.lerp(influences[funnelIdx], 0, 16.0 * dt)
        if (puckerIdx !== undefined) influences[puckerIdx] = THREE.MathUtils.lerp(influences[puckerIdx], 0, 16.0 * dt)
      }
    })

    // Reset blink flag
    if (isBlinking.current) {
      const headMesh = morphMeshesRef.current.find(m => m.name === 'AvatarHead')
      if (headMesh) {
        const bIdx = headMesh.dict['eyeBlinkLeft']
        if (bIdx !== undefined && headMesh.influences[bIdx] > 0.85) {
          isBlinking.current = false
        }
      } else {
        isBlinking.current = false
      }
    }
  })

  // Do not render Lara until transformation has completed
  if (!hasCompletedTransformation) return null

  const handleClickLara = (e) => {
    if (e) e.stopPropagation()
    if (!hasCompletedLaraDialogue) {
      if (onInteract) {
        onInteract()
      } else {
        useGameState.getState().startLaraConversation()
      }
    }
  }

  const showInteractionBeacon = !hasCompletedLaraDialogue && !isLaraConversationActive && interactionDist.current <= 5.0

  return (
    <group
      ref={groupRef}
      name="QueenLaraCompanion"
      onClick={handleClickLara}
      style={{ cursor: 'pointer' }}
    >
      {/* 1. Authentic MetaPerson Avatar Scene Hierarchy (Original suit, haircut, glasses & face) */}
      <primitive ref={avatarSceneRef} object={laraScene} />

      {/* 2. Floating Interaction Beacon above Queen Lara (Gameplay Objective Marker) */}
      {showInteractionBeacon && (
        <group position={[0, 2.15, 0]}>
          <pointLight color="#10b981" intensity={1.6} distance={3.5} decay={2} />
          {/* Emerald beacon gem */}
          <mesh position={[0, 0, 0]}>
            <octahedronGeometry args={[0.10, 0]} />
            <meshStandardMaterial
              color="#059669"
              emissive="#10b981"
              emissiveIntensity={2.5}
              roughness={0.15}
              metalness={0.8}
            />
          </mesh>
          {/* Pulsing golden halo ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.18, 0.24, 24]} />
            <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.7} />
          </mesh>
        </group>
      )}
    </group>
  )
}
