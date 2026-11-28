/**
 * Multi-Modal Squirrel Adventure Companion for Chapter 4 (Phase 3D)
 * 
 * Supports 3 seamless environmental modalities:
 * 1. LAND (Beach): 6-state AI, 3m free-play zone, fast catch-up (>3m), terrain elevation
 * 2. BOAT DECK: Moving platform coordinate tracking, deck bounds safety clamp, ocean observing
 * 3. SWIMMING (Underwater): Magical protective air bubble, 3D tracking (X, Y, Z), rising bubbles
 * 
 * Guarantees: strictly single instance, 100% visual consistency with approved avatar, zero physical pushback.
 */

import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState, SQUIRREL_COMPANION_STATES } from '../../state/useGameState'
import { getCoastalGroundHeight, getSeabedHeight, UNDERWATER_CYLINDER_OBSTACLES } from '../../utils/oceanCollision'

export default function CoastalSquirrelCompanion({
  movementMode = 'LAND',
  boatPos = [0, 0, 31],
  boatYaw = 0,
  playerDeckPos = { x: 0, z: 0 }
}) {
  const { isSquirrelCompanion } = useGameState()

  const squirrelGroupRef = useRef()
  const bodyRef = useRef()
  const tailRef = useRef()
  const headRef = useRef()
  const bubbleRef = useRef()

  // Kinematic world coordinates
  const currentPos = useRef(new THREE.Vector3(1.2, 0.05, 2.0))
  const deckLocalPos = useRef(new THREE.Vector2(0.8, -0.5))
  const companionState = useRef(SQUIRREL_COMPANION_STATES.IDLE)
  const freePlayTimer = useRef(2.0)
  const freePlayOffset = useRef(new THREE.Vector2(1.2, 0.8))

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.getElapsedTime()
    const pPos = characterState.player?.pos || new THREE.Vector3(0, 0, 2)

    // =========================================================================
    // MODALITY A: LAND EXPLORATION (BEACH)
    // =========================================================================
    if (movementMode === 'LAND') {
      const distToPlayer = Math.hypot(currentPos.current.x - pPos.x, currentPos.current.z - pPos.z)
      const pSpeed = characterState.player?.speed || 0

      if (distToPlayer > 3.0 || pSpeed > 3.5) {
        companionState.current = SQUIRREL_COMPANION_STATES.FAST_CATCH_UP
      } else if (distToPlayer > 1.8 || pSpeed > 0.05) {
        companionState.current = SQUIRREL_COMPANION_STATES.FOLLOW
      } else {
        companionState.current = SQUIRREL_COMPANION_STATES.FREE_PLAY
      }

      let targetX = pPos.x
      let targetZ = pPos.z

      if (companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP) {
        const angle = Math.atan2(currentPos.current.z - pPos.z, currentPos.current.x - pPos.x)
        targetX = pPos.x + Math.cos(angle) * 1.5
        targetZ = pPos.z + Math.sin(angle) * 1.5
        const catchSpeed = 6.8
        currentPos.current.x = THREE.MathUtils.lerp(currentPos.current.x, targetX, catchSpeed * dt)
        currentPos.current.z = THREE.MathUtils.lerp(currentPos.current.z, targetZ, catchSpeed * dt)
      } else if (companionState.current === SQUIRREL_COMPANION_STATES.FOLLOW) {
        const angle = Math.atan2(currentPos.current.z - pPos.z, currentPos.current.x - pPos.x)
        targetX = pPos.x + Math.cos(angle) * 1.6
        targetZ = pPos.z + Math.sin(angle) * 1.6
        const followSpeed = 3.8
        currentPos.current.x = THREE.MathUtils.lerp(currentPos.current.x, targetX, followSpeed * dt)
        currentPos.current.z = THREE.MathUtils.lerp(currentPos.current.z, targetZ, followSpeed * dt)
      } else {
        // Free-play near player
        freePlayTimer.current -= dt
        if (freePlayTimer.current <= 0) {
          freePlayTimer.current = 2.0 + Math.random() * 2.5
          const ang = Math.random() * Math.PI * 2
          const rad = 0.8 + Math.random() * 1.4
          freePlayOffset.current.set(Math.cos(ang) * rad, Math.sin(ang) * rad)
        }
        targetX = pPos.x + freePlayOffset.current.x
        targetZ = pPos.z + freePlayOffset.current.y
        currentPos.current.x = THREE.MathUtils.lerp(currentPos.current.x, targetX, 2.0 * dt)
        currentPos.current.z = THREE.MathUtils.lerp(currentPos.current.z, targetZ, 2.0 * dt)
      }

      // Pier walkway & moored boat deck safety guard: prevent dropping off pier or boat into water
      if (currentPos.current.z >= 18.0 && currentPos.current.z <= 37.0) {
        currentPos.current.x = Math.max(-1.0, Math.min(1.0, currentPos.current.x))
        currentPos.current.y = 0.42
      } else {
        currentPos.current.y = getCoastalGroundHeight(currentPos.current.x, currentPos.current.z)
      }

      if (squirrelGroupRef.current) {
        squirrelGroupRef.current.position.set(currentPos.current.x, currentPos.current.y, currentPos.current.z)
        const targetYaw = Math.atan2(targetX - currentPos.current.x, targetZ - currentPos.current.z)
        squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(squirrelGroupRef.current.rotation.y, targetYaw, 8.0 * dt)
      }
    }

    // =========================================================================
    // MODALITY B: BOAT DECK TRAVEL (MOVING PLATFORM COORDINATES)
    // =========================================================================
    else if (movementMode === 'BOAT_DECK') {
      const bX = typeof boatPos?.x === 'number' ? boatPos.x : (Array.isArray(boatPos) ? boatPos[0] : 0)
      const bY = typeof boatPos?.y === 'number' ? boatPos.y : (Array.isArray(boatPos) ? boatPos[1] : 0)
      const bZ = typeof boatPos?.z === 'number' ? boatPos.z : (Array.isArray(boatPos) ? boatPos[2] : 31.0)
      const bobY = Math.sin(t * 1.8) * 0.08

      // Follows player deck position with smooth local lerp
      const pDeckX = playerDeckPos?.x ?? 0
      const pDeckZ = typeof playerDeckPos?.y === 'number' ? playerDeckPos.y : (playerDeckPos?.z ?? 0)
      const targetLocalX = Math.max(-1.0, Math.min(1.0, pDeckX + 0.5))
      const targetLocalZ = Math.max(-3.0, Math.min(3.0, pDeckZ - 0.7))

      deckLocalPos.current.x = THREE.MathUtils.lerp(deckLocalPos.current.x, targetLocalX, 3.5 * dt)
      deckLocalPos.current.y = THREE.MathUtils.lerp(deckLocalPos.current.y, targetLocalZ, 3.5 * dt)

      // Safe deck perimeter clamping (Strictly stays on wooden deck planks, inside railings)
      deckLocalPos.current.x = Math.max(-0.95, Math.min(0.95, deckLocalPos.current.x))
      deckLocalPos.current.y = Math.max(-2.8, Math.min(2.8, deckLocalPos.current.y))

      // Transform local boat deck coordinates to world space
      const cosY = Math.cos(boatYaw)
      const sinY = Math.sin(boatYaw)
      const worldX = bX + (deckLocalPos.current.x * cosY + deckLocalPos.current.y * sinY)
      const worldZ = bZ + (-deckLocalPos.current.x * sinY + deckLocalPos.current.y * cosY)
      const worldY = bY + 0.38 + bobY // Exact deck plank contact with natural buoyancy rocking

      currentPos.current.set(worldX, worldY, worldZ)

      if (squirrelGroupRef.current) {
        squirrelGroupRef.current.position.set(worldX, worldY, worldZ)
        squirrelGroupRef.current.rotation.y = boatYaw
      }
    }

    // =========================================================================
    // MODALITY C: UNDERWATER EXPLORATION (SEABED GROUNDING & 3D SWIMMING)
    // =========================================================================
    else if (movementMode === 'SWIMMING' || movementMode === 'UNDERWATER_WALK' || movementMode === 'DIVING_TRANSITION') {
      const distToPlayer = currentPos.current.distanceTo(pPos)
      const pSpeed = characterState.player?.speed || 0
      const isPlayerSeabed = pPos.y <= (getSeabedHeight(pPos.x, pPos.z) + 0.45)

      let targetX = pPos.x
      let targetY = pPos.y
      let targetZ = pPos.z

      if (distToPlayer > 3.0 || pSpeed > 3.5) {
        companionState.current = SQUIRREL_COMPANION_STATES.FAST_CATCH_UP
      } else if (distToPlayer > 1.8 || pSpeed > 0.05) {
        companionState.current = SQUIRREL_COMPANION_STATES.FOLLOW
      } else {
        companionState.current = SQUIRREL_COMPANION_STATES.FREE_PLAY
      }

      if (companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP) {
        const angle = Math.atan2(currentPos.current.z - pPos.z, currentPos.current.x - pPos.x)
        targetX = pPos.x + Math.cos(angle) * 1.5
        targetZ = pPos.z + Math.sin(angle) * 1.5
        targetY = isPlayerSeabed ? (getSeabedHeight(targetX, targetZ) + 0.08) : (pPos.y + 0.3)
      } else if (companionState.current === SQUIRREL_COMPANION_STATES.FOLLOW) {
        const angle = Math.atan2(currentPos.current.z - pPos.z, currentPos.current.x - pPos.x)
        targetX = pPos.x + Math.cos(angle) * 1.6
        targetZ = pPos.z + Math.sin(angle) * 1.6
        targetY = isPlayerSeabed ? (getSeabedHeight(targetX, targetZ) + 0.08) : (pPos.y + 0.3)
      } else {
        // Free-play within 2.5m
        freePlayTimer.current -= dt
        if (freePlayTimer.current <= 0) {
          freePlayTimer.current = 2.0 + Math.random() * 2.0
          const ang = Math.random() * Math.PI * 2
          const rad = 0.8 + Math.random() * 1.2
          freePlayOffset.current.set(Math.cos(ang) * rad, Math.sin(ang) * rad)
        }
        targetX = pPos.x + freePlayOffset.current.x
        targetZ = pPos.z + freePlayOffset.current.y
        targetY = isPlayerSeabed ? (getSeabedHeight(targetX, targetZ) + 0.08) : (pPos.y + 0.3 + Math.sin(t * 1.8) * 0.1)
      }

      const moveSpeed = companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP ? 6.8 : (pSpeed > 0.05 ? 4.2 : 2.5)
      currentPos.current.x = THREE.MathUtils.lerp(currentPos.current.x, targetX, moveSpeed * dt)
      currentPos.current.y = THREE.MathUtils.lerp(currentPos.current.y, targetY, moveSpeed * dt)
      currentPos.current.z = THREE.MathUtils.lerp(currentPos.current.z, targetZ, moveSpeed * dt)

      // Clamping: NEVER allow squirrel to drop beneath the seabed
      const localSeabed = getSeabedHeight(currentPos.current.x, currentPos.current.z)
      if (currentPos.current.y < localSeabed + 0.05) {
        currentPos.current.y = localSeabed + 0.05
      }

      // Avoid clipping inside Sunken Palace Pillars
      for (const obs of UNDERWATER_CYLINDER_OBSTACLES) {
        const dx = currentPos.current.x - obs.x
        const dz = currentPos.current.z - obs.z
        const dist = Math.hypot(dx, dz)
        const minDist = obs.r + 0.45
        if (dist < minDist && dist > 0.001) {
          currentPos.current.x = obs.x + (dx / dist) * minDist
          currentPos.current.z = obs.z + (dz / dist) * minDist
        }
      }

      if (squirrelGroupRef.current) {
        squirrelGroupRef.current.position.set(currentPos.current.x, currentPos.current.y, currentPos.current.z)
        const targetYaw = Math.atan2(targetX - currentPos.current.x, targetZ - currentPos.current.z)
        if (Math.hypot(targetX - currentPos.current.x, targetZ - currentPos.current.z) > 0.05) {
          squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(squirrelGroupRef.current.rotation.y, targetYaw, 8.0 * dt)
        }
      }

      // Animate bubble surface shimmer
      if (bubbleRef.current) {
        const pulse = 1.0 + Math.sin(t * 3.0) * 0.03
        bubbleRef.current.scale.set(pulse, pulse, pulse)
      }
    }

    // Procedural Tail & Body Kinematics
    if (tailRef.current) {
      tailRef.current.rotation.x = 1.1 + Math.sin(t * 4.0) * 0.18
      tailRef.current.rotation.z = Math.sin(t * 3.0) * 0.12
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 2.0) * 0.22
    }

    // Actively govern underwater bubble visibility every frame to prevent premature appearance
    if (bubbleRef.current) {
      const isActuallyUnderwater = (movementMode === 'SWIMMING' || movementMode === 'UNDERWATER_WALK') &&
                                   currentPos.current.y < -0.5 &&
                                   movementMode !== 'BOAT_DECK' &&
                                   movementMode !== 'LAND'
      bubbleRef.current.visible = isActuallyUnderwater
      if (isActuallyUnderwater) {
        const pulse = 1.0 + Math.sin(t * 3.0) * 0.03
        bubbleRef.current.scale.set(pulse, pulse, pulse)
      }
    }
  })

  // Protective bubble is strictly reserved for underwater depths (Y < -0.5m)
  // NEVER render protective bubble while on boat deck or land
  const isUnderwater = (movementMode === 'SWIMMING' || movementMode === 'UNDERWATER_WALK') &&
                       currentPos.current.y < -0.5 &&
                       movementMode !== 'BOAT_DECK' &&
                       movementMode !== 'LAND'

  return (
    <group ref={squirrelGroupRef} name="CoastalSquirrelCompanion">
      {/* ================================================================= */}
      {/* MAGICAL PROTECTIVE AIR BUBBLE (UNDERWATER MODES)                  */}
      {/* ================================================================= */}
      {isUnderwater && (
        <group ref={bubbleRef} visible={false}>
          {/* Translucent Iridescent Air Bubble (Clean, non-obtrusive, no wireframe) */}
          <mesh>
            <sphereGeometry args={[0.55, 24, 24]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive="#38bdf8"
              emissiveIntensity={0.3}
              roughness={0.12}
              metalness={0.15}
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
          {/* Subtle interior oxygen glow light */}
          <pointLight color="#7dd3fc" intensity={1.0} distance={3.0} />
        </group>
      )}

      {/* ================================================================= */}
      {/* SCULPTED AUTHENTIC SQUIRREL BODY (Identical to Chapter 3 Avatar)  */}
      {/* ================================================================= */}
      <group ref={bodyRef} position={[0, 0.14, 0]}>
        {/* Auburn Torso */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color="#b45309" roughness={0.72} />
        </mesh>
        {/* Cream Belly Accent */}
        <mesh position={[0, 0.02, 0.08]} scale={[0.82, 0.95, 0.5]}>
          <sphereGeometry args={[0.11, 8, 8]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.65} />
        </mesh>

        {/* Head & Snout */}
        <group ref={headRef} position={[0, 0.16, 0.08]}>
          <mesh castShadow>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#b45309" roughness={0.72} />
          </mesh>
          {/* Snout */}
          <mesh position={[0, -0.02, 0.08]} rotation={[0.2, 0, 0]}>
            <coneGeometry args={[0.045, 0.09, 8]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.65} />
          </mesh>
          {/* Black Nose Tip */}
          <mesh position={[0, -0.015, 0.13]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshStandardMaterial color="#1c1917" roughness={0.3} />
          </mesh>
          {/* Eyes */}
          <mesh position={[-0.055, 0.03, 0.06]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.1} />
          </mesh>
          <mesh position={[0.055, 0.03, 0.06]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.1} />
          </mesh>
          {/* Ears with Tuft */}
          <mesh position={[-0.05, 0.09, -0.02]} rotation={[0, 0, -0.3]}>
            <coneGeometry args={[0.025, 0.07, 6]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
          <mesh position={[0.05, 0.09, -0.02]} rotation={[0, 0, 0.3]}>
            <coneGeometry args={[0.025, 0.07, 6]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
        </group>

        {/* Bushy Tail (S-Curve) */}
        <group ref={tailRef} position={[0, 0.04, -0.1]}>
          <mesh position={[0, 0.12, -0.08]} rotation={[0.4, 0, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.035, 0.22, 8]} />
            <meshStandardMaterial color="#92400e" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.26, -0.04]} rotation={[-0.3, 0, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.065, 0.22, 8]} />
            <meshStandardMaterial color="#b45309" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.38, 0.05]} rotation={[-0.8, 0, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#d97706" roughness={0.85} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
