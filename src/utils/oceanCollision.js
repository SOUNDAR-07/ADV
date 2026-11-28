/**
 * Coastal & Underwater Collision and Elevation Solver (Phase 3D)
 * 
 * Provides:
 * - Dynamic beach terrain and wooden pier deck height: getCoastalGroundHeight(x, z)
 * - Deep seabed and submerged palace floor elevation: getSeabedHeight(x, z)
 * - Beach land obstacle collision with intelligent tangential sliding
 * - 3D underwater swimming collision with surface bounds, seabed clamping, and palace structure avoidance
 */

import * as THREE from 'three'

// =============================================================================
// 1. COLLIDERS REGISTRY (Beach Boulders, Palm Trees, Pier Pilings, Sunken Pillars)
// =============================================================================

export const COASTAL_CYLINDER_OBSTACLES = [
  // Beach Rocks & Dunes Boulders
  { name: 'Dune Boulder West 1', x: -7.5, z: 6.0, r: 1.15 },
  { name: 'Dune Boulder West 2', x: -9.0, z: 14.0, r: 1.25 },
  { name: 'Dune Boulder East 1', x: 6.8, z: 7.5, r: 1.05 },
  { name: 'Dune Boulder East 2', x: 8.5, z: 15.0, r: 1.20 },

  // Coastal Palm Tree Trunks (solid trunk radius)
  { name: 'Coastal Palm West 1', x: -5.0, z: 3.5, r: 0.55 },
  { name: 'Coastal Palm West 2', x: -7.0, z: 10.0, r: 0.60 },
  { name: 'Coastal Palm East 1', x: 5.2, z: 4.0, r: 0.55 },
  { name: 'Coastal Palm East 2', x: 7.5, z: 11.5, r: 0.60 }
]

export const COASTAL_BOX_OBSTACLES = [
  // Wooden Pier Railings (Pier spans X in [-1.4, 1.4], Z in [18.0, 33.5])
  { name: 'Pier Railing West', min: [-1.55, 0.2, 18.0], max: [-1.25, 1.3, 31.0] },
  { name: 'Pier Railing East', min: [1.25, 0.2, 18.0], max: [1.55, 1.3, 31.0] }
]

export const UNDERWATER_CYLINDER_OBSTACLES = [
  // Sunken Palace Colonnade Pillars (Submerged at Y = -16.0m to -9.0m)
  { name: 'Palace Pillar West 1', x: -5.5, z: 198.0, r: 0.85, minY: -17.0, maxY: -8.0 },
  { name: 'Palace Pillar West 2', x: -5.5, z: 210.0, r: 0.85, minY: -17.0, maxY: -8.0 },
  { name: 'Palace Pillar West 3', x: -5.5, z: 222.0, r: 0.85, minY: -17.0, maxY: -8.0 },
  { name: 'Palace Pillar East 1', x: 5.5, z: 198.0, r: 0.85, minY: -17.0, maxY: -8.0 },
  { name: 'Palace Pillar East 2', x: 5.5, z: 210.0, r: 0.85, minY: -17.0, maxY: -8.0 },
  { name: 'Palace Pillar East 3', x: 5.5, z: 222.0, r: 0.85, minY: -17.0, maxY: -8.0 },

  // Sunken Monument Pedestals
  { name: 'Sunken Obelisk Left', x: -8.5, z: 205.0, r: 1.10, minY: -17.0, maxY: -11.0 },
  { name: 'Sunken Obelisk Right', x: 8.5, z: 205.0, r: 1.10, minY: -17.0, maxY: -11.0 }
]

export const UNDERWATER_BOX_OBSTACLES = [
  // Sunken Palace Courtyard Boundary Walls
  { name: 'Palace Back Wall West', min: [-12.0, -17.0, 232.0], max: [-2.5, -9.0, 234.0] },
  { name: 'Palace Back Wall East', min: [2.5, -17.0, 232.0], max: [12.0, -9.0, 234.0] }
]

// =============================================================================
// 2. ELEVATION MAPPING (Beach Terrain & Deep Seabed)
// =============================================================================

export function getCoastalGroundHeight(x, z) {
  // 1. Wooden Pier deck: runs from Z = 18.0 to Z = 33.5 with width X in [-1.35, 1.35]
  if (z >= 18.0 && z <= 33.5 && Math.abs(x) <= 1.35) {
    return 0.42
  }

  // 2. Sand dunes elevation: slopes down smoothly toward shoreline
  if (z < 22.0) {
    // Gentle natural dune mounds
    const duneMound = Math.sin(x * 0.25) * 0.12 + Math.cos(z * 0.2) * 0.08
    const slope = 0.35 - (z / 22.0) * 0.30
    return Math.max(0.05, slope + duneMound)
  }

  // 3. Shoreline shallow water / surf zone
  if (z >= 22.0 && z <= 26.0) {
    const t = (z - 22.0) / 4.0
    return 0.05 - t * 0.25
  }

  // 4. Open sea surface level
  return 0.0
}

export function getSeabedHeight(x, z) {
  // Submerged ancient kingdom stone plaza (Z in [190, 238], |X| <= 14)
  if (z >= 190.0 && z <= 238.0 && Math.abs(x) <= 14.0) {
    // Paved stone plaza floor with subtle ancient tile unevenness
    return -16.0 + Math.sin(x * 0.3 + z * 0.2) * 0.06
  }

  // Approach canyon seabed sloping down from diving point
  if (z >= 135.0 && z < 190.0) {
    const t = (z - 135.0) / 55.0 // 0 at dive point, 1 at kingdom entrance
    const depth = -8.0 - t * 8.0 // slopes from -8m down to -16m
    const dunes = Math.sin(x * 0.2) * 0.45 + Math.cos(z * 0.15) * 0.35
    return depth + dunes
  }

  // Deep open abyss
  return -16.5 + Math.sin(x * 0.15 + z * 0.1) * 0.5
}

// =============================================================================
// 3. BEACH COLLISION RESOLVER (Tangential Sliding)
// =============================================================================

export function queryCoastalCollision(targetX, targetZ, radius = 0.35, prevX = targetX, prevZ = targetZ) {
  let resolvedX = targetX
  let resolvedZ = targetZ

  // A. Coastal Perimeter Boundaries
  const minX = -14.0
  const maxX = 14.0
  const minZ = -1.5
  const maxZ = 33.5 // Pier end

  if (resolvedX < minX + radius) resolvedX = minX + radius
  if (resolvedX > maxX - radius) resolvedX = maxX - radius
  if (resolvedZ < minZ + radius) resolvedZ = minZ + radius
  if (resolvedZ > maxZ - radius) resolvedZ = maxZ - radius

  // B. Water Boundary: If past shoreline (Z > 23.5), player MUST be on the wooden pier (|X| <= 1.35)
  const pastShoreline = resolvedZ > 23.5
  const onPier = Math.abs(resolvedX) <= 1.35

  if (pastShoreline && !onPier) {
    if (prevZ <= 23.5) {
      resolvedZ = Math.min(resolvedZ, 23.5 - radius)
    } else {
      // Push back toward pier center
      if (resolvedX < 0) resolvedX = -1.35 + radius
      else resolvedX = 1.35 - radius
    }
  }

  // C. Intelligent Tangential Collision Sliding Resolver (2 passes)
  for (let pass = 0; pass < 2; pass++) {
    let curVx = resolvedX - prevX
    let curVz = resolvedZ - prevZ

    // 1. Cylinders (Boulders & Palm Trees)
    for (const obs of COASTAL_CYLINDER_OBSTACLES) {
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
          nx = 1
          nz = 0
        }

        // Tangential sliding projection: v_slide = v - (v . n) * n
        const vDotN = curVx * nx + curVz * nz
        if (vDotN < 0) {
          curVx = curVx - vDotN * nx
          curVz = curVz - vDotN * nz
          resolvedX = prevX + curVx
          resolvedZ = prevZ + curVz
        }

        // Recheck boundary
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

    // 2. Boxes (Pier Railings)
    for (const box of COASTAL_BOX_OBSTACLES) {
      const bMinX = box.min[0] - radius
      const bMaxX = box.max[0] + radius
      const bMinZ = box.min[2] - radius
      const bMaxZ = box.max[2] + radius

      if (resolvedX >= bMinX && resolvedX <= bMaxX && resolvedZ >= bMinZ && resolvedZ <= bMaxZ) {
        const dLeft = resolvedX - bMinX
        const dRight = bMaxX - resolvedX
        const dBottom = resolvedZ - bMinZ
        const dTop = bMaxZ - resolvedZ

        const minPen = Math.min(dLeft, dRight, dBottom, dTop)
        let nx = 0
        let nz = 0
        if (minPen === dLeft) { nx = -1; nz = 0 }
        else if (minPen === dRight) { nx = 1; nz = 0 }
        else if (minPen === dBottom) { nx = 0; nz = -1 }
        else { nx = 0; nz = 1 }

        const vDotN = curVx * nx + curVz * nz
        if (vDotN < 0) {
          curVx = curVx - vDotN * nx
          curVz = curVz - vDotN * nz
          resolvedX = prevX + curVx
          resolvedZ = prevZ + curVz
        }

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
// 4. UNDERWATER 3D SWIMMING COLLISION SOLVER
// =============================================================================

export function queryUnderwaterCollision(targetX, targetY, targetZ, radius = 0.35, prevX = targetX, prevY = targetY, prevZ = targetZ) {
  let resolvedX = targetX
  let resolvedY = targetY
  let resolvedZ = targetZ

  // A. Horizontal Bounds in Sunken Valley & Kingdom
  const minX = -18.0
  const maxX = 18.0
  const minZ = 135.0 // Diving point entry
  const maxZ = 240.0 // Departure portal wall

  if (resolvedX < minX + radius) resolvedX = minX + radius
  if (resolvedX > maxX - radius) resolvedX = maxX - radius
  if (resolvedZ < minZ + radius) resolvedZ = minZ + radius
  if (resolvedZ > maxZ - radius) resolvedZ = maxZ - radius

  // B. Vertical Depth Bounds: Surface clamp and Seabed clamp
  const maxSurfaceY = -0.45 // Cannot float into thin air above water surface
  const seabedY = getSeabedHeight(resolvedX, resolvedZ)
  const minSeabedY = seabedY + radius + 0.05 // Allows full natural diving down to -15.5m while preventing burrowing into seabed rock

  if (resolvedY > maxSurfaceY) resolvedY = maxSurfaceY
  if (resolvedY < minSeabedY) resolvedY = minSeabedY

  // C. Cylindrical Palace Pillars & Sunken Monoliths
  for (const obs of UNDERWATER_CYLINDER_OBSTACLES) {
    if (resolvedY >= obs.minY && resolvedY <= obs.maxY) {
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
          nx = 1
          nz = 0
        }

        // Tangential sliding
        const vx = resolvedX - prevX
        const vz = resolvedZ - prevZ
        const vDotN = vx * nx + vz * nz
        if (vDotN < 0) {
          resolvedX = resolvedX - vDotN * nx
          resolvedZ = resolvedZ - vDotN * nz
        }

        // Push outside
        const recheckDist = Math.hypot(resolvedX - obs.x, resolvedZ - obs.z)
        if (recheckDist < minDist) {
          resolvedX = obs.x + nx * minDist
          resolvedZ = obs.z + nz * minDist
        }
      }
    }
  }

  // D. Box Obstacles (Palace Back Walls)
  for (const box of UNDERWATER_BOX_OBSTACLES) {
    const bMinX = box.min[0] - radius
    const bMaxX = box.max[0] + radius
    const bMinY = box.min[1] - radius
    const bMaxY = box.max[1] + radius
    const bMinZ = box.min[2] - radius
    const bMaxZ = box.max[2] + radius

    if (
      resolvedX >= bMinX && resolvedX <= bMaxX &&
      resolvedY >= bMinY && resolvedY <= bMaxY &&
      resolvedZ >= bMinZ && resolvedZ <= bMaxZ
    ) {
      const dLeft = resolvedX - bMinX
      const dRight = bMaxX - resolvedX
      const dBottom = resolvedZ - bMinZ
      const dTop = bMaxZ - resolvedZ

      const minPen = Math.min(dLeft, dRight, dBottom, dTop)
      if (minPen === dLeft) resolvedX = bMinX
      else if (minPen === dRight) resolvedX = bMaxX
      else if (minPen === dBottom) resolvedZ = bMinZ
      else resolvedZ = bMaxZ
    }
  }

  return { x: resolvedX, y: resolvedY, z: resolvedZ }
}

// =============================================================================
// 5. COASTAL & UNDERWATER CAMERA COLLISION RESOLVER (Phase 3D.4)
// =============================================================================

/**
 * Resolves camera raycast against coastal terrain, wooden pier, underwater palace
 * colonnade pillars, back walls, and seabed floor to prevent clipping.
 */
export function resolveCoastalCameraCollision(target, rayDir, requestedDist, margin = 0.45, boatPos = null) {
  let allowedDist = requestedDist
  let hitObstacle = null

  // 1. Check Adventure Boat Mast & Structure Collision (Phase 3E.4.2 Mast Safety)
  if (boatPos && typeof boatPos.z === 'number' && boatPos.z >= 25.0) {
    const mastObstacle = {
      name: 'Adventure Boat Mast',
      x: boatPos.x || 0,
      z: (boatPos.z || 31.0) - 0.8,
      r: 0.38,
      minY: (boatPos.y || 0) + 0.1,
      maxY: (boatPos.y || 0) + 6.2
    }
    const dx = target.x - mastObstacle.x
    const dz = target.z - mastObstacle.z
    const effectiveR = mastObstacle.r + margin

    const a = rayDir.x * rayDir.x + rayDir.z * rayDir.z
    const b = 2 * (dx * rayDir.x + dz * rayDir.z)
    const c = dx * dx + dz * dz - effectiveR * effectiveR

    if (a > 0.0001) {
      const disc = b * b - 4 * a * c
      if (disc >= 0) {
        const sqrtDisc = Math.sqrt(disc)
        const t1 = (-b - sqrtDisc) / (2 * a)
        const t2 = (-b + sqrtDisc) / (2 * a)

        const hitDist = t1 > 0 ? t1 : (t2 > 0 ? t2 : -1)
        if (hitDist > 0 && hitDist < allowedDist) {
          const hitY = target.y + rayDir.y * hitDist
          if (hitY >= mastObstacle.minY - margin && hitY <= mastObstacle.maxY + margin) {
            allowedDist = Math.max(1.8, hitDist - 0.25)
            hitObstacle = mastObstacle.name
          }
        }
      }
    }
  }

  // 2. Check Underwater Palace Colonnade Pillars
  for (const obs of UNDERWATER_CYLINDER_OBSTACLES) {
    // Check if target and ray intersect vertical slab of pillar
    const effectiveR = obs.r + margin
    const dx = target.x - obs.x
    const dz = target.z - obs.z

    const a = rayDir.x * rayDir.x + rayDir.z * rayDir.z
    const b = 2 * (dx * rayDir.x + dz * rayDir.z)
    const c = dx * dx + dz * dz - effectiveR * effectiveR

    if (a > 0.0001) {
      const disc = b * b - 4 * a * c
      if (disc >= 0) {
        const sqrtDisc = Math.sqrt(disc)
        const t1 = (-b - sqrtDisc) / (2 * a)
        const t2 = (-b + sqrtDisc) / (2 * a)

        const hitDist = t1 > 0 ? t1 : (t2 > 0 ? t2 : -1)
        if (hitDist > 0 && hitDist < allowedDist) {
          const hitY = target.y + rayDir.y * hitDist
          if (hitY >= obs.minY - margin && hitY <= obs.maxY + margin) {
            allowedDist = Math.max(1.8, hitDist - 0.2)
            hitObstacle = obs.name
          }
        }
      }
    }
  }

  // 2. Check Underwater Palace Back Walls (Box colliders)
  for (const box of UNDERWATER_BOX_OBSTACLES) {
    const minX = box.min[0] - margin
    const maxX = box.max[0] + margin
    const minY = box.min[1] - margin
    const maxY = box.max[1] + margin
    const minZ = box.min[2] - margin
    const maxZ = box.max[2] + margin

    // Simple ray-AABB test
    let tmin = -Infinity
    let tmax = Infinity

    for (let axis = 0; axis < 3; axis++) {
      const ro = axis === 0 ? target.x : (axis === 1 ? target.y : target.z)
      const rd = axis === 0 ? rayDir.x : (axis === 1 ? rayDir.y : rayDir.z)
      const bMin = axis === 0 ? minX : (axis === 1 ? minY : minZ)
      const bMax = axis === 0 ? maxX : (axis === 1 ? maxY : maxZ)

      if (Math.abs(rd) < 0.00001) {
        if (ro < bMin || ro > bMax) {
          tmin = Infinity
          break
        }
      } else {
        const invD = 1.0 / rd
        let t1 = (bMin - ro) * invD
        let t2 = (bMax - ro) * invD
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp }
        tmin = Math.max(tmin, t1)
        tmax = Math.min(tmax, t2)
        if (tmin > tmax) break
      }
    }

    if (tmin > 0 && tmin < allowedDist) {
      allowedDist = Math.max(1.8, tmin - 0.2)
      hitObstacle = box.name
    }
  }

  // 3. Seabed Ground Elevation Raycast Collision
  // Step along the ray to ensure camera doesn't tunnel beneath seabed
  const steps = 8
  for (let s = 1; s <= steps; s++) {
    const curD = (requestedDist * s) / steps
    const sampleX = target.x + rayDir.x * curD
    const sampleY = target.y + rayDir.y * curD
    const sampleZ = target.z + rayDir.z * curD

    const groundY = sampleZ >= 130.0
      ? getSeabedHeight(sampleX, sampleZ)
      : getCoastalGroundHeight(sampleX, sampleZ)

    if (sampleY < groundY + margin) {
      allowedDist = Math.min(allowedDist, Math.max(1.8, curD - 0.35))
      hitObstacle = 'Ocean Seabed Floor'
      break
    }
  }

  return {
    colliding: hitObstacle !== null,
    allowedDist,
    hitObstacle
  }
}
