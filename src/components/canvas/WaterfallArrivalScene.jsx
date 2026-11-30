/**
 * Chapter 5 Minimal Destination Arrival Scene: WaterfallArrivalScene.jsx (Phase 3D)
 * 
 * Safe destination arrival clearing when teleporting from Chapter 4 (Underwater Kingdom):
 * - Golden arrival platform beside mountain stream and misty waterfalls
 * - Restores land locomotion, ground collision, and normal camera follow
 * - Spawns squirrel companion on land without underwater bubble
 * - Awaits full Chapter 5 development in subsequent milestone
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import ForestSquirrelGuide from '../characters/ForestSquirrelGuide'

export default function WaterfallArrivalScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const { mobileMovement, isMovementLocked, arrivalEffectActive, isSquirrelCompanion, setMovementMode } = useGameState()

  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0))
  const yawA = useRef(0)
  const speedA = useRef(0)

  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())

  useEffect(() => {
    // Restore land movement mode
    setMovementMode('LAND')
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

      speedA.current = THREE.MathUtils.lerp(speedA.current, 3.2, 8.0 * dt)
      posA.current.addScaledVector(moveDir.current, speedA.current * dt)

      const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z)
      yawA.current = targetYaw
    } else {
      speedA.current = THREE.MathUtils.lerp(speedA.current, 0, 12.0 * dt)
    }

    // Mountain clearing bounds
    posA.current.x = Math.max(-14, Math.min(14, posA.current.x))
    posA.current.z = Math.max(-2, Math.min(28, posA.current.z))

    if (characterState.player?.pos) {
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = yawA.current
      characterState.player.speed = speedA.current
    }
  })

  return (
    <group name="WaterfallArrivalScene">
      {/* 1. Mountain Peak Atmospheric Lighting */}
      <directionalLight
        position={[25, 30, -20]}
        intensity={2.2}
        color="#e0f2fe"
        castShadow
      />
      <ambientLight intensity={0.65} color="#cbd5e1" />

      {/* 2. Mountain Plateau Ground Plane */}
      <mesh position={[0, 0, 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 42]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>

      {/* 3. Mountain Waterfall Cascade Backdrop Silhouette */}
      <mesh position={[0, 8, 30]}>
        <boxGeometry args={[42, 18, 2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.95} />
      </mesh>
      {/* Cascading Water Stream */}
      <mesh position={[0, 7.5, 28.8]}>
        <planeGeometry args={[6.5, 16]} />
        <meshStandardMaterial
          color="#38bdf8"
          roughness={0.15}
          metalness={0.8}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* 4. Golden Arrival Dais Effect (Temporary 2.5s) */}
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

      {/* 5. Mountain Conifer Pine Trees */}
      {[-7, -4, 4, 8, -9, 10].map((mx, idx) => (
        <group key={`mpine_${idx}`} position={[mx, 0, 8.0 + idx * 3.0]}>
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.28, 2.4, 8]} />
            <meshStandardMaterial color="#451a03" roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.2, 0]} castShadow>
            <coneGeometry args={[1.4, 3.8, 6]} />
            <meshStandardMaterial color="#14532d" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* 6. Playable Realistic Avatar */}
      <RealisticAvatar
        modelPath="/ADV/models/avatars/player.glb"
        role="player"
        avatarId="player"
        customizationKey="playerCustomization"
        initialPosition={[0, 0.05, 2.0]}
        castShadow
        receiveShadow
      />

      {/* 7. Permanent Squirrel Companion on Land */}
      <ForestSquirrelGuide
        isActive={true}
        isCompanionOnly={true}
      />
    </group>
  )
}
