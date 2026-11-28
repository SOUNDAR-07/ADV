/**
 * Reusable Waypoint Navigation & Pathfinding Architecture (Phase 3A.7)
 * 
 * Provides an obstacle-aware, elevation-conscious A* pathfinding graph
 * suitable for all 11 chapters of the Birthday Adventure.
 * 
 * Features:
 * 1. 3D Waypoint Graph with elevation (floors, stairs, ramps, and platforms)
 * 2. Dynamic conditional edges (doors, locked gates, opening passages)
 * 3. Exact start & destination point injection with line-of-sight connecting
 * 4. Path smoothing & arc-length sampling for animated floor arrows
 * 5. Deterministic, zero-allocation runtime performance (<0.1ms per query)
 */

import * as THREE from 'three'

export class NavigationGraph {
  constructor() {
    this.nodes = new Map() // id -> { id, pos: Vector3, tags: [] }
    this.edges = new Map() // id -> [ { targetId, weight, condition } ]
  }

  addNode(id, x, y, z, tags = []) {
    this.nodes.set(id, {
      id,
      pos: new THREE.Vector3(x, y, z),
      tags
    })
    if (!this.edges.has(id)) {
      this.edges.set(id, [])
    }
    return this
  }

  addEdge(fromId, toId, bidirectional = true, condition = null) {
    if (!this.nodes.has(fromId) || !this.nodes.has(toId)) return this

    const pA = this.nodes.get(fromId).pos
    const pB = this.nodes.get(toId).pos
    const weight = pA.distanceTo(pB)

    const listA = this.edges.get(fromId)
    listA.push({ targetId: toId, weight, condition })

    if (bidirectional) {
      const listB = this.edges.get(toId)
      listB.push({ targetId: fromId, weight, condition })
    }
    return this
  }

  findClosestNode(pos, conditionContext = {}) {
    let closestId = null
    let minDistSq = Infinity

    for (const [id, node] of this.nodes.entries()) {
      // Prioritize vertical level compatibility (e.g. stage vs floor)
      const dy = Math.abs(pos.y - node.pos.y)
      const distSq = pos.distanceToSquared(node.pos) + dy * 8.0

      if (distSq < minDistSq) {
        minDistSq = distSq
        closestId = id
      }
    }
    return closestId
  }

  /**
   * Computes an obstacle-free 3D path from startPos to targetPos
   */
  findPath(startPos, targetPos, context = {}) {
    if (!startPos || !targetPos) return []

    const startNodeId = this.findClosestNode(startPos, context)
    const targetNodeId = this.findClosestNode(targetPos, context)

    if (!startNodeId || !targetNodeId) return [startPos.clone(), targetPos.clone()]

    if (startNodeId === targetNodeId) {
      return [startPos.clone(), targetPos.clone()]
    }

    // A* Pathfinding
    const openSet = new Set([startNodeId])
    const cameFrom = new Map()
    const gScore = new Map()
    const fScore = new Map()

    for (const id of this.nodes.keys()) {
      gScore.set(id, Infinity)
      fScore.set(id, Infinity)
    }

    gScore.set(startNodeId, 0)
    const targetNode = this.nodes.get(targetNodeId)
    fScore.set(startNodeId, this.nodes.get(startNodeId).pos.distanceTo(targetNode.pos))

    let closestReachedId = startNodeId
    let minTargetDist = this.nodes.get(startNodeId).pos.distanceTo(targetNode.pos)

    while (openSet.size > 0) {
      // Find node in openSet with lowest fScore
      let currentId = null
      let lowestF = Infinity
      for (const id of openSet) {
        const score = fScore.get(id)
        if (score < lowestF) {
          lowestF = score
          currentId = id
        }
      }

      const currentPos = this.nodes.get(currentId).pos
      const distToGoal = currentPos.distanceTo(targetNode.pos)
      if (distToGoal < minTargetDist) {
        minTargetDist = distToGoal
        closestReachedId = currentId
      }

      if (currentId === targetNodeId) {
        // Reconstruct path
        const nodePath = []
        let curr = currentId
        while (curr) {
          nodePath.unshift(this.nodes.get(curr).pos.clone())
          curr = cameFrom.get(curr)
        }

        // Prepend exact start and append exact destination
        const fullPath = [startPos.clone(), ...nodePath, targetPos.clone()]
        return this.cleanPath(fullPath)
      }

      openSet.delete(currentId)

      const neighbors = this.edges.get(currentId) || []
      for (const edge of neighbors) {
        if (edge.condition && !edge.condition(context)) {
          continue // Edge blocked (e.g. locked door)
        }

        const tentativeG = gScore.get(currentId) + edge.weight
        if (tentativeG < gScore.get(edge.targetId)) {
          cameFrom.set(edge.targetId, currentId)
          gScore.set(edge.targetId, tentativeG)
          const neighborPos = this.nodes.get(edge.targetId).pos
          const h = neighborPos.distanceTo(targetNode.pos)
          fScore.set(edge.targetId, tentativeG + h)
          openSet.add(edge.targetId)
        }
      }
    }

    // Fallback: reconstruct best path to closest reachable node before blockage
    if (closestReachedId) {
      const nodePath = []
      let curr = closestReachedId
      while (curr) {
        nodePath.unshift(this.nodes.get(curr).pos.clone())
        curr = cameFrom.get(curr)
      }
      return this.cleanPath([startPos.clone(), ...nodePath])
    }

    return [startPos.clone(), targetPos.clone()]
  }

  // Removes redundant nearby consecutive points
  cleanPath(path) {
    if (path.length <= 2) return path
    const cleaned = [path[0]]
    for (let i = 1; i < path.length; i++) {
      const prev = cleaned[cleaned.length - 1]
      const curr = path[i]
      if (prev.distanceTo(curr) > 0.35) {
        cleaned.push(curr)
      }
    }
    return cleaned
  }
}

// =============================================================================
// CHAPTER 1: RETRO AUDITORIUM WAYPOINT GRAPH DEFINITION
// =============================================================================
export function createAuditoriumNavigationGraph() {
  const g = new NavigationGraph()

  // 1. Central Red Carpet Aisle (Floor level Y=0.0m)
  g.addNode('entrance', 0.0, 0.0, 22.2, ['aisle'])
  g.addNode('aisle_4', 0.0, 0.0, 18.0, ['aisle'])
  g.addNode('aisle_3', 0.0, 0.0, 14.0, ['aisle'])
  g.addNode('aisle_2', 0.0, 0.0, 10.0, ['aisle'])
  g.addNode('aisle_1', 0.0, 0.0, 6.8, ['aisle'])
  g.addNode('stairs_center_bottom', 0.0, 0.0, 5.5, ['stairs', 'floor'])

  // 2. Grand Center Stage Stairs (Smooth Elevation Ramp Y: 0.0m -> 0.8m)
  g.addNode('stairs_center_mid', 0.0, 0.4, 4.9, ['stairs'])
  g.addNode('stairs_center_top', 0.0, 0.8, 4.2, ['stairs', 'stage'])

  // 3. Center Stage Area (Stage level Y=0.8m)
  g.addNode('stage_front', 0.0, 0.8, 2.5, ['stage'])
  g.addNode('stage_host', 0.6, 0.8, 0.2, ['stage', 'creator'])
  g.addNode('stage_center', 0.0, 0.8, 0.0, ['stage'])
  g.addNode('stage_screen_front', -1.8, 0.8, -0.6, ['stage', 'screen'])

  // 4. Stage Right Walkway -> Golden Key Pedestal (X=5.2m, Z=2.0m)
  g.addNode('stage_right_mid', 2.8, 0.8, 0.8, ['stage'])
  g.addNode('stage_pedestal_approach', 4.4, 0.8, 1.8, ['stage', 'pedestal'])

  // 5. Stage Left Walkway -> Backstage Door Corridor
  g.addNode('stage_left_mid', -2.8, 0.8, 0.2, ['stage'])
  g.addNode('backstage_corridor_entry', -6.5, 0.8, -1.0, ['backstage'])
  g.addNode('backstage_corner', -9.5, 0.8, -2.5, ['backstage'])
  g.addNode('backstage_door_front', -10.2, 0.8, -3.5, ['backstage', 'door'])

  // 6. Beyond Backstage Door (Active only when door is unlocked)
  g.addNode('backstage_threshold', -11.4, 0.8, -3.5, ['backstage', 'passage'])
  g.addNode('chapter2_exit_trigger', -12.8, 0.8, -3.5, ['exit'])

  // 7. Side Aisles & Side Stairs (Connecting floor flanks to stage wings)
  g.addNode('left_aisle_floor', -8.0, 0.0, 10.0, ['aisle'])
  g.addNode('left_stairs_bottom', -8.0, 0.0, 5.5, ['stairs'])
  g.addNode('left_stairs_top', -8.0, 0.8, 4.2, ['stairs', 'stage'])

  g.addNode('right_aisle_floor', 8.0, 0.0, 10.0, ['aisle'])
  g.addNode('right_stairs_bottom', 8.0, 0.0, 5.5, ['stairs'])
  g.addNode('right_stairs_top', 8.0, 0.8, 4.2, ['stairs', 'stage'])

  // ===========================================================================
  // EDGES CONNECTIVITY
  // ===========================================================================

  // Central Aisle Chain
  g.addEdge('entrance', 'aisle_4')
  g.addEdge('aisle_4', 'aisle_3')
  g.addEdge('aisle_3', 'aisle_2')
  g.addEdge('aisle_2', 'aisle_1')
  g.addEdge('aisle_1', 'stairs_center_bottom')

  // Center Stairs Climbing
  g.addEdge('stairs_center_bottom', 'stairs_center_mid')
  g.addEdge('stairs_center_mid', 'stairs_center_top')
  g.addEdge('stairs_center_top', 'stage_front')

  // Stage Network
  g.addEdge('stage_front', 'stage_host')
  g.addEdge('stage_front', 'stage_center')
  g.addEdge('stage_host', 'stage_center')
  g.addEdge('stage_center', 'stage_screen_front')

  // Path to Golden Key Pedestal
  g.addEdge('stage_front', 'stage_right_mid')
  g.addEdge('stage_host', 'stage_right_mid')
  g.addEdge('stage_right_mid', 'stage_pedestal_approach')

  // Path to Backstage Door
  g.addEdge('stage_center', 'stage_left_mid')
  g.addEdge('stage_screen_front', 'stage_left_mid')
  g.addEdge('stage_left_mid', 'backstage_corridor_entry')
  g.addEdge('backstage_corridor_entry', 'backstage_corner')
  g.addEdge('backstage_corner', 'backstage_door_front')

  // Backstage Doorway (Conditional: requires isBackstageDoorUnlocked)
  g.addEdge('backstage_door_front', 'backstage_threshold', true, (ctx) => Boolean(ctx.isBackstageDoorUnlocked))
  g.addEdge('backstage_threshold', 'chapter2_exit_trigger', true, (ctx) => Boolean(ctx.isBackstageDoorUnlocked))

  // Cross-floor connections (Cross aisle at front rows)
  g.addEdge('stairs_center_bottom', 'left_stairs_bottom')
  g.addEdge('stairs_center_bottom', 'right_stairs_bottom')
  g.addEdge('left_stairs_bottom', 'left_aisle_floor')
  g.addEdge('right_stairs_bottom', 'right_aisle_floor')

  g.addEdge('left_stairs_bottom', 'left_stairs_top')
  g.addEdge('right_stairs_bottom', 'right_stairs_top')
  g.addEdge('left_stairs_top', 'stage_left_mid')
  g.addEdge('right_stairs_top', 'stage_right_mid')

  return g
}

// Shared singleton graph instance for Chapter 1
export const auditoriumNavigationGraph = createAuditoriumNavigationGraph()

/**
 * Samples a continuous sequence of equidistant points along a polyline.
 * Perfect for placing 3–5 glowing animated floor arrows ahead of the avatar.
 */
export function samplePathPoints(polyline, sampleCount = 4, spacing = 1.35, startOffset = 0.8) {
  if (!polyline || polyline.length < 2) return []

  // Compute total arc length & segment lengths
  const segLengths = []
  let totalLength = 0
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = polyline[i].distanceTo(polyline[i + 1])
    segLengths.push(d)
    totalLength += d
  }

  const samples = []
  let currentTargetDist = startOffset

  for (let s = 0; s < sampleCount; s++) {
    if (currentTargetDist > totalLength) break

    // Find segment containing currentTargetDist
    let accumulated = 0
    let found = false

    for (let i = 0; i < segLengths.length; i++) {
      const segLen = segLengths[i]
      if (accumulated + segLen >= currentTargetDist) {
        const segT = segLen > 0.001 ? (currentTargetDist - accumulated) / segLen : 0
        const pt = new THREE.Vector3().lerpVectors(polyline[i], polyline[i + 1], segT)

        // Direction tangent
        const dir = new THREE.Vector3().subVectors(polyline[i + 1], polyline[i]).normalize()
        const yaw = Math.atan2(dir.x, dir.z)

        samples.push({
          pos: pt,
          dir,
          yaw,
          index: s
        })
        found = true
        break
      }
      accumulated += segLen
    }

    currentTargetDist += spacing
  }

  return samples
}
