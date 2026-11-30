/**
 * Chapter 4 Minimal Destination Arrival Scene: CoastalArrivalScene.jsx (Phase 3C)
 * 
 * Safe destination arrival clearing when teleporting from Chapter 3:
 * - Golden arrival platform on the coastal dunes
 * - Sun-drenched golden hour sky and ocean backdrop
 * - Restores camera and third-person avatar controls
 * - Awaits full Chapter 4 development in subsequent milestone
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import ForestSquirrelGuide from '../characters/ForestSquirrelGuide'

export default function CoastalArrivalScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const { mobileMovement, isMovementLocked, arrivalEffectActive, isSquirrelCompanion } = useGameState()

  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0))
  const yawA = useRef(0)
  const speedA = useRef(0)

  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())

  useEffect(() => {
    characterState.player.pos.set(0, 0.05, 2.0)
    characterState.player.speed = 0
    characterState.player.yaw = 0
    posA.current.copy(characterState.player.pos)
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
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

      speedA.current = THREE.MathUtils.lerp(speedA.current, 2.8, 8.0 * dt)
      posA.current.addScaledVector(moveDir.current, speedA.current * dt)

      const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
      yawA.current = targetYaw
    } else {
      speedA.current = THREE.MathUtils.lerp(speedA.current, 0, 12.0 * dt)
    }

    // Coastal perimeter bounds
    posA.current.x = Math.max(-12, Math.min(12, posA.current.x))
    posA.current.z = Math.max(-2, Math.min(25, posA.current.z))

    if (characterState.player?.pos) {
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = yawA.current
      characterState.player.speed = speedA.current
    }
  })

  return (
    <group name="CoastalArrivalScene">
      {/* 1. Golden Hour Warm Coastal Sun */}
      <directionalLight
        position={[25, 20, -30]}
        intensity={2.4}
        color="#fed7aa"
        castShadow
      />
      <ambientLight intensity={0.6} color="#e0f2fe" />

      {/* 2. Golden Sand Shore Plane */}
      <mesh position={[0, 0, 10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 40]} />
        <meshStandardMaterial color="#d4b483" roughness={0.92} />
      </mesh>

      {/* 3. Ocean Horizon Plane */}
      <mesh position={[0, -0.05, 38]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[90, 30]} />
        <meshStandardMaterial color="#0284c7" roughness={0.15} metalness={0.7} />
      </mesh>

      {/* 4. Golden Arrival Dais (Phase 3C.3.1 Section 8 Temporary Visual Effect Only) */}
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

      {/* 5. Coastal Dune Grass Clumps */}
      {[-6, -4, 4, 7, -8, 9].map((gx, idx) => (
        <mesh key={`grass_${idx}`} position={[gx, 0.4, 5.0 + idx * 2.5]}>
          <coneGeometry args={[0.4, 0.8, 5]} />
          <meshStandardMaterial color="#84cc16" roughness={0.8} />
        </mesh>
      ))}

      {/* 6. Realistic Player Avatar */}
      <RealisticAvatar
        modelPath="/ADV/models/avatars/player.glb"
        role="player"
        avatarId="player"
        customizationKey="playerCustomization"
        initialPosition={[0, 0.05, 2.0]}
        castShadow
        receiveShadow
      />

      {/* 7. Permanent Squirrel Companion (Phase 3C.3.2) */}
      {isSquirrelCompanion && (
        <ForestSquirrelGuide isActive={true} isCompanionOnly={true} />
      )}
    </group>
  )
}
