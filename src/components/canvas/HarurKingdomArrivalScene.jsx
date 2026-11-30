/**
 * HarurKingdomArrivalScene.jsx — Chapter 6 Minimal Destination Arrival Scene (Phase 3E)
 * 
 * "THE KINGDOM OF HARUR"
 * 
 * Features:
 * - Safe destination arrival terrace welcoming Player and Queen Lara together
 * - Consumed departure portal from Chapter 5 removed
 * - Land movement and 360-degree camera follow preserved
 * - Queen Lara companion preserved as permanent companion
 * - Minimal architectural placeholder (Royal Grand Palace Plaza, Red Carpet, Golden Banners)
 * - Full retro palace, Creator return, 25th birthday cake cutting deferred to Chapter 6 phase
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import QueenLaraCompanion from '../characters/QueenLaraCompanion'

export default function HarurKingdomArrivalScene() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const { mobileMovement, isMovementLocked, arrivalEffectActive, setMovementMode } = useGameState()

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

    // Royal plaza bounds
    posA.current.x = Math.max(-15, Math.min(15, posA.current.x))
    posA.current.z = Math.max(-2, Math.min(30, posA.current.z))

    if (characterState.player?.pos) {
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = yawA.current
      characterState.player.speed = speedA.current
    }
  })

  return (
    <group name="HarurKingdomArrivalScene">
      {/* 1. Grand Royal Sunlight & Skies */}
      <directionalLight
        position={[20, 35, -15]}
        intensity={2.8}
        color="#fffbeb"
        castShadow
      />
      <ambientLight intensity={0.7} color="#fef08a" />

      {/* 2. Grand Royal Palace Marble Plaza Floor */}
      <mesh position={[0, 0, 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 40]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
      </mesh>

      {/* Royal Red Carpet Leading to Palace Arch (Z=0..28) */}
      <mesh position={[0, 0.02, 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.5, 36]} />
        <meshStandardMaterial color="#991b1b" roughness={0.7} />
      </mesh>
      {/* Gold embroidery carpet borders */}
      <mesh position={[-2.25, 0.025, 14]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.2, 36]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[2.25, 0.025, 14]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.2, 36]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* 3. Golden Arrival Dais Effect (Temporary 2.5s) */}
      {arrivalEffectActive && (
        <group position={[0, 0.02, 2.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.2, 2.8, 32]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.65} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.2, 32]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.25} metalness={0.85} />
          </mesh>
        </group>
      )}

      {/* 4. Grand Retro Royal Palace Facade Silhouette (Awaiting full Chapter 6 development) */}
      <mesh position={[0, 9.0, 32.0]} receiveShadow>
        <boxGeometry args={[42, 18, 4.0]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      {/* Palace Grand Golden Arch */}
      <mesh position={[0, 6.0, 30.2]}>
        <torusGeometry args={[3.8, 0.4, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Royal Marble Colonnades */}
      {[-6, -3, 3, 6].map((cx, idx) => (
        <group key={`palace_col_${idx}`} position={[cx, 0, 28.0]}>
          <mesh position={[0, 4.5, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.55, 9.0, 16]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
          </mesh>
          <mesh position={[0, 9.2, 0]}>
            <boxGeometry args={[1.4, 0.4, 1.4]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      ))}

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

      {/* 6. Queen Lara Companion (Preserved into Chapter 6) */}
      <QueenLaraCompanion />
    </group>
  )
}
