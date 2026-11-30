/**
 * Chapter 2 Scene Manager: CityScene.jsx
 * 
 * Manages the complete 3D scene execution for Chapter 2: City Escape (Beyond the Velvet Curtain):
 * 1. Photorealistic metropolitan district environment, multistory buildings, shops, and wet asphalt.
 * 2. Cinematic early-night lighting, warm amber streetlamps, and neon accents.
 * 3. Dynamic weather: falling rain particles, puddle ripple oscillations, and ground mist.
 * 4. Strictly parked stationary vehicles (cars, taxi, van, motorcycle on kickstand, scooter, bikes).
 * 5. Living pedestrians following sidewalk waypoints with natural walking and idle animations.
 * 6. Full avatar locomotion with curb height mapping, jump physics, and anti-tunneling collision.
 * 7. Companion AI pathing, natural flanking, and safe obstacle avoidance.
 * 8. Interactive memory spot at Café de la Nuit and forest outskirts chapter transition.
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import CityDistrict from '../environments/CityDistrict'
import CityLighting from '../environments/CityLighting'
import CityWeather from '../environments/CityWeather'
import CityVehicles from '../environments/CityVehicles'
import CityPedestrians from '../environments/CityPedestrians'
import CityMemoryBeacon from '../navigation/CityMemoryBeacon'
import FloorNavigationArrows from '../navigation/FloorNavigationArrows'
import FloatingDestinationMarker from '../navigation/FloatingDestinationMarker'
import CheckpointTrigger from '../navigation/CheckpointTrigger'
import MagicalTeleportationPortal from '../navigation/MagicalTeleportationPortal'
import { CHAPTER_CHECKPOINTS } from '../../config/checkpointsConfig'
import { queryCityCollision } from '../../utils/cityCollision'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function CityScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const {
    isCustomizing,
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
    debugSprintSpeed
  } = useGameState()

  // Local Kinematic References for zero garbage collection
  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0)) // Player pos
  const yawA = useRef(0)
  const speedA = useRef(0)

  const posB = useRef(new THREE.Vector3(1.2, 0.05, 1.6)) // Creator pos
  const yawB = useRef(0)
  const speedB = useRef(0)

  const footstepTimer = useRef(0)
  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())
  const jumpDir = useRef(new THREE.Vector3())

  const jumpState = useRef({
    phase: 'grounded',
    velY: 0,
    timer: 0,
    squatDepth: 0,
    horizontalMomentum: 0
  })

  // Start Chapter 2 Rain Ambience on mount
  useEffect(() => {
    try {
      environmentalAudio.playCityRainAmbience()
    } catch {}

    // Initialize player and creator starting positions if needed
    if (characterState.player?.pos) {
      if (characterState.player.pos.z < 1.0 || characterState.player.pos.z > 95.0) {
        characterState.player.pos.set(0, 0.05, 2.0)
      }
      posA.current.copy(characterState.player.pos)
      yawA.current = characterState.player.yaw || 0
    }

    if (characterState.creator?.pos) {
      characterState.creator.pos.set(1.2, 0.05, 1.6)
      posB.current.copy(characterState.creator.pos)
      yawB.current = characterState.creator.yaw || 0
    }
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    // Safe initialization at the very top of useFrame to prevent TDZ errors
    const gState = useGameState.getState()
    const inter = characterState.interaction
    const isInteracting = inter && inter.status !== 'IDLE' && !isAdventureMapOpen
    const isCinematic = isAdventureMapOpen || gState.isHostCameraTransitioning || gState.isHostDialogueActive

    const distAB = posA.current.distanceTo(posB.current)

    // =========================================================================
    // 0. CITY MISSION PROGRESSION & OUTSKIRTS TRANSITION TRIGGERS
    // =========================================================================
    const playerZ = posA.current.z

    // Mission 4: Reaching Forest Threshold at Z >= 90.0m
    if (playerZ >= 90.0 && !gState.isChapter3ModalOpen) {
      gState.triggerChapter3Transition()
    } else if (playerZ >= 68.0 && gState.cityMissionStep !== 'ENTER_FOREST') {
      gState.setCityMissionStep('ENTER_FOREST')
      gState.setStoryObjective('Enter the Mysterious Forest through the woodland trail')
    } else if (playerZ >= 40.0 && playerZ < 68.0 && gState.cityMissionStep !== 'REACH_OUTSKIRTS') {
      gState.setCityMissionStep('REACH_OUTSKIRTS')
      gState.setStoryObjective('Follow the avenue toward the quiet city outskirts')
    } else if (playerZ >= 18.0 && playerZ < 40.0 && gState.cityMissionStep !== 'DISCOVER_MEMORY' && !gState.hasDiscoveredCityMemory) {
      gState.setCityMissionStep('DISCOVER_MEMORY')
      gState.setStoryObjective('Explore the city and discover the memory at Café de la Nuit')
    }

    // =========================================================================
    // 1. PLAYER LOCOMOTION, JUMP & CITY COLLISION
    // =========================================================================
    camera.getWorldDirection(camForward.current)
    camForward.current.y = 0
    camForward.current.normalize()

    camRight.current.crossVectors(camForward.current, new THREE.Vector3(0, 1, 0)).normalize()

    const inputX = (isCustomizing || isInteracting || isCinematic || gState.isMovementLocked)
      ? 0
      : ((keyboard.right ? 1 : 0) - (keyboard.left ? 1 : 0) + mobileMovement.x)
    const inputZ = (isCustomizing || isInteracting || isCinematic || gState.isMovementLocked)
      ? 0
      : ((keyboard.backward ? 1 : 0) - (keyboard.forward ? 1 : 0) + mobileMovement.y)

    moveDir.current.set(0, 0, 0)
    const hasInput = (!isCustomizing && !isInteracting && !isCinematic && !gState.isMovementLocked) && (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01)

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
    const targetMaxSpeed = hasInput ? (isSprinting ? runMaxSpeed : 1.45) : 0
    const accelRate = hasInput ? (isSprinting ? 8.5 : 10.0) : 14.0

    speedA.current = THREE.MathUtils.lerp(speedA.current, targetMaxSpeed, accelRate * dt)
    if (speedA.current < 0.02) speedA.current = 0

    // Jump Physics
    const js = jumpState.current
    if (isJumpRequested && js.phase === 'grounded' && activeAction !== 'sit') {
      js.phase = 'anticipation'
      js.timer = speedA.current > 1.8 ? 0.03 : 0.05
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

    // Query Dedicated City Collision
    const colA = queryCityCollision(nextX, nextZ, 0.35, posA.current.x, posA.current.z)
    posA.current.x = colA.x
    posA.current.z = colA.z

    if (js.phase === 'grounded' || js.phase === 'landing') {
      posA.current.y = colA.y
    } else if (js.phase === 'airborne') {
      if (js.velY <= 0 && posA.current.y <= colA.y) {
        posA.current.y = colA.y
        js.velY = 0
        js.phase = 'landing'
        const totalLanding = js.horizontalMomentum > 1.8 ? 0.10 : 0.14
        js.timer = totalLanding
        js.squatDepth = 1.0
        environmentalAudio.playWetFootstep(1.0)
      }
    }

    // Wet Pavement Footstep Sound
    if (hasInput && speedA.current > 0.4 && js.phase === 'grounded') {
      footstepTimer.current += dt * (speedA.current * 1.6)
      if (footstepTimer.current > 1.0) {
        footstepTimer.current = 0
        environmentalAudio.playWetFootstep(speedA.current > 2.5 ? 1.0 : 0.6)
      }
    }

    // Sync to characterState for Player
    characterState.player.pos.copy(posA.current)
    characterState.player.yaw = yawA.current
    characterState.player.speed = speedA.current
    characterState.player.isSprinting = isSprinting
    characterState.player.jump.isJumping = js.phase !== 'grounded'
    characterState.player.jump.phase = js.phase
    characterState.player.jump.velY = js.velY
    characterState.player.jump.height = posA.current.y
  })

  return (
    <group>
      {/* 1. Photorealistic Multistory City Architecture, Wet Boulevard & Outskirts */}
      <CityDistrict />

      {/* 2. Cinematic Early-Night Streetlamps & Shop Lighting */}
      <CityLighting />

      {/* 3. Dynamic Weather: Rain Particles, Puddles & Ground Mist */}
      <CityWeather />

      {/* 4. Strictly Parked Stationary Vehicles (Cars, Van, Kickstand Motorcycle, Scooter, Bikes) */}
      <CityVehicles />

      {/* 5. Living Pedestrian System (Waypoints, Café, Bench, Umbrellas) */}
      <CityPedestrians />

      {/* 6. Interactive Memory Beacon at Café de la Nuit Window */}
      <CityMemoryBeacon position={[-7.8, 1.4, 26.5]} />

      {/* 7. Reusable Checkpoints & Virtual Hologram Host Materialization Points (Phase 3B.1) */}
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['city_arrival']} />
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['city_memory']} />
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['city_departure']} />

      {/* 8. Magical Teleportation Portal to Chapter 3 (Phase 3B.1 Section 10 & Phase 3C.3.1 Single Use) */}
      <MagicalTeleportationPortal
        position={[0.0, 0.08, 91.5]}
        destinationName="The Mysterious Forest"
        destinationChapterId={3}
        arrivalKey="forest_trail_arrival"
        portalId="city_to_forest_portal"
        sourceChapterId={2}
      />

      {/* 9. Player Avatar (player.glb) */}
      <RealisticAvatar
        avatarId="player"
        modelPath="/ADV/models/avatars/player.glb"
        syncWithPlayer={true}
      />

      {/* 10. Dynamic Mission Navigation Arrows & Floating Marker */}
      <FloorNavigationArrows />
      <FloatingDestinationMarker />
    </group>
  )
}
