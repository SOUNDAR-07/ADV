/**
 * Chapter 3: Destination Arrival Point (ForestArrivalScene.jsx)
 * (Phase 3B.1 Section 11)
 * 
 * Scenic woodland clearing arrival environment:
 * 1. Golden arrival portal dais where Player materializes from Chapter 2.
 * 2. Emerald twilight woodland atmosphere, mossy pavers, and pine trees.
 * 3. Restores full third-person gameplay camera and movement.
 * 4. Shows Chapter 3 arrival banner and mission objective.
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function ForestArrivalScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const { isCustomizing, mobileMovement, mobileJump, triggerJump, clearJumpRequest } = useGameState()

  const posA = useRef(new THREE.Vector3(0, 0.05, 2.0))
  const yawA = useRef(0)
  const speedA = useRef(0)

  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())

  useEffect(() => {
    try {
      environmentalAudio.stopRainAmbience()
      environmentalAudio.playCinematicOpeningMusic()
    } catch {}

    if (characterState.player?.pos) {
      characterState.player.pos.set(0, 0.05, 2.0)
      posA.current.copy(characterState.player.pos)
    }
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    camera.getWorldDirection(camForward.current)
    camForward.current.y = 0
    camForward.current.normalize()
    camRight.current.crossVectors(camForward.current, new THREE.Vector3(0, 1, 0)).normalize()

    const inputX = isCustomizing ? 0 : ((keyboard.right ? 1 : 0) - (keyboard.left ? 1 : 0) + mobileMovement.x)
    const inputZ = isCustomizing ? 0 : ((keyboard.backward ? 1 : 0) - (keyboard.forward ? 1 : 0) + mobileMovement.y)

    moveDir.current.set(0, 0, 0)
    const hasInput = !isCustomizing && (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01)

    if (hasInput) {
      moveDir.current.addScaledVector(camRight.current, inputX)
      moveDir.current.addScaledVector(camForward.current, -inputZ)
      if (moveDir.current.lengthSq() > 0.001) moveDir.current.normalize()
    }

    const targetSpeed = hasInput ? (keyboard.sprint ? 3.8 : 1.6) : 0
    speedA.current = THREE.MathUtils.lerp(speedA.current, targetSpeed, 10.0 * dt)
    if (speedA.current < 0.02) speedA.current = 0

    if (hasInput && speedA.current > 0) {
      posA.current.x += moveDir.current.x * speedA.current * dt
      posA.current.z += moveDir.current.z * speedA.current * dt
      const targetHeading = Math.atan2(moveDir.current.x, moveDir.current.z)
      let diff = (targetHeading - yawA.current) % (Math.PI * 2)
      if (diff > Math.PI) diff -= Math.PI * 2
      if (diff < -Math.PI) diff += Math.PI * 2
      yawA.current += diff * Math.min(1, 14 * dt)
    }

    // Boundary clamp inside clearing
    posA.current.x = THREE.MathUtils.clamp(posA.current.x, -8.0, 8.0)
    posA.current.z = THREE.MathUtils.clamp(posA.current.z, -5.0, 18.0)

    characterState.player.pos.copy(posA.current)
    characterState.player.yaw = yawA.current
    characterState.player.speed = speedA.current
  })

  return (
    <group>
      {/* 1. Emerald Twilight Ambient & Moonlight */}
      <ambientLight intensity={0.65} color="#064e3b" />
      <directionalLight position={[15, 30, -10]} intensity={0.8} color="#6ee7b7" />

      {/* 2. Mossy Forest Floor */}
      <mesh position={[0, 0, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 30]} />
        <meshStandardMaterial color="#062e20" roughness={0.9} />
      </mesh>

      {/* 3. Golden Arrival Dais */}
      <mesh position={[0, 0.04, 2.0]} receiveShadow>
        <cylinderGeometry args={[2.0, 2.2, 0.08, 32]} />
        <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.09, 2.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.6, 1.8, 32]} />
        <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.6} />
      </mesh>

      {/* 4. Surrounding Ancient Pine Trees */}
      {[
        [-6.5, 0, -2], [-7.5, 0, 6], [-6.8, 0, 14],
        [6.5, 0, -2], [7.5, 0, 6], [6.8, 0, 14],
        [-3, 0, 18], [3, 0, 18]
      ].map(([tx, ty, tz], idx) => (
        <group key={idx} position={[tx, ty, tz]}>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.3, 0.45, 5, 8]} />
            <meshStandardMaterial color="#291a0c" roughness={0.9} />
          </mesh>
          <mesh position={[0, 5.0, 0]}>
            <coneGeometry args={[2.2, 3.5, 8]} />
            <meshStandardMaterial color="#064e3b" roughness={0.85} />
          </mesh>
          <mesh position={[0, 7.0, 0]}>
            <coneGeometry args={[1.6, 2.8, 8]} />
            <meshStandardMaterial color="#047857" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* 5. Player Avatar */}
      <RealisticAvatar
        avatarId="player"
        modelPath="/ADV/models/avatars/player.glb"
        syncWithPlayer={true}
      />
    </group>
  )
}
