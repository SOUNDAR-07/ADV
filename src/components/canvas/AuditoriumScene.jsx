/**
 * Chapter 1 Scene Manager: AuditoriumScene.jsx
 * 
 * Manages the complete 3D scene execution for Chapter 1: The Retro Auditorium:
 * 1. Theatrical 1920s Art Deco auditorium environment & physical props
 * 2. Stage lighting, amber spotlights, footlights & atmospheric dust motes
 * 3. Opening cinematic sequence with establishing crane shot & walk-in greeting
 * 4. Full avatar locomotion on elevated stage (Y=0.8m), stairs, and carpeted aisles
 * 5. Accurate physical collision prevention for walls, seat rows, stage apron, and locked door
 * 6. Interactive story objectives: Golden Key collection & Backstage Door unlocking
 * 7. Companion AI pathing and footstep audio synchronization
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import RetroAuditorium from '../environments/RetroAuditorium'
import { queryAuditoriumCollision } from '../../utils/auditoriumCollision'
import AuditoriumLighting from '../environments/AuditoriumLighting'
import AuditoriumCinematic from '../cinematics/AuditoriumCinematic'
import { environmentalAudio } from '../../utils/environmentalAudio'
import FloorNavigationArrows from '../navigation/FloorNavigationArrows'
import FloatingDestinationMarker from '../navigation/FloatingDestinationMarker'
import HostInteractionBeacon from '../navigation/HostInteractionBeacon'

export default function AuditoriumScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const {
    isCustomizing,
    isOpeningCinematicActive,
    isAdventureMapOpen,
    companionAIEnabled,
    mobileMovement,
    mobileJump,
    triggerJump,
    clearJumpRequest,
    activeAction,
    stopAction,
    debugJumpPower,
    shiftSprintMode,
    debugRunSpeed,
    debugSprintSpeed,
    hasGoldenKey,
    keyInteractionPrompt,
    doorInteractionPrompt,
    pickupGoldenKey,
    unlockBackstageDoor
  } = useGameState()

  // Character Kinematics Refs (Initialized to Entrance & Stage Positions - Phase 3A.6)
  const posA = useRef(new THREE.Vector3(0, 0.0, 22.2))
  const yawA = useRef(Math.PI)
  const speedA = useRef(0)

  const posB = useRef(new THREE.Vector3(0.6, 0.8, 0.2))
  const yawB = useRef(0)
  const speedB = useRef(0)

  // Jump Simulation State for Player
  const jumpState = useRef({
    phase: 'grounded', // 'grounded' | 'anticipation' | 'airborne' | 'landing'
    timer: 0,
    velY: 0,
    squatDepth: 0,
    horizontalMomentum: 0
  })
  const jumpDir = useRef(new THREE.Vector3(0, 0, 1))

  // Audio & Animation Timing
  const footstepTimer = useRef(0)
  const companionPausedAfterInteraction = useRef(false)
  const playerContinuousMoveTime = useRef(0)

  // Reusable vectors for zero allocation per frame
  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())

  // Initial positioning based on state machine (Phase 3A.6)
  useEffect(() => {
    const state = useGameState.getState()
    const step = state.introSequenceStep

    if (step === 'WALK_TO_STAGE' || step === 'CUSTOMIZATION' || !step) {
      posA.current.set(0, 0.0, 22.2)
      yawA.current = Math.PI
      posB.current.set(0.6, 0.8, 0.2)
      yawB.current = 0
    } else {
      posA.current.copy(characterState.player.pos)
      yawA.current = characterState.player.yaw
      posB.current.copy(characterState.creator.pos)
      yawB.current = characterState.creator.yaw
    }
    speedA.current = 0
    speedB.current = 0

    characterState.player.pos.copy(posA.current)
    characterState.player.yaw = yawA.current
    characterState.player.speed = 0

    characterState.creator.pos.copy(posB.current)
    characterState.creator.yaw = yawB.current
    characterState.creator.speed = 0

    // Start subtle auditorium room tone
    environmentalAudio.startAuditoriumAmbience()
  }, [])

  // Keyboard 'E' Interaction & Escape handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'e' || e.key === 'E') {
        const state = useGameState.getState()
        if (state.keyInteractionPrompt && !state.hasGoldenKey && state.isTutorialCompleted) {
          state.pickupGoldenKey()
          return
        }
        if (state.doorInteractionPrompt === 'unlock_ready') {
          state.unlockBackstageDoor()
          return
        }
        if (state.doorInteractionPrompt === 'inspect_locked') {
          environmentalAudio.playDoorUnlock()
          return
        }
        // Manual Host interaction when within 5m of Creator on stage
        const p = characterState.player?.pos
        const c = characterState.creator?.pos
        const distToHost = p && c ? p.distanceTo(c) : 999
        if (distToHost <= 5.0 && !state.isCustomizing && state.interactionState.status === 'IDLE' && !state.isTutorialModalOpen && !state.isHostCameraTransitioning && !state.isHostDialogueActive) {
          state.initiateHostInteraction()
          return
        }
        if (state.interactionPromptVisible && state.interactionState.status === 'IDLE') {
          state.setInteractionMenuOpen(!state.interactionMenuOpen)
        }
      } else if (e.key === 'Escape') {
        const state = useGameState.getState()
        if (state.keyDiscoveryNotification) {
          state.dismissKeyDiscovery()
          return
        }
        if (state.chapterCompletionNotification) {
          state.dismissChapterCompletion()
          return
        }
        if (state.interactionMenuOpen) {
          state.setInteractionMenuOpen(false)
        } else if (state.interactionState.status !== 'IDLE') {
          state.cancelInteraction()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const gState = useGameState.getState()
    const inter = characterState.interaction
    const isInteracting = inter && inter.status !== 'IDLE' && !isAdventureMapOpen
    const isCinematic = isOpeningCinematicActive || isAdventureMapOpen || gState.isHostCameraTransitioning || gState.isHostDialogueActive

    // 0. Proximity Detection & Automatic State Triggers (Phase 3A.6)
    const step = gState.introSequenceStep
    const distAB = posA.current.distanceTo(posB.current)

    // A. Manual Host Interaction Availability: Reaching stage transitions to WAIT_FOR_HOST_INTERACTION
    if (step === 'WALK_TO_STAGE' && !isCustomizing && !isInteracting) {
      const reachedStageZone = (posA.current.y >= 0.7 && posA.current.z <= 3.5) || distAB <= 5.0
      if (reachedStageZone) {
        gState.setIntroSequenceStep('WAIT_FOR_HOST_INTERACTION')
        gState.setStoryObjective('Click the Host on stage to begin your greeting')
      }
    }

    // B. Backstage Exit Door Trigger detection (Phase 3A.6 Section 8 & Phase 3B.1)
    if (gState.isBackstageDoorUnlocked && (step === 'WALK_THROUGH_DOOR' || step === 'UNLOCK_ADVENTURE_DOOR') && !gState.chapterTransitionOverlay?.visible) {
      if (posA.current.x <= -12.3 && posA.current.z >= -4.25 && posA.current.z <= -2.75) {
        gState.startSeamlessChapterTransition(1, 2)
      }
    }

    const shouldShowPrompt = !isCustomizing && !isInteracting && !isCinematic && distAB < 2.3 && step !== 'WALK_TO_STAGE' && !gState.doorInteractionPrompt && !gState.keyInteractionPrompt
    if (gState.interactionPromptVisible !== shouldShowPrompt) {
      gState.setInteractionPromptVisible(shouldShowPrompt)
    }

    // =========================================================================
    // 1. PLAYER LOCOMOTION, JUMP & AUDITORIUM COLLISION
    // =========================================================================
    camera.getWorldDirection(camForward.current)
    camForward.current.y = 0
    camForward.current.normalize()

    camRight.current.crossVectors(camForward.current, new THREE.Vector3(0, 1, 0)).normalize()

    const inputX = (isCustomizing || isInteracting || isCinematic)
      ? 0
      : ((keyboard.right ? 1 : 0) - (keyboard.left ? 1 : 0) + mobileMovement.x)
    const inputZ = (isCustomizing || isInteracting || isCinematic)
      ? 0
      : ((keyboard.backward ? 1 : 0) - (keyboard.forward ? 1 : 0) + mobileMovement.y)

    moveDir.current.set(0, 0, 0)
    const hasInput = (!isCustomizing && !isInteracting && !isCinematic) && (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01)

    if (hasInput) {
      moveDir.current.addScaledVector(camRight.current, inputX)
      moveDir.current.addScaledVector(camForward.current, -inputZ)
      if (moveDir.current.lengthSq() > 0.001) {
        moveDir.current.normalize()
      }
    }

    const isJumpRequested = (!isCustomizing && !isInteracting && !isCinematic) && (keyboard.jump || mobileJump || triggerJump)
    if (triggerJump) clearJumpRequest()

    if (activeAction === 'sit' && (hasInput || isJumpRequested)) {
      stopAction()
    }

    const isSprinting = keyboard.sprint && hasInput
    const runMaxSpeed = shiftSprintMode === 'sprint' ? (debugSprintSpeed || 4.5) : (debugRunSpeed || 3.2)
    const targetMaxSpeed = hasInput ? (isSprinting ? runMaxSpeed : 1.4) : 0
    const accelRate = hasInput ? (isSprinting ? 8.5 : 10.0) : 14.0

    speedA.current = THREE.MathUtils.lerp(speedA.current, targetMaxSpeed, accelRate * dt)
    if (speedA.current < 0.02) speedA.current = 0

    // Jump Physics (Phase 3A.4 Refined Takeoff & Landing)
    const js = jumpState.current
    if (isJumpRequested && js.phase === 'grounded' && activeAction !== 'sit') {
      const isMovingFast = speedA.current > 1.8
      js.phase = 'anticipation'
      js.timer = isMovingFast ? 0.03 : 0.05 // Rapid responsive pre-spring
      js.squatDepth = 0
      js.horizontalMomentum = speedA.current
      if (hasInput) {
        jumpDir.current.copy(moveDir.current)
      } else {
        jumpDir.current.set(Math.sin(yawA.current), 0, Math.cos(yawA.current))
      }
    }

    if (js.phase === 'anticipation') {
      const totalAnticipation = js.horizontalMomentum > 1.8 ? 0.03 : 0.05
      js.timer -= dt
      js.squatDepth = Math.min(1.0, Math.max(0, 1.0 - (js.timer / totalAnticipation)))

      if (js.timer <= 0) {
        js.phase = 'airborne'
        const speedBonus = isSprinting ? 0.6 : (speedA.current > 1.8 ? 0.3 : 0.0)
        js.velY = (debugJumpPower || 5.4) + speedBonus
        js.squatDepth = 0
        // Immediately lift avatar above ground level so descending condition is required to land
        posA.current.y += js.velY * dt
      }
    } else if (js.phase === 'airborne') {
      const GRAVITY = 14.2
      js.velY -= GRAVITY * dt
      posA.current.y += js.velY * dt

      if (js.horizontalMomentum > 0.1) {
        speedA.current = Math.max(speedA.current, js.horizontalMomentum * 0.98)
      }
    } else if (js.phase === 'landing') {
      const totalLanding = js.horizontalMomentum > 1.8 ? 0.10 : 0.14
      js.timer -= dt
      js.squatDepth = Math.max(0, js.timer / totalLanding)

      if (js.timer <= 0) {
        js.phase = 'grounded'
        js.squatDepth = 0
        js.velY = 0
      }
    }

    // Horizontal Movement Integration
    let nextX = posA.current.x
    let nextZ = posA.current.z

    if (isCinematic) {
      // Governed by AuditoriumCinematic cutscene (Player's grand entrance)
      posA.current.copy(characterState.player.pos)
      yawA.current = characterState.player.yaw
      speedA.current = characterState.player.speed
    } else {
      if (hasInput && speedA.current > 0) {
        nextX += moveDir.current.x * speedA.current * dt
        nextZ += moveDir.current.z * speedA.current * dt

        const targetHeading = Math.atan2(moveDir.current.x, moveDir.current.z)
        let angleDiff = (targetHeading - yawA.current) % (Math.PI * 2)
        if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
        if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
        yawA.current += angleDiff * Math.min(1, 14 * dt)
      } else if (js.phase === 'airborne' && speedA.current > 0) {
        nextX += jumpDir.current.x * speedA.current * dt
        nextZ += jumpDir.current.z * speedA.current * dt
      }

      // Auditorium Physical Collision Query for Player (with anti-tunneling sub-stepping)
      const colA = queryAuditoriumCollision(nextX, nextZ, 0.35, posA.current.x, posA.current.z, gState.isBackstageDoorUnlocked)
      posA.current.x = colA.x
      posA.current.z = colA.z

      if (js.phase === 'grounded' || js.phase === 'landing') {
        posA.current.y = colA.y
      } else if (js.phase === 'airborne') {
        // Landing condition: Avatar must be DESCENDING (velY <= 0) and at or below floor level
        if (js.velY <= 0 && posA.current.y <= colA.y) {
          posA.current.y = colA.y
          js.velY = 0
          js.phase = 'landing'
          const totalLanding = js.horizontalMomentum > 1.8 ? 0.10 : 0.14
          js.timer = totalLanding
          js.squatDepth = 1.0
          environmentalAudio.playWoodenFootstep(1.0)
        }
      }
    }

    // Wooden Stage Footstep Audio
    if (hasInput && speedA.current > 0.4 && js.phase === 'grounded') {
      footstepTimer.current += dt * (speedA.current * 1.6)
      if (footstepTimer.current > 1.0) {
        footstepTimer.current = 0
        environmentalAudio.playWoodenFootstep(speedA.current > 2.5 ? 1.0 : 0.6)
      }
    }

    // Sync to shared characterState for Player
    characterState.player.pos.copy(posA.current)
    characterState.player.yaw = yawA.current
    characterState.player.speed = speedA.current
    characterState.player.isSprinting = isSprinting

    characterState.player.jump.isJumping = js.phase !== 'grounded'
    characterState.player.jump.phase = js.phase
    characterState.player.jump.velY = js.velY
    characterState.player.jump.height = posA.current.y
    characterState.player.jump.squatDepth = js.squatDepth

    // =========================================================================
    // 2. CREATOR COMPANION AI & FLANKING (Auditorium Stage Context)
    // =========================================================================
    const canCompanionFollow = (step === 'COLLECT_GOLDEN_KEY' || step === 'UNLOCK_ADVENTURE_DOOR' || step === 'WALK_THROUGH_DOOR')

    if (isCinematic) {
      // Governed by AuditoriumCinematic cutscene
      posB.current.copy(characterState.creator.pos)
      yawB.current = characterState.creator.yaw
      speedB.current = characterState.creator.speed
    } else if (isInteracting || !canCompanionFollow) {
      // Creator waits patiently at stage station, smoothly tracking Player
      companionPausedAfterInteraction.current = false
      playerContinuousMoveTime.current = 0
      speedB.current = THREE.MathUtils.lerp(speedB.current, 0, 16 * dt)
      if (speedB.current < 0.02) speedB.current = 0

      // Face towards Player
      const faceAngle = Math.atan2(posA.current.x - posB.current.x, posA.current.z - posB.current.z)
      let angleDiffB = (faceAngle - yawB.current) % (Math.PI * 2)
      if (angleDiffB > Math.PI) angleDiffB -= Math.PI * 2
      if (angleDiffB < -Math.PI) angleDiffB += Math.PI * 2
      yawB.current += angleDiffB * Math.min(1, 4.5 * dt)
    } else if (companionAIEnabled && !companionPausedAfterInteraction.current) {
      // Companion walks alongside Player on the left flank (never directly behind blocking camera)
      const flankAngle = yawA.current + Math.PI * 0.45
      const targetSlotX = posA.current.x + Math.sin(flankAngle) * 1.6
      const targetSlotZ = posA.current.z + Math.cos(flankAngle) * 1.6

      const toSlotX = targetSlotX - posB.current.x
      const toSlotZ = targetSlotZ - posB.current.z
      const distToSlot = Math.hypot(toSlotX, toSlotZ)
      const distToA = Math.hypot(posA.current.x - posB.current.x, posA.current.z - posB.current.z)

      let targetBSpeed = 0
      let companionMoving = false

      if (distToSlot > 0.65 || (speedA.current > 0.5 && distToA > 1.8)) {
        companionMoving = true
        if (distToA > 4.5) {
          targetBSpeed = Math.min(4.5, Math.max(2.8, speedA.current * 1.15))
        } else if (distToA > 2.8) {
          targetBSpeed = Math.max(1.8, speedA.current)
        } else {
          targetBSpeed = 1.35
        }
      } else {
        targetBSpeed = 0
      }

      speedB.current = THREE.MathUtils.lerp(speedB.current, targetBSpeed, (companionMoving ? 8 : 16) * dt)
      if (speedB.current < 0.02) speedB.current = 0

      if (companionMoving && distToSlot > 0.01) {
        const dirBX = toSlotX / distToSlot
        const dirBZ = toSlotZ / distToSlot

        posB.current.x += dirBX * speedB.current * dt
        posB.current.z += dirBZ * speedB.current * dt

        const targetHeadingB = Math.atan2(dirBX, dirBZ)
        let angleDiffB = (targetHeadingB - yawB.current) % (Math.PI * 2)
        if (angleDiffB > Math.PI) angleDiffB -= Math.PI * 2
        if (angleDiffB < -Math.PI) angleDiffB += Math.PI * 2
        yawB.current += angleDiffB * Math.min(1, 10 * dt)
      } else {
        const faceAngle = Math.atan2(posA.current.x - posB.current.x, posA.current.z - posB.current.z)
        let angleDiffB = (faceAngle - yawB.current) % (Math.PI * 2)
        if (angleDiffB > Math.PI) angleDiffB -= Math.PI * 2
        if (angleDiffB < -Math.PI) angleDiffB += Math.PI * 2
        yawB.current += angleDiffB * Math.min(1, 3.5 * dt)
      }

      // Mutual Separation
      if (distToA < 1.35 && distToA > 0.01) {
        const overlap = (1.35 - distToA) * 0.5
        const pushX = (posB.current.x - posA.current.x) / distToA
        const pushZ = (posB.current.z - posA.current.z) / distToA
        posB.current.x += pushX * overlap
        posB.current.z += pushZ * overlap
      }
    } else {
      speedB.current = THREE.MathUtils.lerp(speedB.current, 0, 16 * dt)
      if (speedB.current < 0.02) speedB.current = 0

      const faceAngle = Math.atan2(posA.current.x - posB.current.x, posA.current.z - posB.current.z)
      let angleDiffB = (faceAngle - yawB.current) % (Math.PI * 2)
      if (angleDiffB > Math.PI) angleDiffB -= Math.PI * 2
      if (angleDiffB < -Math.PI) angleDiffB += Math.PI * 2
      yawB.current += angleDiffB * Math.min(1, 3.5 * dt)
    }

    // Auditorium Collision Query for Companion (with anti-tunneling & obstacle sliding)
    const colB = queryAuditoriumCollision(posB.current.x, posB.current.z, 0.35, characterState.creator.pos.x, characterState.creator.pos.z, gState.isBackstageDoorUnlocked)
    posB.current.x = colB.x
    posB.current.z = colB.z
    posB.current.y = colB.y

    characterState.creator.pos.copy(posB.current)
    characterState.creator.yaw = yawB.current
    characterState.creator.speed = speedB.current
    characterState.creator.isSprinting = speedB.current > 3.0
  })

  return (
    <group>
      {/* 1. Grand 1920s Art Deco Auditorium Environment */}
      <RetroAuditorium />

      {/* 2. Theatrical Stage Lighting, Spotlights & Dust Motes */}
      <AuditoriumLighting />

      {/* 3. Opening Cinematic Camera & Director */}
      {isOpeningCinematicActive && <AuditoriumCinematic />}

      {/* 4. Player Avatar (player.glb) */}
      <RealisticAvatar
        avatarId="player"
        modelPath="/ADV/models/avatars/player.glb"
        syncWithPlayer={true}
      />

      {/* 5. Creator Avatar (creator.glb) with authoritative direct click handler */}
      {!isCustomizing && (
        <group
          onClick={(e) => {
            e.stopPropagation()
            useGameState.getState().initiateHostInteraction()
          }}
        >
          <RealisticAvatar
            avatarId="creator"
            modelPath="/ADV/models/avatars/creator.glb"
            syncWithPlayer={true}
          />
        </group>
      )}

      {/* 5B. Interactive Host Proximity Beacon & Highlight (Phase 3A.8.1) */}
      {!isCustomizing && <HostInteractionBeacon hostPosRef={posB} />}

      {/* 6. Dynamic Mission Navigation: Floor Arrows & Floating Destination Marker (Phase 3A.7) */}
      <FloorNavigationArrows />
      <FloatingDestinationMarker />
    </group>
  )
}
