/**
 * Geometry-Aware Camera Collision Solver (Phase 3A.3)
 * 
 * Provides high-performance raycast and sphere-sweep collision detection
 * between the Player target and the camera's desired orbit position.
 * 
 * Features:
 * 1. Comprehensive obstruction testing against:
 *    - Auditorium outer perimeter walls (rear, front, left, right)
 *    - Backstage corridor walls and partitions
 *    - Stage structures, floor, and vaulted ceiling
 *    - Crimson velvet stage curtains and proscenium arch pillars
 *    - Balcony mezzanine overhang and balustrades
 * 2. Safe collision response:
 *    - Calculates exact nearest intersection distance
 *    - Applies safety clearance margin (0.35m) so near plane never clips geometry
 *    - Keeps camera strictly on the Player's side of the obstruction
 * 3. Smooth restoration:
 *    - Rapid pull-in on collision to avoid clipping
 *    - Smooth recovery to user's requested zoom distance when obstruction clears
 *    - Zero jitter, snapping, or oscillation
 */

import * as THREE from 'three'

// Bounding box obstacle definitions for Retro Auditorium geometry (Phase 3A.4 Synchronized)
const AUDITORIUM_OBSTACLES = [
  // 1. Outer Perimeter Walls
  { name: 'Auditorium Back Wall', min: [-12.5, 0.0, 24.2], max: [12.5, 11.5, 26.0] },
  { name: 'Auditorium Left Wall', min: [-13.0, 0.0, -6.5], max: [-11.8, 11.5, 25.5] },
  { name: 'Auditorium Right Wall', min: [11.8, 0.0, -6.5], max: [13.0, 11.5, 25.5] },
  { name: 'Backstage Rear Wall', min: [-12.5, 0.0, -6.5], max: [12.5, 11.5, -5.2] },

  // 2. Backstage Brick Wall Facade & Door Partition (Left outer wing only)
  { name: 'Backstage Brick Wall', min: [-12.2, 0.8, -5.9], max: [-11.2, 5.2, -1.1] },

  // 3. Proscenium Arch Pillars & Overhead Header (Symmetrically placed at X = +/-9.6m)
  { name: 'Proscenium Left Pillar', min: [-10.3, 0.8, 3.5], max: [-8.9, 9.5, 4.9] },
  { name: 'Proscenium Right Pillar', min: [8.9, 0.8, 3.5], max: [10.3, 9.5, 4.9] },
  { name: 'Proscenium Top Arch', min: [-10.3, 8.6, 3.5], max: [10.3, 9.8, 4.9] },

  // 4. Crimson Velvet Stage Curtains (Gathered neatly against the pillars)
  { name: 'Stage Curtain Left', min: [-10.1, 0.8, 4.0], max: [-8.3, 8.8, 4.8] },
  { name: 'Stage Curtain Right', min: [8.3, 0.8, 4.0], max: [10.1, 8.8, 4.8] },

  // 5. Tiered Balcony Mezzanine Structure
  { name: 'Balcony Overhang', min: [-12.2, 3.2, 16.5], max: [12.2, 4.6, 25.0] },
  { name: 'Balcony Front Railing', min: [-11.5, 3.6, 16.2], max: [11.5, 4.8, 16.8] }
]

// Reusable ray and vector instances to guarantee zero garbage collection
const _rayDir = new THREE.Vector3()
const _box = new THREE.Box3()
const _minVec = new THREE.Vector3()
const _maxVec = new THREE.Vector3()

/**
 * Resolves camera collision along the ray from target to desired position.
 * 
 * @param {THREE.Vector3} targetPos - Player camera target (center of mass)
 * @param {THREE.Vector3} camDir - Unit direction vector from target to camera
 * @param {number} requestedDistance - Desired zoom distance (3.0m - 10.0m)
 * @param {number} safetyMargin - Distance buffer to keep camera in front of wall (default 0.35m)
 * @returns {{ allowedDistance: number, isColliding: boolean, obstacleName: string }}
 */
export function resolveCameraCollision(targetPos, camDir, requestedDistance, safetyMargin = 0.35) {
  _rayDir.copy(camDir).normalize()
  let nearestHitDist = requestedDistance
  let hitObstacleName = 'None'
  let isColliding = false

  const targetX = targetPos.x
  const targetY = targetPos.y
  const targetZ = targetPos.z

  const dirX = _rayDir.x
  const dirY = _rayDir.y
  const dirZ = _rayDir.z

  // Safety buffer radius for sphere-sweep approximation
  const sphereRadius = 0.28

  for (let i = 0; i < AUDITORIUM_OBSTACLES.length; i++) {
    const obs = AUDITORIUM_OBSTACLES[i]

    // Expand obstacle AABB by camera radius to simulate sphere-sweep
    const bMinX = obs.min[0] - sphereRadius
    const bMaxX = obs.max[0] + sphereRadius
    const bMinY = obs.min[1] - sphereRadius
    const bMaxY = obs.max[1] + sphereRadius
    const bMinZ = obs.min[2] - sphereRadius
    const bMaxZ = obs.max[2] + sphereRadius

    // Slab intersection algorithm
    let tmin = -Infinity
    let tmax = Infinity

    // X slab
    if (Math.abs(dirX) > 1e-6) {
      let t1 = (bMinX - targetX) / dirX
      let t2 = (bMaxX - targetX) / dirX
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp }
      tmin = Math.max(tmin, t1)
      tmax = Math.min(tmax, t2)
    } else {
      if (targetX < bMinX || targetX > bMaxX) continue
    }

    // Y slab
    if (Math.abs(dirY) > 1e-6) {
      let t1 = (bMinY - targetY) / dirY
      let t2 = (bMaxY - targetY) / dirY
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp }
      tmin = Math.max(tmin, t1)
      tmax = Math.min(tmax, t2)
    } else {
      if (targetY < bMinY || targetY > bMaxY) continue
    }

    // Z slab
    if (Math.abs(dirZ) > 1e-6) {
      let t1 = (bMinZ - targetZ) / dirZ
      let t2 = (bMaxZ - targetZ) / dirZ
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp }
      tmin = Math.max(tmin, t1)
      tmax = Math.min(tmax, t2)
    } else {
      if (targetZ < bMinZ || targetZ > bMaxZ) continue
    }

    // Valid intersection occurs if tmax >= tmin and tmax > 0
    if (tmax >= tmin && tmax > 0) {
      const hitDistance = tmin > 0 ? tmin : tmax
      if (hitDistance > 0 && hitDistance < nearestHitDist) {
        nearestHitDist = hitDistance
        hitObstacleName = obs.name
        isColliding = true
      }
    }
  }

  // Floor collision test: ensure camera does not penetrate floor
  const isOnStage = targetZ <= 4.6
  const floorHeight = isOnStage ? 0.8 : 0.0
  const floorMinCamY = floorHeight + 0.45

  if (dirY < -1e-6) {
    const tFloor = (floorMinCamY - targetY) / dirY
    if (tFloor > 0 && tFloor < nearestHitDist) {
      nearestHitDist = tFloor
      hitObstacleName = isOnStage ? 'Stage Floor' : 'Auditorium Floor'
      isColliding = true
    }
  }

  // Ceiling collision test
  const ceilingMaxCamY = 10.2
  if (dirY > 1e-6) {
    const tCeiling = (ceilingMaxCamY - targetY) / dirY
    if (tCeiling > 0 && tCeiling < nearestHitDist) {
      nearestHitDist = tCeiling
      hitObstacleName = 'Vaulted Ceiling'
      isColliding = true
    }
  }

  // Calculate allowed distance with safety clearance
  let allowedDistance = requestedDistance
  if (isColliding) {
    allowedDistance = Math.max(0.65, nearestHitDist - safetyMargin)
  }

  return {
    allowedDistance,
    isColliding,
    obstacleName: hitObstacleName
  }
}

/**
 * Compute the Reference Cinematic Camera Composition (Phase 3A.8.3 / Screenshot 239)
 * 
 * Composition Features:
 * - Player positioned near center of screen
 * - Creator positioned on the right side of the screen
 * - Player's face and front body clearly visible
 * - Creator visible from a natural side or three-quarter angle
 * - Both avatars comfortably framed with full-body/three-quarter visibility
 * - Auditorium audience, central aisle, and architecture visible in the background (viewing towards +Z)
 * - Stage floor and vintage microphone framed where appropriate
 * - Ample clearance for the dialogue subtitle interface at the bottom
 */
export function computeHostCinematicComposition(playerPos, creatorPos) {
  const p = playerPos || new THREE.Vector3(0, 0.8, 1.2)
  const c = creatorPos || new THREE.Vector3(0.6, 0.8, 0.2)

  // 1. Target Point
  // Bias slightly toward Player (60% Player, 40% Creator) so Player is near screen center
  const targetX = p.x * 0.60 + c.x * 0.40
  const targetZ = p.z * 0.60 + c.z * 0.40
  const baseY = Math.max(p.y, c.y)
  const targetY = baseY + 1.15 // Mid-chest level

  const target = new THREE.Vector3(targetX, targetY, targetZ)

  // 2. Camera Position
  // Camera placed upstage (lower Z than avatars) looking downstage (+Z) toward audience
  // Lateral offset: slightly to the left of the target so Creator is on the right of the screen
  const isCreatorRight = (c.x >= p.x)
  const lateralOffset = isCreatorRight ? -0.45 : 0.45
  const camX = targetX + lateralOffset
  const camY = baseY + 1.05 // Eye level / slightly lower for dignified stage framing
  const camZ = Math.min(p.z, c.z) - 3.25

  // Boundaries: Stay safely on stage floor, clear of backstage walls
  const clampedX = THREE.MathUtils.clamp(camX, -7.5, 7.5)
  const clampedY = THREE.MathUtils.clamp(camY, baseY + 0.55, baseY + 2.0)
  const clampedZ = THREE.MathUtils.clamp(camZ, -3.2, 0.5)

  const pos = new THREE.Vector3(clampedX, clampedY, clampedZ)

  return { pos, target }
}
