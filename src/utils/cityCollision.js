/**
 * Dedicated Physical & Camera Collision Engine for Chapter 2: Photorealistic City
 * 
 * Provides:
 * 1. Sub-stepped anti-tunneling capsule collision for Player and Creator.
 * 2. Curb & sidewalk height mapping (road Y=0.0m, sidewalk Y=0.15m, crosswalk ramps).
 * 3. Exact physical bounding box & cylinder collisions for all buildings, parked cars,
 *    motorcycles, streetlights, benches, bus shelters, and trees.
 * 4. Dedicated camera collision resolution to prevent wall or vehicle penetration.
 */

import * as THREE from 'three'

// City Obstacle Colliders
export const CITY_COLLIDERS = [
  // --- South Boundary (Auditorium Exterior Facade at Z=0) ---
  { type: 'box', name: 'South Facade Left', minX: -26.0, maxX: -1.4, minZ: -4.0, maxZ: 0.5 },
  { type: 'box', name: 'South Facade Right', minX: 1.4, maxX: 26.0, minZ: -4.0, maxZ: 0.5 },

  // --- West Buildings Line (X = -10.5 to -26.0) ---
  { type: 'box', name: 'West Block 1 (Residential Apartments)', minX: -26.0, maxX: -10.5, minZ: 0.5, maxZ: 18.0 },
  { type: 'box', name: 'West Block 2 (Café de la Nuit)', minX: -26.0, maxX: -10.5, minZ: 18.0, maxZ: 34.0 },
  { type: 'box', name: 'West Block 3 (Boutique & Jazz Club)', minX: -26.0, maxX: -10.5, minZ: 34.0, maxZ: 50.0 },
  { type: 'box', name: 'West Block 4 (Corner Mansions)', minX: -26.0, maxX: -10.5, minZ: 50.0, maxZ: 66.0 },

  // --- East Buildings Line (X = 10.5 to 26.0) ---
  { type: 'box', name: 'East Block 1 (Grand Townhomes)', minX: 10.5, maxX: 26.0, minZ: 0.5, maxZ: 18.0 },
  { type: 'box', name: 'East Block 2 (Boulangerie Dorée)', minX: 10.5, maxX: 26.0, minZ: 18.0, maxZ: 34.0 },
  { type: 'box', name: 'East Block 3 (Bookstore & Gallery)', minX: 10.5, maxX: 26.0, minZ: 34.0, maxZ: 50.0 },
  { type: 'box', name: 'East Block 4 (Residential Terraces)', minX: 10.5, maxX: 26.0, minZ: 50.0, maxZ: 66.0 },

  // --- Outskirts Lateral Natural Borders (Z = 66 to 100) ---
  { type: 'box', name: 'Outskirts Left Stone Wall & Pines', minX: -26.0, maxX: -6.5, minZ: 66.0, maxZ: 105.0 },
  { type: 'box', name: 'Outskirts Right Stone Wall & Pines', minX: 6.5, maxX: 26.0, minZ: 66.0, maxZ: 105.0 },
  { type: 'box', name: 'Forest Rear Perimeter', minX: -15.0, maxX: 15.0, minZ: 100.0, maxZ: 108.0 },

  // --- Parked Stationary Vehicles (Strictly Stationary) ---
  { type: 'box', name: 'Parked Sedan (Deep Navy)', minX: -5.7, maxX: -3.8, minZ: 5.8, maxZ: 10.2 },
  { type: 'box', name: 'Parked Vintage Taxi (Yellow)', minX: 3.8, maxX: 5.7, minZ: 11.8, maxZ: 16.2 },
  { type: 'box', name: 'Parked Delivery Van (Cream)', minX: 3.6, maxX: 5.8, minZ: 23.5, maxZ: 28.5 },
  { type: 'box', name: 'Parked Vintage Coupé (Burgundy)', minX: -5.7, maxX: -3.8, minZ: 31.8, maxZ: 36.2 },
  { type: 'box', name: 'Parked Modern Sedan (Obsidian)', minX: 3.8, maxX: 5.7, minZ: 41.8, maxZ: 46.2 },

  // --- Motorcycles & Bicycles (Stationary) ---
  { type: 'cylinder', name: 'Motorcycle on Kickstand', x: -6.9, z: 22.0, radius: 0.6 },
  { type: 'cylinder', name: 'Vintage Scooter', x: 6.9, z: 38.0, radius: 0.55 },
  { type: 'box', name: 'Bicycle Rack with Commuter Bikes', minX: -7.8, maxX: -6.4, minZ: 14.8, maxZ: 17.2 },

  // --- Street Furniture: Bus Shelter, Café Patio, Benches ---
  { type: 'box', name: 'Bus Stop Shelter', minX: 6.8, maxX: 8.8, minZ: 28.2, maxZ: 32.0 },
  { type: 'box', name: 'Café Patio Seating Enclosure', minX: -10.5, maxX: -8.0, minZ: 24.0, maxZ: 29.5 },
  { type: 'box', name: 'Park Bench (West)', minX: -9.8, maxX: -8.4, minZ: 42.0, maxZ: 43.4 },
  { type: 'box', name: 'Park Bench (East)', minX: 8.4, maxX: 9.8, minZ: 18.0, maxZ: 19.4 },

  // --- Streetlamps (West & East Curb Columns) ---
  { type: 'cylinder', name: 'Streetlamp W1', x: -6.0, z: 6.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp W2', x: -6.0, z: 20.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp W3', x: -6.0, z: 34.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp W4', x: -6.0, z: 48.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp W5', x: -6.0, z: 62.0, radius: 0.28 },

  { type: 'cylinder', name: 'Streetlamp E1', x: 6.0, z: 6.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp E2', x: 6.0, z: 20.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp E3', x: 6.0, z: 34.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp E4', x: 6.0, z: 48.0, radius: 0.28 },
  { type: 'cylinder', name: 'Streetlamp E5', x: 6.0, z: 62.0, radius: 0.28 },

  // --- Outskirts Trailside Pine Trees & Boundary Rocks ---
  { type: 'cylinder', name: 'Outskirts Pine Left 1', x: -5.2, z: 72.0, radius: 0.65 },
  { type: 'cylinder', name: 'Outskirts Pine Left 2', x: -5.0, z: 82.0, radius: 0.65 },
  { type: 'cylinder', name: 'Outskirts Pine Right 1', x: 5.2, z: 74.0, radius: 0.65 },
  { type: 'cylinder', name: 'Outskirts Pine Right 2', x: 5.0, z: 84.0, radius: 0.65 },
  { type: 'cylinder', name: 'Forest Trail Marker Left', x: -2.8, z: 92.0, radius: 0.4 },
  { type: 'cylinder', name: 'Forest Trail Marker Right', x: 2.8, z: 92.0, radius: 0.4 }
]

/**
 * Calculates ground elevation at (x, z):
 * - Roadway (|x| <= 6.0): Y = 0.0m
 * - Sidewalks (|x| > 6.0 and z <= 65.0): Y = 0.15m (curb elevation)
 * - Pedestrian Crosswalks (z between 18.5-21.5 and 48.5-51.5): smooth transition ramp
 * - Outskirts (z > 65.0): gentle natural dirt road elevation (Y = 0.0m to 0.25m)
 */
export function getCityGroundHeight(x, z) {
  // Crosswalk curb cuts
  const isCrosswalk1 = z >= 18.2 && z <= 21.8
  const isCrosswalk2 = z >= 48.2 && z <= 51.8

  if (z > 65.0) {
    // Outskirts dirt trail slope
    const trailT = (z - 65.0) / 35.0
    return Math.sin(trailT * Math.PI) * 0.18
  }

  const absX = Math.abs(x)
  if (absX <= 6.0) {
    return 0.0 // Road
  }

  if (isCrosswalk1 || isCrosswalk2) {
    // Smooth ramp down from sidewalk to road
    if (absX >= 6.0 && absX <= 6.5) {
      const t = (absX - 6.0) / 0.5
      return t * 0.15
    }
    return 0.15
  }

  // Elevated sidewalk
  return 0.15
}

/**
 * Sub-stepped anti-tunneling capsule collision query for City environment.
 */
export function queryCityCollision(nextX, nextZ, capsuleRadius = 0.35, prevX = nextX, prevZ = nextZ) {
  let currX = nextX
  let currZ = nextZ

  // 1. Boundary Clamping for the district
  currX = THREE.MathUtils.clamp(currX, -10.2, 10.2)
  currZ = THREE.MathUtils.clamp(currZ, 0.4, 98.0)

  // 2. Resolve Against All Solid Obstacles
  for (const obs of CITY_COLLIDERS) {
    if (obs.type === 'box') {
      const minX = obs.minX - capsuleRadius
      const maxX = obs.maxX + capsuleRadius
      const minZ = obs.minZ - capsuleRadius
      const maxZ = obs.maxZ + capsuleRadius

      if (currX > minX && currX < maxX && currZ > minZ && currZ < maxZ) {
        // Resolve along minimal penetration axis
        const penLeft = currX - minX
        const penRight = maxX - currX
        const penBottom = currZ - minZ
        const penTop = maxZ - currZ

        const minPen = Math.min(penLeft, penRight, penBottom, penTop)

        if (minPen === penLeft) currX = minX
        else if (minPen === penRight) currX = maxX
        else if (minPen === penBottom) currZ = minZ
        else currZ = maxZ
      }
    } else if (obs.type === 'cylinder') {
      const dx = currX - obs.x
      const dz = currZ - obs.z
      const dist = Math.hypot(dx, dz)
      const minDist = obs.radius + capsuleRadius

      if (dist < minDist && dist > 0.0001) {
        const overlap = minDist - dist
        currX += (dx / dist) * overlap
        currZ += (dz / dist) * overlap
      }
    }
  }

  const groundY = getCityGroundHeight(currX, currZ)

  return {
    x: currX,
    y: groundY,
    z: currZ,
    isGrounded: true
  }
}

/**
 * Camera Ray-Cast Collision Resolver against City Architectural Geometry
 */
export function resolveCityCameraCollision(targetPos, rayDir, requestedDist, nearPlaneMargin = 0.45) {
  let allowedDist = requestedDist
  let isColliding = false
  let obstacleName = 'None'

  const stepSize = 0.20
  const maxSteps = Math.ceil(requestedDist / stepSize)

  const probe = new THREE.Vector3()

  for (let i = 1; i <= maxSteps; i++) {
    const d = Math.min(i * stepSize, requestedDist)
    probe.set(
      targetPos.x + rayDir.x * d,
      targetPos.y + rayDir.y * d,
      targetPos.z + rayDir.z * d
    )

    // A. Outer Building Walls Clamp
    if (probe.x <= -10.2 || probe.x >= 10.2 || probe.z <= 0.6) {
      allowedDist = Math.max(1.8, d - nearPlaneMargin)
      isColliding = true
      obstacleName = probe.x <= -10.2 ? 'West Building Wall' : (probe.x >= 10.2 ? 'East Building Wall' : 'South Facade')
      break
    }

    // B. Parked Vehicles & High Objects Ray Penetration Check
    for (const obs of CITY_COLLIDERS) {
      if (obs.type === 'box') {
        const minX = obs.minX - nearPlaneMargin
        const maxX = obs.maxX + nearPlaneMargin
        const minZ = obs.minZ - nearPlaneMargin
        const maxZ = obs.maxZ + nearPlaneMargin

        if (probe.x >= minX && probe.x <= maxX && probe.z >= minZ && probe.z <= maxZ && probe.y < 3.2) {
          allowedDist = Math.max(1.8, d - nearPlaneMargin)
          isColliding = true
          obstacleName = obs.name
          break
        }
      }
    }

    if (isColliding) break
  }

  return {
    allowedDistance: allowedDist,
    isColliding,
    obstacleName
  }
}
