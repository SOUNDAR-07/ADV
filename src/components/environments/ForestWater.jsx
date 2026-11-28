/**
 * Animated Forest Stream, Cascading Waterfall & Wooden Footbridge (Phase 3C)
 * 
 * Features:
 * - Directionally flowing mountain stream with animated UV ripples
 * - Cascading vertical waterfall mesh with scrolling water foam and impact apron
 * - Rising waterfall mist particles
 * - Realistic rustic wooden footbridge with individual planks and rope railings
 * - Animated hovering dragonflies over the water surface
 */

import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  createRiverNormalMap,
  createBridgeWoodTexture,
  createMossyRockTexture
} from '../../utils/forestTextures'

export default function ForestWater() {
  const normalMap = useMemo(() => createRiverNormalMap(), [])
  const woodTexture = useMemo(() => createBridgeWoodTexture(), [])
  const rockTexture = useMemo(() => createMossyRockTexture(), [])

  const riverMatRef = useRef()
  const waterfallMatRef = useRef()
  const mistPointsRef = useRef()

  // Waterfall Mist Particle Geometry
  const mistCount = 75
  const { mistGeo, mistVelocities } = useMemo(() => {
    const pos = new Float32Array(mistCount * 3)
    const vels = []
    for (let i = 0; i < mistCount; i++) {
      pos[i * 3] = -11.5 + (Math.random() - 0.5) * 3.5 // X around waterfall base
      pos[i * 3 + 1] = 0.1 + Math.random() * 2.5      // Y rising height
      pos[i * 3 + 2] = 77.5 + (Math.random() - 0.5) * 4.0 // Z stream pool
      vels.push({
        vx: 0.005 + Math.random() * 0.008,
        vy: 0.008 + Math.random() * 0.012,
        vz: (Math.random() - 0.5) * 0.006
      })
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { mistGeo: geo, mistVelocities: vels }
  }, [])

  // Dragonflies over the stream
  const dragonflyPositions = [
    { base: new THREE.Vector3(-4.0, 0.45, 76.5), phase: 0 },
    { base: new THREE.Vector3(5.5, 0.5, 78.5), phase: 2.1 },
    { base: new THREE.Vector3(-1.5, 0.6, 79.5), phase: 4.3 }
  ]
  const dragonflyRefs = [useRef(), useRef(), useRef()]

  // Frame loop for water scrolling, mist particle rise, and dragonfly hovering
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    // 1. River Normal Map UV scroll (diagonal stream flow)
    if (normalMap) {
      normalMap.offset.x = (t * 0.08) % 1.0
      normalMap.offset.y = (t * 0.14) % 1.0
    }

    // 2. Waterfall vertical displacement
    if (waterfallMatRef.current && waterfallMatRef.current.map) {
      waterfallMatRef.current.map.offset.y = (-t * 0.65) % 1.0
    }

    // 3. Mist particles rising from plunge pool
    if (mistGeo) {
      const p = mistGeo.attributes.position
      for (let i = 0; i < mistCount; i++) {
        let x = p.getX(i) + mistVelocities[i].vx
        let y = p.getY(i) + mistVelocities[i].vy
        let z = p.getZ(i) + mistVelocities[i].vz

        if (y > 3.0) {
          y = 0.15
          x = -11.5 + (Math.random() - 0.5) * 3.5
          z = 77.5 + (Math.random() - 0.5) * 4.0
        }
        p.setXYZ(i, x, y, z)
      }
      p.needsUpdate = true
    }

    // 4. Hovering dragonflies
    dragonflyPositions.forEach((df, i) => {
      const ref = dragonflyRefs[i]
      if (ref.current) {
        ref.current.position.x = df.base.x + Math.sin(t * 2.5 + df.phase) * 0.75
        ref.current.position.y = df.base.y + Math.cos(t * 4.0 + df.phase) * 0.12
        ref.current.position.z = df.base.z + Math.cos(t * 1.8 + df.phase) * 0.65
        ref.current.rotation.y = Math.sin(t * 2.0 + df.phase) * 0.8
      }
    })
  })

  // Wooden Footbridge Planks: 22 planks across Z = 74.0 to 82.0
  const bridgePlanks = useMemo(() => {
    const planks = []
    const startZ = 74.2
    const endZ = 81.8
    const count = 22
    const step = (endZ - startZ) / count

    for (let i = 0; i < count; i++) {
      const z = startZ + i * step
      const t = (z - 74.0) / 8.0
      const y = Math.sin(t * Math.PI) * 0.16 + 0.28 // Matches bridge collision arc
      planks.push({ z, y, pitch: (t - 0.5) * -0.15 })
    }
    return planks
  }, [])

  return (
    <group name="ForestWater">
      {/* =================================================================== */}
      {/* 1. FRESHWATER STREAM (Flowing across Z in [75.5, 80.5])            */}
      {/* =================================================================== */}
      <mesh position={[0, -0.05, 78.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 6.5, 32, 16]} />
        <meshStandardMaterial
          ref={riverMatRef}
          color="#1e3a38"
          roughness={0.12}
          metalness={0.88}
          normalMap={normalMap}
          normalScale={new THREE.Vector2(0.35, 0.35)}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Stream Bed Riverbed Pebbles under shallow water */}
      <mesh position={[0, -0.28, 78.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[32, 7.0]} />
        <meshStandardMaterial color="#2d2820" roughness={0.95} />
      </mesh>

      {/* Wet Riverbed Rocks along banks */}
      {[-8.5, -4.5, -2.0, 3.8, 6.2, 9.5].map((rx, idx) => (
        <mesh key={`river_rock_${idx}`} position={[rx, 0.05, 76.2 + (idx % 2) * 3.5]} scale={0.7 + (idx % 3) * 0.25} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.85, 1]} />
          <meshStandardMaterial map={rockTexture} roughness={0.5} metalness={0.2} color="#3c4240" />
        </mesh>
      ))}

      {/* =================================================================== */}
      {/* 2. CASCADING FOREST WATERFALL (At West Cliff X = -12.0)            */}
      {/* =================================================================== */}
      {/* Vertical Rocky Bluff */}
      <mesh position={[-13.5, 3.5, 78.0]} castShadow receiveShadow>
        <boxGeometry args={[4.0, 7.5, 8.5]} />
        <meshStandardMaterial map={rockTexture} roughness={0.85} color="#585c56" />
      </mesh>

      {/* Cascading Water Curtain */}
      <mesh position={[-11.4, 2.2, 78.0]} rotation={[0, Math.PI / 2, -0.08]}>
        <planeGeometry args={[3.2, 4.8, 8, 16]} />
        <meshStandardMaterial
          ref={waterfallMatRef}
          color="#d1fae5"
          roughness={0.25}
          metalness={0.75}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* Waterfall Impact Splash Apron */}
      <mesh position={[-11.2, -0.02, 78.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 2.6, 24]} />
        <meshStandardMaterial color="#ecfdf5" roughness={0.3} transparent opacity={0.7} />
      </mesh>

      {/* Waterfall Mist Particle Spray */}
      <points geometry={mistGeo} ref={mistPointsRef}>
        <pointsMaterial
          size={0.28}
          color="#e0f2fe"
          transparent
          opacity={0.45}
          sizeAttenuation
        />
      </points>

      {/* =================================================================== */}
      {/* 3. SAFE WOODEN FOOTBRIDGE (Spans Z in [74.0, 82.0] at X = 1.0)     */}
      {/* =================================================================== */}
      <group position={[1.0, 0, 0]}>
        {/* Longitudinal Timber Support Beams */}
        <mesh position={[-0.8, 0.22, 78.0]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 0.22, 8.2]} />
          <meshStandardMaterial map={woodTexture} roughness={0.9} color="#453325" />
        </mesh>
        <mesh position={[0.8, 0.22, 78.0]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 0.22, 8.2]} />
          <meshStandardMaterial map={woodTexture} roughness={0.9} color="#453325" />
        </mesh>

        {/* Bridge Timber Support Pilings Driven into Stream */}
        {[-0.8, 0.8].map((px, pIdx) => (
          <React.Fragment key={`piling_${pIdx}`}>
            <mesh position={[px, 0.0, 75.5]} castShadow receiveShadow>
              <cylinderGeometry args={[0.12, 0.14, 1.2, 8]} />
              <meshStandardMaterial map={woodTexture} roughness={0.95} color="#35261b" />
            </mesh>
            <mesh position={[px, 0.0, 80.5]} castShadow receiveShadow>
              <cylinderGeometry args={[0.12, 0.14, 1.2, 8]} />
              <meshStandardMaterial map={woodTexture} roughness={0.95} color="#35261b" />
            </mesh>
          </React.Fragment>
        ))}

        {/* Individual Weathered Bridge Planks */}
        {bridgePlanks.map((plank, idx) => (
          <mesh
            key={`plank_${idx}`}
            position={[0, plank.y, plank.z]}
            rotation={[plank.pitch, 0, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.9, 0.08, 0.32]} />
            <meshStandardMaterial map={woodTexture} roughness={0.88} color="#5a422e" />
          </mesh>
        ))}

        {/* Timber Handrail Upright Posts */}
        {[74.5, 76.5, 78.0, 79.5, 81.5].map((pz, idx) => {
          const t = (pz - 74.0) / 8.0
          const py = Math.sin(t * Math.PI) * 0.16 + 0.28
          return (
            <React.Fragment key={`post_${idx}`}>
              {/* West Railing Post */}
              <mesh position={[-0.95, py + 0.5, pz]} castShadow>
                <cylinderGeometry args={[0.06, 0.07, 1.0, 6]} />
                <meshStandardMaterial map={woodTexture} roughness={0.9} color="#3d2d20" />
              </mesh>
              {/* East Railing Post */}
              <mesh position={[0.95, py + 0.5, pz]} castShadow>
                <cylinderGeometry args={[0.06, 0.07, 1.0, 6]} />
                <meshStandardMaterial map={woodTexture} roughness={0.9} color="#3d2d20" />
              </mesh>
            </React.Fragment>
          )
        })}

        {/* Rope Handrails */}
        <mesh position={[-0.95, 0.85, 78.0]} castShadow>
          <boxGeometry args={[0.08, 0.08, 7.8]} />
          <meshStandardMaterial color="#856847" roughness={0.95} />
        </mesh>
        <mesh position={[0.95, 0.85, 78.0]} castShadow>
          <boxGeometry args={[0.08, 0.08, 7.8]} />
          <meshStandardMaterial color="#856847" roughness={0.95} />
        </mesh>
      </group>

      {/* =================================================================== */}
      {/* 4. HOVERING DRAGONFLIES                                            */}
      {/* =================================================================== */}
      {dragonflyPositions.map((df, i) => (
        <group key={`df_${i}`} ref={dragonflyRefs[i]} position={df.base.toArray()}>
          {/* Slender iridescent body */}
          <mesh>
            <cylinderGeometry args={[0.02, 0.015, 0.22, 6]} />
            <meshStandardMaterial color="#06b6d4" roughness={0.2} metalness={0.8} />
          </mesh>
          {/* Translucent Wings */}
          <mesh position={[0, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.01, 0.35, 0.08]} />
            <meshStandardMaterial color="#e0f2fe" transparent opacity={0.65} roughness={0.1} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
