/**
 * Forest Collision & Ground Elevation Solver (Phase 3C)
 * 
 * Provides:
 * - Dynamic undulating ground height mapping: getForestGroundHeight(x, z)
 * - Safe wooden bridge elevation ramp over stream
 * - Obstacle collision query against tree trunks, mossy boulders, fallen logs,
 *   bridge railings, and deep water banks
 * - Camera collision resolver preventing clipping through tree trunks and rocks
 */

import * as THREE from 'three'

// =============================================================================
// 1. COLLIDERS REGISTRY (Tree Trunks, Rocks, Logs, Railings, Water Boundaries)
// =============================================================================

export const FOREST_CYLINDER_OBSTACLES = [
  // Area A: Arrival Clearing Framing Trees
  { name: 'Arrival Pine Left 1', x: -6.5, z: 2.5, r: 0.85 },
  { name: 'Arrival Pine Left 2', x: -8.0, z: 8.0, r: 0.85 },
  { name: 'Arrival Pine Right 1', x: 6.5, z: 3.0, r: 0.75 },
  { name: 'Arrival Pine Right 2', x: 8.5, z: 9.5, r: 0.85 },
  { name: 'Arrival Boulder', x: 4.8, z: 6.0, r: 1.25 },

  // Area B: Deep Woodland Trail Obstacles
  { name: 'Ancient Oak Left', x: -5.5, z: 18.0, r: 0.95 },
  { name: 'Trail Birch Clump', x: 4.2, z: 22.0, r: 0.70 },
  { name: 'Trail Pine Left', x: -6.0, z: 27.5, r: 0.80 },
  { name: 'Trail Pine Right', x: 5.8, z: 29.0, r: 0.85 },
  { name: 'Mossy Trail Boulder', x: 3.5, z: 15.5, r: 0.95 },

  // Area C: Wolf Territory Ancient Trees & Rock Formations
  { name: 'Wolf Ancient Cedar', x: -9.5, z: 41.0, r: 1.35 },
  { name: 'Wolf Rock Outcrop 1', x: -8.2, z: 45.0, r: 1.15 },
  { name: 'Wolf Rock Outcrop 2', x: -4.5, z: 47.5, r: 0.95 },
  { name: 'Wolf Pine Right 1', x: 6.0, z: 39.0, r: 0.80 },
  { name: 'Wolf Pine Right 2', x: 7.2, z: 46.0, r: 0.85 },

  // Area D: Squirrel Woodland Trees & Boulders
  { name: 'Squirrel Hollow Oak', x: 8.2, z: 58.0, r: 1.05 },
  { name: 'Squirrel Birch 1', x: -4.5, z: 56.0, r: 0.65 },
  { name: 'Squirrel Pine 2', x: -6.0, z: 65.0, r: 0.85 },
  { name: 'Squirrel Boulder', x: 6.8, z: 66.0, r: 0.95 },

  // Area E: Waterfall & Stream Banks
  { name: 'Waterfall Cliff Base 1', x: -11.0, z: 75.0, r: 1.60 },
  { name: 'Waterfall Cliff Base 2', x: -10.5, z: 80.0, r: 1.70 },
  { name: 'Stream Bank Rock Right', x: 7.5, z: 77.0, r: 1.25 },
  { name: 'Bridge Approach Pine Left', x: -3.5, z: 73.0, r: 0.75 },
  { name: 'Bridge Approach Pine Right', x: 5.5, z: 73.5, r: 0.80 },
  { name: 'Post-Bridge Pine Left', x: -3.8, z: 84.0, r: 0.75 },
  { name: 'Post-Bridge Oak Right', x: 6.0, z: 85.5, r: 0.95 },

  // Area F: Departure Clearing Ancient Trees
  { name: 'Departure Giant Pine 1', x: -6.5, z: 98.0, r: 0.95 },
  { name: 'Departure Giant Pine 2', x: 6.5, z: 99.0, r: 0.95 },
  { name: 'Departure Cedar Left', x: -7.0, z: 107.0, r: 1.00 },
  { name: 'Departure Cedar Right', x: 7.0, z: 107.0, r: 1.00 }
]

export const FOREST_BOX_OBSTACLES = [
  // Fallen log in Area B: Deep Woodland moved to East trail verge (spans X = 1.8 to 5.8, Z = 25.0)
  { name: 'Fallen Mossy Log Area B', min: [1.8, 0.0, 24.3], max: [5.8, 0.75, 25.7] },
  // Fallen log in Area D: Squirrel Woodland
  { name: 'Fallen Log Area D', min: [5.0, 0.0, 61.2], max: [9.5, 0.65, 62.6] },
  // Waterfall rocky bluff at X <= -9.5, Z between 72 and 83
  { name: 'Waterfall Rock Wall', min: [-16.0, 0.0, 71.0], max: [-8.8, 8.0, 84.0] },

  // Wooden Bridge Railings (Bridge spans X in [-0.6, 2.6], Z in [74.5, 81.5])
  { name: 'Bridge Railing West', min: [-0.85, 0.2, 74.5], max: [-0.45, 1.4, 81.5] },
  { name: 'Bridge Railing East', min: [2.45, 0.2, 74.5], max: [2.85, 1.4, 81.5] }
]

// =============================================================================
// 2. GROUND HEIGHT MAPPING (Natural Undulation & Bridge Elevation)
// =============================================================================

export function getForestGroundHeight(x, z) {
  // 1. Check if player is on the Wooden Footbridge spanning the stream
  // Bridge runs from Z = 74.0 to Z = 82.0 with usable width X in [-0.5, 2.5]
  if (z >= 74.0 && z <= 82.0 && x >= -0.55 && x <= 2.55) {
    // Smooth arc over the stream: peak height Y = 0.44m at center Z = 78.0m
    const t = (z - 74.0) / 8.0 // 0 to 1
    const bridgeArc = Math.sin(t * Math.PI) * 0.16 + 0.28
    return bridgeArc
  }

  // 2. Stream bed depression (outside bridge): deep river channel
  if (z >= 75.5 && z <= 80.5) {
    const streamCenterDist = Math.abs(z - 78.0)
    if (streamCenterDist < 2.5) {
      // Slopes down into riverbed
      return -0.25 + (streamCenterDist / 2.5) * 0.35
    }
  }

  // 3. Natural organic terrain slope & gentle undulating mounds
  let h = 0.05

  // Gentle elevation rise from Arrival (Z=0) to Departure (Z=105)
  h += (z / 105.0) * 0.22

  // Subtle natural undulating mounds
  const mound1 = Math.sin(x * 0.18 + z * 0.12) * 0.08
  const mound2 = Math.cos(x * 0.11 - z * 0.08) * 0.06
  h += mound1 + mound2

  // Rocky ledge near wolf territory (X < -3.0, Z between 35 and 48)
  if (x < -3.0 && z >= 35.0 && z <= 48.0) {
    const ledgeDist = Math.min(1.0, (-3.0 - x) * 0.25)
    h += ledgeDist * 0.18
  }

  return Math.max(0.0, h)
}

// =============================================================================
// 3. COLLISION RESOLUTION (Player & NPC Kinematic Capsule Against Environment)
// =============================================================================

export function queryForestCollision(targetX, targetZ, radius = 0.35, prevX = targetX, prevZ = targetZ) {
  let resolvedX = targetX
  let resolvedZ = targetZ

  // A. Outer Forest Boundary Perimeter
  const minX = -13.5
  const maxX = 13.5
  const minZ = -1.5
  const maxZ = 110.0

  if (resolvedX < minX + radius) resolvedX = minX + radius
  if (resolvedX > maxX - radius) resolvedX = maxX - radius
  if (resolvedZ < minZ + radius) resolvedZ = minZ + radius
  if (resolvedZ > maxZ - radius) resolvedZ = maxZ - radius

  // B. Stream Deep Water Barrier
  // If player is crossing the river channel (Z in [75.5, 80.5]), they MUST be on the bridge (X in [-0.5, 2.5])
  const inStreamZ = resolvedZ >= 75.8 && resolvedZ <= 80.2
  const onBridgeX = resolvedX >= -0.55 && resolvedX <= 2.55

  if (inStreamZ && !onBridgeX) {
    // Blocked by stream bank! Push back along the approach axis
    if (prevZ < 75.8) {
      resolvedZ = Math.min(resolvedZ, 75.8 - radius)
    } else if (prevZ > 80.2) {
      resolvedZ = Math.max(resolvedZ, 80.2 + radius)
    } else {
      // Revert to previous safe position
      resolvedX = prevX
      resolvedZ = prevZ
    }
  }

  // C. Intelligent Tangential Collision Sliding Resolver (2 solver passes)
  for (let pass = 0; pass < 2; pass++) {
    let curVx = resolvedX - prevX
    let curVz = resolvedZ - prevZ

    // 1. Cylindrical Obstacles (Tree Trunks & Large Boulders)
    for (const obs of FOREST_CYLINDER_OBSTACLES) {
      const dx = resolvedX - obs.x
      const dz = resolvedZ - obs.z
      const dist = Math.hypot(dx, dz)
      const minDist = obs.r + radius

      if (dist < minDist) {
        let nx = 0
        let nz = 0
        if (dist > 0.0001) {
          nx = dx / dist
          nz = dz / dist
        } else {
          const moveLen = Math.hypot(curVx, curVz)
          if (moveLen > 0.0001) {
            nx = -curVx / moveLen
            nz = -curVz / moveLen
          } else {
            nx = 1
            nz = 0
          }
        }

        // Tangential sliding projection: v_slide = v - (v . n) * n
        const vDotN = curVx * nx + curVz * nz
        if (vDotN < 0) {
          curVx = curVx - vDotN * nx
          curVz = curVz - vDotN * nz
          resolvedX = prevX + curVx
          resolvedZ = prevZ + curVz
        }

        // Ensure position is outside collider boundary
        const recheckDx = resolvedX - obs.x
        const recheckDz = resolvedZ - obs.z
        const recheckDist = Math.hypot(recheckDx, recheckDz)
        if (recheckDist < minDist) {
          if (recheckDist > 0.0001) {
            resolvedX = obs.x + (recheckDx / recheckDist) * minDist
            resolvedZ = obs.z + (recheckDz / recheckDist) * minDist
          } else {
            resolvedX = obs.x + nx * minDist
            resolvedZ = obs.z + nz * minDist
          }
        }
      }
    }

    // 2. Box Obstacles (Fallen Logs, Bridge Railings, Rocky Bluffs)
    for (const box of FOREST_BOX_OBSTACLES) {
      const bMinX = box.min[0] - radius
      const bMaxX = box.max[0] + radius
      const bMinZ = box.min[2] - radius
      const bMaxZ = box.max[2] + radius

      if (resolvedX >= bMinX && resolvedX <= bMaxX && resolvedZ >= bMinZ && resolvedZ <= bMaxZ) {
        // Minimal penetration contact normal
        const dLeft = resolvedX - bMinX
        const dRight = bMaxX - resolvedX
        const dBottom = resolvedZ - bMinZ
        const dTop = bMaxZ - resolvedZ

        const minPen = Math.min(dLeft, dRight, dBottom, dTop)
        let nx = 0
        let nz = 0
        if (minPen === dLeft) {
          nx = -1
          nz = 0
        } else if (minPen === dRight) {
          nx = 1
          nz = 0
        } else if (minPen === dBottom) {
          nx = 0
          nz = -1
        } else {
          nx = 0
          nz = 1
        }

        // Tangential sliding projection: remove normal component
        const vDotN = curVx * nx + curVz * nz
        if (vDotN < 0) {
          curVx = curVx - vDotN * nx
          curVz = curVz - vDotN * nz
          resolvedX = prevX + curVx
          resolvedZ = prevZ + curVz
        }

        // Clamp to box exterior
        if (resolvedX >= bMinX && resolvedX <= bMaxX && resolvedZ >= bMinZ && resolvedZ <= bMaxZ) {
          if (minPen === dLeft) resolvedX = bMinX
          else if (minPen === dRight) resolvedX = bMaxX
          else if (minPen === dBottom) resolvedZ = bMinZ
          else resolvedZ = bMaxZ
        }
      }
    }
  }

  return { x: resolvedX, z: resolvedZ }
}

// =============================================================================
// 4. CAMERA COLLISION RESOLVER (Spherical Clamp Against Trees, Rocks & Cliffs)
// =============================================================================

export function resolveForestCameraCollision(targetPos, camRayDirection, requestedDistance, nearPlaneMargin = 0.45) {
  let allowedDistance = requestedDistance
  let isColliding = false
  let obstacleName = null

  // Ray origin is the avatar's center-of-mass / chest target point directly
  const origin = new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z)
  const dir = camRayDirection.clone().normalize()
  const ray = new THREE.Ray(origin, dir)

  // 1. Check Cylindrical Trees & Rocks
  for (const obs of FOREST_CYLINDER_OBSTACLES) {
    // Solid trunk radius vs boulder radius (prevents phantom occlusion from wide avatar colliders)
    const isRockOrCliff = obs.name.includes('Boulder') || obs.name.includes('Outcrop') || obs.name.includes('Cliff') || obs.name.includes('Rock')
    const solidRadius = isRockOrCliff ? obs.r * 0.88 : Math.min(obs.r * 0.55, 0.55)
    const heightMax = isRockOrCliff ? 5.0 : 8.5

    const box = new THREE.Box3(
      new THREE.Vector3(obs.x - solidRadius, 0.0, obs.z - solidRadius),
      new THREE.Vector3(obs.x + solidRadius, heightMax, obs.z + solidRadius)
    )
    const hit = ray.intersectBox(box, new THREE.Vector3())
    if (hit) {
      const dist = origin.distanceTo(hit)
      // Keep comfortable minimum distance (>= 1.8m) to avoid jarring extreme close-ups
      const clampedDist = Math.max(1.8, dist - nearPlaneMargin)
      if (clampedDist < allowedDistance) {
        allowedDistance = clampedDist
        isColliding = true
        obstacleName = obs.name
      }
    }
  }

  // 2. Check Box Obstacles (Bluffs, Logs, Bridge)
  for (const b of FOREST_BOX_OBSTACLES) {
    const box = new THREE.Box3(
      new THREE.Vector3(...b.min),
      new THREE.Vector3(...b.max)
    )
    const hit = ray.intersectBox(box, new THREE.Vector3())
    if (hit) {
      const dist = origin.distanceTo(hit)
      const clampedDist = Math.max(1.8, dist - nearPlaneMargin)
      if (clampedDist < allowedDistance) {
        allowedDistance = clampedDist
        isColliding = true
        obstacleName = b.name
      }
    }
  }

  // 3. Ground Pitch Clamp: ensure camera does not burrow below ground
  const tentativeCamY = origin.y + dir.y * allowedDistance
  const tentativeCamX = origin.x + dir.x * allowedDistance
  const tentativeCamZ = origin.z + dir.z * allowedDistance
  const groundH = getForestGroundHeight(tentativeCamX, tentativeCamZ)

  if (tentativeCamY < groundH + 0.45) {
    isColliding = true
    if (!obstacleName) obstacleName = 'Forest Ground Plane'
  }

  return {
    allowedDistance,
    isColliding,
    obstacleName
  }
}
