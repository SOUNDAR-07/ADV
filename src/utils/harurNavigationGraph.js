/**
 * Dedicated Obstacle-Aware Harur Kingdom Navigation Graph (Phase 3F)
 * 
 * Provides:
 * - A* shortest path routing through Chapter 6: Kingdom of Harur
 * - Clean doorway routing through the palace grand entrance
 * - Waypoints connecting Arrival Courtyard, Royal Colonnade Walkway, Host Reunion,
 *   Birthday Celebration Hall, and Cake Table
 * - Sampling for 8-12m route previews and golden directional arrows
 */

import * as THREE from 'three'
import { getHarurGroundHeight } from './harurCollision.js'

export const HARUR_NAV_NODES = [
  // 0-1: Arrival Courtyard
  { id: 'harur_arrival', pos: new THREE.Vector3(0.0, 0.05, 2.0), neighbors: ['walkway_cp1'] },
  { id: 'walkway_cp1', pos: new THREE.Vector3(0.0, 0.05, 10.0), neighbors: ['harur_arrival', 'walkway_cp2'] },

  // 2-3: Royal Colonnade Walkway
  { id: 'walkway_cp2', pos: new THREE.Vector3(0.0, 0.05, 20.0), neighbors: ['walkway_cp1', 'walkway_cp3'] },
  { id: 'walkway_cp3', pos: new THREE.Vector3(0.0, 0.05, 28.0), neighbors: ['walkway_cp2', 'host_reunion'] },

  // 4: Host Reunion Spot in front of Palace Arch
  { id: 'host_reunion', pos: new THREE.Vector3(0.0, 0.08, 35.0), neighbors: ['walkway_cp3', 'palace_entrance'] },

  // 5-6: Palace Grand Entrance & Hall Foyer
  { id: 'palace_entrance', pos: new THREE.Vector3(0.0, 0.20, 39.0), neighbors: ['host_reunion', 'hall_entrance'] },
  { id: 'hall_entrance', pos: new THREE.Vector3(0.0, 0.25, 45.0), neighbors: ['palace_entrance', 'hall_center'] },

  // 7-8: Grand Celebration Hall & Stage Route
  { id: 'hall_center', pos: new THREE.Vector3(0.0, 0.25, 52.0), neighbors: ['hall_entrance', 'hall_red_carpet', 'cake_table_approach'] },
  { id: 'hall_red_carpet', pos: new THREE.Vector3(0.0, 0.25, 58.0), neighbors: ['hall_center', 'stage_stairs'] },
  { id: 'cake_table_approach', pos: new THREE.Vector3(0.0, 0.25, 56.5), neighbors: ['hall_center'] },
  { id: 'cake_table', pos: new THREE.Vector3(-4.0, 0.25, 58.0), neighbors: ['cake_table_approach'] },

  // 9: Royal Stage & Celebration Point at Host
  { id: 'stage_stairs', pos: new THREE.Vector3(0.0, 0.45, 65.5), neighbors: ['hall_red_carpet', 'harur_celebration_point'] },
  { id: 'harur_celebration_point', pos: new THREE.Vector3(0.0, 0.65, 68.0), neighbors: ['stage_stairs'] },
  { id: 'stage_center', pos: new THREE.Vector3(0.0, 0.65, 69.0), neighbors: ['harur_celebration_point'] }
]

class HarurNavigationGraph {
  constructor() {
    this.nodes = new Map()
    HARUR_NAV_NODES.forEach(n => this.nodes.set(n.id, n))
  }

  findNearestNode(point) {
    let best = null
    let bestDist = Infinity
    for (const [id, node] of this.nodes) {
      const d = point.distanceTo(node.pos)
      if (d < bestDist) {
        bestDist = d
        best = node
      }
    }
    return best
  }

  findShortestPath(startPos, endPos) {
    const startNode = this.findNearestNode(startPos)
    const endNode = this.findNearestNode(endPos)

    if (!startNode || !endNode) {
      return [startPos.clone(), endPos.clone()]
    }

    if (startNode.id === endNode.id) {
      return [startPos.clone(), endPos.clone()]
    }

    const openSet = new Set([startNode.id])
    const cameFrom = new Map()
    const gScore = new Map()
    const fScore = new Map()

    for (const id of this.nodes.keys()) {
      gScore.set(id, Infinity)
      fScore.set(id, Infinity)
    }

    gScore.set(startNode.id, 0)
    fScore.set(startNode.id, startNode.pos.distanceTo(endNode.pos))

    while (openSet.size > 0) {
      let currentId = null
      let lowestF = Infinity
      for (const id of openSet) {
        const score = fScore.get(id)
        if (score < lowestF) {
          lowestF = score
          currentId = id
        }
      }

      if (currentId === endNode.id) {
        const path = []
        let curr = currentId
        while (curr) {
          path.unshift(this.nodes.get(curr).pos.clone())
          curr = cameFrom.get(curr)
        }
        path[0] = startPos.clone()
        path.push(endPos.clone())
        return path
      }

      openSet.delete(currentId)
      const currentNode = this.nodes.get(currentId)

      for (const neighborId of currentNode.neighbors) {
        const neighbor = this.nodes.get(neighborId)
        if (!neighbor) continue

        const tentativeG = gScore.get(currentId) + currentNode.pos.distanceTo(neighbor.pos)
        if (tentativeG < gScore.get(neighborId)) {
          cameFrom.set(neighborId, currentId)
          gScore.set(neighborId, tentativeG)
          fScore.set(neighborId, tentativeG + neighbor.pos.distanceTo(endNode.pos))
          openSet.add(neighborId)
        }
      }
    }

    return [startPos.clone(), endPos.clone()]
  }
}

export const harurNavigationGraph = new HarurNavigationGraph()
