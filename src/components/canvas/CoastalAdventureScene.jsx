/**
 * Master Coastal & Deep Ocean Adventure Scene: CoastalAdventureScene.jsx (Phase 3D)
 * 
 * Orchestrates:
 * 1. Beach Arrival & Golden Sand Exploration (LAND mode)
 * 2. Wooden Pier Walkway & Boat Boarding Interaction ([E] Board the Boat)
 * 3. Cinematic Ocean Voyage with Moving-Platform Physics (BOAT_DECK mode)
 * 4. Deep Ocean Diving Point & Player-Initiated Dive ([E] Dive into the Ocean)
 * 5. Full 3D Underwater Swimming (SWIMMING mode, W/S/A/D/Space/Ctrl)
 * 6. Marine Ecosystem (Seabirds, Dolphins, Fish Schools, Turtles, Jellyfish)
 * 7. The Lost Underwater Kingdom & Ancient Colonnade Exploration
 * 8. Magical Teleportation Portal to Chapter 5 (Waterfall Adventure)
 */

import React, { useRef, useState, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import CoastalSquirrelCompanion from '../characters/CoastalSquirrelCompanion'
import BeachEnvironment from '../environments/BeachEnvironment'
import OceanSurface from '../environments/OceanSurface'
import AdventureBoat from '../environments/AdventureBoat'
import MarineWildlife from '../environments/MarineWildlife'
import UnderwaterKingdom from '../environments/UnderwaterKingdom'
import CheckpointTrigger from '../navigation/CheckpointTrigger'
import FloorNavigationArrows from '../navigation/FloorNavigationArrows'
import FloatingDestinationMarker from '../navigation/FloatingDestinationMarker'
import { CHAPTER_CHECKPOINTS } from '../../config/checkpointsConfig'
import {
  getCoastalGroundHeight,
  getSeabedHeight,
  queryCoastalCollision,
  queryUnderwaterCollision
} from '../../utils/oceanCollision'
import { coastalNavigationGraph, sampleCoastalPathPoints } from '../../utils/coastalNavigationGraph'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function CoastalAdventureScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const {
    isCustomizing,
    isAdventureMapOpen,
    isDevMode,
    mobileMovement,
    mobileJump,
    arrivalEffectActive,
    isSquirrelCompanion,
    completedCheckpoints,
    completeCheckpoint,
    movementMode,
    setMovementMode,
    isBoatVoyageActive,
    setBoatVoyageActive,
    hasDivedIntoOcean,
    setDiving
  } = useGameState()

  // Local movement mode tracking
  const [currentMode, setCurrentMode] = useState(movementMode || 'LAND')
  const boatPosRef = useRef(new THREE.Vector3(0, 0, 31.0))
  const boatLifecycleRef = useRef('DOCKED')
  const boatSpeedRef = useRef(0.0)
  const [boatMoving, setBoatMoving] = useState(false)
  const [canBoardBoat, setCanBoardBoat] = useState(false)
  const [canDive, setCanDive] = useState(false)
  const [splashActive, setSplashActive] = useState(false)

  // Kinematic references
  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0))
  const yawA = useRef(0)
  const speedA = useRef(0)
  const deckLocalPos = useRef(new THREE.Vector2(0, -1.0))

  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())

  // Initialize scene & audio
  useEffect(() => {
    try {
      environmentalAudio.playBeachAmbience()
    } catch {}

    // Safe initialization & state recovery based on actual current mode (Phase 3E.4.2 Recovery)
    const savedMode = useGameState.getState().movementMode || 'LAND'
    const savedPlayerPos = characterState.player?.pos
    const savedBoat = characterState.boat

    if (savedMode === 'UNDERWATER_WALK' || savedMode === 'SWIMMING' || hasDivedIntoOcean) {
      setCurrentMode(savedMode === 'SWIMMING' ? 'SWIMMING' : 'UNDERWATER_WALK')
      boatPosRef.current.set(0, 0, 140.0)
      boatLifecycleRef.current = 'ARRIVED'
      setBoatMoving(false)
      setBoatVoyageActive(false)
      const seabedY = getSeabedHeight(savedPlayerPos?.x || 0, savedPlayerPos?.z || 145.0)
      posA.current.set(savedPlayerPos?.x || 0, seabedY, Math.max(145.0, savedPlayerPos?.z || 145.0))
    } else if (savedMode === 'BOAT_DECK' || (savedPlayerPos && savedPlayerPos.z >= 28.0 && savedPlayerPos.z <= 145.0)) {
      setCurrentMode('BOAT_DECK')
      setMovementMode('BOAT_DECK')
      const isParamArrived = typeof window !== 'undefined' && (new URLSearchParams(window.location.search).get('boatArrived') === 'true' || new URLSearchParams(window.location.search).get('testOcean') === 'true')
      const boatZ = isParamArrived ? 140.0 : ((savedBoat?.pos?.z && savedBoat.pos.z >= 31.0)
        ? savedBoat.pos.z
        : (savedPlayerPos?.z ? Math.min(140.0, Math.max(31.0, savedPlayerPos.z)) : 31.0))

      if (boatZ >= 134.0 || savedBoat?.progress >= 90 || completedCheckpoints['ocean_diving_point'] || savedBoat?.isArrived || isParamArrived) {
        // Recover user's current stuck save directly at diving point destination (Phase 3F.3.2 Recovery)
        boatPosRef.current.set(0, 0, 140.0)
        boatLifecycleRef.current = 'ARRIVED'
        setBoatMoving(false)
        setBoatVoyageActive(false)
        setCanDive(true)
        deckLocalPos.current.set(0, 1.0)
        posA.current.set(0, 0.42, 141.0)
        characterState.boat = {
          pos: boatPosRef.current,
          lifecycle: 'ARRIVED',
          speed: 0,
          progress: 100,
          remainingDist: 0,
          isArrived: true
        }
      } else {
        boatPosRef.current.set(0, 0, boatZ)
        boatLifecycleRef.current = 'CRUISING'
        setBoatMoving(true)
        setBoatVoyageActive(true)
        deckLocalPos.current.set(0, -1.0)
        posA.current.set(0, 0.42, boatZ - 1.0)
      }
    } else {
      // Normal land exploration (Beach)
      setCurrentMode('LAND')
      if (savedPlayerPos && savedPlayerPos.z >= 0.5 && savedPlayerPos.z <= 30.0) {
        posA.current.copy(savedPlayerPos)
      } else {
        posA.current.set(0, 0.05, 2.0)
      }
      yawA.current = characterState.player?.yaw || 0
    }

    return () => {
      try {
        environmentalAudio.stopBeachAmbience()
        environmentalAudio.stopUnderwaterAmbience()
      } catch {}
    }
  }, [])

  // Handle Board Boat Action
  const handleBoardBoat = () => {
    setMovementMode('BOAT_DECK')
    setCurrentMode('BOAT_DECK')
    setBoatMoving(true)
    setBoatVoyageActive(true)
    boatLifecycleRef.current = 'DEPARTING'
    deckLocalPos.current.set(0, -1.0)
    posA.current.set(0, 0.42, boatPosRef.current.z - 1.0)
    setCanBoardBoat(false)

    // Complete boat dock checkpoint
    if (!completedCheckpoints['coastal_boat_dock']) {
      try { completeCheckpoint?.('coastal_boat_dock') } catch {}
    }
    try {
      environmentalAudio.playBoatCreak()
    } catch {}
  }

  // Handle Dive into Ocean Action
  const isDivingRef = useRef(false)
  const handleDiveIntoOcean = () => {
    if (isDivingRef.current) return
    isDivingRef.current = true

    setMovementMode('DIVING_TRANSITION')
    setCurrentMode('DIVING_TRANSITION')
    setSplashActive(true)
    setCanDive(false)
    setBoatMoving(false)
    setBoatVoyageActive(false)
    useGameState.getState().setMovementLocked(false)

    try {
      environmentalAudio.playWaterSplash()
      environmentalAudio.stopBeachAmbience()
      environmentalAudio.playUnderwaterAmbience()
      environmentalAudio.playBubbleChime()
    } catch {}

    // Complete diving point checkpoint
    if (!completedCheckpoints['ocean_diving_point']) {
      try { completeCheckpoint?.('ocean_diving_point') } catch {}
    }

    // Step into water and switch to full underwater exploration mode
    setTimeout(() => {
      const seabedY = getSeabedHeight(0, 145.0)
      posA.current.set(0, seabedY, 145.0)
      yawA.current = 0
      speedA.current = 0

      if (characterState.player?.pos) {
        characterState.player.pos.set(0, seabedY, 145.0)
        characterState.player.yaw = 0
        characterState.player.speed = 0
        characterState.player.movementMode = 'UNDERWATER_WALK'
        characterState.player.isUnderwater = true
        characterState.player.isSeabedGrounded = true
      }
      if (characterState.companion?.pos) {
        characterState.companion.pos.set(1.2, seabedY, 145.0)
      }

      setMovementMode('UNDERWATER_WALK')
      setCurrentMode('UNDERWATER_WALK')
      setDiving(true)
      setSplashActive(false)

      useGameState.setState({
        movementMode: 'UNDERWATER_WALK',
        isDiving: false,
        hasDivedIntoOcean: true,
        isBoatVoyageActive: false,
        isMovementLocked: false
      })
      isDivingRef.current = false
    }, 600)
  }

  // Keyboard shortcut listener for [E] interaction (supports 'e', 'E', 'KeyE')
  useEffect(() => {
    window.handleDiveIntoOcean = handleDiveIntoOcean
    const handleKeyDown = (e) => {
      const isKeyE = e.key === 'e' || e.key === 'E' || e.code === 'KeyE'
      if (isKeyE) {
        if (canBoardBoat && currentMode === 'LAND') {
          handleBoardBoat()
        } else if ((canDive || boatLifecycleRef.current === 'ARRIVED' || boatPosRef.current.z >= 135.0) && currentMode === 'BOAT_DECK') {
          handleDiveIntoOcean()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      delete window.handleDiveIntoOcean
    }
  }, [canBoardBoat, canDive, currentMode])

  // Main 60/120fps Kinematic & Moving Platform Loop
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.getElapsedTime()

    camera.getWorldDirection(camForward.current)
    const flatForward = camForward.current.clone()
    flatForward.y = 0
    flatForward.normalize()
    camRight.current.crossVectors(flatForward, new THREE.Vector3(0, 1, 0)).normalize()

    const isSprint = keyboard.sprint
    const inputX = (keyboard.right ? 1 : 0) - (keyboard.left ? 1 : 0) + mobileMovement.x
    const inputZ = (keyboard.backward ? 1 : 0) - (keyboard.forward ? 1 : 0) + mobileMovement.y
    const hasInput = Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01

    // =========================================================================
    // 1. LAND EXPLORATION MODE (BEACH & PIER)
    // =========================================================================
    if (currentMode === 'LAND') {
      if (hasInput) {
        moveDir.current.set(0, 0, 0)
        moveDir.current.addScaledVector(camRight.current, inputX)
        moveDir.current.addScaledVector(flatForward, -inputZ)
        moveDir.current.normalize()

        const targetSpeed = isSprint ? 5.8 : 3.2
        speedA.current = THREE.MathUtils.lerp(speedA.current, targetSpeed, 10.0 * dt)

        const tentativeX = posA.current.x + moveDir.current.x * speedA.current * dt
        const tentativeZ = posA.current.z + moveDir.current.z * speedA.current * dt

        // Collision with tangential sliding
        const col = queryCoastalCollision(tentativeX, tentativeZ, 0.35, posA.current.x, posA.current.z)
        posA.current.x = col.x
        posA.current.z = col.z

        const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
        let diff = targetYaw - yawA.current
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        yawA.current += diff * Math.min(1.0, 14.0 * dt)
      } else {
        speedA.current = THREE.MathUtils.lerp(speedA.current, 0, 12.0 * dt)
      }

      posA.current.y = getCoastalGroundHeight(posA.current.x, posA.current.z)

      // Check proximity to boat boarding spot on pier (Z in [28.5, 33.5], |X| <= 1.5)
      const distToBoat = Math.hypot(posA.current.x, posA.current.z - boatPosRef.current.z)
      const nearBoat = distToBoat <= 3.2 && posA.current.z >= 28.0
      setCanBoardBoat(nearBoat)

      // Seamless Auto-Boarding when player steps onto boat boarding zone
      if (posA.current.z >= 30.2 && Math.abs(posA.current.x) <= 1.5) {
        handleBoardBoat()
      }
    }

    // =========================================================================
    // 2. BOAT DECK TRAVEL MODE (MOVING PLATFORM ARCHITECTURE)
    // =========================================================================
    else if (currentMode === 'BOAT_DECK') {
      // Advance boat forward along ocean trajectory toward diving point (Z=140)
      if (boatMoving && boatPosRef.current.z < 140.0) {
        // Lifecycle progression: DEPARTING -> CRUISING -> APPROACHING_DESTINATION
        if (boatPosRef.current.z < 40.0) {
          boatLifecycleRef.current = 'DEPARTING'
        } else if (boatPosRef.current.z < 125.0) {
          boatLifecycleRef.current = 'CRUISING'
        } else {
          boatLifecycleRef.current = 'APPROACHING_DESTINATION'
        }

        // Smooth acceleration and deceleration speed profile
        const cruiseSpeed = isDevMode ? 7.5 : 2.8
        let desiredSpeed = cruiseSpeed
        if (boatPosRef.current.z > 125.0) {
          const remaining = 140.0 - boatPosRef.current.z
          desiredSpeed = Math.max(0.85, cruiseSpeed * (remaining / 15.0))
        }

        boatSpeedRef.current = THREE.MathUtils.lerp(boatSpeedRef.current, desiredSpeed, 2.5 * dt)
        boatPosRef.current.z += boatSpeedRef.current * dt

        // Finalize arrival safely with reliable tolerance (zero asymptotic 98%/99% stalling)
        if (boatPosRef.current.z >= 136.5 || (140.0 - boatPosRef.current.z) <= 3.5) {
          boatPosRef.current.z = 140.0
          boatSpeedRef.current = 0
          boatLifecycleRef.current = 'ARRIVED'
          setBoatMoving(false)
          setBoatVoyageActive(false)
          setCanDive(true)
        }
      }

      // Ensure canDive is always enabled when arrived or near diving point
      if (boatLifecycleRef.current === 'ARRIVED' || boatPosRef.current.z >= 135.0) {
        if (!canDive) setCanDive(true)
      }

      // Active polling fallback for E-key diving in case of window listener blur/miss
      if (keyboard.keyE && (canDive || boatLifecycleRef.current === 'ARRIVED' || boatPosRef.current.z >= 135.0)) {
        handleDiveIntoOcean()
      }

      // Player local movement across wooden boat deck
      if (hasInput) {
        const deckSpeed = isSprint ? 3.8 : 2.2
        deckLocalPos.current.x += inputX * deckSpeed * dt
        deckLocalPos.current.y += -inputZ * deckSpeed * dt

        // Deck safety clamp: stays within boat deck perimeter (|X| <= 1.25m, Z in [-3.5m, 3.8m])
        deckLocalPos.current.x = Math.max(-1.25, Math.min(1.25, deckLocalPos.current.x))
        deckLocalPos.current.y = Math.max(-3.5, Math.min(3.8, deckLocalPos.current.y))

        yawA.current = Math.atan2(inputX, -inputZ)
        speedA.current = deckSpeed
      } else {
        speedA.current = 0
      }

      // Compute world position locked to boat moving platform
      const bobY = Math.sin(t * 1.8) * 0.08
      posA.current.x = deckLocalPos.current.x
      posA.current.z = boatPosRef.current.z + deckLocalPos.current.y
      posA.current.y = 0.42 + bobY // Exact deck height + wave bobbing

      // Check proximity to diving point anywhere on deck once arrived or near destination (Phase 3F.3.2)
      if (boatLifecycleRef.current === 'ARRIVED' || boatPosRef.current.z >= 135.0) {
        if (!canDive) setCanDive(true)
      }
    }

    // =========================================================================
    // 3. UNDERWATER SEABED WALKING MODE (Phase 3D.4 Master Grounding System)
    // =========================================================================
    else if (currentMode === 'UNDERWATER_WALK') {
      const isAscending = keyboard.swimUp || keyboard.jump || keyboard.keyE
      const seabedY = getSeabedHeight(posA.current.x, posA.current.z)

      // Seamless transition to vertical swimming if player holds Space or E to ascend
      if (isAscending) {
        setCurrentMode('SWIMMING')
        setMovementMode('SWIMMING')
        posA.current.y += 0.15 // initial impulse off seabed
      } else {
        // Natural grounded walking on the ocean floor
        if (hasInput) {
          moveDir.current.set(0, 0, 0)
          moveDir.current.addScaledVector(camRight.current, inputX)
          moveDir.current.addScaledVector(flatForward, -inputZ)
          moveDir.current.normalize()

          const targetSpeed = isSprint ? 5.8 : 3.2
          speedA.current = THREE.MathUtils.lerp(speedA.current, targetSpeed, 10.0 * dt)

          const tentativeX = posA.current.x + moveDir.current.x * speedA.current * dt
          const tentativeZ = posA.current.z + moveDir.current.z * speedA.current * dt
          const targetSeabedY = getSeabedHeight(tentativeX, tentativeZ)

          // 3D obstacle avoidance with tangential sliding against pillars
          const col3D = queryUnderwaterCollision(
            tentativeX, targetSeabedY, tentativeZ,
            0.35,
            posA.current.x, targetSeabedY, posA.current.z
          )

          posA.current.x = col3D.x
          posA.current.z = col3D.z

          const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
          let diff = targetYaw - yawA.current
          while (diff > Math.PI) diff -= Math.PI * 2
          while (diff < -Math.PI) diff += Math.PI * 2
          yawA.current += diff * Math.min(1.0, 14.0 * dt)
        } else {
          speedA.current = THREE.MathUtils.lerp(speedA.current, 0, 12.0 * dt)
        }

        // Strictly keep the player grounded on the seabed floor (zero sinking / floating)
        posA.current.y = getSeabedHeight(posA.current.x, posA.current.z)
      }
    }

    // =========================================================================
    // 4. FULL 3D UNDERWATER SWIMMING MODE
    // =========================================================================
    else if (currentMode === 'SWIMMING') {
      const isSwimSprint = isSprint
      const swimSpeed = isSwimSprint ? 6.2 : 3.6

      // Vertical swimming controls: Q / C / Ctrl = dive deeper (-Y), E / Space = swim up (+Y)
      const isAscending = keyboard.swimUp || keyboard.jump || keyboard.keyE
      const isDescending = keyboard.diveDeeper || keyboard.crouch || keyboard.keyQ || keyboard.keyC
      const inputY = (isAscending ? 1 : 0) - (isDescending ? 1 : 0)

      if (hasInput || Math.abs(inputY) > 0.01) {
        moveDir.current.set(0, 0, 0)
        if (hasInput) {
          moveDir.current.addScaledVector(camRight.current, inputX)
          moveDir.current.addScaledVector(flatForward, -inputZ)
        }
        if (Math.abs(inputY) > 0.01) {
          moveDir.current.y += inputY
        }
        moveDir.current.normalize()

        speedA.current = THREE.MathUtils.lerp(speedA.current, swimSpeed, 8.0 * dt)

        const tentativeX = posA.current.x + moveDir.current.x * speedA.current * dt
        const tentativeY = posA.current.y + moveDir.current.y * speedA.current * dt
        const tentativeZ = posA.current.z + moveDir.current.z * speedA.current * dt

        // 3D underwater obstacle and depth collision
        const col3D = queryUnderwaterCollision(
          tentativeX, tentativeY, tentativeZ,
          0.35,
          posA.current.x, posA.current.y, posA.current.z
        )

        posA.current.x = col3D.x
        posA.current.y = col3D.y
        posA.current.z = col3D.z

        // Horizontal yaw tracking when there is horizontal movement
        const horizontalMag = Math.hypot(moveDir.current.x, moveDir.current.z)
        if (horizontalMag > 0.05) {
          const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
          let diff = targetYaw - yawA.current
          while (diff > Math.PI) diff -= Math.PI * 2
          while (diff < -Math.PI) diff += Math.PI * 2
          yawA.current += diff * Math.min(1.0, 10.0 * dt)
        }
      } else {
        speedA.current = THREE.MathUtils.lerp(speedA.current, 0, 8.0 * dt)
        // Gentle downward settling buoyancy towards seabed floor
        const seabedY = getSeabedHeight(posA.current.x, posA.current.z)
        if (posA.current.y > seabedY) {
          posA.current.y = Math.max(seabedY, posA.current.y - 0.5 * dt)
        }
      }

      // Check touchdown on seabed floor -> seamlessly transition to natural seabed walking
      const localFloor = getSeabedHeight(posA.current.x, posA.current.z)
      if (posA.current.y <= localFloor + 0.18 && !isAscending) {
        posA.current.y = localFloor
        setCurrentMode('UNDERWATER_WALK')
        setMovementMode('UNDERWATER_WALK')
      }
    }

    // Sync authoritative characterState for camera & HUD tracking
    if (characterState.player?.pos) {
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = yawA.current
      characterState.player.speed = speedA.current
      characterState.player.movementMode = currentMode
      characterState.player.isUnderwater = (currentMode === 'UNDERWATER_WALK' || currentMode === 'SWIMMING')
      characterState.player.isSeabedGrounded = (currentMode === 'UNDERWATER_WALK')
      characterState.player.verticalSpeed = (currentMode === 'SWIMMING' && speedA.current > 0.05)
        ? moveDir.current.y * speedA.current
        : 0
    }

    // Authoritative Boat Telemetry in characterState for HUD & camera (Phase 3F.3.2 Recovery)
    const isArrived = boatLifecycleRef.current === 'ARRIVED' || boatPosRef.current.z >= 136.5
    const computedProgress = isArrived
      ? 100
      : Math.max(0, Math.min(99, Math.round(((boatPosRef.current.z - 31.0) / (140.0 - 31.0)) * 100)))

    characterState.boat = {
      pos: boatPosRef.current,
      lifecycle: boatLifecycleRef.current,
      speed: boatSpeedRef.current,
      progress: isArrived ? 100 : computedProgress,
      remainingDist: isArrived ? 0 : Math.max(0, Math.round(140.0 - boatPosRef.current.z)),
      isArrived
    }
  })

  return (
    <group name="CoastalAdventureScene">
      {/* ================================================================= */}
      {/* 1. CINEMATIC GOLDEN HOUR & VIBRANT UNDERWATER LIGHTING (Phase 3D.2) */}
      {/* ================================================================= */}
      {currentMode !== 'SWIMMING' && currentMode !== 'UNDERWATER_WALK' ? (
        <>
          <directionalLight
            position={[35, 28, -20]}
            intensity={2.5}
            color="#fed7aa"
            castShadow
          />
          <ambientLight
            intensity={0.65}
            color="#e0f2fe"
          />
        </>
      ) : (
        <>
          {/* Deep Ocean Overhead Sun Shafts Light */}
          <directionalLight
            position={[0, 30, 185]}
            intensity={2.8}
            color="#7dd3fc"
            castShadow
          />
          {/* Crystal Clear Turquoise Oceanic Ambient Fill */}
          <ambientLight
            intensity={1.25}
            color="#38bdf8"
          />
          <hemisphereLight
            groundColor="#0369a1"
            skyColor="#7dd3fc"
            intensity={0.95}
          />
          {/* Dedicated Player & Squirrel Aura Light (Ensures avatar, squirrel & fauna clarity) */}
          <pointLight
            position={[posA.current.x, posA.current.y + 0.8, posA.current.z]}
            color="#f0f9ff"
            intensity={2.4}
            distance={16}
          />
        </>
      )}

      {/* ================================================================= */}
      {/* 2. LIVING BEACH ENVIRONMENT (Dunes, Palms, Boulders, Pier)        */}
      {/* ================================================================= */}
      <BeachEnvironment />

      {/* ================================================================= */}
      {/* 3. ANIMATED OCEAN WATER SURFACE                                   */}
      {/* ================================================================= */}
      <OceanSurface />

      {/* ================================================================= */}
      {/* 4. WOODEN ADVENTURE BOAT & MOVING PLATFORM                        */}
      {/* ================================================================= */}
      <AdventureBoat
        position={boatPosRef.current}
        isMoving={boatMoving}
        boatYaw={0}
      />

      {/* ================================================================= */}
      {/* 5. LIVING MARINE & AVIAN WILDLIFE (Birds, Dolphins, Fish, Turtles) */}
      {/* ================================================================= */}
      <MarineWildlife
        isUnderwater={currentMode === 'SWIMMING'}
        boatPos={boatPosRef.current}
      />

      {/* ================================================================= */}
      {/* 6. THE LOST UNDERWATER KINGDOM (Sunken Palace & Departure Portal)  */}
      {/* ================================================================= */}
      <UnderwaterKingdom />

      {/* ================================================================= */}
      {/* 7. PERMANENT PHYSICAL SQUIRREL COMPANION                          */}
      {/* ================================================================= */}
      <CoastalSquirrelCompanion
        movementMode={currentMode}
        boatPos={boatPosRef.current}
        boatYaw={0}
        playerDeckPos={deckLocalPos.current}
      />

      {/* ================================================================= */}
      {/* 8. TEMPORARY GOLDEN ARRIVAL DAIS EFFECT                           */}
      {/* ================================================================= */}
      {arrivalEffectActive && (
        <group position={[0, 0.05, 2.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.6, 2.2, 32]} />
            <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.7} />
          </mesh>
          <mesh position={[0, 1.8, 0]}>
            <cylinderGeometry args={[1.2, 1.6, 3.6, 16, 1, true]} />
            <meshBasicMaterial color="#fef08a" side={THREE.DoubleSide} transparent opacity={0.25} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* Water Entry Splash Particles */}
      {splashActive && (
        <group position={[0, -0.2, 143.0]}>
          <mesh>
            <ringGeometry args={[0.4, 2.5, 24]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
          </mesh>
        </group>
      )}

      {/* ================================================================= */}
      {/* 9. GLOBAL 3D DIRECTIONAL NAVIGATION ARROWS & DESTINATION MARKER   */}
      {/* ================================================================= */}
      <FloorNavigationArrows />
      <FloatingDestinationMarker />

      {/* ================================================================= */}
      {/* 10. REUSABLE STORY CHECKPOINT TRIGGERS                            */}
      {/* ================================================================= */}
      {Object.values(CHAPTER_CHECKPOINTS)
        .filter(cp => cp.chapterId === 4)
        .map(cp => (
          <CheckpointTrigger key={cp.id} checkpoint={cp} />
        ))}

      {/* ================================================================= */}
      {/* 11. PLAYABLE REALISTIC AVATAR                                     */}
      {/* ================================================================= */}
      <RealisticAvatar
        modelPath="/ADV/models/avatars/player.glb"
        role="player"
        avatarId="player"
        customizationKey="playerCustomization"
        initialPosition={[0, 0.05, 2.0]}
        castShadow
        receiveShadow
      />

      {/* ================================================================= */}
      {/* 12. FLOATING HUD INTERACTION PROMPTS (Board Boat & Dive into Sea) */}
      {/* ================================================================= */}
      {canBoardBoat && currentMode === 'LAND' && (
        <Html position={[0, 1.8, 30.5]} center distanceFactor={12}>
          <button
            onClick={handleBoardBoat}
            className="glass-panel px-4 py-2 rounded-xl border border-amber-400/80 shadow-[0_0_25px_rgba(245,158,11,0.5)] flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 bg-black/90 text-amber-200 text-xs font-serif font-bold whitespace-nowrap"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>[E] Board Adventure Boat</span>
          </button>
        </Html>
      )}

      {(canDive || boatLifecycleRef.current === 'ARRIVED' || boatPosRef.current.z >= 135.0) && currentMode === 'BOAT_DECK' && (
        <Html position={[0, 1.8, boatPosRef.current.z + 3.2]} center distanceFactor={12}>
          <button
            onClick={handleDiveIntoOcean}
            className="glass-panel px-6 py-3 rounded-2xl border-2 border-sky-400/90 shadow-[0_0_35px_rgba(56,189,248,0.7)] flex items-center gap-3 cursor-pointer transition-all hover:scale-105 active:scale-95 bg-black/95 text-sky-200 text-sm font-serif font-bold whitespace-nowrap animate-pulse"
            title="Click or press [E] to dive into the ocean"
          >
            <span className="w-3 h-3 rounded-full bg-sky-400 animate-ping" />
            <span>DIVE INTO OCEAN [E]</span>
          </button>
        </Html>
      )}
    </group>
  )
}
