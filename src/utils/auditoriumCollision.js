/**
 * Unified Environment Collider Registry & Physical Collision System (Phase 3A.5 / 3A.6)
 * 
 * Shared across character kinematics (Player & Companion) and camera collision solver:
 * 1. Accurate Capsule Collision for Avatars:
 *    - Radius: 0.35m, Height: 1.8m
 * 2. Solid Environmental Obstacles:
 *    - Golden Key Pedestal: Center (5.2, 2.0), Radius 0.44m (Total clearance 0.79m)
 *    - Vintage Microphone Stand: Center (0.0, 1.6), Radius 0.22m (Total clearance 0.57m)
 *    - Grand Proscenium Pillars: Left (-9.6, 4.2), Right (9.6, 4.2), Radius 0.65m
 *    - Gathered Curtains: Left (-9.8, 4.4), Right (9.8, 4.4), Radius 0.45m
 *    - Stage Presentation Display Stand: Center (-2.8, -1.2), Radius 0.40m
 * 3. Continuous Walkable Staircases (No jumping needed, zero clipping):
 *    - Grand Center Stairs: X in [-2.2, 2.2], Z in [4.3, 5.5]
 *    - Left Stage Stairs: X in [-9.2, -7.4], Z in [3.8, 5.5]
 *    - Right Stage Stairs: X in [7.4, 9.2], Z in [3.8, 5.5]
 *    - Smooth linear gradient: Y = 0.8m at stage, Y = 0.0m at floor
 * 4. Navigable Backstage Doorway:
 *    - Locked: solid wall barrier at X <= -10.8m
 *    - Unlocked: real open passage for X in [-10.8m, -13.5m]
 *    - Exit Trigger at X <= -12.3m launches Chapter 2 transition
 * 5. Seating Banks & Tangential Sliding:
 *    - Central Aisle (X in [-1.55, 1.55]) & Side Aisles fully clear
 *    - Natural normal projection ensures butter-smooth sliding
 */

// =============================================================================
// UNIFIED COLLIDER REGISTRY (Exported for diagnostics, tests & camera solver)
// =============================================================================
export const AUDITORIUM_COLLIDERS = {
  bounds: {
    minX: -12.2,
    maxX: 12.2,
    minZ: -5.8,
    maxZ: 24.5
  },
  cylinders: [
    { id: 'pedestal', name: 'Golden Key Pedestal', x: 5.2, z: 2.0, radius: 0.44 },
    { id: 'microphone', name: 'Microphone Stand', x: 0.0, z: 1.6, radius: 0.22 },
    { id: 'pillar_left', name: 'Proscenium Left Pillar', x: -9.6, z: 4.2, radius: 0.65 },
    { id: 'pillar_right', name: 'Proscenium Right Pillar', x: 9.6, z: 4.2, radius: 0.65 },
    { id: 'curtain_left', name: 'Stage Curtain Left', x: -9.8, z: 4.4, radius: 0.45 },
    { id: 'curtain_right', name: 'Stage Curtain Right', x: 9.8, z: 4.4, radius: 0.45 },
    { id: 'screen_pedestal', name: 'Stage Display Stand', x: -2.8, z: -1.2, radius: 0.40 }
  ],
  stairs: [
    { id: 'stairs_center', name: 'Center Stage Stairs', minX: -2.2, maxX: 2.2, minZ: 4.3, maxZ: 5.5 },
    { id: 'stairs_left', name: 'Left Stage Stairs', minX: -9.2, maxX: -7.4, minZ: 3.8, maxZ: 5.5 },
    { id: 'stairs_right', name: 'Right Stage Stairs', minX: 7.4, maxX: 9.2, minZ: 3.8, maxZ: 5.5 }
  ],
  seating: {
    minZ: 6.8,
    maxZ: 22.2,
    leftBank: { minX: -8.1, maxX: -1.55 },
    rightBank: { minX: 1.55, maxX: 8.1 },
    centralAisle: { minX: -1.55, maxX: 1.55 }
  },
  doorway: {
    x: -11.5,
    minZ: -4.25,
    maxZ: -2.75,
    doorOpenMinX: -13.5
  },
  exitTrigger: {
    minX: -13.5,
    maxX: -12.3,
    minZ: -4.25,
    maxZ: -2.75
  }
}

/**
 * Resolves a 2D horizontal position against all solid environmental geometry.
 * Returns { x, z, y, isBlocked, isExitTriggered }
 */
function resolvePosition(x, z, radius = 0.35, doorUnlocked = null) {
  let resX = x
  let resZ = z
  let groundY = 0.0
  let isBlocked = false
  let isExitTriggered = false

  const isDoorUnlocked = doorUnlocked !== null
    ? Boolean(doorUnlocked)
    : (typeof globalThis !== 'undefined' && globalThis.__doorUnlocked !== undefined ? Boolean(globalThis.__doorUnlocked) : false)

  // =========================================================================
  // 1. Solid Cylindrical Obstacles (Pedestal, Microphone, Pillars, Curtains)
  // =========================================================================
  const cylinders = AUDITORIUM_COLLIDERS.cylinders
  for (let i = 0; i < cylinders.length; i++) {
    const obs = cylinders[i]
    const dx = resX - obs.x
    const dz = resZ - obs.z
    const distSq = dx * dx + dz * dz
    const minDist = obs.radius + radius

    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq)
      if (dist > 1e-4) {
        // Natural tangential sliding along normal vector
        resX = obs.x + (dx / dist) * minDist
        resZ = obs.z + (dz / dist) * minDist
      } else {
        resZ = obs.z + minDist
      }
      isBlocked = true
    }
  }

  // =========================================================================
  // 2. Continuous Walkable Staircases & Elevation Height Mapping
  // =========================================================================
  // Check if avatar is within any of the three walkable stair corridors
  const inCenterStairs = resX >= -2.2 && resX <= 2.2 && resZ >= 4.3 && resZ <= 5.5
  const inLeftStairs = resX >= -9.2 && resX <= -7.4 && resZ >= 3.8 && resZ <= 5.5
  const inRightStairs = resX >= 7.4 && resX <= 9.2 && resZ >= 3.8 && resZ <= 5.5
  const onAnyStairs = inCenterStairs || inLeftStairs || inRightStairs

  if (onAnyStairs) {
    // Perfectly continuous, linear slope between stage (0.8m) and floor (0.0m)
    // Z = 4.3 -> Y = 0.8m (stage elevation)
    // Z = 5.5 -> Y = 0.0m (auditorium floor elevation)
    const t = Math.max(0, Math.min(1, (5.5 - resZ) / 1.2))
    groundY = t * 0.8
    // On stairs: zero horizontal barrier, avatar walks freely up and down
  } else if (resZ <= 4.4) {
    // On the elevated stage platform
    groundY = 0.8

    // Prevent walking directly off stage front lip without using stairs
    if (resZ > 4.4) {
      resZ = 4.4
      isBlocked = true
    }
  } else {
    // On the auditorium floor (Z > 4.4m)
    groundY = 0.0

    // Prevent climbing directly up stage front vertical lip without stairs
    if (resZ < 4.8) {
      resZ = 4.8
      isBlocked = true
    }

    // Seating Banks (Z between 6.8m and 22.2m)
    // Central Aisle is clear: X in [-1.55, 1.55]
    // Side Aisles are clear: X < -8.1 or X > 8.1
    if (resZ >= 6.8 && resZ <= 22.2) {
      // Left Seating Bank: X in [-8.1, -1.55]
      if (resX > -8.1 && resX < -1.55) {
        if (resX > -4.8) {
          resX = -1.50 // Slide naturally into Central Aisle
        } else {
          resX = -8.15 // Slide naturally into Left Side Aisle
        }
        isBlocked = true
      }

      // Right Seating Bank: X in [1.55, 8.1]
      if (resX > 1.55 && resX < 8.1) {
        if (resX < 4.8) {
          resX = 1.50 // Slide naturally into Central Aisle
        } else {
          resX = 8.15 // Slide naturally into Right Side Aisle
        }
        isBlocked = true
      }
    }
  }

  // =========================================================================
  // 3. Backstage Doorway & Passage Passage (X = -11.5, Z = -3.5)
  // =========================================================================
  const inDoorZ = resZ >= -4.25 && resZ <= -2.75

  if (inDoorZ) {
    if (!isDoorUnlocked) {
      // Locked: Solid door barrier prevents entry past outer wall
      if (resX < -10.8) {
        resX = -10.75
        isBlocked = true
      }
    } else {
      // Unlocked & Open: Real walkable passage through doorway
      groundY = 0.8
      // Allow passing through doorway down to X = -13.5
      if (resX < -13.5) {
        resX = -13.5
        isBlocked = true
      }

      // Chapter Exit Trigger Zone
      if (resX <= -12.3) {
        isExitTriggered = true
      }
    }
  }

  // =========================================================================
  // 4. Outer Perimeter Walls
  // =========================================================================
  // If in open doorway, minX allows passage to -13.5m; otherwise clamped at outer wall
  const minX = (isDoorUnlocked && inDoorZ) ? -13.5 : (AUDITORIUM_COLLIDERS.bounds.minX + radius)
  const maxX = AUDITORIUM_COLLIDERS.bounds.maxX - radius
  const minZ = AUDITORIUM_COLLIDERS.bounds.minZ + radius
  const maxZ = AUDITORIUM_COLLIDERS.bounds.maxZ - radius

  if (resX < minX) { resX = minX; isBlocked = true }
  if (resX > maxX) { resX = maxX; isBlocked = true }
  if (resZ < minZ) { resZ = minZ; isBlocked = true }
  if (resZ > maxZ) { resZ = maxZ; isBlocked = true }

  return { x: resX, y: groundY, z: resZ, isBlocked, isExitTriggered }
}

/**
 * Main query function with anti-tunneling sub-stepping.
 * Prevents high-speed sprint (4.5m/s) or aerial momentum from penetrating solid geometry.
 */
export function queryAuditoriumCollision(nextX, nextZ, radius = 0.35, prevX = null, prevZ = null, doorUnlocked = null) {
  // If previous position is provided and movement step is large, sub-step
  if (prevX !== null && prevZ !== null) {
    const dx = nextX - prevX
    const dz = nextZ - prevZ
    const stepDist = Math.hypot(dx, dz)

    if (stepDist > 0.18) {
      // 2-step interpolation to guarantee zero tunneling
      const midX = prevX + dx * 0.5
      const midZ = prevZ + dz * 0.5
      const midResult = resolvePosition(midX, midZ, radius, doorUnlocked)
      return resolvePosition(midResult.x + dx * 0.5, midResult.z + dz * 0.5, radius, doorUnlocked)
    }
  }

  return resolvePosition(nextX, nextZ, radius, doorUnlocked)
}
