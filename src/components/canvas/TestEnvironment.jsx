import React, { useRef, useMemo, useEffect, Suspense } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Sky, Float } from '@react-three/drei'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { useKeyboardControls } from '../../hooks/useKeyboardControls'
import RealisticAvatar from '../characters/RealisticAvatar'
import RetroAuditorium from '../environments/RetroAuditorium'
import { queryAuditoriumCollision } from '../../utils/auditoriumCollision'
import AuditoriumLighting from '../environments/AuditoriumLighting'
import AuditoriumCinematic from '../cinematics/AuditoriumCinematic'
import { environmentalAudio } from '../../utils/environmentalAudio'

// Atmospheric Floating Golden Embers
function GoldenEmbers({ count = 80 }) {
  const meshRef = useRef()

  const particles = useMemo(() => {
    const temp = []
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 40
      const y = Math.random() * 8 + 0.5
      const z = (Math.random() - 0.5) * 40
      const speed = 0.2 + Math.random() * 0.5
      const scale = 0.04 + Math.random() * 0.08
      temp.push({ x, y, z, speed, scale, originalY: y })
    }
    return temp
  }, [count])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, delta) => {
    if (!meshRef.current) return
    particles.forEach((particle, i) => {
      particle.y += particle.speed * delta
      if (particle.y > 10) particle.y = 0.5
      dummy.position.set(
        particle.x + Math.sin(state.clock.elapsedTime * 0.8 + i) * 0.25,
        particle.y,
        particle.z + Math.cos(state.clock.elapsedTime * 0.8 + i) * 0.25
      )
      dummy.scale.setScalar(particle.scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color="#fcd34d" transparent opacity={0.65} />
    </instancedMesh>
  )
}

// Stylized Companion Placeholder Avatar (Preserved for Avatar B until Phase 2B)
function ArticulatedAvatar({
  groupRef,
  torsoRef,
  headRef,
  leftArmRef,
  rightArmRef,
  leftLegRef,
  rightLegRef,
  colors,
  label,
  role
}) {
  return (
    <group ref={groupRef}>
      {/* Torso & Core Body */}
      <mesh ref={torsoRef} position={[0, 1.25, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.25, 0.65, 8, 16]} />
        <meshStandardMaterial
          color={colors.torso}
          roughness={0.35}
          metalness={0.2}
        />
      </mesh>

      {/* Head & Neck */}
      <mesh ref={headRef} position={[0, 1.95, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshStandardMaterial
          color={colors.head}
          roughness={0.5}
        />
      </mesh>

      {/* Halo / Crown Accent */}
      <mesh position={[0, 2.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.22, 32]} />
        <meshBasicMaterial color={colors.accent} side={THREE.DoubleSide} />
      </mesh>

      {/* Left Shoulder & Arm Pivot */}
      <group ref={leftArmRef} position={[-0.34, 1.5, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.44, 6, 12]} />
          <meshStandardMaterial color={colors.limbs} roughness={0.4} />
        </mesh>
      </group>

      {/* Right Shoulder & Arm Pivot */}
      <group ref={rightArmRef} position={[0.34, 1.5, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.44, 6, 12]} />
          <meshStandardMaterial color={colors.limbs} roughness={0.4} />
        </mesh>
      </group>

      {/* Left Hip & Leg Pivot */}
      <group ref={leftLegRef} position={[-0.14, 0.88, 0]}>
        <mesh position={[0, -0.42, 0]} castShadow>
          <capsuleGeometry args={[0.085, 0.64, 6, 12]} />
          <meshStandardMaterial color={colors.pants} roughness={0.6} />
        </mesh>
      </group>

      {/* Right Hip & Leg Pivot */}
      <group ref={rightLegRef} position={[0.14, 0.88, 0]}>
        <mesh position={[0, -0.42, 0]} castShadow>
          <capsuleGeometry args={[0.085, 0.64, 6, 12]} />
          <meshStandardMaterial color={colors.pants} roughness={0.6} />
        </mesh>
      </group>

      {/* Floating Info Tag Billboard */}
      <group position={[0, 2.45, 0]}>
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[1.5, 0.32]} />
          <meshBasicMaterial color="#090d16" transparent opacity={0.8} />
        </mesh>
        <mesh position={[0, -0.16, 0]}>
          <planeGeometry args={[1.5, 0.03]} />
          <meshBasicMaterial color={colors.accent} />
        </mesh>
      </group>
    </group>
  )
}

// Dual Realistic Character Controller & Simulation System (Phase 2B)
function AvatarPlaceholders() {
  const { camera } = useThree()
  const keyboard = useKeyboardControls()
  const {
    mobileMovement,
    debugRunSpeed,
    debugSprintSpeed,
    shiftSprintMode,
    mobileJump,
    triggerJump,
    clearJumpRequest,
    debugJumpPower,
    activeAction,
    stopAction,
    companionAIEnabled,
    resetPositionsRequested,
    clearResetPositions,
    isCustomizing,
    showFootDebug,
    showContactDebugMarkers,
    showCollisionDebug
  } = useGameState()

  // Physical Simulation State (Held in stable persistent refs)
  // Avatar Player (player.glb): Playable birthday character
  const posA = useRef(new THREE.Vector3(-0.8, 0, 4.5))
  const yawA = useRef(0)
  const speedA = useRef(0)

  // Jump Simulation State for Player
  const jumpState = useRef({
    phase: 'grounded', // 'grounded' | 'anticipation' | 'airborne' | 'landing'
    timer: 0,
    velY: 0,
    squatDepth: 0,
    horizontalMomentum: 0
  })
  const jumpDir = useRef(new THREE.Vector3(0, 0, 1))

  // Avatar Creator (creator.glb): AI Companion & Birthday Guide
  const posB = useRef(new THREE.Vector3(1.0, 0, 5.8))
  const yawB = useRef(0)
  const speedB = useRef(0)
  const companionPausedAfterInteraction = useRef(false)
  const playerContinuousMoveTime = useRef(0)
  const individualWaveTimer = useRef(0)
  const footstepTimer = useRef(0)
  const hasInitializedChapter1 = useRef(false)

  const { currentChapterId } = useGameState()

  // Initialize stage positions when entering Chapter 1
  React.useEffect(() => {
    if (currentChapterId === 1 && !hasInitializedChapter1.current) {
      hasInitializedChapter1.current = true
      posA.current.set(0, 0.8, 0)
      yawA.current = 0
      posB.current.set(4.8, 0.8, -0.6)
      yawB.current = -Math.PI * 0.65
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = 0
      characterState.creator.pos.copy(posB.current)
      characterState.creator.yaw = yawB.current
    }
  }, [currentChapterId])

  // Reusable vectors for zero allocation per frame
  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const moveDir = useRef(new THREE.Vector3())

  // Handle interaction key trigger (E) and Escape cancellation
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'e' || e.key === 'E') {
        const state = useGameState.getState()
        // 1. Story Objective: Pick up Golden Key
        if (state.keyInteractionPrompt && !state.hasGoldenKey) {
          state.pickupGoldenKey()
          return
        }
        // 2. Story Objective: Unlock Backstage Door
        if (state.doorInteractionPrompt === 'unlock_ready') {
          state.unlockBackstageDoor()
          return
        }
        if (state.doorInteractionPrompt === 'inspect_locked') {
          environmentalAudio.playDoorUnlock()
          return
        }
        // 3. Companion Interaction
        if (state.interactionPromptVisible && state.interactionState.status === 'IDLE') {
          state.setInteractionMenuOpen(!state.interactionMenuOpen)
        }
      } else if (e.key === 'Escape') {
        const state = useGameState.getState()
        if (state.keyDiscoveryNotification) {
          state.dismissKeyDiscovery()
          return
        }
        if (state.chapterCompletionNotification) {
          state.dismissChapterCompletion()
          return
        }
        if (state.interactionMenuOpen) {
          state.setInteractionMenuOpen(false)
        } else if (state.interactionState.status !== 'IDLE') {
          state.cancelInteraction()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useFrame((state, delta) => {
    const { debugAnimSpeed = 1.0, debugAnimPaused, debugStepFrameRequested, clearDebugStepFrame } = useGameState.getState()
    
    // Support frame-by-frame stepping & speed scaling (Phase 2D.4)
    if (debugAnimPaused && !debugStepFrameRequested) {
      return
    }
    if (debugStepFrameRequested && clearDebugStepFrame) {
      clearDebugStepFrame()
    }

    const effectiveDelta = (debugAnimPaused && debugStepFrameRequested) ? (1.0 / 60.0) : (delta * debugAnimSpeed)
    const time = state.clock.getElapsedTime()
    const dt = Math.min(effectiveDelta, 0.05)

    // Handle Reset Positions Request
    if (resetPositionsRequested) {
      posA.current.set(-0.8, 0, 4.5)
      yawA.current = 0
      speedA.current = 0
      posB.current.set(1.0, 0, 5.8)
      yawB.current = 0
      speedB.current = 0
      characterState.player.pos.copy(posA.current)
      characterState.player.yaw = 0
      characterState.player.speed = 0
      characterState.creator.pos.copy(posB.current)
      characterState.creator.yaw = 0
      characterState.creator.speed = 0
      clearResetPositions()
      return
    }

    // 0. Proximity Detection & Interaction Prompt Management
    const distAB = posA.current.distanceTo(posB.current)
    const inter = characterState.interaction
    const isInteracting = inter && inter.status !== 'IDLE'

    const shouldShowPrompt = !isCustomizing && !isInteracting && distAB < 2.3
    if (useGameState.getState().interactionPromptVisible !== shouldShowPrompt) {
      useGameState.getState().setInteractionPromptVisible(shouldShowPrompt)
    }

    // ==========================================
    // 1. PLAYER: CAMERA-RELATIVE INPUT, JUMP & PHYSICS
    // ==========================================
    camera.getWorldDirection(camForward.current)
    camForward.current.y = 0
    camForward.current.normalize()

    camRight.current.crossVectors(camForward.current, new THREE.Vector3(0, 1, 0)).normalize()

    const inputX = (isCustomizing || isInteracting) ? 0 : ((keyboard.right ? 1 : 0) - (keyboard.left ? 1 : 0) + mobileMovement.x)
    const inputZ = (isCustomizing || isInteracting) ? 0 : ((keyboard.backward ? 1 : 0) - (keyboard.forward ? 1 : 0) + mobileMovement.y)

    moveDir.current.set(0, 0, 0)
    const hasInput = (!isCustomizing && !isInteracting) && (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01)

    if (hasInput) {
      moveDir.current.addScaledVector(camRight.current, inputX)
      moveDir.current.addScaledVector(camForward.current, -inputZ) // W moves forward along camera view
      if (moveDir.current.lengthSq() > 0.001) {
        moveDir.current.normalize()
      }
    }

    // Auto-stand if sitting and player attempts movement or jump
    const isJumpRequested = (!isCustomizing && !isInteracting) && (keyboard.jump || mobileJump || triggerJump)
    if (triggerJump) clearJumpRequest()

    if (activeAction === 'sit' && (hasInput || isJumpRequested)) {
      stopAction()
    }

    // Auto-timeout for wave action after 3.0 seconds or movement interruption (Phase 2D.3)
    if (activeAction === 'wave') {
      individualWaveTimer.current += dt
      if (individualWaveTimer.current > 3.0 || hasInput || isJumpRequested) {
        individualWaveTimer.current = 0
        stopAction()
      }
    } else {
      individualWaveTimer.current = 0
    }

    const isSprinting = keyboard.sprint && hasInput
    // Realistic human speeds: Walking = 1.4 m/s, Running = 3.2 m/s, Athletic Sprint = 4.5 m/s
    const runMaxSpeed = shiftSprintMode === 'sprint' ? (debugSprintSpeed || 4.5) : (debugRunSpeed || 3.2)
    const targetMaxSpeed = hasInput ? (isSprinting ? runMaxSpeed : 1.4) : 0
    const accelRate = hasInput ? (isSprinting ? 8.5 : 10.0) : 14.0 // Smooth natural acceleration & deceleration

    speedA.current = THREE.MathUtils.lerp(speedA.current, targetMaxSpeed, accelRate * dt)
    if (speedA.current < 0.02) speedA.current = 0

    // JUMP PHYSICS & KINEMATICS ENGINE
    const js = jumpState.current

    if (isJumpRequested && js.phase === 'grounded' && activeAction !== 'sit') {
      const isMovingFast = speedA.current > 1.8
      js.phase = 'anticipation'
      js.timer = isMovingFast ? 0.08 : 0.12
      js.squatDepth = 0
      js.horizontalMomentum = speedA.current
      if (hasInput) {
        jumpDir.current.copy(moveDir.current)
      } else {
        // Forward relative to current character heading
        jumpDir.current.set(Math.sin(yawA.current), 0, Math.cos(yawA.current))
      }
    }

    if (js.phase === 'anticipation') {
      const totalAnticipation = js.horizontalMomentum > 1.8 ? 0.08 : 0.12
      js.timer -= dt
      js.squatDepth = Math.min(1.0, Math.max(0, 1.0 - (js.timer / totalAnticipation)))

      if (js.timer <= 0) {
        js.phase = 'airborne'
        const speedBonus = isSprinting ? 0.5 : (speedA.current > 1.8 ? 0.25 : 0.0)
        js.velY = (debugJumpPower || 5.2) + speedBonus
        js.squatDepth = 0
      }
    } else if (js.phase === 'airborne') {
      const GRAVITY = 13.8 // m/s^2 for crisp responsive human jump trajectory
      js.velY -= GRAVITY * dt
      posA.current.y += js.velY * dt

      // Ballistic momentum conservation: maintain horizontal velocity during flight
      if (js.horizontalMomentum > 0.1) {
        speedA.current = Math.max(speedA.current, js.horizontalMomentum * 0.96)
      }

      // Ground impact detection & shock absorption trigger
      if (posA.current.y <= 0) {
        posA.current.y = 0
        js.velY = 0
        js.phase = 'landing'
        const totalLanding = js.horizontalMomentum > 1.8 ? 0.12 : 0.18
        js.timer = totalLanding
        js.squatDepth = 1.0
      }
    } else if (js.phase === 'landing') {
      const totalLanding = js.horizontalMomentum > 1.8 ? 0.12 : 0.18
      js.timer -= dt
      js.squatDepth = Math.max(0, js.timer / totalLanding)

      if (js.timer <= 0) {
        js.phase = 'grounded'
        js.squatDepth = 0
        posA.current.y = 0
        js.velY = 0
      }
    } else {
      // Grounded resting state
      posA.current.y = 0
      js.velY = 0
      js.squatDepth = 0
    }

    // Horizontal Position Integration (Active input or ballistic flight drift)
    if (hasInput && speedA.current > 0) {
      posA.current.x += moveDir.current.x * speedA.current * dt
      posA.current.z += moveDir.current.z * speedA.current * dt

      // Smooth shortest-path yaw steering
      const targetHeading = Math.atan2(moveDir.current.x, moveDir.current.z)
      let angleDiff = (targetHeading - yawA.current) % (Math.PI * 2)
      if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
      if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
      yawA.current += angleDiff * Math.min(1, 14 * dt)
    } else if (js.phase === 'airborne' && speedA.current > 0) {
      // Ballistic drift without active keyboard input
      posA.current.x += jumpDir.current.x * speedA.current * dt
      posA.current.z += jumpDir.current.z * speedA.current * dt
    }

    // Boundary constraints: Outer perimeter (radius 42) & Central monument (radius 3.6)
    const distA = Math.hypot(posA.current.x, posA.current.z)
    if (distA > 42.0) {
      posA.current.x = (posA.current.x / distA) * 42.0
      posA.current.z = (posA.current.z / distA) * 42.0
    }
    if (distA < 3.6) {
      posA.current.x = (posA.current.x / distA) * 3.6
      posA.current.z = (posA.current.z / distA) * 3.6
    }

    // Ground clamp guarantee: Zero ground penetration
    if (posA.current.y < 0) posA.current.y = 0

    // Sync to shared global state for Player
    characterState.player.pos.copy(posA.current)
    characterState.player.yaw = yawA.current
    characterState.player.speed = speedA.current
    characterState.player.isSprinting = isSprinting

    characterState.player.jump.isJumping = js.phase !== 'grounded'
    characterState.player.jump.phase = js.phase
    characterState.player.jump.velY = js.velY
    characterState.player.jump.height = posA.current.y
    characterState.player.jump.squatDepth = js.squatDepth

    // ==========================================
    // 2. CREATOR: NATURAL COMPANION AI & FLANKING (Phase 2B & 2D.3)
    // ==========================================
    if (isInteracting) {
      companionPausedAfterInteraction.current = true
      playerContinuousMoveTime.current = 0
      speedB.current = 0
    }

    if (companionPausedAfterInteraction.current && !isInteracting) {
      if (hasInput && speedA.current > 0.4) {
        playerContinuousMoveTime.current += dt
      } else {
        playerContinuousMoveTime.current = Math.max(0, playerContinuousMoveTime.current - dt * 2.0)
      }

      const distBetween = Math.hypot(posA.current.x - posB.current.x, posA.current.z - posB.current.z)
      // Only unpause companion following when player has moved away or walked continuously (Phase 2D.3)
      if (distBetween > 2.8 || (playerContinuousMoveTime.current > 1.2 && distBetween > 1.8)) {
        companionPausedAfterInteraction.current = false
        playerContinuousMoveTime.current = 0
      }
    }

    if (companionAIEnabled && !isInteracting && !companionPausedAfterInteraction.current) {
      const flankAngle = yawA.current + Math.PI * 0.82
      const targetSlotX = posA.current.x + Math.sin(flankAngle) * 2.0
      const targetSlotZ = posA.current.z + Math.cos(flankAngle) * 2.0

      const toSlotX = targetSlotX - posB.current.x
      const toSlotZ = targetSlotZ - posB.current.z
      const distToSlot = Math.hypot(toSlotX, toSlotZ)
      const distToA = Math.hypot(posA.current.x - posB.current.x, posA.current.z - posB.current.z)

      let targetBSpeed = 0
      let companionMoving = false

      if (distToSlot > 0.65 || (speedA.current > 0.5 && distToA > 1.8)) {
        companionMoving = true
        if (distToA > 5.0) {
          // Fast catch-up run when player is far away running/sprinting
          targetBSpeed = Math.min(4.8, Math.max(2.8, speedA.current * 1.15))
        } else if (distToA > 3.2) {
          targetBSpeed = Math.max(1.8, speedA.current)
        } else {
          targetBSpeed = 1.35 // Companion gentle walk
        }
      } else {
        targetBSpeed = 0 // Rest stop (prevents micro-jittering)
      }

      speedB.current = THREE.MathUtils.lerp(speedB.current, targetBSpeed, (companionMoving ? 8 : 16) * dt)
      if (speedB.current < 0.02) speedB.current = 0

      if (companionMoving && distToSlot > 0.01) {
        const dirBX = toSlotX / distToSlot
        const dirBZ = toSlotZ / distToSlot

        posB.current.x += dirBX * speedB.current * dt
        posB.current.z += dirBZ * speedB.current * dt

        // Steer toward movement direction
        const targetHeadingB = Math.atan2(dirBX, dirBZ)
        let angleDiffB = (targetHeadingB - yawB.current) % (Math.PI * 2)
        if (angleDiffB > Math.PI) angleDiffB -= Math.PI * 2
        if (angleDiffB < -Math.PI) angleDiffB += Math.PI * 2
        yawB.current += angleDiffB * Math.min(1, 10 * dt)
      } else {
        // Smoothly turn to face Player when idle
        const faceAngle = Math.atan2(posA.current.x - posB.current.x, posA.current.z - posB.current.z)
        let angleDiffB = (faceAngle - yawB.current) % (Math.PI * 2)
        if (angleDiffB > Math.PI) angleDiffB -= Math.PI * 2
        if (angleDiffB < -Math.PI) angleDiffB += Math.PI * 2
        yawB.current += angleDiffB * Math.min(1, 3.5 * dt)
      }

      // Mutual Collision / Separation: Prevent Player and Creator overlapping
      if (distToA < 1.4 && distToA > 0.01) {
        const overlap = (1.4 - distToA) * 0.5
        const pushX = (posB.current.x - posA.current.x) / distToA
        const pushZ = (posB.current.z - posA.current.z) / distToA
        posB.current.x += pushX * overlap
        posB.current.z += pushZ * overlap
      }
    } else {
      // AI Paused / Standing Idle after interaction: smoothly face Player and stay stationary
      speedB.current = THREE.MathUtils.lerp(speedB.current, 0, 16 * dt)
      if (speedB.current < 0.02) speedB.current = 0

      const faceAngle = Math.atan2(posA.current.x - posB.current.x, posA.current.z - posB.current.z)
      let angleDiffB = (faceAngle - yawB.current) % (Math.PI * 2)
      if (angleDiffB > Math.PI) angleDiffB -= Math.PI * 2
      if (angleDiffB < -Math.PI) angleDiffB += Math.PI * 2
      yawB.current += angleDiffB * Math.min(1, 3.5 * dt)
    }

    // ==========================================
    // 3. CINEMATIC DUAL INTERACTION KINEMATICS ENGINE (Phase 2D & 2D.1)
    // ==========================================
    if (isInteracting) {
      const status = inter.status
      const targetDist = inter.targetDistance || 0.80

      // Midpoint between Player and Creator
      const midX = (posA.current.x + posB.current.x) * 0.5
      const midZ = (posA.current.z + posB.current.z) * 0.5

      // Direction from Player (A) to Creator (B)
      let dx = posB.current.x - posA.current.x
      let dz = posB.current.z - posA.current.z
      const currentDist = Math.hypot(dx, dz) || 1.0
      const normDx = dx / currentDist
      const normDz = dz / currentDist

      const targetAx = midX - normDx * (targetDist * 0.5)
      const targetAz = midZ - normDz * (targetDist * 0.5)
      const targetBx = midX + normDx * (targetDist * 0.5)
      const targetBz = midZ + normDz * (targetDist * 0.5)

      const targetYawA = Math.atan2(normDx, normDz)
      const targetYawB = Math.atan2(-normDx, -normDz)

      if (status === 'APPROACH' || status === 'ALIGN') {
        // Smoothly glide both characters toward target interaction distance
        posA.current.x = THREE.MathUtils.lerp(posA.current.x, targetAx, 5.0 * dt)
        posA.current.z = THREE.MathUtils.lerp(posA.current.z, targetAz, 5.0 * dt)
        posB.current.x = THREE.MathUtils.lerp(posB.current.x, targetBx, 5.0 * dt)
        posB.current.z = THREE.MathUtils.lerp(posB.current.z, targetBz, 5.0 * dt)

        // Shortest-path yaw turning to face each other directly
        let diffA = (targetYawA - yawA.current) % (Math.PI * 2)
        if (diffA > Math.PI) diffA -= Math.PI * 2
        if (diffA < -Math.PI) diffA += Math.PI * 2
        yawA.current += diffA * Math.min(1, 7.0 * dt)

        let diffB = (targetYawB - yawB.current) % (Math.PI * 2)
        if (diffB > Math.PI) diffB -= Math.PI * 2
        if (diffB < -Math.PI) diffB += Math.PI * 2
        yawB.current += diffB * Math.min(1, 7.0 * dt)

        const distError = Math.abs(currentDist - targetDist)
        if (distError < 0.10 && Math.abs(diffA) < 0.18 && Math.abs(diffB) < 0.18) {
          inter.status = 'INTERACT'
          inter.aligned = true
          inter.weight = 0
          inter.progress = 0
          useGameState.setState((s) => ({
            interactionState: { ...s.interactionState, status: 'INTERACT' }
          }))
        }
      } else if (status === 'INTERACT') {
        // Ground clamp & keep stable positions
        posA.current.y = 0
        posB.current.y = 0
        posA.current.x = THREE.MathUtils.lerp(posA.current.x, targetAx, 4.0 * dt)
        posA.current.z = THREE.MathUtils.lerp(posA.current.z, targetAz, 4.0 * dt)
        posB.current.x = THREE.MathUtils.lerp(posB.current.x, targetBx, 4.0 * dt)
        posB.current.z = THREE.MathUtils.lerp(posB.current.z, targetBz, 4.0 * dt)

        // Maintain direct eye-contact face-to-face heading
        let diffA = (targetYawA - yawA.current) % (Math.PI * 2)
        if (diffA > Math.PI) diffA -= Math.PI * 2
        if (diffA < -Math.PI) diffA += Math.PI * 2
        yawA.current += diffA * Math.min(1, 8.0 * dt)

        let diffB = (targetYawB - yawB.current) % (Math.PI * 2)
        if (diffB > Math.PI) diffB -= Math.PI * 2
        if (diffB < -Math.PI) diffB += Math.PI * 2
        yawB.current += diffB * Math.min(1, 8.0 * dt)

        // Ramp in gesture weight smoothly
        inter.weight = Math.min(1.0, inter.weight + 3.8 * dt)

        // For physical interactions with finite durations:
        const physicalDurations = {
          handshake: 3.5,
          hug: 4.0,
          highfive: 2.4,
          wave: 3.0,
          celebrate: 3.2
        }

        if (physicalDurations[inter.type]) {
          const dur = physicalDurations[inter.type]
          inter.progress += dt / dur
          if (inter.progress >= 1.0) {
            inter.status = 'RELEASE'
            useGameState.setState((s) => ({
              interactionState: { ...s.interactionState, status: 'RELEASE' }
            }))
          }
        }
      } else if (status === 'RELEASE') {
        // Ramp out gesture weight smoothly
        inter.weight = Math.max(0, inter.weight - 3.2 * dt)

        // Hug release: take a smooth controlled step backward to return to comfortable standing distance
        if (inter.type === 'hug' && currentDist < 1.05) {
          posA.current.x -= normDx * 0.65 * dt
          posA.current.z -= normDz * 0.65 * dt
          posB.current.x += normDx * 0.65 * dt
          posB.current.z += normDz * 0.65 * dt
        }

        if (inter.weight <= 0.01) {
          inter.weight = 0
          inter.status = 'RECOVER'
          useGameState.setState((s) => ({
            interactionState: { ...s.interactionState, status: 'RECOVER' }
          }))
        }
      } else if (status === 'RECOVER') {
        // Reset interaction and restore full gameplay (Phase 2D.3)
        companionPausedAfterInteraction.current = true
        playerContinuousMoveTime.current = 0
        inter.status = 'IDLE'
        inter.type = null
        inter.progress = 0
        inter.weight = 0
        inter.aligned = false
        inter.playerFacial = { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 }
        inter.creatorFacial = { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 }
        if (inter.contactDebug) {
          inter.contactDebug.active = false
          inter.contactDebug.distanceCm = null
          inter.contactDebug.chestGapCm = null
          inter.contactDebug.ikErrorCm = null
        }
        useGameState.getState().cancelInteraction()
      }
    }

    // Boundary constraints for Companion (radius 42)
    const distB = Math.hypot(posB.current.x, posB.current.z)
    if (distB > 42.0) {
      posB.current.x = (posB.current.x / distB) * 42.0
      posB.current.z = (posB.current.z / distB) * 42.0
    }
    if (distB < 3.6) {
      posB.current.x = (posB.current.x / distB) * 3.6
      posB.current.z = (posB.current.z / distB) * 3.6
    }
    posB.current.y = 0

    // Sync Creator to shared state
    characterState.creator.pos.copy(posB.current)
    characterState.creator.yaw = yawB.current
    characterState.creator.speed = speedB.current
    characterState.creator.isSprinting = speedB.current > 3.0
  })

  return (
    <group>
      {/* Player Avatar (player.glb): Playable Birthday Character */}
      <Suspense
        fallback={
          <mesh position={[posA.current.x, 0.95, posA.current.z]}>
            <cylinderGeometry args={[0.2, 0.25, 1.9, 16]} />
            <meshStandardMaterial color="#38bdf8" wireframe transparent opacity={0.4} />
          </mesh>
        }
      >
        <RealisticAvatar
          avatarId="player"
          modelPath="/ADV/models/avatars/player.glb"
          syncWithPlayer={true}
        />
      </Suspense>

      {/* Creator Avatar (creator.glb): AI Companion & Birthday Guide (Hidden during customization spotlight) */}
      {!isCustomizing && (
        <Suspense
          fallback={
            <mesh position={[posB.current.x, 0.9, posB.current.z]}>
              <cylinderGeometry args={[0.2, 0.25, 1.8, 16]} />
              <meshStandardMaterial color="#f59e0b" wireframe transparent opacity={0.4} />
            </mesh>
          }
        >
          <RealisticAvatar
            avatarId="creator"
            modelPath="/ADV/models/avatars/creator.glb"
            syncWithPlayer={true}
          />
        </Suspense>
      )}

      {/* Studio Showcase Pedestal & Floor Reflections (Visible in Customization Mode) */}
      {isCustomizing && (
        <group position={[posA.current.x, 0.005, posA.current.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.9, 1.35, 64]} />
            <meshBasicMaterial color="#d4af37" transparent opacity={0.65} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
            <circleGeometry args={[1.35, 64]} />
            <meshStandardMaterial color="#07090e" roughness={0.15} metalness={0.8} />
          </mesh>
          <pointLight position={[0, 2.5, 0.8]} intensity={2.2} color="#fef3c7" distance={6} />
        </group>
      )}

      {/* 3D Contact Target Visualizer (Phase 2D.2 & Phase 2D.4) */}
      <ContactDebugVisualizer show={showContactDebugMarkers || showFootDebug} />

      {/* 3D Collision Proxy Visualizer (Phase 2E.1) */}
      <CollisionProxiesVisualizer show={showCollisionDebug} />
    </group>
  )
}

// 3D Collision Proxy Visualizer (Phase 2E.1)
function CollisionProxiesVisualizer({ show }) {
  const pMeshRef = useRef()
  const cMeshRef = useRef()

  useFrame(() => {
    if (!show) return
    const pProxies = characterState.interaction?.proxies?.player
    const cProxies = characterState.interaction?.proxies?.creator

    if (pMeshRef.current && pProxies?.chest?.start && pProxies?.chest?.end) {
      pMeshRef.current.position.set(
        (pProxies.chest.start.x + pProxies.chest.end.x) * 0.5,
        (pProxies.chest.start.y + pProxies.chest.end.y) * 0.5,
        (pProxies.chest.start.z + pProxies.chest.end.z) * 0.5
      )
      pMeshRef.current.visible = true
    } else if (pMeshRef.current) {
      pMeshRef.current.visible = false
    }

    if (cMeshRef.current && cProxies?.chest?.start && cProxies?.chest?.end) {
      cMeshRef.current.position.set(
        (cProxies.chest.start.x + cProxies.chest.end.x) * 0.5,
        (cProxies.chest.start.y + cProxies.chest.end.y) * 0.5,
        (cProxies.chest.start.z + cProxies.chest.end.z) * 0.5
      )
      cMeshRef.current.visible = true
    } else if (cMeshRef.current) {
      cMeshRef.current.visible = false
    }
  })

  if (!show) return null

  return (
    <group>
      <mesh ref={pMeshRef} visible={false}>
        <sphereGeometry args={[0.19, 16, 16]} />
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.4} />
      </mesh>
      <mesh ref={cMeshRef} visible={false}>
        <sphereGeometry args={[0.185, 16, 16]} />
        <meshBasicMaterial color="#f59e0b" wireframe transparent opacity={0.4} />
      </mesh>
    </group>
  )
}

// 3D Visual Contact Target & Palm Alignment Debug Marker (Phase 2D.2)
function ContactDebugVisualizer({ show }) {
  const markerRef = useRef()

  useFrame(() => {
    const inter = characterState.interaction
    const isInteracting = inter && inter.status === 'INTERACT' && inter.weight > 0.05
    if (!markerRef.current) return

    if (!show || !isInteracting || !inter.contactDebug?.active) {
      markerRef.current.visible = false
      return
    }

    markerRef.current.visible = true
    const shared = inter.contactDebug.sharedTarget
    if (shared && Number.isFinite(shared.x)) {
      markerRef.current.position.copy(shared)
    }
  })

  return (
    <group ref={markerRef} visible={false}>
      <mesh>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.035, 0.05, 32]} />
        <meshBasicMaterial color="#10b981" side={THREE.DoubleSide} transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

// Centerpiece 25th Monument & Pedestal
function GoldenPedestal() {
  const ringsRef = useRef()
  const crystalRef = useRef()

  useFrame((_, delta) => {
    if (ringsRef.current) ringsRef.current.rotation.y += delta * 0.4
    if (crystalRef.current) {
      crystalRef.current.rotation.y -= delta * 0.3
      crystalRef.current.rotation.x = Math.sin(Date.now() * 0.001) * 0.2
    }
  })

  return (
    <group position={[0, 0, 0]}>
      {/* Grand Tiered Circular Marble / Gold Plinth */}
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[4.2, 4.6, 0.2, 48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.8} />
      </mesh>

      <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.2, 3.5, 0.15, 48]} />
        <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.9} />
      </mesh>

      {/* Golden Inlay Ring */}
      <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.8, 3.1, 48]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.15} metalness={0.95} />
      </mesh>

      {/* Floating Center Crystal / Emblem */}
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.8}>
        <group position={[0, 2, 0]}>
          {/* Central Golden 25th Milestone Crystal */}
          <mesh ref={crystalRef} castShadow>
            <octahedronGeometry args={[0.8, 0]} />
            <meshStandardMaterial
              color="#fbbf24"
              roughness={0.1}
              metalness={0.9}
              emissive="#f59e0b"
              emissiveIntensity={0.3}
            />
          </mesh>

          {/* Orbiting Golden Gyroscope Rings */}
          <group ref={ringsRef}>
            <mesh rotation={[Math.PI / 4, 0, 0]}>
              <torusGeometry args={[1.5, 0.04, 16, 64]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.2} metalness={0.9} />
            </mesh>
            <mesh rotation={[-Math.PI / 4, Math.PI / 3, 0]}>
              <torusGeometry args={[1.8, 0.035, 16, 64]} />
              <meshStandardMaterial color="#d97706" roughness={0.2} metalness={0.85} />
            </mesh>
          </group>

          {/* Warm Point Light radiating from the crystal */}
          <pointLight color="#fde68a" intensity={3} distance={15} decay={2} castShadow />
        </group>
      </Float>
    </group>
  )
}

export default function TestEnvironment() {
  return (
    <group>
      {/* Physical Skybox with warm sunset/golden-hour atmosphere */}
      <Sky
        distance={450000}
        sunPosition={[25, 20, 20]}
        inclination={0.6}
        azimuth={0.25}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
        rayleigh={1.2}
        turbidity={8}
      />

      {/* Main Ground Plane with PBR Material receiving soft shadows */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[150, 150, 32, 32]} />
        <meshStandardMaterial
          color="#0b1120"
          roughness={0.7}
          metalness={0.2}
        />
      </mesh>

      {/* Ground Grid Overlay for architectural depth */}
      <gridHelper args={[100, 50, '#f59e0b', '#1e293b']} position={[0, 0.01, 0]} />

      {/* Golden Milestone Pedestal */}
      <GoldenPedestal />

      {/* Dual Character System: Photorealistic Creator Avatar + Companion Placeholder */}
      <AvatarPlaceholders />

      {/* Atmospheric Golden Embers */}
      <GoldenEmbers count={90} />
    </group>
  )
}
