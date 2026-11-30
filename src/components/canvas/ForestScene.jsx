/**
 * Chapter 3 Master Scene Manager: ForestScene.jsx (Phase 3C)
 * 
 * Manages the complete photorealistic 3D living ecosystem for Chapter 3: The Mysterious Forest:
 * 1. Multi-biome terrain: Arrival Clearing, Deep Woodland, Wolf Territory, Squirrel Woodland, Waterfall & Bridge, Departure.
 * 2. Living vegetation with shader-driven asynchronous wind sway, falling leaves, and pollen motes.
 * 3. Fresh mountain stream with animated scrolling ripples, cascading waterfall, and wooden footbridge.
 * 4. Realistic wildlife ecosystem: Grey Wolf with trust encounter, Squirrel guide with waypoint pacing,
 *    woodland deer, rabbits, peacocks, canopy birds, butterflies, and fireflies.
 * 5. Reusable Host Checkpoints (1 to 5) with holographic presentation.
 * 6. Interactive memory beacons (Squirrel acorn cache, Waterfall overlook).
 * 7. Active Magical Teleportation Portal to Chapter 4 (Coastal Adventure).
 * 8. Full avatar locomotion, jumping physics, and anti-tunneling obstacle collision.
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import ForestTerrain from '../environments/ForestTerrain'
import ForestVegetation from '../environments/ForestVegetation'
import ForestWater from '../environments/ForestWater'
import ForestLighting from '../environments/ForestLighting'
import ForestWildlife from '../environments/ForestWildlife'
import ForestMemoryBeacon from '../navigation/ForestMemoryBeacon'
import FloorNavigationArrows from '../navigation/FloorNavigationArrows'
import FloatingDestinationMarker from '../navigation/FloatingDestinationMarker'
import CheckpointTrigger from '../navigation/CheckpointTrigger'
import MagicalTeleportationPortal from '../navigation/MagicalTeleportationPortal'
import { CHAPTER_CHECKPOINTS } from '../../config/checkpointsConfig'
import { FOREST_MEMORIES } from '../../config/memoryConfig'
import {
  queryForestCollision,
  getForestGroundHeight,
  FOREST_CYLINDER_OBSTACLES,
  FOREST_BOX_OBSTACLES
} from '../../utils/forestCollision'
import { forestNavigationGraph } from '../../utils/forestNavigationGraph'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function ForestScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const {
    isCustomizing,
    isAdventureMapOpen,
    isDevMode,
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
    wolfTrustEarned,
    earnWolfTrust,
    completedCheckpoints,
    arrivalEffectActive
  } = useGameState()

  // Player Kinematic Tracking References
  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0))
  const yawA = useRef(0)
  const speedA = useRef(0)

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

  // Start Forest Ambience on mount, stop on unmount
  useEffect(() => {
    try {
      environmentalAudio.playForestAmbience()
    } catch {}

    // Initialize player starting spawn at Arrival Clearing if outside bounds
    if (characterState.player?.pos) {
      if (characterState.player.pos.z < 0.5 || characterState.player.pos.z > 110.0) {
        characterState.player.pos.set(0, 0.05, 2.0)
      }
      posA.current.copy(characterState.player.pos)
      yawA.current = characterState.player.yaw || 0
    }

    return () => {
      try {
        environmentalAudio.stopForestAmbience()
      } catch {}
    }
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const gState = useGameState.getState()
    const inter = characterState.interaction
    const isInteracting = inter && inter.status !== 'IDLE' && !isAdventureMapOpen
    const isCinematic = isAdventureMapOpen || gState.isHostCameraTransitioning || gState.isHostDialogueActive

    // =========================================================================
    // 0. CHAPTER 3 STORY PROGRESSION & PORTAL ACTIVATION
    // =========================================================================
    const playerZ = posA.current.z

    // Once final departure checkpoint is reached AND confirmed, activate Chapter 4 portal
    if (gState.completedCheckpoints['forest_departure'] && gState.isChapter3Complete && gState.portalState !== 'READY' && !gState.isTeleporting && !gState.consumedPortals?.['forest_to_coastal_portal']) {
      gState.setPortalState('READY')
      gState.setStoryObjective('ENTER THE GOLDEN PORTAL')
    }

    // Entering departure portal trigger zone (X near 0, Z >= 105.0m) - Strictly gated behind Chapter 3 completion
    if (gState.portalState === 'READY' && gState.isChapter3Complete && playerZ >= 104.5 && Math.abs(posA.current.x) <= 2.8 && !gState.isTeleporting && !gState.consumedPortals?.['forest_to_coastal_portal']) {
      gState.enterTeleportationPortal({
        destinationChapterId: 4,
        destinationName: 'Coastal Adventure',
        arrivalKey: 'coastal_adventure_arrival',
        sourcePortalId: 'forest_to_coastal_portal'
      })
    }

    // =========================================================================
    // 1. PLAYER LOCOMOTION, JUMP & FOREST COLLISION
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
    const hasInput = (!isCustomizing && !isInteracting && !isCinematic && !gState.isMovementLocked) &&
      (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01)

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

    // Jump Kinematics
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
      js.timer -= dt
      js.squatDepth = Math.min(0.08, js.squatDepth + dt * 1.8)
      if (js.timer <= 0) {
        js.phase = 'ascending'
        js.velY = debugJumpPower || 4.8
        try {
          environmentalAudio.playJumpTakeoff()
        } catch {}
      }
    }

    let currentGroundY = getForestGroundHeight(posA.current.x, posA.current.z)

    if (js.phase === 'ascending' || js.phase === 'apex' || js.phase === 'descending') {
      js.velY -= 14.5 * dt
      posA.current.y += js.velY * dt

      if (js.horizontalMomentum > 0.01) {
        const jumpMoveX = jumpDir.current.x * js.horizontalMomentum * dt
        const jumpMoveZ = jumpDir.current.z * js.horizontalMomentum * dt
        const tentativeX = posA.current.x + jumpMoveX
        const tentativeZ = posA.current.z + jumpMoveZ
        const col = queryForestCollision(tentativeX, tentativeZ, 0.35, posA.current.x, posA.current.z)
        // Sequence enforcement physical gates:
        if (!gState.squirrelGuidanceCompleted && col.z > 74.0) {
          col.z = Math.min(col.z, 74.0)
        }
        if (!gState.completedCheckpoints['forest_waterfall'] && col.z > 95.0) {
          col.z = Math.min(col.z, 95.0)
        }
        posA.current.x = col.x
        posA.current.z = col.z
      }

      currentGroundY = getForestGroundHeight(posA.current.x, posA.current.z)

      if (js.velY > 0.5) js.phase = 'ascending'
      else if (js.velY >= -0.5) js.phase = 'apex'
      else js.phase = 'descending'

      if (posA.current.y <= currentGroundY) {
        posA.current.y = currentGroundY
        js.phase = 'recovery'
        js.timer = 0.06
        js.velY = 0
        try {
          environmentalAudio.playJumpLand()
        } catch {}
      }
    } else if (js.phase === 'recovery') {
      js.timer -= dt
      posA.current.y = currentGroundY - js.squatDepth * (js.timer / 0.06)
      if (js.timer <= 0) {
        js.phase = 'grounded'
        posA.current.y = currentGroundY
      }
    } else {
      // Grounded Locomotion (with frame-independent substepping for collision stability)
      if (speedA.current > 0.01) {
        const substeps = dt > 0.025 ? 2 : 1
        const subDt = dt / substeps

        for (let step = 0; step < substeps; step++) {
          const tentativeX = posA.current.x + moveDir.current.x * speedA.current * subDt
          const tentativeZ = posA.current.z + moveDir.current.z * speedA.current * subDt
          const col = queryForestCollision(tentativeX, tentativeZ, 0.35, posA.current.x, posA.current.z)
          // Sequence enforcement physical gates:
          if (!gState.squirrelGuidanceCompleted && col.z > 74.0) {
            col.z = Math.min(col.z, 74.0)
          }
          if (!gState.completedCheckpoints['forest_waterfall'] && col.z > 95.0) {
            col.z = Math.min(col.z, 95.0)
          }
          posA.current.x = col.x
          posA.current.z = col.z
        }

        const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
        let diff = targetYaw - yawA.current
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        yawA.current += diff * Math.min(1.0, 14.0 * dt)

        footstepTimer.current += dt * (isSprinting ? 2.8 : 1.9)
        if (footstepTimer.current >= 0.52) {
          footstepTimer.current = 0
          try {
            environmentalAudio.playWoodFootstep?.() || environmentalAudio.playFootstep?.()
          } catch {}
        }
      }
      posA.current.y = currentGroundY
    }

    // Sync characterState telemetry
    if (characterState.player?.pos) {
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = yawA.current
      characterState.player.speed = speedA.current
      characterState.player.isSprinting = isSprinting
      characterState.player.jump = {
        isJumping: js.phase !== 'grounded',
        phase: js.phase,
        progress: js.phase === 'grounded' ? 0 : 0.5
      }
    }
  })

  return (
    <group name="ForestSceneMaster">
      {/* 1. PHOTOREALISTIC NATURAL ENVIRONMENT */}
      <ForestTerrain />
      <ForestVegetation />
      <ForestWater />
      <ForestLighting />

      {/* 2. LIVING WILDLIFE ECOSYSTEM */}
      <ForestWildlife
        wolfTrustEarned={wolfTrustEarned}
        onEarnWolfTrust={earnWolfTrust}
      />

      {/* 3. REUSABLE VIRTUAL HOST CHECKPOINTS (Chapter 3) */}
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['forest_arrival']} />
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['forest_wolf_encounter']} />
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['forest_wolf_trusted']} />
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['forest_squirrel_guide']} />
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['forest_waterfall']} />
      <CheckpointTrigger checkpoint={CHAPTER_CHECKPOINTS['forest_departure']} />

      {/* 4. INTERACTIVE MEMORY BEACONS */}
      {/* Squirrel Acorn Cache Memory in Area D */}
      <ForestMemoryBeacon
        memory={FOREST_MEMORIES[0]}
        position={[7.5, 0, 62.0]}
      />
      {/* Waterfall Scenic Memory in Area E */}
      <ForestMemoryBeacon
        memory={FOREST_MEMORIES[1]}
        position={[-5.0, 0, 76.0]}
      />
      {/* Wolf Glade Memory in Area C (Unlocked strictly AFTER earning Wolf Trust) */}
      {wolfTrustEarned && (
        <ForestMemoryBeacon
          memory={FOREST_MEMORIES[2]}
          position={[-8.5, 0, 46.0]}
        />
      )}

      {/* 2B. Temporary Golden Arrival Effect (Phase 3C.3.1 Section 8) */}
      {arrivalEffectActive && (
        <group position={[0, 0.05, 2.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.5, 2.0, 32]} />
            <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.7} />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <cylinderGeometry args={[1.2, 1.6, 4.0, 16, 1, true]} />
            <meshBasicMaterial color="#fef08a" side={THREE.DoubleSide} transparent opacity={0.25} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* 5. MAGICAL TELEPORTATION PORTAL (Leads to Chapter 4: Coastal Adventure) */}
      <MagicalTeleportationPortal
        position={[0.0, 0.25, 106.0]}
        destinationChapterId={4}
        destinationName="Coastal Adventure"
        arrivalKey="coastal_adventure_arrival"
        portalId="forest_to_coastal_portal"
        sourceChapterId={3}
      />

      {/* 6. DYNAMIC 3-5 FLOOR NAVIGATION ARROWS & FLOATING DESTINATION MARKER */}
      <FloorNavigationArrows
        navigationGraph={forestNavigationGraph}
        destinationId="forest_departure"
      />
      <FloatingDestinationMarker />

      {/* 7. PLAYER REALISTIC AVATAR */}
      <RealisticAvatar
        modelPath="/ADV/models/avatars/player.glb"
        role="player"
        avatarId="player"
        customizationKey="playerCustomization"
        initialPosition={[0, 0.05, 2.0]}
        castShadow
        receiveShadow
      />

      {/* 8. DEVELOPMENT COLLISION DIAGNOSTIC MODE (Zero overhead / invisible in normal gameplay) */}
      {isDevMode && (
        <group name="CollisionDiagnostics">
          {FOREST_CYLINDER_OBSTACLES.map((obs, idx) => {
            const groundY = getForestGroundHeight(obs.x, obs.z)
            return (
              <mesh key={`diag_cyl_${idx}`} position={[obs.x, groundY + 1.5, obs.z]}>
                <cylinderGeometry args={[obs.r, obs.r, 3.0, 16]} />
                <meshBasicMaterial color="#ef4444" wireframe transparent opacity={0.4} />
              </mesh>
            )
          })}
          {FOREST_BOX_OBSTACLES.map((b, idx) => {
            const sizeX = b.max[0] - b.min[0]
            const sizeY = b.max[1] - b.min[1]
            const sizeZ = b.max[2] - b.min[2]
            const posX = (b.min[0] + b.max[0]) / 2
            const posY = (b.min[1] + b.max[1]) / 2
            const posZ = (b.min[2] + b.max[2]) / 2
            return (
              <mesh key={`diag_box_${idx}`} position={[posX, posY, posZ]}>
                <boxGeometry args={[sizeX, sizeY, sizeZ]} />
                <meshBasicMaterial color="#3b82f6" wireframe transparent opacity={0.4} />
              </mesh>
            )
          })}
          {/* Avatar Player Collision Radius Indicator */}
          <mesh position={[posA.current.x, posA.current.y + 0.9, posA.current.z]}>
            <cylinderGeometry args={[0.35, 0.35, 1.8, 16]} />
            <meshBasicMaterial color="#22c55e" wireframe transparent opacity={0.5} />
          </mesh>
        </group>
      )}
    </group>
  )
}
