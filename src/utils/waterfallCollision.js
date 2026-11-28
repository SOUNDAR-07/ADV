/**
 * Waterfall & Cottage Collision, Ground Elevation & Camera Resolution (Phase 3E.3)
 * 
 * Provides:
 * 1. getWaterfallGroundHeight: continuous terrain elevation solver across:
 *    - Riverbank arrival (Z=0..8m, Y~0.05m)
 *    - Riverside trail (Z=8..31.5m, Y~0.06..0.18m)
 *    - Front porch steps (Z=31.5..32.5m, Y~0.18..0.25m)
 *    - Wooden cottage elevated floor (Z=32.5..42.5m, Y=0.25m flat)
 *    - Rear porch steps (Z=42.5..43.5m, Y~0.25..0.30m)
 *    - Mountain cliffside trail (Z=43.5..68m, Y~0.30..0.95m)
 *    - Secret waterfall cavern (Z=68..88m, Y~0.95..1.02m)
 * 2. queryWaterfallCollision: accurate AABB & cylinder collision resolution with tangential sliding
 *    and wide 2.4m zero-snag front and rear cottage doorways.
 * 3. resolveWaterfallCameraCollision: ray-cast collision solver preventing camera clipping
 *    through cottage walls, roof, canyon cliffs, and waterfall rock faces.
 */

import * as THREE from 'three'

// Cylinder obstacles (trees, boulders, interior table)
export const WATERFALL_CYLINDER_OBSTACLES = [
  // Riverside trail boulders & trees
  { id: 'rock_left_1', x: -3.8, z: 15.0, r: 1.1 },
  { id: 'rock_right_1', x: 3.9, z: 22.0, r: 1.2 },
  { id: 'pine_left_1', x: -4.5, z: 27.0, r: 0.9 },
  // Cottage interior heavy dining table
  { id: 'cottage_table', x: 0.0, z: 37.5, r: 1.05 },
  // Cliffside trail boulders
  { id: 'cliff_rock_left', x: -3.6, z: 50.0, r: 1.15 },
  { id: 'cliff_rock_right', x: 3.8, z: 57.0, r: 1.25 },
  { id: 'waterfall_cascade_left', x: -4.2, z: 66.0, r: 1.3 },
  { id: 'waterfall_cascade_right', x: 4.2, z: 66.0, r: 1.3 }
]

// Box obstacles (cottage walls, bookshelves, fireplace)
// Front and rear walls leave a wide 2.4m unobstructed doorway opening between X = -1.25 and X = 1.25
export const WATERFALL_BOX_OBSTACLES = [
  // Cottage Left Exterior Wall
  { id: 'cottage_wall_left', minX: -4.3, maxX: -3.85, minZ: 32.5, maxZ: 42.5 },
  // Cottage Right Exterior Wall
  { id: 'cottage_wall_right', minX: 3.85, maxX: 4.3, minZ: 32.5, maxZ: 42.5 },
  // Cottage Front Left Wall (Doorway is between -1.25 and 1.25)
  { id: 'cottage_wall_front_l', minX: -4.3, maxX: -1.25, minZ: 32.4, maxZ: 32.8 },
  // Cottage Front Right Wall
  { id: 'cottage_wall_front_r', minX: 1.25, maxX: 4.3, minZ: 32.4, maxZ: 32.8 },
  // Cottage Rear Left Wall (Rear exit is between -1.25 and 1.25)
  { id: 'cottage_wall_rear_l', minX: -4.3, maxX: -1.25, minZ: 42.2, maxZ: 42.6 },
  // Cottage Rear Right Wall
  { id: 'cottage_wall_rear_r', minX: 1.25, maxX: 4.3, minZ: 42.2, maxZ: 42.6 },
  // Interior Bookshelf (Left Wall)
  { id: 'cottage_bookshelf', minX: -3.9, maxX: -3.1, minZ: 35.0, maxZ: 39.5 },
  // Interior Hearth / Fireplace (Right Wall)
  { id: 'cottage_fireplace', minX: 3.1, maxX: 3.9, minZ: 35.5, maxZ: 38.5 }
]

/**
 * Calculates continuous ground elevation across Chapter 5
 */
export function getWaterfallGroundHeight(x, z) {
  // 1. Riverbank arrival & lower trail (Z <= 31.5)
  if (z <= 31.5) {
    if (z <= 8.0) {
      // Arrival shore
      return 0.05 + Math.sin(x * 0.25) * 0.015
    }
    // Riverside path climbing gently toward cottage
    const t = (z - 8.0) / (31.5 - 8.0)
    return 0.05 + t * 0.13 + Math.sin(x * 0.2) * 0.02
  }

  // 2. Front porch steps (Z between 31.5 and 32.5)
  if (z < 32.5) {
    const t = (z - 31.5) / 1.0
    return THREE.MathUtils.lerp(0.18, 0.25, t)
  }

  // 3. Cottage interior floor (Z between 32.5 and 42.5)
  if (z <= 42.5) {
    if (Math.abs(x) <= 4.1) {
      return 0.25 // Smooth flat polished wooden plank floor
    }
    // Outside cottage walls
    return 0.18
  }

  // 4. Rear steps transition (Z between 42.5 and 43.5)
  if (z < 43.5) {
    const t = (z - 42.5) / 1.0
    return THREE.MathUtils.lerp(0.25, 0.30, t)
  }

  // 5. Mountain trail up to waterfall (Z between 43.5 and 68.0)
  if (z <= 68.0) {
    const t = (z - 43.5) / (68.0 - 43.5)
    const baseSlope = 0.30 + t * 0.65 // from 0.30m to 0.95m
    const undulation = Math.sin(z * 0.3) * 0.02 + Math.cos(x * 0.4) * 0.015
    return baseSlope + undulation
  }

  // 6. Secret Waterfall Cavern (Z between 68.0 and 88.0)
  if (z <= 88.0) {
    const cavernProgress = (z - 68.0) / 20.0
    return 0.95 + cavernProgress * 0.07 + Math.sin(z * 0.2) * 0.02
  }

  return 1.02
}

/**
 * Checks and resolves collision for characters in Chapter 5
 * Allows natural, unhindered passage through wide 2.4m cottage doorways
 */
export function queryWaterfallCollision(targetX, targetZ, radius = 0.35, currentX = targetX, currentZ = targetZ) {
  let resX = targetX
  let resZ = targetZ

  // 1. Overall environment perimeter bounds
  if (resZ < 0.5) resZ = 0.5
  if (resZ > 86.0) resZ = 86.0

  // Lateral boundaries depending on zone
  if (resZ <= 32.0) {
    // Riverside trail lateral bounds
    resX = Math.max(-5.5, Math.min(5.5, resX))
  } else if (resZ > 32.0 && resZ < 43.0) {
    // Cottage zone
    // Generous doorway passage corridor (|X| <= 1.20m)
    const inFrontDoorwayCorridor = Math.abs(resX) <= 1.20 && resZ <= 33.2
    const inRearDoorwayCorridor = Math.abs(resX) <= 1.20 && resZ >= 41.8
    const inDoorwayCorridor = inFrontDoorwayCorridor || inRearDoorwayCorridor

    const isInsideCottageX = Math.abs(currentX) < 3.85
    const isInsideCottageZ = currentZ >= 32.7 && currentZ <= 42.3
    const isInsideCottage = isInsideCottageX && isInsideCottageZ

    if (isInsideCottage) {
      // Constrain inside cottage interior side walls
      resX = Math.max(-3.85 + radius, Math.min(3.85 - radius, resX))
      // Solid front and rear walls only clamp when player is NOT in doorway opening
      if (!inFrontDoorwayCorridor && resZ < 32.7 + radius) resZ = 32.7 + radius
      if (!inRearDoorwayCorridor && resZ > 42.3 - radius) resZ = 42.3 - radius
    } else {
      // Outside cottage:
      if (!inDoorwayCorridor) {
        // Only clamp exterior bounds if not entering through doorway corridor
        if (Math.abs(resX) <= 4.25 + radius && resZ >= 32.2 - radius && resZ <= 42.8 + radius) {
          const dx = resX - 0
          const dz = resZ - 37.5
          if (Math.abs(dx) / 4.25 > Math.abs(dz) / 5.3) {
            resX = Math.sign(dx) * (4.25 + radius)
          } else {
            resZ = dz > 0 ? (42.85 + radius) : (32.15 - radius)
          }
        }
      }
    }
  } else if (resZ >= 43.0 && resZ < 68.0) {
    // Mountain cliffside trail
    resX = Math.max(-4.8, Math.min(4.8, resX))
  } else if (resZ >= 68.0) {
    // Secret Waterfall Cavern
    resX = Math.max(-4.2, Math.min(4.2, resX))
  }

  // 2. Box Obstacles (interior furniture & wall segments)
  for (const box of WATERFALL_BOX_OBSTACLES) {
    // Doorway opening pass-through: do not collide with front or rear wall boxes if within doorway corridor
    const inDoorCorridor = Math.abs(resX) <= 1.20 && (Math.abs(box.minZ - 32.4) < 0.6 || Math.abs(box.minZ - 42.2) < 0.6)
    if (inDoorCorridor && (box.id.includes('wall_front') || box.id.includes('wall_rear'))) {
      continue
    }

    const minX = box.minX - radius
    const maxX = box.maxX + radius
    const minZ = box.minZ - radius
    const maxZ = box.maxZ + radius

    if (resX >= minX && resX <= maxX && resZ >= minZ && resZ <= maxZ) {
      const dLeft = resX - minX
      const dRight = maxX - resX
      const dFront = resZ - minZ
      const dBack = maxZ - resZ

      const minD = Math.min(dLeft, dRight, dFront, dBack)
      if (minD === dLeft) resX = minX
      else if (minD === dRight) resX = maxX
      else if (minD === dFront) resZ = minZ
      else resZ = maxZ
    }
  }

  // 3. Cylinder Obstacles (trees, boulders, interior dining table)
  for (const cyl of WATERFALL_CYLINDER_OBSTACLES) {
    const minDist = cyl.r + radius
    const dx = resX - cyl.x
    const dz = resZ - cyl.z
    const distSq = dx * dx + dz * dz

    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq)
      if (dist < 0.001) {
        const cdx = currentX - cyl.x
        const cdz = currentZ - cyl.z
        const cdist = Math.hypot(cdx, cdz)
        if (cdist > 0.001) {
          resX = cyl.x + (cdx / cdist) * minDist
          resZ = cyl.z + (cdz / cdist) * minDist
        } else {
          resZ = cyl.z - minDist
        }
      } else {
        const push = minDist - dist
        resX += (dx / dist) * push
        resZ += (dz / dist) * push
      }
    }
  }

  return { x: resX, z: resZ, y: getWaterfallGroundHeight(resX, resZ) }
}

/**
 * Camera Ray-Cast Collision & Occlusion Solver for Chapter 5
 */
export function resolveWaterfallRaycastCamera(targetPos, rayDir, requestedDist, nearPlaneMargin = 0.45) {
  let allowedDist = requestedDist
  let isColliding = false
  let obstacleName = 'None'

  const stepSize = 0.18
  const maxSteps = Math.ceil(requestedDist / stepSize)
  const probe = new THREE.Vector3()

  const playerInsideCottage = Math.abs(targetPos.x) < 3.8 && targetPos.z > 32.5 && targetPos.z < 42.5

  for (let i = 1; i <= maxSteps; i++) {
    const d = Math.min(i * stepSize, requestedDist)
    probe.set(
      targetPos.x + rayDir.x * d,
      targetPos.y + rayDir.y * d,
      targetPos.z + rayDir.z * d
    )

    // A. Canyon side cliff walls
    if (probe.x <= -10.0 || probe.x >= 10.0) {
      allowedDist = Math.max(1.8, d - nearPlaneMargin)
      isColliding = true
      obstacleName = probe.x <= -10.0 ? 'West Canyon Cliff' : 'East Canyon Cliff'
      break
    }

    // B. Waterfall main cliff face & cavern
    if (probe.z >= 68.2) {
      // Outside the cave cutout (|x| > 1.8), it is solid cliff rock
      if (Math.abs(probe.x) > 1.7) {
        allowedDist = Math.max(1.8, d - nearPlaneMargin)
        isColliding = true
        obstacleName = 'Waterfall Cliff Rock Face'
        break
      }
      // Cavern rear wall
      if (probe.z >= 86.5) {
        allowedDist = Math.max(1.8, d - nearPlaneMargin)
        isColliding = true
        obstacleName = 'Cavern Rear Wall'
        break
      }
      // Cavern ceiling
      if (probe.y >= 5.0 && probe.z >= 70.0) {
        allowedDist = Math.max(1.8, d - nearPlaneMargin)
        isColliding = true
        obstacleName = 'Cavern Stone Ceiling'
        break
      }
    }

    // C. Cottage envelope
    if (playerInsideCottage) {
      // When player is inside, camera must stay inside cottage interior
      if (
        Math.abs(probe.x) >= 3.75 ||
        probe.z <= 32.7 ||
        probe.z >= 42.3 ||
        probe.y >= 3.5
      ) {
        allowedDist = Math.max(1.8, d - nearPlaneMargin)
        isColliding = true
        obstacleName = 'Cottage Interior Wall'
        break
      }
    } else {
      // When player is outside, camera must not penetrate cottage exterior
      if (
        Math.abs(probe.x) <= 4.25 &&
        probe.z >= 32.3 &&
        probe.z <= 42.7 &&
        probe.y <= 5.5
      ) {
        allowedDist = Math.max(1.8, d - nearPlaneMargin)
        isColliding = true
        obstacleName = 'Cottage Exterior Wall'
        break
      }
    }
  }

  return {
    isColliding,
    allowedDistance: allowedDist,
    obstacleName,
    colliding: isColliding,
    allowedDist,
    hitObstacle: obstacleName
  }
}

/**
 * Camera Position Collision Clamping for Chapter 5 (Direct Vector3 Resolver)
 */
export function resolveWaterfallCameraCollision(camPos, playerPos, margin = 0.35) {
  const resolved = camPos.clone()
  const groundH = getWaterfallGroundHeight(resolved.x, resolved.z)

  if (resolved.y < groundH + 0.45) {
    resolved.y = groundH + 0.45
  }

  const pPos = playerPos || camPos
  const playerInsideCottage = Math.abs(pPos.x) < 3.8 && pPos.z > 32.5 && pPos.z < 42.5
  if (playerInsideCottage) {
    resolved.x = Math.max(-3.6 + margin, Math.min(3.6 - margin, resolved.x))
    resolved.z = Math.max(32.8 + margin, Math.min(42.2 - margin, resolved.z))
    resolved.y = Math.min(3.6 - margin, Math.max(0.65, resolved.y))
  }

  return resolved
}

/**
 * Calculates a fixed, collision-safe target position exactly ~2.0m in front of the Player
 * within the walkable cottage interior bounds (Phase 3E.4.3).
 * 
 * - Cottage floor bounds: X in [-1.8, 1.8], Z in [34.0, 41.2], Y = 0.25m flat
 * - Table clearance: Table center at X=0, Z=37.5, radius=1.05m -> safe radius >= 1.45m
 * - Clamps target inside walkable room and shifts safely away from table
 */
export function calculateSafeSquirrelTarget(playerPos, playerYaw = 0) {
  const pPos = playerPos || new THREE.Vector3(0, 0.25, 34.5)
  const forwardX = Math.sin(playerYaw)
  const forwardZ = Math.cos(playerYaw)

  let targetX = pPos.x + forwardX * 2.0
  let targetZ = pPos.z + forwardZ * 2.0

  // 1. Clamp to safe walkable cottage floor corridor
  targetX = THREE.MathUtils.clamp(targetX, -1.8, 1.8)
  targetZ = THREE.MathUtils.clamp(targetZ, 34.0, 41.2)

  // 2. Table obstacle clearance (Table center at 0.0, 37.5, radius 1.05m)
  const distToTable = Math.hypot(targetX - 0.0, targetZ - 37.5)
  if (distToTable < 1.45) {
    const dx = targetX - 0.0

    if (Math.abs(dx) > 0.4) {
      targetX = THREE.MathUtils.clamp(Math.sign(dx) * 1.5, -1.8, 1.8)
    } else if (pPos.z < 36.2) {
      targetZ = 35.95
      targetX = THREE.MathUtils.clamp(targetX, -1.8, 1.8)
    } else if (pPos.z > 38.8) {
      targetZ = 39.05
      targetX = THREE.MathUtils.clamp(targetX, -1.8, 1.8)
    } else {
      targetX = pPos.x >= 0 ? 1.5 : -1.5
      targetZ = THREE.MathUtils.clamp(targetZ, 35.0, 40.0)
    }
  }

  const finalDistTable = Math.hypot(targetX - 0.0, targetZ - 37.5)
  if (finalDistTable < 1.45) {
    const angle = Math.atan2(targetZ - 37.5, targetX - 0.0)
    targetX = THREE.MathUtils.clamp(Math.cos(angle) * 1.5, -1.8, 1.8)
    targetZ = THREE.MathUtils.clamp(37.5 + Math.sin(angle) * 1.5, 34.0, 41.2)
  }

  const targetY = getWaterfallGroundHeight(targetX, targetZ)
  return new THREE.Vector3(targetX, targetY, targetZ)
}

/**
 * Calculates a dynamic, collision-aware cinematic two-character composition for Queen Lara dialogue.
 * Phase 3F.1: Strictly outdoor positioning facing towards mountain/waterfall backdrop.
 */
export function computeLaraCinematicComposition(playerPos, laraPos) {
  const p = playerPos ? playerPos.clone() : new THREE.Vector3(0, 0.43, 47.0)
  const l = laraPos ? laraPos.clone() : new THREE.Vector3(0, 0.43, 49.0)

  // Midpoint between both characters
  const midX = (p.x + l.x) * 0.5
  const midZ = (p.z + l.z) * 0.5
  const midY = (p.y + l.y) * 0.5

  // Focus target point: eye/chest level midpoint between both characters
  const target = new THREE.Vector3(midX, midY + 1.20, midZ)

  // Vector from Player to Queen Lara
  const dx = l.x - p.x
  const dz = l.z - p.z
  const sep = Math.hypot(dx, dz) || 2.0

  // Perpendicular 3/4 side-angle basis vectors
  const px1 = -dz / sep
  const pz1 = dx / sep
  const px2 = dz / sep
  const pz2 = -dx / sep

  // Comfortable camera distance (4.8m) providing head-to-feet framing for both avatars
  const dist = 4.8

  // Candidate camera positions around the outdoor clearing
  // Waterfall/mountain is in +Z direction, so candidates with camZ < midZ feature the waterfall as the background
  const candidateOffsets = [
    // 1. Preferred three-quarter side angle facing towards waterfall (+Z background)
    { ox: px1 * 3.6 - 1.2, oz: pz1 * 1.5 - 3.8 },
    // 2. Opposite three-quarter side angle facing towards waterfall (+Z background)
    { ox: px2 * 3.6 + 1.2, oz: pz2 * 1.5 - 3.8 },
    // 3. True perpendicular side-angle from right
    { ox: px1 * dist, oz: pz1 * dist },
    // 4. True perpendicular side-angle from left
    { ox: px2 * dist, oz: pz2 * dist },
    // 5. Slightly elevated frontal 3/4 angle
    { ox: 1.8, oz: -4.5 },
    // 6. Slightly elevated frontal 3/4 angle (opposite side)
    { ox: -1.8, oz: -4.5 }
  ]

  let bestPos = null
  let bestScore = -Infinity

  for (let i = 0; i < candidateOffsets.length; i++) {
    const cand = candidateOffsets[i]
    const camX = THREE.MathUtils.clamp(midX + cand.ox, -4.5, 4.5)
    const camZ = midZ + cand.oz

    // Boundary & Safety Checks:
    // 1. Must be strictly outdoors and away from cottage (cottage rear wall is at Z = 42.5m)
    if (camZ < 44.0) continue

    // 2. Local terrain elevation clearance (never underground, at least 1.15m above ground)
    const localGround = getWaterfallGroundHeight(camX, camZ)
    const camY = Math.max(localGround + 1.25, midY + 1.35)

    // 3. Obstacle avoidance against boulders/trees
    let collides = false
    for (const cyl of WATERFALL_CYLINDER_OBSTACLES) {
      const d = Math.hypot(camX - cyl.x, camZ - cyl.z)
      if (d < cyl.r + 0.60) {
        collides = true
        break
      }
      // Line of sight check to target
      const segDx = target.x - camX
      const segDz = target.z - camZ
      const segLenSq = segDx * segDx + segDz * segDz
      if (segLenSq > 0.001) {
        const u = Math.max(0, Math.min(1, ((cyl.x - camX) * segDx + (cyl.z - camZ) * segDz) / segLenSq))
        const projX = camX + u * segDx
        const projZ = camZ + u * segDz
        if (Math.hypot(cyl.x - projX, cyl.z - projZ) < cyl.r + 0.35) {
          collides = true
          break
        }
      }
    }
    if (collides) continue

    // 4. Obstacle avoidance against cottage walls
    for (const box of WATERFALL_BOX_OBSTACLES) {
      if (camX >= box.minX - 0.4 && camX <= box.maxX + 0.4 && camZ >= box.minZ - 0.4 && camZ <= box.maxZ + 0.4) {
        collides = true
        break
      }
    }
    if (collides) continue

    // Candidate scoring:
    let score = 100 - i * 6
    if (camZ < midZ) score += 35 // Mountains and waterfall cascade in background!
    score += Math.min(15, (camZ - 44.0) * 3) // Safe clearance from rear cottage wall

    if (score > bestScore) {
      bestScore = score
      bestPos = new THREE.Vector3(camX, camY, camZ)
    }
  }

  // Guaranteed collision-free fallback on outdoor mountain clearing looking North towards waterfall
  if (!bestPos) {
    const fallbackZ = Math.max(44.8, midZ - 4.2)
    const fallbackX = THREE.MathUtils.clamp(midX + 1.4, -3.5, 3.5)
    const fallbackGround = getWaterfallGroundHeight(fallbackX, fallbackZ)
    bestPos = new THREE.Vector3(fallbackX, fallbackGround + 1.35, fallbackZ)
  }

  return { pos: bestPos, target }
}

