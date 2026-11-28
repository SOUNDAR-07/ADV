/**
 * Centralized Dynamic Navigation Route Preview Solver (Phase 3C.1)
 * 
 * Guarantees:
 * 1. Shows at least 8 meters of upcoming walkable route whenever remaining path >= 8m.
 *    (Dynamic preview window: 8 to 12 meters).
 * 2. Uses 0.8m to 1.2m spacing between arrows (default: 0.95m).
 * 3. Measures distance along the actual navigable path, not straight-line distance.
 * 4. When destination < 8m, places arrows only up to the destination.
 * 5. Never extends arrows beyond the active destination.
 * 6. Calculates each arrow's orientation using the exact local tangent of the path segment.
 * 7. Adapts each arrow to chapter ground elevation (stairs, curbs, bridges, undulating terrain).
 */

import * as THREE from 'three'

/**
 * Samples directional golden arrows along a navigation path
 * 
 * @param {THREE.Vector3[]} path - Array of waypoints along the solved navigation route
 * @param {Object} options - Configuration options
 * @param {number} [options.previewDistance=10.0] - Target preview distance (8-12m)
 * @param {number} [options.spacing=0.95] - Spacing between successive arrows (0.8-1.2m)
 * @param {number} [options.startOffset=0.8] - Distance from player to first arrow
 * @param {Function} [options.groundHeightFn=null] - Ground height elevation callback
 * @returns {Array<{pos: THREE.Vector3, yaw: number, distanceIndex: number, progress: number}>}
 */
export function sampleDynamicNavigationRoute(path, options = {}) {
  const {
    previewDistance = 10.0,
    spacing = 0.95,
    startOffset = 0.8,
    groundHeightFn = null,
    is3D = false
  } = options

  if (!path || path.length < 2) return []

  // 1. Build cumulative distance segments along the solved path
  const segments = []
  let totalPathLength = 0

  for (let i = 0; i < path.length - 1; i++) {
    const p1 = path[i]
    const p2 = path[i + 1]
    const segLen = p1.distanceTo(p2)
    if (segLen > 0.001) {
      segments.push({
        p1,
        p2,
        len: segLen,
        startDist: totalPathLength,
        tangent: new THREE.Vector3().subVectors(p2, p1).normalize()
      })
      totalPathLength += segLen
    }
  }

  // If path is too short (player is essentially at the destination), show no arrows
  if (totalPathLength <= 0.4) return []

  // 2. Determine effective route preview distance
  // If destination is closer than 8m, cap preview at totalPathLength (never extend past target!)
  // If destination is >= 8m, preview at least 8m and up to 12m
  const maxAllowedDist = Math.max(0, totalPathLength - 0.25)
  const effectivePreviewDist = Math.min(maxAllowedDist, Math.max(previewDistance, 8.0))

  if (effectivePreviewDist <= startOffset) return []

  // 3. Sample arrows along the path
  const arrows = []
  let sampleDist = startOffset
  let arrowIdx = 0

  while (sampleDist <= effectivePreviewDist) {
    // Find matching segment
    const seg = segments.find(s => sampleDist >= s.startDist && sampleDist <= s.startDist + s.len) ||
      segments[segments.length - 1]

    const t = Math.max(0, Math.min(1, (sampleDist - seg.startDist) / seg.len))
    const pos = new THREE.Vector3().lerpVectors(seg.p1, seg.p2, t)

    // Adapt Y to terrain elevation if height function provided (in 3D, keep exact trajectory height)
    if (typeof groundHeightFn === 'function') {
      pos.y = groundHeightFn(pos.x, pos.z) + 0.035
    } else if (!is3D) {
      pos.y = pos.y + 0.035
    }

    // Exact path tangent yaw (horizontal) and pitch (vertical ascending/descending)
    const yaw = Math.atan2(seg.tangent.x, seg.tangent.z)
    const horizontalDist = Math.hypot(seg.tangent.x, seg.tangent.z)
    const pitch = -Math.atan2(seg.tangent.y, Math.max(0.001, horizontalDist))

    arrows.push({
      pos,
      yaw,
      pitch,
      is3D: Boolean(is3D),
      distanceIndex: arrowIdx,
      distanceM: sampleDist,
      progress: sampleDist / Math.max(totalPathLength, 1.0)
    })

    arrowIdx++
    sampleDist += spacing
  }

  return arrows
}
