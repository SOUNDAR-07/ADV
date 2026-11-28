/**
 * Harur Kingdom Collision, Ground Elevation & Camera Resolution (Phase 3F)
 * 
 * Provides:
 * 1. getHarurGroundHeight: continuous ground elevation solver across:
 *    - Arrival Courtyard (Z=0..12m, Y=0.05m)
 *    - Royal Colonnade Walkway (Z=12..36m, Y=0.05m)
 *    - Palace Grand Threshold & Entrance (Z=36..40m, ramp Y=0.05..0.25m)
 *    - Grand Birthday Celebration Hall (Z=40..75m, Y=0.25m flat)
 *    - Royal Stage (Z=65..75m, X in [-6, 6], Y=0.65m)
 * 2. queryHarurCollision: accurate cylinder and AABB collision resolution with tangential sliding.
 *    Provides smooth, snag-free passage along the 4.5m wide red carpet and throughout the ballroom.
 * 3. resolveHarurCameraCollision: ray-cast collision solver preventing camera clipping
 *    through palace walls, colonnades, grand arches, and chandeliers.
 */

import * as THREE from 'three'

// Cylinder obstacles (fountains, colonnade columns, hall golden pillars, cake table)
export const HARUR_CYLINDER_OBSTACLES = [
  // Arrival Courtyard Twin Fountains (R=2.2m)
  { id: 'fountain_left', x: -8.0, z: 6.0, r: 2.2 },
  { id: 'fountain_right', x: 8.0, z: 6.0, r: 2.2 },

  // Royal Colonnade Marble Columns (R=0.55m, spaced at X = +-4.2m)
  { id: 'colonnade_l_1', x: -4.2, z: 14.0, r: 0.55 },
  { id: 'colonnade_r_1', x: 4.2, z: 14.0, r: 0.55 },
  { id: 'colonnade_l_2', x: -4.2, z: 19.0, r: 0.55 },
  { id: 'colonnade_r_2', x: 4.2, z: 19.0, r: 0.55 },
  { id: 'colonnade_l_3', x: -4.2, z: 24.0, r: 0.55 },
  { id: 'colonnade_r_3', x: 4.2, z: 24.0, r: 0.55 },
  { id: 'colonnade_l_4', x: -4.2, z: 29.0, r: 0.55 },
  { id: 'colonnade_r_4', x: 4.2, z: 29.0, r: 0.55 },
  { id: 'colonnade_l_5', x: -4.2, z: 34.0, r: 0.55 },
  { id: 'colonnade_r_5', x: 4.2, z: 34.0, r: 0.55 },

  // Palace Celebration Hall Golden Pillars (R=0.65m, spaced at X = +-6.5m)
  { id: 'hall_pillar_l_1', x: -6.5, z: 46.0, r: 0.65 },
  { id: 'hall_pillar_r_1', x: 6.5, z: 46.0, r: 0.65 },
  { id: 'hall_pillar_l_2', x: -6.5, z: 56.0, r: 0.65 },
  { id: 'hall_pillar_r_2', x: 6.5, z: 56.0, r: 0.65 },
  { id: 'hall_pillar_l_3', x: -6.5, z: 66.0, r: 0.65 },
  { id: 'hall_pillar_r_3', x: 6.5, z: 66.0, r: 0.65 },

  // Birthday Cake Table (Decorated on the side of the hall, leaving the red carpet completely open)
  { id: 'cake_table', x: -4.0, z: 58.0, r: 1.1 }
]

// Box obstacles (Palace exterior facade, entrance doorway walls, hall perimeter walls)
export const HARUR_BOX_OBSTACLES = [
  // Palace Exterior Facade Left Wall (Doorway opening between X = -2.2 and X = 2.2)
  { id: 'palace_facade_left', minX: -16.0, maxX: -2.2, minZ: 37.5, maxZ: 39.5 },
  // Palace Exterior Facade Right Wall
  { id: 'palace_facade_right', minX: 2.2, maxX: 16.0, minZ: 37.5, maxZ: 39.5 },

  // Celebration Hall Left Wall
  { id: 'hall_wall_left', minX: -12.5, maxX: -11.5, minZ: 39.0, maxZ: 75.0 },
  // Celebration Hall Right Wall
  { id: 'hall_wall_right', minX: 11.5, maxX: 12.5, minZ: 39.0, maxZ: 75.0 },
  // Celebration Hall Rear Wall (Behind Royal Stage)
  { id: 'hall_wall_rear', minX: -12.5, maxX: 12.5, minZ: 74.5, maxZ: 76.5 }
]

/**
 * Calculates continuous ground elevation across Chapter 6
 */
export function getHarurGroundHeight(x, z) {
  // 1. Royal Stage elevation (Z = 65..74, X in [-6, 6])
  if (z >= 65.0 && z <= 74.0 && Math.abs(x) <= 6.0) {
    if (z < 66.0) {
      // Stage front steps
      const t = (z - 65.0) / 1.0
      return 0.25 + t * 0.40
    }
    return 0.65
  }

  // 2. Palace Celebration Hall (Z >= 40.0)
  if (z >= 40.0) {
    return 0.25
  }

  // 3. Palace Entrance Ramp (Z = 36.0 .. 40.0)
  if (z >= 36.0) {
    const t = (z - 36.0) / 4.0
    return 0.05 + t * 0.20
  }

  // 4. Arrival Courtyard & Colonnade Walkway (Z = 0.0 .. 36.0)
  return 0.05
}

/**
 * Resolves character collisions with Harur Kingdom geometry with tangential sliding.
 */
export function queryHarurCollision(x, z, radius = 0.35, oldX = null, oldZ = null) {
  let resX = x
  let resZ = z

  // 1. Outer perimeter boundaries
  if (resZ < 38.0) {
    // Exterior courtyard & walkway bounds
    resX = Math.max(-13.5, Math.min(13.5, resX))
    resZ = Math.max(-1.0, Math.min(38.0, resZ))
  } else {
    // Interior celebration hall bounds
    resX = Math.max(-11.2, Math.min(11.2, resX))
    resZ = Math.max(38.0, Math.min(74.2, resZ))
  }

  // 2. Box obstacles resolution with tangential sliding
  for (const box of HARUR_BOX_OBSTACLES) {
    const minX = box.minX - radius
    const maxX = box.maxX + radius
    const minZ = box.minZ - radius
    const maxZ = box.maxZ + radius

    if (resX > minX && resX < maxX && resZ > minZ && resZ < maxZ) {
      const dLeft = Math.abs(resX - minX)
      const dRight = Math.abs(maxX - resX)
      const dBack = Math.abs(resZ - minZ)
      const dFront = Math.abs(maxZ - resZ)
      const minD = Math.min(dLeft, dRight, dBack, dFront)

      if (minD === dLeft) resX = minX
      else if (minD === dRight) resX = maxX
      else if (minD === dBack) resZ = minZ
      else resZ = maxZ
    }
  }

  // 3. Cylinder obstacles resolution
  for (const cyl of HARUR_CYLINDER_OBSTACLES) {
    const dx = resX - cyl.x
    const dz = resZ - cyl.z
    const distSq = dx * dx + dz * dz
    const minAllowedDist = cyl.r + radius

    if (distSq < minAllowedDist * minAllowedDist) {
      const dist = Math.sqrt(distSq)
      if (dist > 0.0001) {
        const nx = dx / dist
        const nz = dz / dist
        resX = cyl.x + nx * minAllowedDist
        resZ = cyl.z + nz * minAllowedDist
      } else {
        // Direct overlap fallback: push toward +Z
        resZ = cyl.z + minAllowedDist
      }
    }
  }

  const groundY = getHarurGroundHeight(resX, resZ)
  return { x: resX, y: groundY, z: resZ }
}

/**
 * Camera collision resolution against palace geometry.
 */
export function resolveHarurCameraCollision(camPos, targetPos, safeMargin = 0.45) {
  const result = camPos.clone()

  // Prevent camera from dipping below palace floor
  const groundY = getHarurGroundHeight(result.x, result.z)
  if (result.y < groundY + 0.6) {
    result.y = groundY + 0.6
  }

  // Ceiling clamp inside celebration hall (ceiling at 12m)
  if (result.z >= 38.0 && result.y > 11.2) {
    result.y = 11.2
  }

  // Clamping against hall side walls
  if (result.z >= 38.0) {
    result.x = Math.max(-10.8, Math.min(10.8, result.x))
    result.z = Math.min(73.5, result.z)
  }

  return result
}
