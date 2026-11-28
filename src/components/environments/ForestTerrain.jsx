/**
 * Realistic Forest Terrain & Winding Dirt Trail Mesh (Phase 3C)
 * 
 * Implements:
 * - Undulating forest floor with natural elevation
 * - Winding packed-dirt trail passing through all 6 forest areas
 * - Rocky stream bed excavation
 * - Natural moss and soil blending
 */

import React, { useMemo } from 'react'
import * as THREE from 'three'
import {
  createForestFloorTexture,
  createForestTrailTexture,
  createMossyRockTexture
} from '../../utils/forestTextures'
import { getForestGroundHeight } from '../../utils/forestCollision'

export default function ForestTerrain() {
  const floorTexture = useMemo(() => createForestFloorTexture(), [])
  const trailTexture = useMemo(() => createForestTrailTexture(), [])
  const rockTexture = useMemo(() => createMossyRockTexture(), [])

  // Generate undulating terrain mesh with 120 x 180 grid segments
  const { geometry } = useMemo(() => {
    const width = 36   // X: -18 to +18
    const length = 120 // Z: -5 to +115
    const segX = 72
    const segZ = 120

    const geo = new THREE.PlaneGeometry(width, length, segX, segZ)
    geo.rotateX(-Math.PI / 2) // Orient horizontally

    const pos = geo.attributes.position
    // Align Z center so Z runs from -5 to 115
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const currentZ = pos.getZ(i)
      const worldZ = currentZ + 55.0 // Shift plane center
      pos.setZ(i, worldZ)

      const h = getForestGroundHeight(x, worldZ)
      pos.setY(i, h)
    }

    geo.computeVertexNormals()
    return { geometry: geo }
  }, [])

  // Winding dirt trail ribbon mesh following path waypoints
  const trailGeometry = useMemo(() => {
    const curvePoints = [
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.0, 0.0, 6.0),
      new THREE.Vector3(-1.0, 0.0, 14.0),
      new THREE.Vector3(-2.5, 0.0, 20.0),
      new THREE.Vector3(-0.5, 0.0, 28.0),
      new THREE.Vector3(-2.2, 0.0, 35.0),
      new THREE.Vector3(-3.0, 0.0, 39.0),
      new THREE.Vector3(-1.0, 0.0, 46.0),
      new THREE.Vector3(1.8, 0.0, 52.0),
      new THREE.Vector3(4.5, 0.0, 60.0),
      new THREE.Vector3(2.0, 0.0, 70.0),
      new THREE.Vector3(1.0, 0.0, 74.0), // Bridge approach
      new THREE.Vector3(1.0, 0.0, 82.0), // Bridge exit
      new THREE.Vector3(1.0, 0.0, 86.0),
      new THREE.Vector3(0.5, 0.0, 94.0),
      new THREE.Vector3(0.0, 0.0, 102.0),
      new THREE.Vector3(0.0, 0.0, 108.0)
    ]

    const curve = new THREE.CatmullRomCurve3(curvePoints)
    const samples = curve.getPoints(90)
    const trailW = 1.65

    const vertices = []
    const uvs = []
    const indices = []

    for (let i = 0; i < samples.length; i++) {
      const p = samples[i]
      const nextP = samples[Math.min(samples.length - 1, i + 1)]
      const tangent = new THREE.Vector3().subVectors(nextP, p).normalize()
      if (tangent.lengthSq() < 0.0001) tangent.set(0, 0, 1)

      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize()

      const leftP = new THREE.Vector3().addVectors(p, normal.clone().multiplyScalar(-trailW * 0.5))
      const rightP = new THREE.Vector3().addVectors(p, normal.clone().multiplyScalar(trailW * 0.5))

      leftP.y = getForestGroundHeight(leftP.x, leftP.z) + 0.015
      rightP.y = getForestGroundHeight(rightP.x, rightP.z) + 0.015

      vertices.push(leftP.x, leftP.y, leftP.z)
      vertices.push(rightP.x, rightP.y, rightP.z)

      const v = (i / samples.length) * 16.0
      uvs.push(0, v)
      uvs.push(1, v)

      if (i < samples.length - 1) {
        const row = i * 2
        indices.push(row, row + 1, row + 2)
        indices.push(row + 1, row + 3, row + 2)
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }, [])

  return (
    <group name="ForestTerrain">
      {/* 1. Primary Undulating Forest Ground */}
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial
          map={floorTexture}
          roughness={0.92}
          metalness={0.05}
          color="#8b9580"
        />
      </mesh>

      {/* 2. Natural Winding Dirt Trail Overlay */}
      <mesh geometry={trailGeometry} receiveShadow>
        <meshStandardMaterial
          map={trailTexture}
          roughness={0.88}
          metalness={0.02}
          color="#9e8a75"
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* 3. Mountain Ridge & Rocky Bluffs along Perimeters */}
      {/* West Rock Ridge */}
      <mesh position={[-14.5, 3.5, 45]} receiveShadow castShadow>
        <boxGeometry args={[4.5, 7.0, 80]} />
        <meshStandardMaterial map={rockTexture} roughness={0.9} color="#7a7872" />
      </mesh>
      {/* East Rock Ridge */}
      <mesh position={[14.5, 3.0, 50]} receiveShadow castShadow>
        <boxGeometry args={[4.5, 6.0, 90]} />
        <meshStandardMaterial map={rockTexture} roughness={0.9} color="#787a74" />
      </mesh>

      {/* 4. Wolf Territory Ancient Boulder Ring */}
      <mesh position={[-8.0, 1.8, 45.0]} rotation={[0.2, 0.4, -0.1]} receiveShadow castShadow>
        <dodecahedronGeometry args={[2.4, 1]} />
        <meshStandardMaterial map={rockTexture} roughness={0.88} color="#6e726b" />
      </mesh>
      <mesh position={[-4.5, 1.4, 47.5]} rotation={[-0.1, 0.8, 0.2]} receiveShadow castShadow>
        <dodecahedronGeometry args={[1.9, 1]} />
        <meshStandardMaterial map={rockTexture} roughness={0.88} color="#757870" />
      </mesh>
    </group>
  )
}
