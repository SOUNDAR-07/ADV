/**
 * Friendly Squirrel Forest Guide (Phase 3C)
 * 
 * Features:
 * - Lifelike squirrel model with bushy curved tail, rust-auburn fur, and agile paws
 * - Multi-waypoint waypoint guidance along Area D (Squirrel Woodland) to Footbridge
 * - Dynamic pacing: scampers forward when Player approaches, waits at waypoints & looks back
 * - Natural kinematics: rapid quadruped scamper, hind-leg rearing, curious head tilts, tail flicks
 * - Ground elevation adaptation via getForestGroundHeight(x, z)
 */

import React, { useRef, useState, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Sparkles, AlertCircle } from 'lucide-react'
import { characterState, useGameState, SQUIRREL_GUIDE_WAYPOINTS, SQUIRREL_COMPANION_STATES } from '../../state/useGameState'
import { getForestGroundHeight, queryForestCollision } from '../../utils/forestCollision'
import { getWaterfallGroundHeight, queryWaterfallCollision } from '../../utils/waterfallCollision'

export default function ForestSquirrelGuide({
  isActive = true,
  isCompanionOnly = false,
  targetPosition = null,
  targetYaw = null,
  onTargetReached = null
}) {
  const {
    currentChapterId,
    wolfTrustEarned,
    completedCheckpoints,
    isSquirrelCompanion,
    squirrelEncountered,
    squirrelGuidanceActive,
    squirrelWaypointsCompleted,
    squirrelGuidanceCompleted,
    startSquirrelGuidance,
    updateSquirrelWaypoint,
    completeSquirrelGuidance
  } = useGameState()

  const squirrelGroupRef = useRef()
  const bodyRef = useRef()
  const tailRef = useRef()
  const headRef = useRef()

  const [currentWaypointIdx, setCurrentWaypointIdx] = useState(0)
  const currentPos = useRef(
    isCompanionOnly
      ? new THREE.Vector3(1.2, 0.05, 0.8)
      : SQUIRREL_GUIDE_WAYPOINTS[0].clone()
  )
  const targetPos = useRef(currentPos.current.clone())
  const isMoving = useRef(false)
  const speed = useRef(0)
  const [playerDist, setPlayerDist] = useState(99)

  const isUnlocked = isCompanionOnly || Boolean(wolfTrustEarned && completedCheckpoints['forest_wolf_trusted'])
  const isCompanionMode = isCompanionOnly || Boolean(isSquirrelCompanion || squirrelGuidanceCompleted)

  // Intelligent Companion AI State Machine (Phase 3C.3.3)
  const companionState = useRef(SQUIRREL_COMPANION_STATES.IDLE)
  const freePlayActivity = useRef('rest') // 'rest' | 'sniff' | 'stand_curious' | 'playful_hop' | 'circle'
  const freePlayTimer = useRef(2.0)
  const freePlayOffset = useRef(new THREE.Vector2(1.2, 0.8))

  // Obstacle avoidance & stuck detection
  const lastPos = useRef(new THREE.Vector3())
  const stuckTimer = useRef(0)
  const recoveryTimer = useRef(0)
  const recoveryAttemptCount = useRef(0)
  const recoveryOffsetAngle = useRef(0)

  // Initialization when mounted as companion in subsequent chapters
  useEffect(() => {
    if (isCompanionOnly && characterState.player?.pos) {
      currentPos.current.set(
        characterState.player.pos.x + 1.2,
        characterState.player.pos.y || 0.05,
        characterState.player.pos.z - 1.2
      )
      targetPos.current.copy(currentPos.current)
      lastPos.current.copy(currentPos.current)
    }
  }, [isCompanionOnly])

  // Materials
  const furAuburn = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#b45309',
    roughness: 0.78,
    metalness: 0.05
  }), [])

  const furCream = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    roughness: 0.8
  }), [])

  const furDarkTail = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#78350f',
    roughness: 0.82
  }), [])

  const eyeMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.1
  }), [])

  // Animation frame update: waypoint pacing & companion follow kinematics
  useFrame(({ clock }, delta) => {
    if (!isActive || !squirrelGroupRef.current) return
    const t = clock.getElapsedTime()
    const playerPos = characterState.player?.pos
    if (!playerPos) return
    const playerYaw = characterState.player?.yaw || 0
    const playerSpeed = characterState.player?.speed || 0

    const distToP = currentPos.current.distanceTo(playerPos)
    setPlayerDist(distToP)

    // =========================================================================
    // 0. DIRECT TARGET POSITIONING MODE (Phase 3E.4.3 Transformation Preparation)
    // =========================================================================
    if (targetPosition) {
      const dt = Math.min(delta, 0.05)
      const dx = targetPosition.x - currentPos.current.x
      const dz = targetPosition.z - currentPos.current.z
      const dist = Math.hypot(dx, dz)

      if (dist > 0.10) {
        isMoving.current = true
        speed.current = 4.2
        const moveDist = Math.min(dist, speed.current * dt)
        const moveAngle = Math.atan2(dx, dz)
        currentPos.current.x += Math.sin(moveAngle) * moveDist
        currentPos.current.z += Math.cos(moveAngle) * moveDist
        currentPos.current.y = currentChapterId === 5
          ? getWaterfallGroundHeight(currentPos.current.x, currentPos.current.z)
          : (targetPosition.y !== undefined ? targetPosition.y : 0.25)

        // Rotate towards movement direction while scampering
        squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          squirrelGroupRef.current.rotation.y,
          moveAngle,
          12.0 * dt
        )
      } else {
        // Reached designated target
        currentPos.current.x = targetPosition.x
        currentPos.current.z = targetPosition.z
        currentPos.current.y = targetPosition.y !== undefined
          ? targetPosition.y
          : (currentChapterId === 5 ? getWaterfallGroundHeight(targetPosition.x, targetPosition.z) : 0.25)
        isMoving.current = false
        speed.current = 0

        // Rotate to face specified targetYaw or player
        const desiredYaw = targetYaw !== null && targetYaw !== undefined
          ? targetYaw
          : Math.atan2(playerPos.x - currentPos.current.x, playerPos.z - currentPos.current.z)
        squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          squirrelGroupRef.current.rotation.y,
          desiredYaw,
          10.0 * dt
        )

        if (onTargetReached) {
          onTargetReached()
        }
      }

      squirrelGroupRef.current.position.copy(currentPos.current)
      if (characterState.companion) {
        characterState.companion.pos = currentPos.current
        characterState.companion.yaw = squirrelGroupRef.current.rotation.y
      }

      // Kinematics animation for squirrel:
      const animSpeed = isMoving.current ? 18 : 3
      const animTime = t * animSpeed
      if (bodyRef.current) {
        bodyRef.current.position.y = isMoving.current ? Math.abs(Math.sin(animTime)) * 0.05 : 0
        bodyRef.current.rotation.x = isMoving.current ? Math.sin(animTime) * 0.15 : 0
      }
      if (tailRef.current) {
        tailRef.current.rotation.z = Math.sin(t * 4.0) * 0.15
        tailRef.current.rotation.x = 0.5 + Math.sin(t * 3.0) * 0.1
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 2.5) * 0.1
      }
      return
    }

    // =========================================================================
    // A. COMPANION MODE (Unlocked after 6th waypoint or in subsequent chapters)
    // =========================================================================
    if (isCompanionMode) {
      const dxP = playerPos.x - currentPos.current.x
      const dzP = playerPos.z - currentPos.current.z
      const distToP = Math.hypot(dxP, dzP)

      // 1. STUCK DETECTION & OBSTACLE RECOVERY TRIGGER
      const distFromLast = currentPos.current.distanceTo(lastPos.current)
      if (isMoving.current && speed.current > 0.5) {
        if (distFromLast < 0.05 * delta * 60) {
          stuckTimer.current += delta
          if (stuckTimer.current >= 0.85 && companionState.current !== SQUIRREL_COMPANION_STATES.OBSTACLE_RECOVERY) {
            companionState.current = SQUIRREL_COMPANION_STATES.OBSTACLE_RECOVERY
            recoveryAttemptCount.current += 1
            recoveryTimer.current = 1.2
            // Try lateral bypass angle (+60 deg or -60 deg)
            const sign = recoveryAttemptCount.current % 2 === 1 ? 1 : -1
            recoveryOffsetAngle.current = sign * 1.05
          }
        } else {
          lastPos.current.copy(currentPos.current)
          stuckTimer.current = 0
          if (companionState.current === SQUIRREL_COMPANION_STATES.OBSTACLE_RECOVERY) {
            recoveryTimer.current -= delta
            if (recoveryTimer.current <= 0) {
              companionState.current = distToP > 3.0 ? SQUIRREL_COMPANION_STATES.FAST_CATCH_UP : SQUIRREL_COMPANION_STATES.FOLLOW
              recoveryAttemptCount.current = 0
            }
          }
        }
      } else {
        lastPos.current.copy(currentPos.current)
        stuckTimer.current = 0
      }

      // If repeatedly blocked or distance is excessive (>12m), activate safe emergency reposition
      if (stuckTimer.current > 2.4 || recoveryAttemptCount.current > 3 || distToP > 12.0) {
        companionState.current = SQUIRREL_COMPANION_STATES.TELEPORT_RECOVERY
      }

      // 2. TELEPORT RECOVERY (Safe Repositioning)
      if (companionState.current === SQUIRREL_COMPANION_STATES.TELEPORT_RECOVERY) {
        const safeAngle = playerYaw + Math.PI - 0.25
        let safeX = playerPos.x + Math.sin(safeAngle) * 1.6
        let safeZ = playerPos.z + Math.cos(safeAngle) * 1.6

        // If player is on bridge, clamp X inside bridge deck
        if (currentChapterId === 3 && playerPos.z >= 74.0 && playerPos.z <= 82.0) {
          safeX = Math.max(0.4, Math.min(1.6, safeX))
          safeZ = THREE.MathUtils.clamp(safeZ, 74.2, 81.8)
        }

        const resolvedSafe = currentChapterId === 5
          ? queryWaterfallCollision(safeX, safeZ, 0.25, playerPos.x, playerPos.z)
          : (currentChapterId === 3
            ? queryForestCollision(safeX, safeZ, 0.25, playerPos.x, playerPos.z)
            : { x: safeX, z: safeZ })

        const safeH = currentChapterId === 5
          ? getWaterfallGroundHeight(resolvedSafe.x, resolvedSafe.z)
          : (currentChapterId === 3
            ? getForestGroundHeight(resolvedSafe.x, resolvedSafe.z)
            : (playerPos.y || 0.05))

        currentPos.current.set(resolvedSafe.x, safeH, resolvedSafe.z)
        targetPos.current.copy(currentPos.current)
        lastPos.current.copy(currentPos.current)
        stuckTimer.current = 0
        recoveryAttemptCount.current = 0
        speed.current = 0
        isMoving.current = false
        companionState.current = SQUIRREL_COMPANION_STATES.IDLE
        return
      }

      // 3. STATE SELECTION & 3-METER HYSTERESIS
      if (companionState.current !== SQUIRREL_COMPANION_STATES.OBSTACLE_RECOVERY) {
        if (distToP > 3.0 || (playerSpeed > 3.8 && distToP > 2.2)) {
          // Exceeded 3-meter boundary or player sprinting: FAST_CATCH_UP immediately
          companionState.current = SQUIRREL_COMPANION_STATES.FAST_CATCH_UP
        } else if (companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP) {
          // Hysteresis exit: only leave catch-up when comfortably close (<= 1.8m)
          if (distToP <= 1.8) {
            companionState.current = playerSpeed > 0.4 ? SQUIRREL_COMPANION_STATES.FOLLOW : SQUIRREL_COMPANION_STATES.IDLE
          }
        } else if (playerSpeed > 0.4) {
          // Player walking / running within 3m
          companionState.current = SQUIRREL_COMPANION_STATES.FOLLOW
        } else {
          // Player stationary (<0.4m/s) within 3m
          if (companionState.current !== SQUIRREL_COMPANION_STATES.FREE_PLAY) {
            companionState.current = SQUIRREL_COMPANION_STATES.IDLE
          }
        }
      }

      // 4. BEHAVIOR EXECUTION & TARGET SELECTION
      let targetX = playerPos.x
      let targetZ = playerPos.z
      let desiredSpeed = 0
      let lookAtPlayer = false

      if (companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP) {
        // FAST_CATCH_UP: Sprint to catch up (6.2 - 7.0 m/s)
        const followOffsetDist = 1.6
        const followAngle = playerYaw + Math.PI - 0.25
        targetX = playerPos.x + Math.sin(followAngle) * followOffsetDist
        targetZ = playerPos.z + Math.cos(followAngle) * followOffsetDist

        // Bridge traversal logic:
        if (currentChapterId === 3) {
          if (currentPos.current.z < 73.8 && playerPos.z >= 74.0) {
            targetX = 1.0
            targetZ = 74.0
          } else if (currentPos.current.z > 82.2 && playerPos.z <= 82.0) {
            targetX = 1.0
            targetZ = 82.0
          } else if (currentPos.current.z >= 73.8 && currentPos.current.z <= 82.2) {
            targetX = Math.max(0.4, Math.min(1.6, targetX))
          }
        }

        desiredSpeed = playerSpeed > 3.8 ? 7.0 : 6.2
      } else if (companionState.current === SQUIRREL_COMPANION_STATES.FOLLOW) {
        // FOLLOW: Natural trot behind/beside player within 3m
        const followOffsetDist = 1.8
        const followAngle = playerYaw + Math.PI - 0.35
        targetX = playerPos.x + Math.sin(followAngle) * followOffsetDist
        targetZ = playerPos.z + Math.cos(followAngle) * followOffsetDist

        if (currentChapterId === 3 && currentPos.current.z >= 73.8 && currentPos.current.z <= 82.2) {
          targetX = Math.max(0.4, Math.min(1.6, targetX))
        }

        const distToFollowSpot = Math.hypot(targetX - currentPos.current.x, targetZ - currentPos.current.z)
        if (distToFollowSpot > 0.4) {
          desiredSpeed = THREE.MathUtils.lerp(2.6, 3.8, Math.min(1.0, playerSpeed / 3.0))
        } else {
          desiredSpeed = 0
          lookAtPlayer = true
        }
      } else if (companionState.current === SQUIRREL_COMPANION_STATES.OBSTACLE_RECOVERY) {
        // OBSTACLE_RECOVERY: Steer around the obstacle laterally
        const toP = new THREE.Vector2(playerPos.x - currentPos.current.x, playerPos.z - currentPos.current.z).normalize()
        const rotated = toP.rotateAround(new THREE.Vector2(0, 0), recoveryOffsetAngle.current)
        targetX = currentPos.current.x + rotated.x * 2.2
        targetZ = currentPos.current.z + rotated.y * 2.2

        if (currentChapterId === 3 && currentPos.current.z >= 73.8 && currentPos.current.z <= 82.2) {
          targetX = Math.max(0.4, Math.min(1.6, targetX))
        }

        desiredSpeed = 4.2
      } else {
        // IDLE or FREE_PLAY (within 3m, player stationary)
        freePlayTimer.current -= delta
        if (freePlayTimer.current <= 0) {
          freePlayTimer.current = 2.8 + Math.random() * 2.5
          const activities = ['sniff', 'stand_curious', 'rest', 'playful_hop', 'circle']
          freePlayActivity.current = activities[Math.floor(Math.random() * activities.length)]

          if (freePlayActivity.current === 'playful_hop' || freePlayActivity.current === 'circle') {
            companionState.current = SQUIRREL_COMPANION_STATES.FREE_PLAY
            const rndAngle = Math.random() * Math.PI * 2
            const rndDist = 1.2 + Math.random() * 1.2 // 1.2m to 2.4m (strictly <= 3m)
            freePlayOffset.current.set(Math.sin(rndAngle) * rndDist, Math.cos(rndAngle) * rndDist)
          } else {
            companionState.current = SQUIRREL_COMPANION_STATES.IDLE
          }
        }

        if (companionState.current === SQUIRREL_COMPANION_STATES.FREE_PLAY) {
          targetX = playerPos.x + freePlayOffset.current.x
          targetZ = playerPos.z + freePlayOffset.current.y

          if (currentChapterId === 3 && currentPos.current.z >= 73.8 && currentPos.current.z <= 82.2) {
            targetX = Math.max(0.5, Math.min(1.5, targetX))
          }

          const distToPlaySpot = Math.hypot(targetX - currentPos.current.x, targetZ - currentPos.current.z)
          if (distToPlaySpot > 0.3) {
            desiredSpeed = freePlayActivity.current === 'playful_hop' ? 2.8 : 1.8
          } else {
            desiredSpeed = 0
            lookAtPlayer = true
          }
        } else {
          desiredSpeed = 0
          lookAtPlayer = true
        }
      }

      // 5. COLLISION VALIDATION & MOVEMENT EXECUTION
      const validatedTarget = currentChapterId === 5
        ? queryWaterfallCollision(targetX, targetZ, 0.22, currentPos.current.x, currentPos.current.z)
        : (currentChapterId === 3
          ? queryForestCollision(targetX, targetZ, 0.22, currentPos.current.x, currentPos.current.z)
          : { x: targetX, z: targetZ })
      targetPos.current.set(validatedTarget.x, playerPos.y || 0, validatedTarget.z)

      const dx = targetPos.current.x - currentPos.current.x
      const dz = targetPos.current.z - currentPos.current.z
      const distToTarget = Math.hypot(dx, dz)

      if (desiredSpeed > 0 && distToTarget > 0.25) {
        isMoving.current = true
        const accel = desiredSpeed > speed.current ? 12.0 : 16.0
        speed.current = THREE.MathUtils.lerp(speed.current, desiredSpeed, accel * delta)

        const moveDir = new THREE.Vector3(dx, 0, dz).normalize()
        const tentativeX = currentPos.current.x + moveDir.x * speed.current * delta
        const tentativeZ = currentPos.current.z + moveDir.z * speed.current * delta

        let resolved = currentChapterId === 5
          ? queryWaterfallCollision(tentativeX, tentativeZ, 0.22, currentPos.current.x, currentPos.current.z)
          : (currentChapterId === 3
            ? queryForestCollision(tentativeX, tentativeZ, 0.22, currentPos.current.x, currentPos.current.z)
            : { x: tentativeX, z: tentativeZ })

        // Extra bridge safety clamp
        if (currentChapterId === 3 && resolved.z >= 74.0 && resolved.z <= 82.0) {
          resolved.x = Math.max(0.2, Math.min(1.8, resolved.x))
        }

        currentPos.current.x = resolved.x
        currentPos.current.z = resolved.z

        const moveYaw = Math.atan2(moveDir.x, moveDir.z)
        squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          squirrelGroupRef.current.rotation.y,
          moveYaw,
          0.18
        )
      } else {
        isMoving.current = false
        speed.current = THREE.MathUtils.lerp(speed.current, 0, 18.0 * delta)

        if (lookAtPlayer || companionState.current === SQUIRREL_COMPANION_STATES.IDLE) {
          const toPlayerX = playerPos.x - currentPos.current.x
          const toPlayerZ = playerPos.z - currentPos.current.z
          const lookYaw = Math.atan2(toPlayerX, toPlayerZ)
          squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
            squirrelGroupRef.current.rotation.y,
            lookYaw,
            0.08
          )
        }
      }

      // Terrain elevation adaptation
      const groundH = currentChapterId === 5
        ? getWaterfallGroundHeight(currentPos.current.x, currentPos.current.z)
        : (currentChapterId === 3
          ? getForestGroundHeight(currentPos.current.x, currentPos.current.z)
          : (playerPos.y || 0.05))
      currentPos.current.y = groundH

      squirrelGroupRef.current.position.set(
        currentPos.current.x,
        currentPos.current.y,
        currentPos.current.z
      )
    } else {
      // =========================================================================
      // B. GUIDANCE MODE (Chapter 3 Area D before completing 6 waypoints)
      // =========================================================================
      // Check prerequisites: wolf trust must be earned & acknowledged (Mission 04 Gate)
      if (!isUnlocked) {
        // Sits curious at initial position, does NOT scamper
        isMoving.current = false
        speed.current = 0
        const toPlayerX = playerPos.x - currentPos.current.x
        const toPlayerZ = playerPos.z - currentPos.current.z
        const lookYaw = Math.atan2(toPlayerX, toPlayerZ)
        squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          squirrelGroupRef.current.rotation.y,
          lookYaw,
          0.06
        )
        return
      }

      // Auto-initiate squirrel guidance if player reaches squirrel interaction range
      if (!squirrelEncountered && distToP <= 4.0) {
        startSquirrelGuidance()
      }

      if (!squirrelGuidanceActive && !squirrelGuidanceCompleted) {
        return
      }

      const targetWP = SQUIRREL_GUIDE_WAYPOINTS[currentWaypointIdx]
      const distToTarget = currentPos.current.distanceTo(targetWP)

      // 1. Waypoint Progression Decision
      if (distToTarget < 0.65 && currentWaypointIdx < SQUIRREL_GUIDE_WAYPOINTS.length - 1) {
        if (distToP < 4.5) {
          const nextIdx = currentWaypointIdx + 1
          setCurrentWaypointIdx(nextIdx)
          updateSquirrelWaypoint(nextIdx)
        }
      } else if (distToTarget < 0.85 && currentWaypointIdx === SQUIRREL_GUIDE_WAYPOINTS.length - 1) {
        if (distToP < 4.2 && !squirrelGuidanceCompleted) {
          completeSquirrelGuidance()
        }
      }

      targetPos.current.copy(SQUIRREL_GUIDE_WAYPOINTS[currentWaypointIdx])

      // 2. Scamper Movement Logic with dynamic waiting
      const dx = targetPos.current.x - currentPos.current.x
      const dz = targetPos.current.z - currentPos.current.z
      const remainDist = Math.hypot(dx, dz)

      // Only scampers forward if player is following within 5.5m
      if (remainDist > 0.15 && distToP < 5.5) {
        isMoving.current = true
        speed.current = THREE.MathUtils.lerp(speed.current, 2.8, 0.1)

        const moveDir = new THREE.Vector3(dx, 0, dz).normalize()
        currentPos.current.addScaledVector(moveDir, speed.current * delta)

        // Smooth heading yaw
        const targetYaw = Math.atan2(moveDir.x, moveDir.z)
        squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          squirrelGroupRef.current.rotation.y,
          targetYaw,
          0.15
        )
      } else {
        isMoving.current = false
        speed.current = THREE.MathUtils.lerp(speed.current, 0, 0.18)

        // When stopped: turn back to look at the player and wait
        const toPlayerX = playerPos.x - currentPos.current.x
        const toPlayerZ = playerPos.z - currentPos.current.z
        const lookYaw = Math.atan2(toPlayerX, toPlayerZ)
        squirrelGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          squirrelGroupRef.current.rotation.y,
          lookYaw,
          0.06
        )
      }

      // Adapt Y to terrain elevation
      const groundH = getForestGroundHeight(currentPos.current.x, currentPos.current.z)
      currentPos.current.y = groundH

      squirrelGroupRef.current.position.set(
        currentPos.current.x,
        currentPos.current.y,
        currentPos.current.z
      )
    }

    // =========================================================================
    // 3. KINEMATIC PROCEDURAL ANIMATION (Body, Tail, Head)
    // =========================================================================
    if (bodyRef.current) {
      if (isMoving.current) {
        const freq = companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP ? 20.0 : 14.0
        const hopHeight = companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP ? 0.12 : 0.08
        const hop = Math.abs(Math.sin(t * freq)) * hopHeight
        bodyRef.current.position.y = 0.12 + hop
        bodyRef.current.rotation.x = Math.sin(t * freq) * 0.22
      } else if (companionState.current === SQUIRREL_COMPANION_STATES.FREE_PLAY && freePlayActivity.current === 'sniff') {
        bodyRef.current.position.y = 0.09 + Math.sin(t * 8.0) * 0.008
        bodyRef.current.rotation.x = 0.25 + Math.sin(t * 6.0) * 0.04
      } else if (companionState.current === SQUIRREL_COMPANION_STATES.FREE_PLAY && freePlayActivity.current === 'stand_curious') {
        bodyRef.current.position.y = 0.18 + Math.sin(t * 2.0) * 0.015
        bodyRef.current.rotation.x = -0.48 + Math.sin(t * 1.5) * 0.05
      } else {
        bodyRef.current.position.y = 0.15 + Math.sin(t * 2.2) * 0.012
        bodyRef.current.rotation.x = -0.32 + Math.sin(t * 1.5) * 0.04
      }
    }

    if (tailRef.current) {
      if (isMoving.current) {
        const freq = companionState.current === SQUIRREL_COMPANION_STATES.FAST_CATCH_UP ? 18.0 : 14.0
        tailRef.current.rotation.x = 0.8 + Math.sin(t * freq) * 0.28
        tailRef.current.rotation.z = Math.sin(t * (freq * 0.85)) * 0.18
      } else if (freePlayActivity.current === 'stand_curious' || freePlayActivity.current === 'sniff') {
        tailRef.current.rotation.x = 1.25 + Math.sin(t * 6.5) * 0.24
        tailRef.current.rotation.z = Math.sin(t * 5.0) * 0.12
      } else {
        tailRef.current.rotation.x = 1.1 + Math.sin(t * 3.5) * 0.18
        tailRef.current.rotation.z = Math.sin(t * 2.8) * 0.08
      }
    }

    if (headRef.current) {
      if (freePlayActivity.current === 'sniff') {
        headRef.current.rotation.x = 0.35 + Math.sin(t * 8.0) * 0.08
        headRef.current.rotation.y = Math.sin(t * 4.0) * 0.2
        headRef.current.rotation.z = Math.sin(t * 6.0) * 0.12
      } else {
        headRef.current.rotation.x = 0
        headRef.current.rotation.y = Math.sin(t * 1.8) * 0.25
        headRef.current.rotation.z = Math.sin(t * 2.2) * 0.08
      }
    }
  })

  return (
    <group
      ref={squirrelGroupRef}
      name="ForestSquirrelGuide"
      position={[currentPos.current.x, currentPos.current.y, currentPos.current.z]}
    >
      <group ref={bodyRef} position={[0, 0.14, 0]}>
        {/* ================================================================= */}
        {/* 1. SQUIRREL BODY & CHEST                                          */}
        {/* ================================================================= */}
        {/* Auburn Torso */}
        <mesh position={[0, 0, 0]} castShadow>
          <sphereGeometry args={[0.08, 10, 8]} />
          <primitive object={furAuburn} attach="material" />
        </mesh>

        {/* Cream Chest / Belly */}
        <mesh position={[0, -0.01, 0.05]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <primitive object={furCream} attach="material" />
        </mesh>

        {/* ================================================================= */}
        {/* 2. HEAD & ALERT EARS                                              */}
        {/* ================================================================= */}
        <group ref={headRef} position={[0, 0.08, 0.07]}>
          <mesh castShadow>
            <sphereGeometry args={[0.065, 8, 8]} />
            <primitive object={furAuburn} attach="material" />
          </mesh>

          {/* Snout */}
          <mesh position={[0, -0.015, 0.06]}>
            <coneGeometry args={[0.035, 0.06, 6]} />
            <primitive object={furCream} attach="material" />
          </mesh>

          {/* Glossy Black Eyes */}
          <mesh position={[-0.045, 0.02, 0.04]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <primitive object={eyeMat} attach="material" />
          </mesh>
          <mesh position={[0.045, 0.02, 0.04]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <primitive object={eyeMat} attach="material" />
          </mesh>

          {/* Tufted Ears */}
          <mesh position={[-0.035, 0.07, -0.01]} rotation={[0, 0, -0.2]}>
            <coneGeometry args={[0.018, 0.05, 4]} />
            <primitive object={furDarkTail} attach="material" />
          </mesh>
          <mesh position={[0.035, 0.07, -0.01]} rotation={[0, 0, 0.2]}>
            <coneGeometry args={[0.018, 0.05, 4]} />
            <primitive object={furDarkTail} attach="material" />
          </mesh>
        </group>

        {/* ================================================================= */}
        {/* 3. LUXURIOUS BUSHY ARCHED TAIL                                    */}
        {/* ================================================================= */}
        <group ref={tailRef} position={[0, 0.02, -0.08]}>
          {/* Base arch upward */}
          <mesh position={[0, 0.08, -0.04]} rotation={[0.4, 0, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.025, 0.16, 6]} />
            <primitive object={furDarkTail} attach="material" />
          </mesh>
          {/* Main bushy plume curving over back */}
          <mesh position={[0, 0.18, 0.02]} rotation={[-0.45, 0, 0]} castShadow>
            <sphereGeometry args={[0.085, 8, 8]} />
            <primitive object={furAuburn} attach="material" />
          </mesh>
        </group>

        {/* Tiny Paws */}
        <mesh position={[-0.04, -0.06, 0.04]}>
          <sphereGeometry args={[0.02, 4, 4]} />
          <primitive object={furCream} attach="material" />
        </mesh>
        <mesh position={[0.04, -0.06, 0.04]}>
          <sphereGeometry args={[0.02, 4, 4]} />
          <primitive object={furCream} attach="material" />
        </mesh>
      </group>

      {/* Subtle guide sparkle halo */}
      <pointLight color="#fde047" intensity={0.8} distance={1.8} />

      {/* Floating Guidance HTML Status Badges (Hidden when in companion mode) */}
      {!isCompanionMode && !isUnlocked && playerDist <= 4.8 && (
        <Html position={[0, 0.45, 0]} center distanceFactor={10}>
          <div className="glass-panel px-3 py-1.5 rounded-full border border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.4)] flex items-center gap-1.5 bg-black/90 text-rose-200 text-xs font-serif font-bold whitespace-nowrap animate-fade-in pointer-events-none">
            <AlertCircle size={13} className="text-rose-400" />
            <span>Complete the mysterious wolf encounter first.</span>
          </div>
        </Html>
      )}

      {!isCompanionMode && isUnlocked && !squirrelEncountered && playerDist <= 4.8 && (
        <Html position={[0, 0.45, 0]} center distanceFactor={10}>
          <button
            onClick={() => startSquirrelGuidance()}
            className="glass-panel px-3.5 py-1.5 rounded-full border border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.6)] flex items-center gap-2 bg-black/90 text-amber-200 text-xs font-serif font-bold whitespace-nowrap hover:scale-105 active:scale-95 transition-all cursor-pointer pointer-events-auto"
          >
            <Sparkles size={13} className="text-amber-400 animate-spin" />
            <span>Meet the Squirrel Guide</span>
          </button>
        </Html>
      )}

      {!isCompanionMode && squirrelGuidanceActive && (
        <Html position={[0, 0.45, 0]} center distanceFactor={10}>
          <div className="glass-panel px-3 py-1 rounded-full border border-amber-400/80 shadow-[0_0_15px_rgba(245,158,11,0.4)] flex items-center gap-1.5 bg-black/85 text-amber-300 text-xs font-mono font-bold whitespace-nowrap pointer-events-none">
            <Sparkles size={11} className="text-amber-400" />
            <span>Guide Point {currentWaypointIdx + 1}/6</span>
          </div>
        </Html>
      )}
    </group>
  )
}
