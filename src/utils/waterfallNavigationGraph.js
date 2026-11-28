/**
 * Dedicated Obstacle-Aware Waterfall & Cottage Navigation Graph (Phase 3E)
 * 
 * Provides:
 * - A* shortest path routing through Chapter 5: The Enchanted Waterfall
 * - Clean doorway routing into and out of the mysterious wooden cottage
 * - Elevation-aware waypoints connecting riverbank, cottage, mountain trail, and secret cavern
 * - Sampling for 8-12m route previews and golden directional arrows
 */

import * as THREE from 'three'
import { getWaterfallGroundHeight } from './waterfallCollision.js'

export const WATERFALL_NAV_NODES = [
  // 0-1: Riverbank Arrival Clearing
  { id: 'waterfall_arrival', pos: new THREE.Vector3(0.0, 0.05, 2.0), neighbors: ['riverbank_cp1'] },
  { id: 'riverbank_cp1', pos: new THREE.Vector3(0.0, 0.06, 6.0), neighbors: ['waterfall_arrival', 'trail_mid_1'] },

  // 2-3: Riverside Trail
  { id: 'trail_mid_1', pos: new THREE.Vector3(0.5, 0.08, 14.0), neighbors: ['riverbank_cp1', 'trail_mid_2'] },
  { id: 'trail_mid_2', pos: new THREE.Vector3(-0.5, 0.12, 22.0), neighbors: ['trail_mid_1', 'cottage_porch'] },

  // 4-8: Wooden Cottage
  { id: 'cottage_porch', pos: new THREE.Vector3(0.0, 0.20, 31.5), neighbors: ['trail_mid_2', 'waterfall_cottage_approach', 'waterfall_cottage'] },
  { id: 'waterfall_cottage_approach', pos: new THREE.Vector3(0.0, 0.20, 31.5), neighbors: ['trail_mid_2', 'cottage_porch', 'waterfall_cottage'] },
  { id: 'waterfall_cottage', pos: new THREE.Vector3(0.0, 0.25, 33.0), neighbors: ['cottage_porch', 'waterfall_cottage_approach', 'cottage_interior_entry'] },
  { id: 'cottage_interior_entry', pos: new THREE.Vector3(0.0, 0.25, 34.8), neighbors: ['waterfall_cottage', 'waterfall_wand'] },
  { id: 'waterfall_wand', pos: new THREE.Vector3(0.0, 0.25, 36.2), neighbors: ['cottage_interior_entry', 'cottage_rear_exit'] },
  { id: 'cottage_rear_exit', pos: new THREE.Vector3(0.0, 0.25, 42.0), neighbors: ['waterfall_wand', 'cottage_rear_porch', 'waterfall_cottage_exit'] },
  { id: 'cottage_rear_porch', pos: new THREE.Vector3(0.0, 0.28, 43.2), neighbors: ['cottage_rear_exit', 'waterfall_cottage_exit', 'outdoor_transformation', 'mountain_trail_1'] },
  { id: 'waterfall_cottage_exit', pos: new THREE.Vector3(0.0, 0.28, 43.0), neighbors: ['cottage_rear_exit', 'cottage_rear_porch', 'outdoor_transformation', 'mountain_trail_1'] },

  // Outdoor Magical Transformation Point & Queen Lara Meeting (Phase 3E.4.5)
  { id: 'outdoor_transformation', pos: new THREE.Vector3(0.0, 0.38, 47.0), neighbors: ['cottage_rear_porch', 'waterfall_cottage_exit', 'lara_dialogue', 'mountain_trail_1'] },
  { id: 'lara_dialogue', pos: new THREE.Vector3(0.0, 0.43, 49.0), neighbors: ['outdoor_transformation', 'mountain_trail_1'] },

  // 9-11: Mountain Trail to Waterfall
  { id: 'mountain_trail_1', pos: new THREE.Vector3(0.8, 0.45, 50.0), neighbors: ['outdoor_transformation', 'lara_dialogue', 'cottage_rear_porch', 'mountain_trail_2'] },
  { id: 'mountain_trail_2', pos: new THREE.Vector3(-0.5, 0.70, 60.0), neighbors: ['mountain_trail_1', 'waterfall_approach'] },
  { id: 'waterfall_approach', pos: new THREE.Vector3(0.0, 0.90, 67.5), neighbors: ['mountain_trail_2', 'waterfall_secret_cave'] },

  // 12-14: Secret Waterfall Cavern & Departure Portal
  { id: 'waterfall_secret_cave', pos: new THREE.Vector3(0.0, 0.96, 72.0), neighbors: ['waterfall_approach', 'cavern_mid'] },
  { id: 'cavern_mid', pos: new THREE.Vector3(0.0, 0.98, 76.0), neighbors: ['waterfall_secret_cave', 'portal_harur_kingdom'] },
  { id: 'portal_harur_kingdom', pos: new THREE.Vector3(0.0, 1.0, 80.0), neighbors: ['cavern_mid'] }
]

class WaterfallNavigationGraph {
  constructor() {
    this.nodes = new Map()
    WATERFALL_NAV_NODES.forEach(n => {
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

    // A* algorithm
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
        // Reconstruct path
        const path = [endPos.clone()]
        let curr = currentId
        while (cameFrom.has(curr)) {
          path.unshift(this.nodes.get(curr).pos.clone())
          curr = cameFrom.get(curr)
        }
        path.unshift(startPos.clone())

        // Ensure ground height is adapted
        path.forEach(p => {
          p.y = getWaterfallGroundHeight(p.x, p.z)
        })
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

export const waterfallNavigationGraph = new WaterfallNavigationGraph()
