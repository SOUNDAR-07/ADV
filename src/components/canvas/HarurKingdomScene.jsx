/**
 * HarurKingdomScene.jsx — Master Chapter 6: Kingdom of Harur & Grand Finale Scene (Phase 3F.1)
 * 
 * Simplified, Streamlined Royal Finale:
 * - Scene 1: Arrival at Kingdom of Harur & Royal Palace
 * - Scene 2: Royal Walk with Queen Lara along Red Carpet Colonnade
 * - Scene 3: Follow Golden Arrows toward stationary Host at Celebration Point
 * - Scene 4: Automatic In-World Grand Birthday Reveal ("HAPPY BIRTHDAY KING")
 * - Adventure Complete: Permanent triumphant framing of Hero, Queen Lara, and Host
 */

import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import QueenLaraCompanion from '../characters/QueenLaraCompanion'
import HarurPalaceEnvironment from '../environments/HarurPalaceEnvironment'
import FloorNavigationArrows from '../navigation/FloorNavigationArrows'
import FloatingDestinationMarker from '../navigation/FloatingDestinationMarker'
import { queryHarurCollision, getHarurGroundHeight, resolveHarurCameraCollision } from '../../utils/harurCollision'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function HarurKingdomScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const {
    mobileMovement,
    isMovementLocked,
    setMovementMode,
    harurMissionStep,
    setHarurMissionStep,
    isBirthdayRevealActive,
    hasCompletedBirthdayReveal,
    triggerHarurBirthdayReveal,
    completeHarurBirthdayReveal
  } = useGameState()

  // Character Kinematics
  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0))
  const yawA = useRef(0)
  const speedA = useRef(0)

  // Dedicated Permanent Host Kinematics (Stationary on Royal Stage near rear wall: -1.5, 0.65, 69.0)
  const HOST_POS = useMemo(() => new THREE.Vector3(-1.5, 0.65, 69.0), [])
  const HOST_YAW = Math.PI // Permanently facing South towards approaching Player and Queen Lara
  const DESTINATION_POS = useMemo(() => new THREE.Vector3(0.0, 0.65, 68.0), [])

  // Camera Motion State
  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())
  const isIntroCinematic = useRef(true)
  const introTimer = useRef(0)
  const isRevealTriggered = useRef(false)

  // ---------------------------------------------------------------------------
  // 1. Scene Initialization & URL Testing Flags
  // ---------------------------------------------------------------------------
  useEffect(() => {
    setMovementMode('LAND')

    let spawnZ = 2.0
    let skipIntro = false
    if (typeof window !== 'undefined' && window.location) {
      const p = new URLSearchParams(window.location.search)
      if (p.get('testFinale') === 'true' || p.get('testCake') === 'true') {
        spawnZ = 63.0 // Spawn 5m before stage steps for rapid testing
        skipIntro = true
        useGameState.setState({
          completedCheckpoints: { harur_arrival: true, harur_walkway: true },
          harurMissionStep: 'WALK_WITH_QUEEN_LARA',
          storyObjective: 'Meet the Host with Queen Lara'
        })
      } else if (p.get('testChapter6') === 'true') {
        spawnZ = 2.0
      }
    }

    if (skipIntro) {
      isIntroCinematic.current = false
      useGameState.setState({ isHarurCinematicActive: false, cameraResetTrigger: Date.now() })
    } else {
      useGameState.setState({ isHarurCinematicActive: true })
    }

    const groundY = getHarurGroundHeight(0, spawnZ)
    characterState.player.pos.set(0, groundY, spawnZ)
    characterState.player.speed = 0
    characterState.player.yaw = 0
    posA.current.copy(characterState.player.pos)

    // Position Host permanently on stage
    characterState.creator.pos.copy(HOST_POS)
    characterState.creator.yaw = HOST_YAW
    characterState.creator.speed = 0

    // Position Queen Lara initially beside Player
    if (characterState.companion) {
      characterState.companion.pos.set(1.2, getHarurGroundHeight(1.2, spawnZ), spawnZ)
      characterState.companion.yaw = 0
      characterState.companion.speed = 0
    }

    // Play royal arrival fanfare and fountain ambience
    environmentalAudio.playRoyalArrivalMusic()
    environmentalAudio.playFountainAmbience()

    return () => {
      environmentalAudio.stopFountainAmbience()
    }
  }, [setMovementMode])

  // ---------------------------------------------------------------------------
  // 2. Render & Simulation Loop
  // ---------------------------------------------------------------------------
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)

    // A. Scene 1 Arrival Reveal Camera Sweep (First 3.2 seconds or until player moves)
    const hasPlayerInput = Boolean(!isMovementLocked && (keyboard.forward || keyboard.backward || keyboard.left || keyboard.right || keyboard.interact || Math.abs(mobileMovement.x) > 0.1 || Math.abs(mobileMovement.y) > 0.1))
    if (isIntroCinematic.current) {
      introTimer.current += dt
      if (introTimer.current < 3.2 && !hasPlayerInput) {
        const progress = introTimer.current / 3.2
        camera.position.set(
          Math.sin(progress * 1.2) * 5.0,
          3.2 + Math.sin(progress * Math.PI) * 1.2,
          -3.5 + progress * 4.5
        )
        camera.lookAt(0, 4.5, 18.0)
        return
      } else {
        isIntroCinematic.current = false
        useGameState.setState({
          isHarurCinematicActive: false,
          harurMissionStep: 'WALK_WITH_QUEEN_LARA',
          storyObjective: 'Meet the Host with Queen Lara',
          cameraResetTrigger: Date.now()
        })
      }
    }

    // Dedicated Host stays permanently fixed at stage station
    characterState.creator.pos.copy(HOST_POS)
    characterState.creator.yaw = HOST_YAW
    characterState.creator.speed = 0

    // B. Final Birthday Reveal Cinematic Camera Framing
    const isReveal = isBirthdayRevealActive || harurMissionStep === 'CINEMATIC_BIRTHDAY_REVEAL' || harurMissionStep === 'ADVENTURE_COMPLETE'
    if (isReveal) {
      // Lock avatars in place facing South towards the camera
      speedA.current = 0
      posA.current.set(0.0, 0.65, 68.5)
      yawA.current = Math.PI

      if (characterState.player) {
        characterState.player.pos.copy(posA.current)
        characterState.player.yaw = yawA.current
        characterState.player.speed = 0
      }

      characterState.creator.pos.copy(HOST_POS)
      characterState.creator.yaw = HOST_YAW
      characterState.creator.speed = 0

      // Dynamic wide cinematic camera shot framing Host — Player — Queen Lara
      // with "HAPPY BIRTHDAY KING" visible above and behind them on the rear wall
      const idealCamPos = new THREE.Vector3(0.0, 2.1, 61.5)
      const targetLookAt = new THREE.Vector3(0.0, 2.4, 68.5)

      camera.position.lerp(idealCamPos, 3.5 * dt)
      camera.lookAt(targetLookAt)
      return
    }

    // C. Checkpoint Arrival Detection (Reaching the Destination Point near Host on stage)
    const distToCelebration = posA.current.distanceTo(DESTINATION_POS)
    const isPlayerAtDestination = distToCelebration <= 2.2 || (posA.current.z >= 67.2 && Math.abs(posA.current.x) <= 2.5)

    if (isPlayerAtDestination) {
      // Check if Queen Lara has caught up
      const companionPos = characterState.companion?.pos
      const laraDistToPlayer = companionPos ? Math.hypot(companionPos.x - posA.current.x, companionPos.z - posA.current.z) : 0
      const isLaraReady = laraDistToPlayer <= 2.5

      if (!isLaraReady) {
        // Player has arrived, but allow Queen Lara to catch up naturally before triggering reveal
        if (useGameState.getState().storyObjective !== 'Wait for Queen Lara to join you') {
          useGameState.setState({
            storyObjective: 'Wait for Queen Lara to join you'
          })
        }
      } else if (!isRevealTriggered.current) {
        isRevealTriggered.current = true
        triggerHarurBirthdayReveal()
        environmentalAudio.playAudienceApplause(10.0)
        if (environmentalAudio.playCakeCuttingChime) environmentalAudio.playCakeCuttingChime()
        if (environmentalAudio.playBirthdayCelebrationMusic) environmentalAudio.playBirthdayCelebrationMusic()

        setTimeout(() => {
          completeHarurBirthdayReveal()
        }, 3000)
      }
    }

    // D. Normal Player Locomotion & Collision (Third-Person Gameplay)
    camera.getWorldDirection(camForward.current)
    camForward.current.y = 0
    camForward.current.normalize()
    camRight.current.crossVectors(camForward.current, new THREE.Vector3(0, 1, 0)).normalize()

    const inputX = isMovementLocked ? 0 : ((keyboard.right ? 1 : 0) - (keyboard.left ? 1 : 0) + mobileMovement.x)
    const inputZ = isMovementLocked ? 0 : ((keyboard.backward ? 1 : 0) - (keyboard.forward ? 1 : 0) + mobileMovement.y)

    moveDir.current.set(0, 0, 0)
    const hasInput = !isMovementLocked && (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01)

    if (hasInput) {
      moveDir.current.addScaledVector(camRight.current, inputX)
      moveDir.current.addScaledVector(camForward.current, -inputZ)
      moveDir.current.normalize()

      const targetMaxSpeed = keyboard.sprint ? 4.5 : 3.2
      speedA.current = THREE.MathUtils.lerp(speedA.current, targetMaxSpeed, 8.0 * dt)

      const nextX = posA.current.x + moveDir.current.x * speedA.current * dt
      const nextZ = posA.current.z + moveDir.current.z * speedA.current * dt

      const col = queryHarurCollision(nextX, nextZ, 0.35, posA.current.x, posA.current.z)
      posA.current.x = col.x
      posA.current.z = col.z
      posA.current.y = col.y

      const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
      yawA.current = THREE.MathUtils.lerp(yawA.current, targetYaw, 10.0 * dt)
    } else {
      speedA.current = THREE.MathUtils.lerp(speedA.current, 0, 12.0 * dt)
      posA.current.y = getHarurGroundHeight(posA.current.x, posA.current.z)
    }

    if (characterState.player?.pos) {
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = yawA.current
      characterState.player.speed = speedA.current
    }

    // Synchronize Host Avatar Position in characterState
    if (characterState.creator?.pos) {
      characterState.creator.pos.copy(HOST_POS)
      characterState.creator.yaw = HOST_YAW
      characterState.creator.speed = 0
    }
  })

  return (
    <group name="HarurKingdomScene">
      {/* 1. Living Royal Palace Architecture, Colonnade, Guards & In-World "HAPPY BIRTHDAY KING" Backdrop */}
      <HarurPalaceEnvironment
        isCakeCut={false}
        showCelebrationHall={true}
        audienceClapping={true}
      />

      {/* 2. Playable Birthday Hero Avatar (player.glb) */}
      <RealisticAvatar
        modelPath="/ADV/models/avatars/player.glb"
        role="player"
        avatarId="player"
        customizationKey="playerCustomization"
        initialPosition={[0, 0.05, 2.0]}
        castShadow
        receiveShadow
      />

      {/* 3. Dedicated Queen Lara Royal Companion (queen_lara.glb) */}
      <QueenLaraCompanion />

      {/* 4. Dedicated Stationary Host Avatar (creator.glb) permanently on stage near rear wall */}
      <RealisticAvatar
        avatarId="creator"
        modelPath="/ADV/models/avatars/creator.glb"
        role="creator"
        customizationKey="creatorCustomization"
        syncWithPlayer={true}
        castShadow
        receiveShadow
      />

      {/* 5. Golden Directional Floor Navigation Arrows leading down the red carpet to the Host */}
      <FloorNavigationArrows />

      {/* 6. Dedicated Floating Destination Marker & Ground Target Ring */}
      <FloatingDestinationMarker />
    </group>
  )
}
