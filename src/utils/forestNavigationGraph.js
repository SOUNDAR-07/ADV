/**
 * Dedicated Obstacle-Aware Forest Navigation Graph (Phase 3C)
 * 
 * Provides:
 * - A* shortest path routing through the forest terrain
 * - Safe wooden bridge crossing over the mountain stream
 * - Ground elevation adaptation matching undulating terrain
 * - Smooth forward arrow sampling with correct orientation
 */

import * as THREE from 'three'
import { getForestGroundHeight } from './forestCollision.js'

export const FOREST_NAV_NODES = [
  // 0-1: Arrival Clearing
  { id: 'arrival_spawn', pos: new THREE.Vector3(0.0, 0.05, 2.0), neighbors: ['arrival_cp1'] },
  { id: 'arrival_cp1', pos: new THREE.Vector3(0.0, 0.08, 4.0), neighbors: ['arrival_spawn', 'trail_entry'] },

  // 2-4: Deep Woodland Trail
  { id: 'trail_entry', pos: new THREE.Vector3(0.0, 0.12, 12.0), neighbors: ['arrival_cp1', 'trail_bend_1'] },
  { id: 'trail_bend_1', pos: new THREE.Vector3(-2.5, 0.16, 20.0), neighbors: ['trail_entry', 'trail_mid'] },
  { id: 'trail_mid', pos: new THREE.Vector3(-0.5, 0.18, 28.0), neighbors: ['trail_bend_1', 'wolf_entry'] },

  // 5-8: Wolf Territory
  { id: 'wolf_entry', pos: new THREE.Vector3(-2.0, 0.20, 34.0), neighbors: ['trail_mid', 'wolf_cp2'] },
  { id: 'wolf_cp2', pos: new THREE.Vector3(-3.0, 0.22, 38.0), neighbors: ['wolf_entry', 'wolf_safe_spot', 'wolf_exit'] },
  { id: 'wolf_safe_spot', pos: new THREE.Vector3(-5.0, 0.22, 41.0), neighbors: ['wolf_cp2'] },
  { id: 'wolf_exit', pos: new THREE.Vector3(-1.0, 0.22, 46.0), neighbors: ['wolf_cp2', 'squirrel_entry'] },

  // 9-13: Squirrel Woodland
  { id: 'squirrel_entry', pos: new THREE.Vector3(1.5, 0.24, 50.0), neighbors: ['wolf_exit', 'squirrel_cp3'] },
  { id: 'squirrel_cp3', pos: new THREE.Vector3(2.0, 0.25, 52.0), neighbors: ['squirrel_entry', 'squirrel_mid'] },
  { id: 'squirrel_mid', pos: new THREE.Vector3(4.5, 0.26, 60.0), neighbors: ['squirrel_cp3', 'squirrel_memory', 'bridge_approach'] },
  { id: 'squirrel_memory', pos: new THREE.Vector3(7.0, 0.25, 60.5), neighbors: ['squirrel_mid'] },
  { id: 'bridge_approach', pos: new THREE.Vector3(1.8, 0.28, 70.0), neighbors: ['squirrel_mid', 'bridge_south'] },

  // 14-18: Stream & Waterfall Wooden Bridge
  { id: 'bridge_south', pos: new THREE.Vector3(1.0, 0.32, 73.5), neighbors: ['bridge_approach', 'bridge_center'] },
  { id: 'bridge_center', pos: new THREE.Vector3(1.0, 0.44, 78.0), neighbors: ['bridge_south', 'bridge_north'] },
  { id: 'bridge_north', pos: new THREE.Vector3(1.0, 0.35, 82.5), neighbors: ['bridge_center', 'waterfall_cp4'] },
  { id: 'waterfall_cp4', pos: new THREE.Vector3(1.0, 0.32, 85.0), neighbors: ['bridge_north', 'waterfall_memory', 'departure_lead'] },
  { id: 'waterfall_memory', pos: new THREE.Vector3(-5.0, 0.25, 76.0), neighbors: ['waterfall_cp4'] },

  // 19-21: Departure Clearing & Portal Gate
  { id: 'departure_lead', pos: new THREE.Vector3(0.5, 0.28, 92.0), neighbors: ['waterfall_cp4', 'departure_cp5'] },
  { id: 'departure_cp5', pos: new THREE.Vector3(0.0, 0.25, 100.0), neighbors: ['departure_lead', 'portal_gate'] },
  { id: 'portal_gate', pos: new THREE.Vector3(0.0, 0.25, 106.0), neighbors: ['departure_cp5'] }
]

class ForestNavigationGraph {
  constructor() {
    this.nodes = new Map()
    FOREST_NAV_NODES.forEach(n => {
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
      const dist = Math.hypot(node.pos.x - point.x, node.pos.z - point.z)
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
        const alt = curDist + currentNode.pos.distanceTo(neighborNode.pos)
        if (alt < distances.get(neighborId)) {
          distances.set(neighborId, alt)
          previous.set(neighborId, currentId)
        }
      }
    }

    const pathIds = []
    let curr = endNode.id
    while (curr) {
      pathIds.unshift(curr)
      curr = previous.get(curr)
    }

    if (pathIds.length === 0 || pathIds[0] !== startNode.id) {
      return [startPos.clone(), endPos.clone()]
    }

    const path = [startPos.clone()]
    for (const id of pathIds) {
      const p = this.nodes.get(id).pos.clone()
      p.y = getForestGroundHeight(p.x, p.z)
      path.push(p)
    }
    path.push(endPos.clone())
    return path
  }
}

export const forestNavigationGraph = new ForestNavigationGraph()

/**
 * Samples 3 to 5 forward-facing directional floor arrows along the active path
 */
export function sampleForestPathPoints(path, arrowCount = 4, spacing = 1.6, startOffset = 0.95) {
  if (!path || path.length < 2) return []

  const totalSegments = []
  let totalLength = 0

  for (let i = 0; i < path.length - 1; i++) {
    const p1 = path[i]
    const p2 = path[i + 1]
    const len = p1.distanceTo(p2)
    if (len > 0.001) {
      totalSegments.push({ p1, p2, len, startDist: totalLength })
      totalLength += len
    }
  }

  if (totalLength < 0.2) return []

  const arrows = []
  const count = Math.min(arrowCount, Math.max(3, Math.floor((totalLength - startOffset) / spacing)))

  for (let i = 0; i < count; i++) {
    const targetDist = startOffset + i * spacing
    if (targetDist >= totalLength) break

    const seg = totalSegments.find(s => targetDist >= s.startDist && targetDist <= s.startDist + s.len) || totalSegments[totalSegments.length - 1]
    const t = Math.max(0, Math.min(1, (targetDist - seg.startDist) / seg.len))

    const pos = new THREE.Vector3().lerpVectors(seg.p1, seg.p2, t)
    pos.y = getForestGroundHeight(pos.x, pos.z) + 0.04 // Slight ground clearance

    const tangent = new THREE.Vector3().subVectors(seg.p2, seg.p1).normalize()
    const yaw = Math.atan2(tangent.x, tangent.z)

    arrows.push({
      pos,
      yaw,
      distanceIndex: i
    })
  }

  return arrows
}
