/**
 * Animated Directional Floor Navigation Arrows (Phase 3A.7 & Phase 3C.1 Overhaul)
 * 
 * Features:
 * 1. Computes obstacle-aware path from Player to current mission destination using NavigationGraph.
 * 2. Samples 8 to 12 meters of upcoming walkable route with 0.8–1.2m spacing (via sampleDynamicNavigationRoute).
 * 3. Shows at least 8 meters of upcoming path whenever remaining path >= 8m.
 * 4. Caps arrow count cleanly at destination if remaining distance < 8m (never overshoots).
 * 5. Measures distance along the actual navigable path, not straight-line distance.
 * 6. Renders elegant Art Deco golden chevron arrowheads oriented along the exact path tangent.
 * 7. Adapts elevation smoothly to floor, stairs, stage, curbs, bridges, and undulating terrain.
 * 8. Animated forward-flowing illumination wave guiding the Player toward the objective.
 * 9. Automatically hidden during cutscenes, conversations, customization, or when navigation is toggled off.
 */

import React, { useRef, useMemo, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { auditoriumNavigationGraph } from '../../utils/navigationGraph'
import { cityNavigationGraph } from '../../utils/cityNavigationGraph'
import { forestNavigationGraph } from '../../utils/forestNavigationGraph'
import { coastalNavigationGraph } from '../../utils/coastalNavigationGraph'
import { waterfallNavigationGraph } from '../../utils/waterfallNavigationGraph'
import { harurNavigationGraph } from '../../utils/harurNavigationGraph'
import { sampleDynamicNavigationRoute } from '../../utils/navigationPreview'
import { getForestGroundHeight } from '../../utils/forestCollision'
import { getCityGroundHeight } from '../../utils/cityCollision'
import { getCoastalGroundHeight, getSeabedHeight } from '../../utils/oceanCollision'
import { getWaterfallGroundHeight } from '../../utils/waterfallCollision'
import { getHarurGroundHeight } from '../../utils/harurCollision'

// Art Deco Golden Chevron Arrowhead 2D Shape
function createChevronShape() {
  const shape = new THREE.Shape()
  // Forward arrow tip pointing towards -Z in local coords
  shape.moveTo(0, -0.38)
  shape.lineTo(0.24, 0.15)
  shape.lineTo(0.11, 0.15)
  shape.lineTo(0, -0.05)
  shape.lineTo(-0.11, 0.15)
  shape.lineTo(-0.24, 0.15)
  shape.closePath()
  return shape
}

export default function FloorNavigationArrows() {
  const { isNavigationEnabled, getNavigationTarget, isBackstageDoorUnlocked, currentChapterId } = useGameState()
  const [arrowData, setArrowData] = useState([])
  const lastCalcTime = useRef(0)
  const groupRef = useRef()

  const chevronShape = useMemo(() => createChevronShape(), [])
  const geom = useMemo(() => new THREE.ShapeGeometry(chevronShape), [chevronShape])

  // Custom golden emissive material with soft edge glow and z-fighting prevention
  const arrowMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#fbbf24',
      emissiveIntensity: 2.4,
      roughness: 0.18,
      metalness: 0.92,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  }, [])

  // Outer glow ring material
  const glowMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  }, [])

  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime()
    const camera = state.camera

    // 1. Check if navigation is active and target exists
    const navTarget = getNavigationTarget()
    const isCh5Transform = currentChapterId === 5 && (useGameState.getState().hasCollectedWand && !useGameState.getState().hasCompletedTransformation)
    const isCh6Cinematic = currentChapterId === 6 && (useGameState.getState().isHarurCinematicActive || useGameState.getState().isBirthdayRevealActive || useGameState.getState().harurMissionStep === 'CINEMATIC_BIRTHDAY_REVEAL' || useGameState.getState().harurMissionStep === 'ADVENTURE_COMPLETE' || useGameState.getState().isEndingScreenVisible)
    if (!navTarget || !isNavigationEnabled || isCh5Transform || isCh6Cinematic || useGameState.getState().isTransformationActive) {
      if (arrowData.length > 0) setArrowData([])
      if (characterState.navigation) characterState.navigation.isOffScreen = false
      return
    }

    // 2. Throttled path recalculation (every 100ms for responsive tracking)
    if (time - lastCalcTime.current > 0.10) {
      lastCalcTime.current = time
      const playerPos = characterState.player?.pos

      if (playerPos) {
        let sampled = []
        if (currentChapterId === 6) {
          // Chapter 6: The Kingdom of Harur Navigation (Phase 3F)
          const path = harurNavigationGraph.findShortestPath(playerPos, navTarget.pos)
          sampled = sampleDynamicNavigationRoute(path, {
            previewDistance: 10.0,
            spacing: 0.95,
            startOffset: 0.8,
            groundHeightFn: getHarurGroundHeight
          })
        } else if (currentChapterId === 5) {
          // Chapter 5: The Enchanted Waterfall Navigation (Phase 3E)
          const path = waterfallNavigationGraph.findShortestPath(playerPos, navTarget.pos)
          sampled = sampleDynamicNavigationRoute(path, {
            previewDistance: 10.0,
            spacing: 0.95,
            startOffset: 0.8,
            groundHeightFn: getWaterfallGroundHeight
          })
        } else if (currentChapterId === 4) {
          // Chapter 4: Coastal, Ocean Voyage & 3D Underwater Navigation (Phase 3D.2)
          const movementMode = useGameState.getState().movementMode
          if (movementMode === 'BOAT_DECK' || useGameState.getState().isBoatVoyageActive) {
            // Clean deck during boat cruise
            sampled = []
          } else {
            const isUnderwater = playerPos.z >= 130.0 || movementMode === 'UNDERWATER_WALK' || movementMode === 'SWIMMING'
            const isSwimmingInOpenWater = movementMode === 'SWIMMING' && (playerPos.y > (getSeabedHeight(playerPos.x, playerPos.z) + 0.65))
            const path = coastalNavigationGraph.findShortestPath(playerPos, navTarget.pos)
            sampled = sampleDynamicNavigationRoute(path, {
              previewDistance: 10.0,
              spacing: 0.95,
              startOffset: 0.8,
              groundHeightFn: isSwimmingInOpenWater ? null : (isUnderwater ? getSeabedHeight : getCoastalGroundHeight),
              is3D: isSwimmingInOpenWater
            })
          }
        } else if (currentChapterId === 3) {
          const path = forestNavigationGraph.findShortestPath(playerPos, navTarget.pos)
          sampled = sampleDynamicNavigationRoute(path, {
            previewDistance: 10.0,
            spacing: 0.95,
            startOffset: 0.8,
            groundHeightFn: getForestGroundHeight
          })
        } else if (currentChapterId === 2) {
          const path = cityNavigationGraph.findShortestPath(playerPos, navTarget.pos)
          sampled = sampleDynamicNavigationRoute(path, {
            previewDistance: 10.0,
            spacing: 0.95,
            startOffset: 0.8,
            groundHeightFn: getCityGroundHeight
          })
        } else {
          const path = auditoriumNavigationGraph.findPath(playerPos, navTarget.pos, {
            isBackstageDoorUnlocked
          })
          sampled = sampleDynamicNavigationRoute(path, {
            previewDistance: 10.0,
            spacing: 0.95,
            startOffset: 0.8,
            groundHeightFn: null
          })
        }
        setArrowData(sampled)
      }
    }

    // 3. Compute Off-Screen Indicator Telemetry for DOM HUD (Phase 3A.7 Section 3)
    if (navTarget && isNavigationEnabled && camera && typeof window !== 'undefined') {
      const projTarget = navTarget.pos.clone().setY(navTarget.pos.y + (navTarget.markerOffset || 2.0))
      const camForward = new THREE.Vector3()
      camera.getWorldDirection(camForward)

      const toTarget = new THREE.Vector3().subVectors(projTarget, camera.position)
      const dotForward = toTarget.dot(camForward)
      const isBehind = dotForward <= 0

      // Project onto NDC (-1 to 1)
      const ndc = projTarget.clone().project(camera)

      let ndcX = ndc.x
      let ndcY = ndc.y
      if (isBehind) {
        ndcX = -ndcX
        ndcY = -ndcY
        if (Math.abs(ndcX) < 0.001 && Math.abs(ndcY) < 0.001) {
          ndcY = -1
        }
      }

      // Check if target is inside screen bounds (with 25% margin padding)
      const isOnScreen = !isBehind && ndcX >= -0.75 && ndcX <= 0.75 && ndcY >= -0.75 && ndcY <= 0.75

      if (!isOnScreen) {
        const mag = Math.hypot(ndcX, ndcY)
        const dirX = mag > 0.001 ? ndcX / mag : 0
        const dirY = mag > 0.001 ? ndcY / mag : -1

        // Angle in degrees from top (0 deg = up, 90 deg = right, 180 deg = down, 270 deg = left)
        const angleRad = Math.atan2(dirX, dirY)
        const angleDeg = (angleRad * 180) / Math.PI

        // Pixel coordinates clamped near screen edge with padding
        const padX = 75
        const padY = 75
        const halfW = (window.innerWidth - padX * 2) * 0.5
        const halfH = (window.innerHeight - padY * 2) * 0.5

        const scale = Math.min(
          dirX !== 0 ? Math.abs(halfW / dirX) : Infinity,
          dirY !== 0 ? Math.abs(halfH / dirY) : Infinity
        )

        const screenX = window.innerWidth * 0.5 + dirX * scale
        const screenY = window.innerHeight * 0.5 - dirY * scale

        const pPos = characterState.player?.pos
        const distM = pPos ? Math.round(pPos.distanceTo(navTarget.pos)) : 0

        characterState.navigation = {
          isOffScreen: true,
          screenX,
          screenY,
          angleDeg,
          distanceM: distM,
          targetName: navTarget.name
        }
      } else {
        if (characterState.navigation) characterState.navigation.isOffScreen = false
      }
    } else {
      if (characterState.navigation) characterState.navigation.isOffScreen = false
    }

    // 4. Animate the forward-traveling wave / pulse along arrows
    if (groupRef.current) {
      groupRef.current.children.forEach((child, idx) => {
        // Staggered sine pulse flowing forward
        const wave = Math.sin(time * 4.5 - idx * 0.65) * 0.5 + 0.5
        const scale = 0.88 + wave * 0.24
        child.scale.set(scale, scale, scale)

        // Elevation oscillation (+0.035m on ground, or gentle current floating in 3D water)
        if (child.userData.baseY !== undefined) {
          const hover = child.userData.is3D
            ? Math.sin(time * 2.2 + idx * 0.4) * 0.08
            : 0.035 + wave * 0.015
          child.position.y = child.userData.baseY + hover
        }
      })
    }
  })

  const navTarget = getNavigationTarget()
  if (!navTarget || !isNavigationEnabled || arrowData.length === 0) {
    return null
  }

  return (
    <group ref={groupRef}>
      {arrowData.map((arrow, idx) => {
        return (
          <group
            key={`nav_arrow_${idx}`}
            position={[arrow.pos.x, arrow.pos.y + (arrow.is3D ? 0 : 0.035), arrow.pos.z]}
            rotation={arrow.is3D ? [-Math.PI / 2 + (arrow.pitch || 0), 0, arrow.yaw] : [-Math.PI / 2, 0, arrow.yaw]}
            userData={{ baseY: arrow.pos.y, is3D: arrow.is3D }}
          >
            {/* Inner Gilded Chevron Mesh */}
            <mesh geometry={geom} material={arrowMaterial} />

            {/* Subtle Pulsing Ground Light Ring */}
            <mesh position={[0, 0, -0.005]} scale={[1.25, 1.25, 1]}>
              <ringGeometry args={[0.22, 0.32, 24]} />
              <primitive object={glowMaterial} attach="material" />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
