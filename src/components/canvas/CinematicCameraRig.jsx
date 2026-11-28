/**
 * Permanent Authoritative Third-Person Gameplay Camera Rig (Phase 3C.2 Master System)
 * 
 * Guarantees & Architecture:
 * 1. Single Authoritative Owner: EXCLUSIVE writer to camera.position and camera.lookAt during gameplay.
 * 2. Unrestricted 360-Degree Continuous Horizontal Orbit:
 *    - Completely continuous, unbounded targetYaw.
 *    - Allows unlimited full 360° revolutions left or right without snapping or stopping.
 *    - Yaw is NEVER reset when the player starts or stops moving.
 *    - Preserves selected viewing angle throughout exploration across all chapters.
 * 3. Safe Vertical Pitch Clamping:
 *    - Clamped to [0.08, 1.25 rad] (~4.5° to 71.6°).
 *    - Prevents ground tunneling, camera inversion, and flipping.
 *    - Horizontal rotation remains fully functional even at pitch boundaries.
 * 4. Responsive Player Targeting:
 *    - Smoothly follows Player avatar center of mass (player.y + 1.15m in Forest, 1.05m default).
 *    - High-frequency frame-rate independent interpolation (lerp factor 18.0 * dt).
 *    - Never targets Creator, animal companions, or arbitrary fixed coordinates during exploration.
 * 5. Global Smooth Zoom (In & Out):
 *    - Default distance: 5.2 meters.
 *    - Min zoom: 2.0 meters; Max zoom: 12.0 meters.
 *    - Separates user-requested zoom distance from collision-clamped distance.
 *    - Smoothly recovers to requested zoom once obstacles are cleared.
 * 6. Environmental Collision & Chapter Boundary Safety:
 *    - Dynamic raycast collision against architectural walls, trees, rocks, and buildings.
 *    - Minimum collision distance safety clamp (1.8m) to prevent extreme jarring close-ups.
 *    - Non-destructive chapter-specific boundary safety guards (no arbitrary 25m clamping outside Chapter 1).
 * 7. Cinematic State Handover & Restoration:
 *    - Preserves and restores gameplay camera transform across dialogue, cutscenes, and modal interactions.
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { resolveCameraCollision, computeHostCinematicComposition } from '../../utils/cameraCollision'
import { resolveCityCameraCollision } from '../../utils/cityCollision'
import { resolveForestCameraCollision } from '../../utils/forestCollision'
import { resolveCoastalCameraCollision, getCoastalGroundHeight, getSeabedHeight } from '../../utils/oceanCollision'
import { resolveWaterfallRaycastCamera, getWaterfallGroundHeight, computeLaraCinematicComposition } from '../../utils/waterfallCollision'
import { resolveHarurCameraCollision, getHarurGroundHeight } from '../../utils/harurCollision'

export default function CinematicCameraRig() {
  const { camera, gl } = useThree()
  const {
    isOpeningCinematicActive,
    isCustomizing,
    customizationCameraView,
    customizationTurntable,
    cameraResetTrigger,
    isHostCameraTransitioning,
    isHostDialogueActive,
    hostCameraTransitionTrigger,
    onHostCameraTransitionComplete,
    interactionState,
    isLaraConversationActive,
    currentChapterId
  } = useGameState()

  // Rig Modes: 'GAMEPLAY' | 'HOST_TRANSITION_IN' | 'HOST_DIALOGUE' | 'HOST_TRANSITION_OUT'
  const rigMode = useRef('GAMEPLAY')
  const transitionStartTime = useRef(0)
  const transitionDuration = useRef(1800) // 1.8s
  const transitionStartPos = useRef(new THREE.Vector3())
  const transitionStartTarget = useRef(new THREE.Vector3())
  const transitionEndPos = useRef(new THREE.Vector3())
  const transitionEndTarget = useRef(new THREE.Vector3())
  const lastTransitionTrigger = useRef(0)
  const currentDialogueCamPos = useRef(new THREE.Vector3())
  const currentDialogueCamTarget = useRef(new THREE.Vector3())

  // Queen Lara Chapter 5 Cinematic Camera State (Phase 3F.1)
  const lastLaraActive = useRef(false)
  const laraTransitionStart = useRef(0)
  const laraStartPos = useRef(new THREE.Vector3())
  const laraStartTarget = useRef(new THREE.Vector3())
  const laraCamPos = useRef(new THREE.Vector3())
  const laraCamTarget = useRef(new THREE.Vector3())

  // Continuous Unbounded Spherical Orbit Coordinates
  const targetYaw = useRef(0) // Unbounded float for infinite 360° orbit
  const currentYaw = useRef(0)

  const targetPitch = useRef(0.32) // ~18.3° elevation default
  const currentPitch = useRef(0.32)

  // Zoom distance state
  const targetDistance = useRef(5.2) // Default 5.2m as requested
  const currentDistance = useRef(5.2)
  const effectiveDistance = useRef(5.2) // Collision-constrained actual distance

  const smoothedTarget = useRef(new THREE.Vector3(0, 1.85, 0))
  const wasCinematicActive = useRef(true)
  const isPointerDown = useRef(false)
  const activePointerId = useRef(null)
  const lastPointerPos = useRef({ x: 0, y: 0 })
  const lastTouchDistance = useRef(null)

  // Reusable vectors for zero garbage-collection overhead
  const desiredTarget = useRef(new THREE.Vector3())
  const desiredCamPos = useRef(new THREE.Vector3())
  const camRayDir = useRef(new THREE.Vector3())

  // Reset Camera smoothly behind Player (with instantaneous snap on chapter change or teleportation)
  const resetCamera = (snap = false) => {
    if (rigMode.current !== 'GAMEPLAY') return
    const pPos = characterState.player?.pos || new THREE.Vector3(0, 0.05, 2.0)
    const playerYaw = characterState.player?.yaw || 0
    const targetYOffset = currentChapterId === 3 ? 1.15 : 1.05

    // Compute minimal angular difference to prevent spinning multiple 360° revolutions
    let diff = playerYaw - (currentYaw.current % (Math.PI * 2))
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2

    targetYaw.current = currentYaw.current + diff
    targetPitch.current = 0.30
    targetDistance.current = 5.2

    // Check distance between smoothed target and player (e.g. inter-chapter teleportation)
    const distToTarget = smoothedTarget.current.distanceTo(pPos)
    if (snap || distToTarget > 8.0) {
      smoothedTarget.current.set(pPos.x, pPos.y + targetYOffset, pPos.z)
      desiredTarget.current.set(pPos.x, pPos.y + targetYOffset, pPos.z)
      currentYaw.current = targetYaw.current
      currentPitch.current = targetPitch.current
      currentDistance.current = 5.2
      effectiveDistance.current = 5.2

      const dirX = Math.cos(0.30) * Math.sin(targetYaw.current)
      const dirY = Math.sin(0.30)
      const dirZ = Math.cos(0.30) * Math.cos(targetYaw.current)

      desiredCamPos.current.set(
        pPos.x + 5.2 * dirX,
        pPos.y + targetYOffset + 5.2 * dirY,
        pPos.z + 5.2 * dirZ
      )
      camera.position.copy(desiredCamPos.current)
      camera.lookAt(smoothedTarget.current)
    }
  }

  // Handle Chapter Change: Immediate instantaneous camera snap
  const lastChapterRef = useRef(currentChapterId)
  useEffect(() => {
    if (currentChapterId !== lastChapterRef.current) {
      lastChapterRef.current = currentChapterId
      resetCamera(true)
    }
  }, [currentChapterId])

  // Handle Host Camera Transition Trigger (Phase 3A.8.3)
  useEffect(() => {
    if (hostCameraTransitionTrigger && hostCameraTransitionTrigger !== lastTransitionTrigger.current) {
      lastTransitionTrigger.current = hostCameraTransitionTrigger

      // Save gameplay orbit state to restore after conversation
      useGameState.setState({
        savedGameplayCamera: {
          yaw: currentYaw.current,
          pitch: currentPitch.current,
          distance: targetDistance.current
        }
      })

      // Capture exact starting camera state
      transitionStartPos.current.copy(camera.position)
      transitionStartTarget.current.copy(smoothedTarget.current)

      // Compute dynamic reference composition
      const comp = computeHostCinematicComposition(characterState.player?.pos, characterState.creator?.pos)
      transitionEndPos.current.copy(comp.pos)
      transitionEndTarget.current.copy(comp.target)

      transitionStartTime.current = performance.now()
      transitionDuration.current = 1800
      rigMode.current = 'HOST_TRANSITION_IN'
    }
  }, [hostCameraTransitionTrigger, camera])

  // Listen for Camera Reset Trigger from Zustand State
  useEffect(() => {
    if (cameraResetTrigger > 0) {
      resetCamera(true)
    }
  }, [cameraResetTrigger])

  // Keyboard shortcut: 'R' to reset camera behind player
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'r' || e.key === 'R') {
        resetCamera()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Input Listeners: Pointer Drag (Mouse & Touch) on Canvas
  useEffect(() => {
    const dom = gl.domElement
    if (!dom) return

    const onPointerDown = (e) => {
      if (rigMode.current !== 'GAMEPLAY') return
      // Don't capture right-clicks or multi-button clicks
      if (e.button !== 0 && e.pointerType === 'mouse') return

      isPointerDown.current = true
      activePointerId.current = e.pointerId
      lastPointerPos.current = { x: e.clientX, y: e.clientY }

      try {
        dom.setPointerCapture?.(e.pointerId)
      } catch {}
    }

    const onPointerMove = (e) => {
      if (rigMode.current !== 'GAMEPLAY' || !isPointerDown.current) return
      if (activePointerId.current !== null && e.pointerId !== activePointerId.current) return

      const deltaX = e.clientX - lastPointerPos.current.x
      const deltaY = e.clientY - lastPointerPos.current.y
      lastPointerPos.current = { x: e.clientX, y: e.clientY }

      // Smooth horizontal yaw & vertical pitch sensitivity
      const rotSpeedX = 0.0055
      const rotSpeedY = 0.0042

      // Unbounded horizontal yaw: enables continuous 360-degree rotation indefinitely
      targetYaw.current -= deltaX * rotSpeedX

      // Clamped vertical pitch: safe limits [0.08, 1.25 rad] preventing flips and ground tunneling
      targetPitch.current = THREE.MathUtils.clamp(
        targetPitch.current + deltaY * rotSpeedY,
        0.08, // ~4.5°
        1.25  // ~71.6°
      )
    }

    const onPointerUp = (e) => {
      if (activePointerId.current !== null && e.pointerId === activePointerId.current) {
        try {
          dom.releasePointerCapture?.(e.pointerId)
        } catch {}
        activePointerId.current = null
      }
      isPointerDown.current = false
      lastTouchDistance.current = null
    }

    // Mouse-wheel smooth zoom: min 2.0m, max 12.0m, default 5.2m
    const onWheel = (e) => {
      // Allow wheel zooming only if not scrolling an interactive HTML modal/dialog
      if (e.target && typeof e.target.closest === 'function') {
        if (e.target.closest('.modal-content') || e.target.closest('.dialogue-scroll')) {
          return
        }
      }

      e.preventDefault()
      if (rigMode.current !== 'GAMEPLAY') return

      const zoomSpeed = 0.0035
      targetDistance.current = THREE.MathUtils.clamp(
        targetDistance.current + e.deltaY * zoomSpeed,
        2.0, // Requested min zoom 2.0m
        12.0 // Requested max zoom 12.0m
      )
    }

    // Touch Pinch Zoom Handler
    const onTouchMove = (e) => {
      if (rigMode.current !== 'GAMEPLAY') return
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX
        const dy = e.touches[0].clientY - e.touches[1].clientY
        const dist = Math.hypot(dx, dy)

        if (lastTouchDistance.current !== null) {
          const pinchDelta = (lastTouchDistance.current - dist) * 0.015
          targetDistance.current = THREE.MathUtils.clamp(
            targetDistance.current + pinchDelta,
            2.0,
            12.0
          )
        }
        lastTouchDistance.current = dist
      }
    }

    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    dom.addEventListener('wheel', onWheel, { passive: false })
    dom.addEventListener('touchmove', onTouchMove, { passive: true })

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      dom.removeEventListener('wheel', onWheel)
      dom.removeEventListener('touchmove', onTouchMove)
    }
  }, [gl])

  // Customization Mode Preset Alignments
  useEffect(() => {
    if (!isCustomizing) return

    if (customizationCameraView === 'faceCloseUp') {
      targetDistance.current = 1.15
      targetPitch.current = 0.08
    } else if (customizationCameraView === 'front') {
      targetDistance.current = 3.2
      targetPitch.current = 0.14
      targetYaw.current = 0
    } else if (customizationCameraView === 'side') {
      targetDistance.current = 3.2
      targetPitch.current = 0.14
      targetYaw.current = Math.PI * 0.5
    } else if (customizationCameraView === 'back') {
      targetDistance.current = 3.2
      targetPitch.current = 0.14
      targetYaw.current = Math.PI
    } else {
      // 'fullBody' default
      targetDistance.current = 3.4
      targetPitch.current = 0.18
    }
  }, [isCustomizing, customizationCameraView])

  // Per-Frame Authoritative Camera Update
  useFrame((state, delta) => {
    // 1. If Opening Cutscene is active in Chapter 1, yield exclusive control to AuditoriumCinematic
    if (isOpeningCinematicActive && currentChapterId === 1) {
      wasCinematicActive.current = true
      return
    }

    // 1A. If Chapter 6 Royal Arrival or Birthday Reveal Cinematics are active, yield exclusive control
    const isHarurCinematic = currentChapterId === 6 && (
      useGameState.getState().isHarurCinematicActive ||
      useGameState.getState().isBirthdayRevealActive ||
      useGameState.getState().harurMissionStep === 'CINEMATIC_BIRTHDAY_REVEAL' ||
      useGameState.getState().harurMissionStep === 'ADVENTURE_COMPLETE'
    )
    if (isHarurCinematic) {
      wasCinematicActive.current = true
      return
    }

    const dt = Math.min(delta, 0.05)
    const now = performance.now()

    // Expose camera telemetry for diagnostics overlay
    characterState.hostCameraTelemetry = {
      rigMode: rigMode.current,
      isHostCameraTransitioning,
      isHostDialogueActive
    }

    // 1B. Host Cinematic Transition IN (1.8s smooth quintic smootherstep interpolation)
    if (rigMode.current === 'HOST_TRANSITION_IN') {
      const elapsed = (now - transitionStartTime.current) / transitionDuration.current
      const t = Math.min(1.0, Math.max(0.0, elapsed))
      const alpha = t * t * t * (t * (t * 6 - 15) + 10)

      desiredCamPos.current.lerpVectors(transitionStartPos.current, transitionEndPos.current, alpha)
      smoothedTarget.current.lerpVectors(transitionStartTarget.current, transitionEndTarget.current, alpha)

      camera.position.copy(desiredCamPos.current)
      camera.lookAt(smoothedTarget.current)

      if (t >= 1.0) {
        rigMode.current = 'HOST_DIALOGUE'
        currentDialogueCamPos.current.copy(transitionEndPos.current)
        currentDialogueCamTarget.current.copy(transitionEndTarget.current)

        if (onHostCameraTransitionComplete) {
          onHostCameraTransitionComplete()
        }
      }
      return
    }

    // 1C. Host Dialogue Conversation Camera Framing
    if (rigMode.current === 'HOST_DIALOGUE') {
      if (!isHostDialogueActive || interactionState?.status === 'IDLE') {
        rigMode.current = 'HOST_TRANSITION_OUT'
        transitionStartTime.current = now
        transitionDuration.current = 1200
        transitionStartPos.current.copy(camera.position)
        transitionStartTarget.current.copy(smoothedTarget.current)

        const saved = useGameState.getState().savedGameplayCamera || {}
        targetYaw.current = saved.yaw !== undefined ? saved.yaw : (characterState.player?.yaw || 0)
        targetPitch.current = saved.pitch !== undefined ? saved.pitch : 0.32
        targetDistance.current = saved.distance !== undefined ? saved.distance : 5.2
      } else {
        camera.position.copy(currentDialogueCamPos.current)
        camera.lookAt(currentDialogueCamTarget.current)
        return
      }
    }

    // 1D. Host Cinematic Transition OUT (1.2s smooth return to gameplay)
    if (rigMode.current === 'HOST_TRANSITION_OUT') {
      const elapsed = (now - transitionStartTime.current) / transitionDuration.current
      const t = Math.min(1.0, Math.max(0.0, elapsed))
      const alpha = t * t * t * (t * (t * 6 - 15) + 10)

      const pPos = characterState.player?.pos || new THREE.Vector3()
      const targetYOffset = currentChapterId === 3 ? 1.15 : 1.05
      desiredTarget.current.set(pPos.x, pPos.y + targetYOffset, pPos.z)

      const yaw = targetYaw.current
      const pitch = targetPitch.current
      const dist = targetDistance.current

      const dirX = Math.cos(pitch) * Math.sin(yaw)
      const dirY = Math.sin(pitch)
      const dirZ = Math.cos(pitch) * Math.cos(yaw)

      const goalCamPos = new THREE.Vector3(
        desiredTarget.current.x + dist * dirX,
        desiredTarget.current.y + dist * dirY,
        desiredTarget.current.z + dist * dirZ
      )

      desiredCamPos.current.lerpVectors(transitionStartPos.current, goalCamPos, alpha)
      smoothedTarget.current.lerpVectors(transitionStartTarget.current, desiredTarget.current, alpha)

      camera.position.copy(desiredCamPos.current)
      camera.lookAt(smoothedTarget.current)

      if (t >= 1.0) {
        rigMode.current = 'GAMEPLAY'
        currentYaw.current = targetYaw.current
        currentPitch.current = targetPitch.current
        currentDistance.current = targetDistance.current
        effectiveDistance.current = targetDistance.current
      }
      return
    }

    // 1E. Queen Lara Cinematic Dialogue Dynamic Two-Character Composition (Phase 3F.1)
    if (currentChapterId === 5 && isLaraConversationActive) {
      if (!lastLaraActive.current) {
        lastLaraActive.current = true
        laraTransitionStart.current = performance.now()
        laraStartPos.current.copy(camera.position)
        laraStartTarget.current.copy(smoothedTarget.current)

        const p = characterState.player?.pos || new THREE.Vector3(0, 0.43, 47.0)
        const l = characterState.creator?.pos || characterState.companion?.pos || new THREE.Vector3(0, 0.43, 49.0)
        const comp = computeLaraCinematicComposition(p, l)
        laraCamPos.current.copy(comp.pos)
        laraCamTarget.current.copy(comp.target)

        useGameState.setState({ laraCameraReady: false })
      }

      const elapsed = performance.now() - laraTransitionStart.current
      const t = Math.min(1.0, elapsed / 1300) // 1.3s smooth cinematic glide

      if (t < 1.0) {
        const ease = 1 - Math.pow(1 - t, 3) // Smooth cubic ease-out
        camera.position.lerpVectors(laraStartPos.current, laraCamPos.current, ease)
        smoothedTarget.current.lerpVectors(laraStartTarget.current, laraCamTarget.current, ease)
        camera.lookAt(smoothedTarget.current)
      } else {
        // Locked authoritative framing throughout all 7 dialogue sentences
        camera.position.copy(laraCamPos.current)
        smoothedTarget.current.copy(laraCamTarget.current)
        camera.lookAt(smoothedTarget.current)

        if (!useGameState.getState().laraCameraReady) {
          useGameState.setState({ laraCameraReady: true })
        }
      }
      return
    }

    // Reset Lara conversation tracking when dialogue completes
    if (lastLaraActive.current && (!isLaraConversationActive || currentChapterId !== 5)) {
      lastLaraActive.current = false
      wasCinematicActive.current = true
    }

    // 2. Handover from Cinematic to Gameplay
    if (wasCinematicActive.current) {
      wasCinematicActive.current = false
      const playerPos = characterState.player?.pos || new THREE.Vector3()
      const playerYaw = characterState.player?.yaw || 0
      const targetYOffset = currentChapterId === 3 ? 1.15 : 1.05

      smoothedTarget.current.set(playerPos.x, playerPos.y + targetYOffset, playerPos.z)
      targetYaw.current = playerYaw
      currentYaw.current = playerYaw
      targetPitch.current = 0.32
      currentPitch.current = 0.32
      targetDistance.current = 5.2
      currentDistance.current = 5.2
      effectiveDistance.current = 5.2
    }

    // 3. Customization Studio Turntable Rotation
    if (isCustomizing && customizationTurntable) {
      targetYaw.current += 0.35 * dt
    }

    // 4. Smooth Spherical Coordinate Interpolation (Damping)
    currentYaw.current = THREE.MathUtils.lerp(currentYaw.current, targetYaw.current, Math.min(1.0, 16.0 * dt))
    currentPitch.current = THREE.MathUtils.lerp(currentPitch.current, targetPitch.current, Math.min(1.0, 16.0 * dt))
    currentDistance.current = THREE.MathUtils.lerp(currentDistance.current, targetDistance.current, Math.min(1.0, 14.0 * dt))

    // 5. Target Position: Always Follow Player Avatar Center of Mass
    const pPos = characterState.player?.pos || new THREE.Vector3()
    const targetYOffset = isCustomizing && customizationCameraView === 'faceCloseUp' ? 1.62 : (currentChapterId === 3 ? 1.15 : 1.05)
    desiredTarget.current.set(pPos.x, pPos.y + targetYOffset, pPos.z)

    // Smooth target follow (lerp factor 18.0 * dt for crisp, responsive avatar tracking)
    smoothedTarget.current.lerp(desiredTarget.current, Math.min(1.0, 18.0 * dt))

    // 6. Camera Orbit Direction Unit Vector (360° unconstrained yaw)
    const yaw = currentYaw.current
    const pitch = currentPitch.current

    const dirX = Math.cos(pitch) * Math.sin(yaw)
    const dirY = Math.sin(pitch)
    const dirZ = Math.cos(pitch) * Math.cos(yaw)
    camRayDir.current.set(dirX, dirY, dirZ).normalize()

    // 7. Resolve Camera Obstacle Collision
    const requestedDist = currentDistance.current
    let targetAllowedDist = requestedDist

    if (!isCustomizing) {
      let colResult
      if (currentChapterId === 6) {
        // Chapter 6: Kingdom of Harur Palace Collision
        const pCam = smoothedTarget.current.clone().add(camRayDir.current.clone().multiplyScalar(requestedDist))
        const safe = resolveHarurCameraCollision(pCam, smoothedTarget.current)
        const allowedD = safe.distanceTo(smoothedTarget.current)
        colResult = {
          isColliding: allowedD < requestedDist - 0.05,
          allowedDistance: Math.max(2.0, allowedD),
          obstacleName: 'Palace Geometry'
        }
      } else if (currentChapterId === 5) {
        // Chapter 5: Waterfall & Cottage Camera Collision
        colResult = resolveWaterfallRaycastCamera(smoothedTarget.current, camRayDir.current, requestedDist, 0.45)
      } else if (currentChapterId === 4) {
        const coastalCol = resolveCoastalCameraCollision(smoothedTarget.current, camRayDir.current, requestedDist, 0.45, characterState.boat?.pos)
        colResult = {
          isColliding: coastalCol.colliding || coastalCol.isColliding || (coastalCol.allowedDist < requestedDist - 0.05),
          allowedDistance: coastalCol.allowedDist,
          obstacleName: coastalCol.hitObstacle
        }
      } else if (currentChapterId === 3) {
        colResult = resolveForestCameraCollision(smoothedTarget.current, camRayDir.current, requestedDist, 0.45)
      } else if (currentChapterId === 2) {
        colResult = resolveCityCameraCollision(smoothedTarget.current, camRayDir.current, requestedDist, 0.45)
      } else {
        colResult = resolveCameraCollision(smoothedTarget.current, camRayDir.current, requestedDist, 0.45)
      }

      targetAllowedDist = colResult.allowedDistance

      // Expose telemetry for camera diagnostics overlay
      characterState.cameraCollision = {
        isColliding: colResult.isColliding,
        obstacleName: colResult.obstacleName,
        requestedDistance: targetDistance.current,
        allowedDistance: colResult.allowedDistance,
        effectiveDistance: effectiveDistance.current
      }
    } else {
      characterState.cameraCollision = {
        isColliding: false,
        obstacleName: 'None (Customization Studio)',
        requestedDistance: requestedDist,
        allowedDistance: requestedDist,
        effectiveDistance: requestedDist
      }
    }

    // Zero-latency safety pull-in when hitting obstacles; smooth recovery when obstacle cleared
    if (targetAllowedDist < effectiveDistance.current) {
      effectiveDistance.current = targetAllowedDist
    } else {
      effectiveDistance.current = THREE.MathUtils.lerp(
        effectiveDistance.current,
        targetAllowedDist,
        Math.min(1.0, 8.0 * dt)
      )
    }

    const dist = effectiveDistance.current

    // 8. Compute Cartesian Camera Position
    const offsetX = dist * dirX
    const offsetY = dist * dirY
    const offsetZ = dist * dirZ

    desiredCamPos.current.set(
      smoothedTarget.current.x + offsetX,
      smoothedTarget.current.y + offsetY,
      smoothedTarget.current.z + offsetZ
    )

    // 9. Ground & Stage Floor Safety Clamp (keeps camera above floor/terrain)
    let minHeight = smoothedTarget.current.y - 0.45
    if (currentChapterId === 4) {
      const isUnder = desiredCamPos.current.z >= 130.0 || smoothedTarget.current.y < -0.5
      const terrainY = isUnder
        ? getSeabedHeight(desiredCamPos.current.x, desiredCamPos.current.z)
        : getCoastalGroundHeight(desiredCamPos.current.x, desiredCamPos.current.z)
      minHeight = terrainY + 0.35
    } else if (currentChapterId === 6) {
      minHeight = getHarurGroundHeight(desiredCamPos.current.x, desiredCamPos.current.z) + 0.45
    } else if (currentChapterId === 5) {
      minHeight = getWaterfallGroundHeight(desiredCamPos.current.x, desiredCamPos.current.z) + 0.35
    } else if (currentChapterId === 3) {
      minHeight = Math.max(smoothedTarget.current.y - 0.45, 0.45)
    } else if (currentChapterId === 2) {
      minHeight = Math.max(smoothedTarget.current.y - 0.45, 0.42)
    } else {
      minHeight = Math.max(smoothedTarget.current.y - 0.45, 0.45)
    }
    if (desiredCamPos.current.y < minHeight) {
      desiredCamPos.current.y = minHeight
    }

    // 10. Architectural Boundary Safeguard: STRICTLY GATED TO CURRENT CHAPTER
    // (Chapters 2, 3, 4, 5 must NEVER be clamped to Chapter 1's 25m auditorium wall!)
    if (currentChapterId === 1) {
      desiredCamPos.current.z = THREE.MathUtils.clamp(desiredCamPos.current.z, -5.5, 25.0)
      desiredCamPos.current.x = THREE.MathUtils.clamp(desiredCamPos.current.x, -12.0, 12.0)
    } else if (currentChapterId === 2) {
      desiredCamPos.current.z = THREE.MathUtils.clamp(desiredCamPos.current.z, -2.0, 102.0)
      desiredCamPos.current.x = THREE.MathUtils.clamp(desiredCamPos.current.x, -11.5, 11.5)
    } else if (currentChapterId === 3) {
      desiredCamPos.current.z = THREE.MathUtils.clamp(desiredCamPos.current.z, -6.0, 115.0)
      desiredCamPos.current.x = THREE.MathUtils.clamp(desiredCamPos.current.x, -16.0, 16.0)
    } else if (currentChapterId === 4) {
      desiredCamPos.current.z = THREE.MathUtils.clamp(desiredCamPos.current.z, -4.0, 245.0)
      desiredCamPos.current.x = THREE.MathUtils.clamp(desiredCamPos.current.x, -19.0, 19.0)
    } else if (currentChapterId === 5) {
      desiredCamPos.current.z = THREE.MathUtils.clamp(desiredCamPos.current.z, -6.0, 95.0)
      desiredCamPos.current.x = THREE.MathUtils.clamp(desiredCamPos.current.x, -16.0, 16.0)
    } else if (currentChapterId === 6) {
      desiredCamPos.current.z = THREE.MathUtils.clamp(desiredCamPos.current.z, -6.0, 74.0)
      desiredCamPos.current.x = THREE.MathUtils.clamp(desiredCamPos.current.x, -11.5, 11.5)
    }

    // 11. Single Authoritative Application to WebGL Camera
    camera.position.copy(desiredCamPos.current)
    camera.lookAt(smoothedTarget.current)
  })

  return null
}
