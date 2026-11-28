/**
 * Coastal & 3D Underwater Navigation Graph (Phase 3D)
 * 
 * Provides:
 * - A* shortest path routing from Beach Arrival to Boat Boarding, Ocean Voyage,
 *   Deep-Sea Diving Point, and through the Underwater Kingdom
 * - 3D floating directional chevrons with horizontal yaw and vertical pitch
 * - Dynamic 8–12m path sampling ahead of player position
 */

import * as THREE from 'three'
import { getCoastalGroundHeight, getSeabedHeight } from './oceanCollision.js'

export const COASTAL_NAV_NODES = [
  // 1. Beach Exploration Walkway
  { id: 'coastal_arrival', pos: new THREE.Vector3(0.0, 0.05, 2.0), neighbors: ['beach_dune_1'] },
  { id: 'beach_dune_1', pos: new THREE.Vector3(0.0, 0.12, 10.0), neighbors: ['coastal_arrival', 'beach_dune_2'] },
  { id: 'beach_dune_2', pos: new THREE.Vector3(0.0, 0.18, 16.0), neighbors: ['beach_dune_1', 'pier_entry'] },

  // 2. Wooden Pier Walkway to Boat Boarding
  { id: 'pier_entry', pos: new THREE.Vector3(0.0, 0.42, 20.0), neighbors: ['beach_dune_2', 'pier_mid'] },
  { id: 'pier_mid', pos: new THREE.Vector3(0.0, 0.42, 26.0), neighbors: ['pier_entry', 'boat_dock'] },
  { id: 'boat_dock', pos: new THREE.Vector3(0.0, 0.42, 31.0), neighbors: ['pier_mid', 'ocean_voyage_mid'] },

  // 3. Ocean Voyage Midpoint & Deep Diving Point
  { id: 'ocean_voyage_mid', pos: new THREE.Vector3(0.0, 0.40, 85.0), neighbors: ['boat_dock', 'ocean_diving_point'] },
  { id: 'ocean_diving_point', pos: new THREE.Vector3(0.0, 0.40, 140.0), neighbors: ['ocean_voyage_mid', 'dive_descent'] },

  // 4. Underwater 3D Swimming Descent
  { id: 'dive_descent', pos: new THREE.Vector3(0.0, -3.5, 146.0), neighbors: ['ocean_diving_point', 'underwater_canyon'] },
  { id: 'underwater_canyon', pos: new THREE.Vector3(0.0, -8.5, 170.0), neighbors: ['dive_descent', 'kingdom_colonnade'] },

  // 5. Sunken Kingdom Approach, Plaza & Departure Arch
  { id: 'kingdom_colonnade', pos: new THREE.Vector3(0.0, -13.5, 195.0), neighbors: ['underwater_canyon', 'kingdom_plaza'] },
  { id: 'kingdom_plaza', pos: new THREE.Vector3(0.0, -15.5, 210.0), neighbors: ['kingdom_colonnade', 'departure_arch'] },
  { id: 'departure_arch', pos: new THREE.Vector3(0.0, -15.5, 228.0), neighbors: ['kingdom_plaza'] }
]

class CoastalNavigationGraph {
  constructor() {
    this.nodes = new Map()
    COASTAL_NAV_NODES.forEach(n => {
      this.nodes.set(n.id, {
        id: n.id,
        pos: n.pos.clone(),
        neighbors: [...n.neighbors]
      })
    })
  }

  findNearestNode(point) {
    let nearest = null
    let minDist = Infinity
    for (const node of this.nodes.values()) {
      const dist = node.pos.distanceTo(point)
      if (dist < minDist) {
        minDist = dist
        nearest = node
      }
    }
    return nearest
  }

  findShortestPath(startPos, endPos) {
    const startNode = this.findNearestNode(startPos)
    const endNode = this.findNearestNode(endPos)

    if (!startNode || !endNode) return [startPos.clone(), endPos.clone()]
    if (startNode.id === endNode.id) return [startPos.clone(), endPos.clone()]

    const distances = new Map()
    const previous = new Map()
    const unvisited = new Set()

    for (const id of this.nodes.keys()) {
      distances.set(id, Infinity)
      unvisited.add(id)
    }
    distances.set(startNode.id, 0)

    while (unvisited.size > 0) {
      let currentId = null
      let curDist = Infinity
      for (const id of unvisited) {
        const d = distances.get(id)
        if (d < curDist) {
          curDist = d
          currentId = id
        }
      }

      if (currentId === null || curDist === Infinity) break
      if (currentId === endNode.id) break

      unvisited.delete(currentId)
      const currentNode = this.nodes.get(currentId)

      for (const neighborId of currentNode.neighbors) {
        if (!unvisited.has(neighborId)) continue
        const neighborNode = this.nodes.get(neighborId)
        const stepDist = currentNode.pos.distanceTo(neighborNode.pos)
        const alt = curDist + stepDist

        if (alt < distances.get(neighborId)) {
          distances.set(neighborId, alt)
          previous.set(neighborId, currentId)
        }
      }
    }

    const path = []
    let curr = endNode.id
    while (curr) {
      const node = this.nodes.get(curr)
      if (node) path.unshift(node.pos.clone())
      curr = previous.get(curr)
    }

    if (path.length === 0 || path[0].distanceTo(startNode.pos) > 0.1) {
      return [startPos.clone(), endPos.clone()]
    }

    path[0] = startPos.clone()
    path[path.length - 1] = endPos.clone()
    return path
  }
}

export const coastalNavigationGraph = new CoastalNavigationGraph()

/**
 * Samples 3-5 forward directional markers ahead along the 3D route
 */
export function sampleCoastalPathPoints(pathPoints, maxArrows = 4, spacing = 2.4, lookAhead = 1.0) {
  if (!pathPoints || pathPoints.length < 2) return []

  // Compute cumulative 3D path distances
  const distances = [0]
  let totalLength = 0
  for (let i = 1; i < pathPoints.length; i++) {
    const d = pathPoints[i].distanceTo(pathPoints[i - 1])
    totalLength += d
    distances.push(totalLength)
  }

  function getPointAtDist(d) {
    if (d <= 0) return pathPoints[0].clone()
    if (d >= totalLength) return pathPoints[pathPoints.length - 1].clone()

    for (let i = 1; i < distances.length; i++) {
      if (distances[i] >= d) {
        const segLen = distances[i] - distances[i - 1]
        const t = segLen > 0 ? (d - distances[i - 1]) / segLen : 0
        return new THREE.Vector3().lerpVectors(pathPoints[i - 1], pathPoints[i], t)
      }
    }
    return pathPoints[pathPoints.length - 1].clone()
  }

  const results = []
  const startOffset = Math.min(1.2, totalLength * 0.15)
  const availableDist = Math.max(0, totalLength - startOffset - 0.5)
  const actualCount = Math.min(maxArrows, Math.max(2, Math.floor(availableDist / spacing)))

  for (let i = 0; i < actualCount; i++) {
    const d = startOffset + (i + 1) * (availableDist / (actualCount + 0.5))
    const pos = getPointAtDist(d)
    const nextPos = getPointAtDist(Math.min(totalLength, d + lookAhead))

    const dir = new THREE.Vector3().subVectors(nextPos, pos)
    const horizontalDist = Math.hypot(dir.x, dir.z)
    const yaw = Math.atan2(dir.x, dir.z)
    const pitch = -Math.atan2(dir.y, Math.max(0.001, horizontalDist))

    results.push({
      pos,
      yaw,
      pitch,
      index: i,
      isUnderwater: pos.y < -0.3
    })
  }

  return results
}
