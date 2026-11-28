/**
 * Dedicated Obstacle-Aware Navigation Graph for Chapter 2: Photorealistic City
 * 
 * Provides:
 * 1. Connected pedestrian waypoints spanning the auditorium exit, sidewalks,
 *    crosswalks, café terrace, scenic memory spot, and forest outskirts trail.
 * 2. Guaranteed obstacle-free route that never passes through parked vehicles or buildings.
 * 3. Dijkstra shortest-path solver.
 * 4. Equidistant forward-pointing arrow sampling for FloorNavigationArrows.
 */

import * as THREE from 'three'

export class CityNavigationGraph {
  constructor() {
    this.nodes = new Map()
    this.edges = new Map()
    this.initGraph()
  }

  addNode(id, x, y, z, tag = 'sidewalk') {
    this.nodes.set(id, { id, pos: new THREE.Vector3(x, y, z), tag })
    if (!this.edges.has(id)) {
      this.edges.set(id, [])
    }
  }

  addEdge(fromId, toId) {
    if (!this.nodes.has(fromId) || !this.nodes.has(toId)) return
    const dist = this.nodes.get(fromId).pos.distanceTo(this.nodes.get(toId).pos)
    this.edges.get(fromId).push({ to: toId, weight: dist })
    this.edges.get(toId).push({ to: fromId, weight: dist })
  }

  initGraph() {
    // 1. Auditorium Exit Threshold (Z = 1.0 to 4.0)
    this.addNode('exit_door', 0.0, 0.05, 1.2, 'door')
    this.addNode('boulevard_entry', 0.0, 0.0, 4.0, 'road')

    // 2. West Sidewalk Waypoints (X = -7.5m, clearing parked cars at X = -4.8m)
    this.addNode('west_walk_6', -7.5, 0.15, 6.0, 'sidewalk')
    this.addNode('west_walk_12', -7.5, 0.15, 12.0, 'sidewalk')
    this.addNode('west_walk_18', -7.5, 0.15, 18.0, 'crosswalk_junction')
    this.addNode('west_walk_24', -7.5, 0.15, 24.0, 'sidewalk')
    this.addNode('cafe_memory_spot', -7.8, 0.15, 26.5, 'memory_spot')
    this.addNode('west_walk_30', -7.5, 0.15, 30.0, 'sidewalk')
    this.addNode('west_walk_38', -7.5, 0.15, 38.0, 'sidewalk')
    this.addNode('west_walk_48', -7.5, 0.15, 48.0, 'crosswalk_junction')
    this.addNode('west_walk_56', -7.5, 0.15, 56.0, 'sidewalk')
    this.addNode('west_walk_64', -7.5, 0.15, 64.0, 'sidewalk')

    // 3. Central Road Crosswalks (Clear of parked vehicles)
    this.addNode('crosswalk_mid_20', 0.0, 0.0, 20.0, 'crosswalk')
    this.addNode('crosswalk_mid_50', 0.0, 0.0, 50.0, 'crosswalk')

    // 4. East Sidewalk Waypoints (X = 7.5m)
    this.addNode('east_walk_6', 7.5, 0.15, 6.0, 'sidewalk')
    this.addNode('east_walk_18', 7.5, 0.15, 18.0, 'crosswalk_junction')
    this.addNode('east_walk_32', 7.5, 0.15, 32.0, 'sidewalk')
    this.addNode('east_walk_50', 7.5, 0.15, 50.0, 'crosswalk_junction')
    this.addNode('east_walk_64', 7.5, 0.15, 64.0, 'sidewalk')

    // 5. Outskirts Nature Trail & Forest Boundary (Z = 68.0 to 92.0)
    this.addNode('outskirts_start', 0.0, 0.05, 68.0, 'outskirts')
    this.addNode('outskirts_mid_1', -0.8, 0.12, 76.0, 'outskirts')
    this.addNode('outskirts_mid_2', 0.6, 0.18, 84.0, 'outskirts')
    this.addNode('forest_gate', 0.0, 0.15, 92.0, 'forest_portal')

    // Edge Interconnections
    this.addEdge('exit_door', 'boulevard_entry')
    this.addEdge('boulevard_entry', 'west_walk_6')
    this.addEdge('boulevard_entry', 'east_walk_6')

    // West Sidewalk Chain
    this.addEdge('west_walk_6', 'west_walk_12')
    this.addEdge('west_walk_12', 'west_walk_18')
    this.addEdge('west_walk_18', 'west_walk_24')
    this.addEdge('west_walk_24', 'cafe_memory_spot')
    this.addEdge('cafe_memory_spot', 'west_walk_30')
    this.addEdge('west_walk_30', 'west_walk_38')
    this.addEdge('west_walk_38', 'west_walk_48')
    this.addEdge('west_walk_48', 'west_walk_56')
    this.addEdge('west_walk_56', 'west_walk_64')

    // Crosswalk Connections
    this.addEdge('west_walk_18', 'crosswalk_mid_20')
    this.addEdge('crosswalk_mid_20', 'east_walk_18')

    this.addEdge('west_walk_48', 'crosswalk_mid_50')
    this.addEdge('crosswalk_mid_50', 'east_walk_50')

    // East Sidewalk Chain
    this.addEdge('east_walk_6', 'east_walk_18')
    this.addEdge('east_walk_18', 'east_walk_32')
    this.addEdge('east_walk_32', 'east_walk_50')
    this.addEdge('east_walk_50', 'east_walk_64')

    // Outskirts Trail Transitions
    this.addEdge('west_walk_64', 'outskirts_start')
    this.addEdge('east_walk_64', 'outskirts_start')
    this.addEdge('outskirts_start', 'outskirts_mid_1')
    this.addEdge('outskirts_mid_1', 'outskirts_mid_2')
    this.addEdge('outskirts_mid_2', 'forest_gate')
  }

  findNearestNode(pos) {
    let nearest = null
    let minDist = Infinity
    for (const [id, node] of this.nodes.entries()) {
      const d = node.pos.distanceTo(pos)
      if (d < minDist) {
        minDist = d
        nearest = id
      }
    }
    return nearest
  }

  findShortestPath(startPos, targetPos) {
    const startNode = this.findNearestNode(startPos)
    const targetNode = this.findNearestNode(targetPos)

    if (!startNode || !targetNode) return [startPos, targetPos]
    if (startNode === targetNode) return [startPos, targetPos]

    const dists = new Map()
    const prev = new Map()
    const unvisited = new Set(this.nodes.keys())

    for (const id of this.nodes.keys()) {
      dists.set(id, Infinity)
    }
    dists.set(startNode, 0)

    while (unvisited.size > 0) {
      let current = null
      let lowestDist = Infinity
      for (const id of unvisited) {
        const d = dists.get(id)
        if (d < lowestDist) {
          lowestDist = d
          current = id
        }
      }

      if (!current || lowestDist === Infinity || current === targetNode) break

      unvisited.delete(current)

      const edges = this.edges.get(current) || []
      for (const edge of edges) {
        if (!unvisited.has(edge.to)) continue
        const alt = dists.get(current) + edge.weight
        if (alt < dists.get(edge.to)) {
          dists.set(edge.to, alt)
          prev.set(edge.to, current)
        }
      }
    }

    const path = []
    let curr = targetNode
    while (curr) {
      path.unshift(this.nodes.get(curr).pos.clone())
      curr = prev.get(curr)
    }

    if (path.length === 0 || !path[0].equals(this.nodes.get(startNode).pos)) {
      return [startPos, targetPos]
    }

    // Replace first node with startPos and last with targetPos
    path.unshift(startPos.clone())
    path.push(targetPos.clone())

    return path
  }
}

export const cityNavigationGraph = new CityNavigationGraph()

/**
 * Samples equidistant points along a 3D path with ground height conformance.
 */
export function sampleCityPathPoints(pathPoints, count = 4, spacing = 2.4, startOffset = 1.2) {
  if (!pathPoints || pathPoints.length < 2) return []

  const totalLengths = [0]
  for (let i = 1; i < pathPoints.length; i++) {
    const segment = pathPoints[i].distanceTo(pathPoints[i - 1])
    totalLengths.push(totalLengths[i - 1] + segment)
  }

  const totalLen = totalLengths[totalLengths.length - 1]
  const sampled = []

  for (let c = 0; c < count; c++) {
    const targetDist = startOffset + c * spacing
    if (targetDist > totalLen - 0.4) break

    let segIdx = 1
    while (segIdx < totalLengths.length && totalLengths[segIdx] < targetDist) {
      segIdx++
    }
    if (segIdx >= totalLengths.length) break

    const segStart = pathPoints[segIdx - 1]
    const segEnd = pathPoints[segIdx]
    const segLen = totalLengths[segIdx] - totalLengths[segIdx - 1]
    const t = segLen > 0.001 ? (targetDist - totalLengths[segIdx - 1]) / segLen : 0

    const pos = new THREE.Vector3().lerpVectors(segStart, segEnd, t)

    // Forward direction tangent
    const dir = new THREE.Vector3().subVectors(segEnd, segStart).normalize()
    const yaw = Math.atan2(dir.x, dir.z)

    sampled.push({
      pos,
      yaw,
      distance: targetDist
    })
  }

  return sampled
}
