/**
 * WaterfallAdventureScene.jsx — Chapter 5: The Enchanted Waterfall (Phase 3E)
 * 
 * Implements the complete Chapter 5 adventure:
 * 1. Riverbank arrival & land locomotion restoration
 * 2. Living waterfall environment (cascades, river, mist, butterflies, birds, flora)
 * 3. Mysterious wooden cottage with walkable interior & interactive door
 * 4. Enchanted magic wand on wooden table (collectible via [E], click, HUD button)
 * 5. Squirrel preparation: moves 3m in front of player and faces player
 * 6. Cinematic 6-8s magical transformation with golden beam & swirling particles
 * 7. Queen Lara character: royal gown, long dark hair, crown, jewelry, rigged skeleton
 * 8. Interactive Lara conversation (7 exact lines + "LET'S RETURN TO HARUR")
 * 9. Permanent human companion AI with terrain awareness & obstacle avoidance
 * 10. Hidden waterfall cave trail & gated departure portal to Chapter 6
 */

import React, { useRef, useState, useEffect, useCallback } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import QueenLaraCompanion from '../characters/QueenLaraCompanion'
import ForestSquirrelGuide from '../characters/ForestSquirrelGuide'
import WaterfallEnvironment from '../environments/WaterfallEnvironment'
import WaterfallCottage from '../environments/WaterfallCottage'
import EnchantedWand from '../environments/EnchantedWand'
import MagicalTransformationSequence from '../cinematics/MagicalTransformationSequence'
import FloorNavigationArrows from '../navigation/FloorNavigationArrows'
import {
  getWaterfallGroundHeight,
  queryWaterfallCollision,
  resolveWaterfallCameraCollision,
  calculateSafeSquirrelTarget
} from '../../utils/waterfallCollision'
import { interactionAudio } from '../../utils/interactionAudio'

export default function WaterfallAdventureScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()

  const {
    mobileMovement,
    isMovementLocked,
    arrivalEffectActive,
    hasCollectedWand,
    isWandEquipped,
    hasCompletedTransformation,
    isTransformationActive,
    hasCompletedLaraDialogue,
    isLaraConversationActive,
    collectMagicWand,
    startTransformation,
    completeTransformation,
    startLaraConversation,
    setMovementMode,
    currentChapterId,
    enterTeleportationPortal
  } = useGameState()

  // Kinematic player state
  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0))
  const yawA = useRef(0)
  const speedA = useRef(0)

  // Camera tracking
  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())

  // Transformation state machine (Phase 3E.4.5)
  // WAND_AVAILABLE -> WAND_COLLECTED -> SQUIRREL_POSITIONING -> TRANSFORMATION_READY -> TRANSFORMING -> TRANSFORMATION_COMPLETE
  const [transformationState, setTransformationState] = useState(() => {
    const s = useGameState.getState()
    if (s.hasCompletedTransformation) return 'TRANSFORMATION_COMPLETE'
    if (s.isTransformationActive) return 'TRANSFORMING'
    if (s.hasCollectedWand) {
      return s.completedCheckpoints?.['outdoor_transformation'] ? 'TRANSFORMATION_READY' : 'WAND_COLLECTED'
    }
    return 'WAND_AVAILABLE'
  })
  const transformationStateRef = useRef(transformationState)
  transformationStateRef.current = transformationState

  // Fixed collision-safe target position for squirrel at outdoor clearing (0, 0.43, 49.0) facing player
  const targetSquirrelPos = useRef(new THREE.Vector3(0.0, 0.43, 49.0))
  const targetSquirrelYaw = useRef(Math.PI)
  const isTransformTriggered = useRef(false)

  // Portal trigger flag
  const isTeleportTriggered = useRef(false)

  useEffect(() => {
    // Restore land movement mode
    setMovementMode('LAND')

    // Check if isolated test checkpoint requested via URL
    let spawnZ = 2.0
    if (typeof window !== 'undefined' && window.location) {
      const p = new URLSearchParams(window.location.search)
      if (p.get('testTransformation') === 'true') {
        spawnZ = 47.0 // Spawn directly at outdoor transformation point
        useGameState.setState({
          hasCollectedWand: true,
          isWandEquipped: true,
          completedCheckpoints: {
            waterfall_cottage: true,
            waterfall_wand: true,
            outdoor_transformation: true
          },
          transformationState: 'TRANSFORMATION_READY',
          storyObjective: 'Use the enchanted wand on your companion.'
        })
        setTransformationState('TRANSFORMATION_READY')
        transformationStateRef.current = 'TRANSFORMATION_READY'
        targetSquirrelPos.current.set(0.0, 0.43, 49.0)
        targetSquirrelYaw.current = Math.PI
      } else if (p.get('testChapter5') === 'true') {
        spawnZ = 34.5 // Spawn directly at cottage entrance
      }
    }

    characterState.player.pos.set(0, getWaterfallGroundHeight(0, spawnZ), spawnZ)
    characterState.player.speed = 0
    characterState.player.yaw = 0
    posA.current.copy(characterState.player.pos)
  }, [])

  // 1. Instantaneous Magic Wand Collection (Phase 3E.4.5)
  // Inside cottage: collects wand, does NOT trigger squirrel positioning inside cottage
  const handleWandCollection = useCallback(() => {
    const state = useGameState.getState()
    if (state.hasCollectedWand) return

    // Advance state machine to WAND_COLLECTED
    transformationStateRef.current = 'WAND_COLLECTED'
    setTransformationState('WAND_COLLECTED')

    // Mark wand collected in game state and guide player outside
    collectMagicWand()

    if (interactionAudio.playChime) {
      interactionAudio.playChime()
    }
  }, [collectMagicWand])

  // 2. Squirrel reached outdoor target in front of player
  const handleSquirrelTargetReached = useCallback(() => {
    if (transformationStateRef.current === 'SQUIRREL_POSITIONING') {
      transformationStateRef.current = 'TRANSFORMATION_READY'
      setTransformationState('TRANSFORMATION_READY')
      useGameState.setState({
        transformationState: 'TRANSFORMATION_READY',
        storyObjective: 'Use the enchanted wand on your companion.'
      })
    }
  }, [])

  // 3. Instantaneous Transformation Trigger (Strictly outdoor clearing z >= 44.0)
  const triggerTransformation = useCallback(() => {
    const state = useGameState.getState()
    if (!state.hasCollectedWand || state.hasCompletedTransformation || state.isTransformationActive || isTransformTriggered.current) return
    if (posA.current.z < 44.0 || transformationStateRef.current !== 'TRANSFORMATION_READY') return

    isTransformTriggered.current = true
    transformationStateRef.current = 'TRANSFORMING'
    setTransformationState('TRANSFORMING')
    useGameState.setState({ transformationState: 'TRANSFORMING' })

    startTransformation()
  }, [startTransformation])

  // Register global collection handler for mobile buttons and 3D click
  useEffect(() => {
    window.__handleWandCollection = handleWandCollection
    return () => {
      delete window.__handleWandCollection
    }
  }, [handleWandCollection])

  // Dedicated keyboard interaction handler: K for wand collection, E for transformation & Queen Lara
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore held-down repeated keydown events
      if (e.repeat) return

      const isKeyK = e.key === 'k' || e.key === 'K' || e.code === 'KeyK'
      const isKeyE = e.key === 'e' || e.key === 'E' || e.code === 'KeyE'

      const state = useGameState.getState()
      const pPos = posA.current || characterState.player?.pos || new THREE.Vector3(0, 0, 0)
      const distToWand = Math.hypot(pPos.x - 0.0, pPos.z - 37.5)

      // 1. Collect Wand via K Key (Single press, prevents duplicate collection, <= 2.7m anywhere around table)
      if (isKeyK && !state.hasCollectedWand) {
        if (distToWand <= 2.7) {
          e.preventDefault()
          handleWandCollection()
          return
        }
      }

      // 2. Activate Transformation via E Key (Phase 3E.4.5: Strictly outdoor clearing z >= 44.0 and state ready)
      if (isKeyE && state.hasCollectedWand && !state.hasCompletedTransformation && !state.isTransformationActive) {
        if (pPos.z >= 44.0 && transformationStateRef.current === 'TRANSFORMATION_READY') {
          e.preventDefault()
          triggerTransformation()
          return
        }
      }

      // 3. Talk to Queen Lara via E Key
      if (isKeyE && state.hasCompletedTransformation && !state.isLaraConversationActive && !state.hasCompletedLaraDialogue) {
        const laraPos = characterState.creator?.pos || new THREE.Vector3(0, 0.43, 49.0)
        const distToLara = Math.hypot(pPos.x - laraPos.x, pPos.z - laraPos.z)
        if (distToLara <= 4.5) {
          e.preventDefault()
          state.startLaraConversation()
          return
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleWandCollection, triggerTransformation])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)

    // Camera vectors for movement direction
    camera.getWorldDirection(camForward.current)
    camForward.current.y = 0
    camForward.current.normalize()
    camRight.current.crossVectors(camForward.current, new THREE.Vector3(0, 1, 0)).normalize()

    // 1. Player Locomotion Input & Collision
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

      // Accurate AABB and cylinder collision resolution with tangential sliding
      const col = queryWaterfallCollision(nextX, nextZ, 0.35, posA.current.x, posA.current.z)
      posA.current.x = col.x
      posA.current.z = col.z
      posA.current.y = col.y

      const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
      yawA.current = THREE.MathUtils.lerp(yawA.current, targetYaw, 10.0 * dt)
    } else {
      speedA.current = THREE.MathUtils.lerp(speedA.current, 0, 12.0 * dt)
      posA.current.y = getWaterfallGroundHeight(posA.current.x, posA.current.z)
    }

    if (characterState.player?.pos) {
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = yawA.current
      characterState.player.speed = speedA.current
    }

    // 2. Auto-advance waterfall sequence checkpoints as player reaches destinations
    const stateSnapshot = useGameState.getState()
    if (!stateSnapshot.completedCheckpoints['waterfall_cottage']) {
      if (posA.current.z >= 33.0 || stateSnapshot.hasCollectedWand || stateSnapshot.hasCompletedTransformation) {
        useGameState.setState(s => ({
          completedCheckpoints: { ...s.completedCheckpoints, waterfall_cottage: true },
          storyObjective: s.hasCollectedWand
            ? (s.hasCompletedTransformation ? 'Talk to Queen Lara.' : 'Exit through the rear door to the outdoor transformation point.')
            : 'Investigate the glowing magic wand on the table.'
        }))
      }
    }

    // Outdoor Transformation Checkpoint Check (Phase 3E.4.5: at 0.0, 0.38, 47.0)
    if (stateSnapshot.hasCollectedWand && !stateSnapshot.hasCompletedTransformation) {
      const distToOutdoor = Math.hypot(posA.current.x - 0.0, posA.current.z - 47.0)
      if (distToOutdoor <= 2.0 && !stateSnapshot.completedCheckpoints['outdoor_transformation']) {
        yawA.current = 0 // Player faces waterfall trail (+Z)
        targetSquirrelPos.current.set(0.0, 0.43, 49.0)
        targetSquirrelYaw.current = Math.PI // Squirrel faces Player (-Z)

        useGameState.setState(s => ({
          completedCheckpoints: { ...s.completedCheckpoints, outdoor_transformation: true },
          transformationState: 'SQUIRREL_POSITIONING',
          storyObjective: 'Preparing Transformation...'
        }))
        transformationStateRef.current = 'SQUIRREL_POSITIONING'
        setTransformationState('SQUIRREL_POSITIONING')
      }
    }

    if (stateSnapshot.hasCompletedLaraDialogue && !stateSnapshot.completedCheckpoints['mountain_trail_1']) {
      if (posA.current.z >= 50.0) {
        useGameState.setState(s => ({
          completedCheckpoints: { ...s.completedCheckpoints, mountain_trail_1: true },
          storyObjective: 'Follow the mountain trail to the enchanted waterfall.'
        }))
      }
    }

    if (stateSnapshot.hasCompletedLaraDialogue && !stateSnapshot.completedCheckpoints['waterfall_approach']) {
      if (posA.current.z >= 67.0) {
        useGameState.setState(s => ({
          completedCheckpoints: { ...s.completedCheckpoints, waterfall_approach: true },
          storyObjective: 'Pass through the waterfall curtain into the hidden cavern.'
        }))
      }
    }

    if (stateSnapshot.hasCompletedLaraDialogue && !stateSnapshot.completedCheckpoints['waterfall_secret_cave']) {
      if (posA.current.z >= 72.0) {
        useGameState.setState(s => ({
          completedCheckpoints: { ...s.completedCheckpoints, waterfall_secret_cave: true },
          storyObjective: 'Step into the magical golden portal to return to the Kingdom of Harur.'
        }))
      }
    }

    // 3. Transformation Preparation & Facing Alignment (Phase 3E.4.5)
    // Only lock/face during positioning/transformation at outdoor point!
    if (stateSnapshot.completedCheckpoints['outdoor_transformation'] && !hasCompletedTransformation) {
      preparedSquirrelPos.current.copy(targetSquirrelPos.current)
      squirrelLookYaw.current = targetSquirrelYaw.current

      // Smoothly rotate Player to face the squirrel
      const targetPlayerYaw = Math.atan2(targetSquirrelPos.current.x - posA.current.x, targetSquirrelPos.current.z - posA.current.z)
      yawA.current = THREE.MathUtils.lerp(yawA.current, targetPlayerYaw, 6.0 * dt)
    }

    if (isLaraConversationActive) {
      // Smoothly rotate Player to face Queen Lara during dialogue
      const laraPos = characterState.creator?.pos || characterState.companion?.pos || new THREE.Vector3(0, 0.43, 49.0)
      const targetPlayerYaw = Math.atan2(laraPos.x - posA.current.x, laraPos.z - posA.current.z)
      yawA.current = THREE.MathUtils.lerp(yawA.current, targetPlayerYaw, 8.0 * dt)
      if (characterState.player) {
        characterState.player.yaw = yawA.current
      }
    }

    // 4. Secret Waterfall Cavern Departure Portal Check (at Z = 80.0)
    if (hasCompletedLaraDialogue && !isTeleportTriggered.current) {
      const distToPortal = Math.hypot(posA.current.x - 0, posA.current.z - 80.0)
      if (distToPortal < 1.8) {
        isTeleportTriggered.current = true
        if (interactionAudio.playPortalTeleport) {
          interactionAudio.playPortalTeleport()
        }
        enterTeleportationPortal({
          destinationChapterId: 6,
          destinationName: 'Kingdom of Harur',
          arrivalKey: 'harur_kingdom_arrival',
          sourcePortalId: 'portal_harur_kingdom'
        })
      }
    }
  })

  // Position of wand in player's hand when equipped
  const playerWandPos = new THREE.Vector3(
    posA.current.x + Math.sin(yawA.current + 0.3) * 0.45,
    posA.current.y + 1.1,
    posA.current.z + Math.cos(yawA.current + 0.3) * 0.45
  )

  return (
    <group name="WaterfallAdventureScene">
      {/* 1. Complete Waterfall & Mountain Environment */}
      <WaterfallEnvironment />

      {/* 2. Mysterious Wooden Cottage & Furniture */}
      <WaterfallCottage />

      {/* 3. Enchanted Magic Wand on Table (Clickable / Interactive) */}
      <EnchantedWand onCollect={handleWandCollection} />

      {/* 4. Floor Navigation Route Arrows (Hidden during wand sequence and transformation) */}
      {!isTransformationActive && !(hasCollectedWand && !hasCompletedTransformation) && (
        <FloorNavigationArrows />
      )}

      {/* 5. Playable Realistic Avatar */}
      <RealisticAvatar
        modelPath="/ADV/models/avatars/player.glb"
        role="player"
        avatarId="player"
        customizationKey="playerCustomization"
        initialPosition={[0, 0.05, 2.0]}
        castShadow
        receiveShadow
      />

      {/* Visibly Equipped Magic Wand in Player's Right Hand (Removed once transformation completes) */}
      {isWandEquipped && !hasCompletedTransformation && (
        <group position={[playerWandPos.x, playerWandPos.y, playerWandPos.z]} rotation={[0.4, yawA.current, -0.3]}>
          <mesh>
            <cylinderGeometry args={[0.012, 0.018, 0.42, 8]} />
            <meshStandardMaterial color="#3b1f13" roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <octahedronGeometry args={[0.045, 0]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={3.2} roughness={0.1} />
          </mesh>
          <pointLight color="#fbbf24" intensity={2.0} distance={3} decay={2} />
        </group>
      )}

      {/* 5.5 Outdoor Transformation Ground Marker & Vertical Light Beacon (Phase 3E.4.5) */}
      {hasCollectedWand && !hasCompletedTransformation && (
        <group position={[0.0, 0.38, 47.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[1.5, 1.8, 32]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <circleGeometry args={[1.5, 32]} />
            <meshBasicMaterial color="#fef08a" transparent opacity={0.2} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.06, 0.35, 5.0, 16, 1, true]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.3} side={THREE.DoubleSide} />
          </mesh>
          <pointLight color="#fbbf24" intensity={2.5} distance={8} decay={2} position={[0, 1.0, 0]} />
        </group>
      )}

      {/* 6. Squirrel Companion (Active before transformation — full animated model) */}
      {!hasCompletedTransformation && (
        <ForestSquirrelGuide
          isActive={true}
          isCompanionOnly={true}
          targetPosition={(transformationState === 'SQUIRREL_POSITIONING' || transformationState === 'TRANSFORMATION_READY') ? targetSquirrelPos.current : null}
          targetYaw={(transformationState === 'SQUIRREL_POSITIONING' || transformationState === 'TRANSFORMATION_READY') ? targetSquirrelYaw.current : null}
          onTargetReached={handleSquirrelTargetReached}
        />
      )}

      {/* 7. Cinematic Magical Transformation Sequence */}
      <MagicalTransformationSequence
        wandPos={playerWandPos}
        squirrelPos={targetSquirrelPos.current}
        onSequenceComplete={() => {
          if (characterState.companion) {
            characterState.companion.pos.set(0.0, 0.43, 49.0)
            characterState.companion.yaw = Math.PI
          }
          if (characterState.creator) {
            characterState.creator.pos.set(0.0, 0.43, 49.0)
            characterState.creator.yaw = Math.PI
          }
          completeTransformation()
          setTransformationState('TRANSFORMATION_COMPLETE')
          transformationStateRef.current = 'TRANSFORMATION_COMPLETE'
        }}
      />

      {/* 8. Queen Lara Companion (Revealed after transformation) */}
      {hasCompletedTransformation && (
        <QueenLaraCompanion />
      )}

      {/* 9. Golden Departure Portal inside Hidden Waterfall Cavern (at Z = 80.0) */}
      {hasCompletedLaraDialogue && (
        <group position={[0, 1.0, 80.0]}>
          <pointLight color="#fbbf24" intensity={4.5} distance={12} decay={2} />
          {/* Outer Rotating Golden Light Ring */}
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[1.5, 0.12, 16, 32]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={3.5} metalness={0.9} roughness={0.1} />
          </mesh>
          {/* Inner Swirling Translucent Energy Disc */}
          <mesh rotation={[0, 0, 0]}>
            <circleGeometry args={[1.42, 32]} />
            <meshBasicMaterial color="#fef08a" transparent opacity={0.65} side={THREE.DoubleSide} />
          </mesh>
          {/* Floating Destination Label */}
          <group position={[0, 2.0, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.2, 0.35, 16]} />
              <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.8} />
            </mesh>
          </group>
        </group>
      )}

      {/* 10. Golden Arrival Dais Effect (Temporary 2.5s) */}
      {arrivalEffectActive && (
        <group position={[0, 0.02, 2.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.2, 2.8, 32]} />
            <meshBasicMaterial color="#f59e0b" transparent opacity={0.65} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.2, 32]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      )}
    </group>
  )
}
