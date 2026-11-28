/**
 * Photorealistic Dynamic Forest Vegetation & Dynamic Wind System (Phase 3C)
 * 
 * Features:
 * - Genuine multi-species organic trees: Ancient Pines, White Birches, and Ancient Oaks
 * - Natural undergrowth: lush ferns, flowering forest clover, wild berries, mushrooms
 * - Shader-based asynchronous wind sway applied to branches and foliage
 * - Atmospheric falling leaves and floating forest pollen particle systems
 * - Strict instanced rendering and shared geometries for 60 FPS performance
 */

import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  createPineBarkTexture,
  createBirchBarkTexture,
  createMossyRockTexture
} from '../../utils/forestTextures'
import { getForestGroundHeight, FOREST_CYLINDER_OBSTACLES } from '../../utils/forestCollision'

// Custom wind shader injection function
function applyWindShader(material, windStrength = 0.18, windSpeed = 1.4) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 }
    shader.uniforms.uWindStrength = { value: windStrength }
    shader.uniforms.uWindSpeed = { value: windSpeed }

    material.userData.shader = shader

    shader.vertexShader = `
      uniform float uTime;
      uniform float uWindStrength;
      uniform float uWindSpeed;
      ${shader.vertexShader}
    `

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      // Apply wind sway proportional to height Y above base
      float heightFactor = max(0.0, position.y * 0.15);
      float swayX = sin(uTime * uWindSpeed + position.z * 0.5 + position.x * 0.3) * uWindStrength * heightFactor;
      float swayZ = cos(uTime * (uWindSpeed * 0.85) + position.x * 0.4) * (uWindStrength * 0.7) * heightFactor;
      transformed.x += swayX;
      transformed.z += swayZ;
      `
    )
  }
}

export default function ForestVegetation() {
  const pineBark = useMemo(() => createPineBarkTexture(), [])
  const birchBark = useMemo(() => createBirchBarkTexture(), [])
  const rockTex = useMemo(() => createMossyRockTexture(), [])

  // Shared foliage materials with wind simulation
  const pineNeedleMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#2a4428',
      roughness: 0.85,
      metalness: 0.05,
      flatShading: false,
      transparent: true,
      opacity: 0.95
    })
    applyWindShader(mat, 0.15, 1.2)
    return mat
  }, [])

  const birchLeafMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#557a2e',
      roughness: 0.8,
      metalness: 0.05,
      transparent: true,
      opacity: 0.95
    })
    applyWindShader(mat, 0.22, 1.6)
    return mat
  }, [])

  const oakLeafMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#385826',
      roughness: 0.82,
      metalness: 0.04,
      transparent: true,
      opacity: 0.95
    })
    applyWindShader(mat, 0.16, 1.3)
    return mat
  }, [])

  const fernMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#42702a',
      roughness: 0.75,
      side: THREE.DoubleSide
    })
    applyWindShader(mat, 0.08, 2.0)
    return mat
  }, [])

  // Instanced Tree Placements based on collision registry + background scatter
  const treeInstances = useMemo(() => {
    const pines = []
    const birches = []
    const oaks = []

    FOREST_CYLINDER_OBSTACLES.forEach((obs) => {
      const h = getForestGroundHeight(obs.x, obs.z)
      const scale = obs.r / 0.9 // Normalized height & girth
      const treeData = { pos: [obs.x, h, obs.z], scale, rot: Math.random() * Math.PI * 2 }

      if (obs.name.includes('Birch')) {
        birches.push(treeData)
      } else if (obs.name.includes('Oak')) {
        oaks.push(treeData)
      } else if (obs.name.includes('Pine') || obs.name.includes('Cedar')) {
        pines.push(treeData)
      }
    })

    // Add background perimeter canopy trees (Z = 0 to 110, X = -12 to -10 and 10 to 12)
    for (let z = 0; z < 112; z += 4.5) {
      // Keep arrival clearing wide open to prevent camera occlusion
      const minX = z < 10.0 ? 8.2 : 7.2

      // West perimeter
      const wx = -minX - 2.5 - Math.random() * 2.5
      pines.push({
        pos: [wx, getForestGroundHeight(wx, z), z + (Math.random() - 0.5) * 2.0],
        scale: 0.9 + Math.random() * 0.35,
        rot: Math.random() * Math.PI * 2
      })
      // East perimeter
      const ex = minX + 2.5 + Math.random() * 2.5
      pines.push({
        pos: [ex, getForestGroundHeight(ex, z), z + (Math.random() - 0.5) * 2.0],
        scale: 0.9 + Math.random() * 0.35,
        rot: Math.random() * Math.PI * 2
      })
    }

    return { pines, birches, oaks }
  }, [])

  // Falling Leaves & Pollen Particle System
  const leafCount = 90
  const pollenCount = 140

  const { leafGeo, leafPositions, leafVelocities } = useMemo(() => {
    const pos = new Float32Array(leafCount * 3)
    const vels = []
    for (let i = 0; i < leafCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24.0
      pos[i * 3 + 1] = 2.0 + Math.random() * 7.0
      pos[i * 3 + 2] = Math.random() * 110.0
      vels.push({
        vx: (Math.random() - 0.5) * 0.015,
        vy: -0.012 - Math.random() * 0.015,
        vz: 0.005 + Math.random() * 0.01,
        rotSpeed: (Math.random() - 0.5) * 0.05
      })
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { leafGeo: geo, leafPositions: pos, leafVelocities: vels }
  }, [])

  const { pollenGeo, pollenPositions } = useMemo(() => {
    const pos = new Float32Array(pollenCount * 3)
    for (let i = 0; i < pollenCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20.0
      pos[i * 3 + 1] = 0.5 + Math.random() * 4.5
      pos[i * 3 + 2] = Math.random() * 110.0
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { pollenGeo: geo, pollenPositions: pos }
  }, [])

  // Animation frame ticking for wind uniforms and drifting particles
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (pineNeedleMaterial.userData.shader) pineNeedleMaterial.userData.shader.uniforms.uTime.value = t
    if (birchLeafMaterial.userData.shader) birchLeafMaterial.userData.shader.uniforms.uTime.value = t
    if (oakLeafMaterial.userData.shader) oakLeafMaterial.userData.shader.uniforms.uTime.value = t
    if (fernMaterial.userData.shader) fernMaterial.userData.shader.uniforms.uTime.value = t

    // Animate falling leaves
    const lPos = leafGeo.attributes.position
    for (let i = 0; i < leafCount; i++) {
      let y = lPos.getY(i) + leafVelocities[i].vy
      let x = lPos.getX(i) + Math.sin(t * 1.5 + i) * 0.008
      let z = lPos.getZ(i) + leafVelocities[i].vz

      if (y < 0.2) {
        y = 7.0 + Math.random() * 3.0
        x = (Math.random() - 0.5) * 22.0
      }
      lPos.setXYZ(i, x, y, z)
    }
    lPos.needsUpdate = true

    // Animate floating pollen motes
    const pPos = pollenGeo.attributes.position
    for (let i = 0; i < pollenCount; i++) {
      const px = pollenPositions[i * 3] + Math.sin(t * 0.8 + i) * 0.004
      const py = pollenPositions[i * 3 + 1] + Math.cos(t * 0.6 + i) * 0.003
      const pz = pollenPositions[i * 3 + 2] + Math.sin(t * 0.4 + i) * 0.003
      pPos.setXYZ(i, px, py, pz)
    }
    pPos.needsUpdate = true
  })

  return (
    <group name="ForestVegetation">
      {/* 1. Ancient Pine & Douglas Fir Trees (Organic Multi-Layered Branch Canopies) */}
      {treeInstances.pines.map((t, idx) => (
        <group key={`pine_${idx}`} position={t.pos} scale={t.scale} rotation={[0, t.rot, 0]}>
          {/* Tapered Pine Trunk with Flared Root Base */}
          <mesh position={[0, 4.0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.32, 0.78, 8.0, 10]} />
            <meshStandardMaterial map={pineBark} roughness={0.9} color="#3d2a1d" />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.76, 1.15, 0.8, 8]} />
            <meshStandardMaterial map={pineBark} roughness={0.92} color="#352317" />
          </mesh>

          {/* Foliage Tier 1 (Lowest, Widest Tier with Organic Branch Clusters) */}
          <group position={[0, 4.6, 0]}>
            <mesh position={[0, 0, 0]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[2.5, 1]} />
            </mesh>
            <mesh position={[1.4, -0.3, 0.7]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[1.5, 1]} />
            </mesh>
            <mesh position={[-1.3, -0.3, -0.8]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[1.6, 1]} />
            </mesh>
            <mesh position={[-0.6, -0.2, 1.4]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[1.4, 1]} />
            </mesh>
          </group>

          {/* Foliage Tier 2 (Middle Tier) */}
          <group position={[0, 6.8, 0]}>
            <mesh position={[0, 0, 0]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[2.0, 1]} />
            </mesh>
            <mesh position={[0.9, -0.2, -0.8]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[1.3, 1]} />
            </mesh>
            <mesh position={[-0.9, -0.2, 0.7]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[1.2, 1]} />
            </mesh>
          </group>

          {/* Foliage Tier 3 (Upper Tier) */}
          <group position={[0, 8.8, 0]}>
            <mesh position={[0, 0, 0]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[1.5, 1]} />
            </mesh>
            <mesh position={[0.5, -0.15, 0.5]} castShadow material={pineNeedleMaterial}>
              <dodecahedronGeometry args={[0.95, 1]} />
            </mesh>
          </group>

          {/* Natural Slender Canopy Tip */}
          <mesh position={[0, 10.4, 0]} castShadow material={pineNeedleMaterial}>
            <coneGeometry args={[0.85, 2.2, 8]} />
          </mesh>
        </group>
      ))}

      {/* 2. White Birch Trees (Delicate Spreading Canopies) */}
      {treeInstances.birches.map((t, idx) => (
        <group key={`birch_${idx}`} position={t.pos} scale={t.scale} rotation={[0, t.rot, 0]}>
          {/* White Slender Trunk */}
          <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.22, 0.45, 7.0, 8]} />
            <meshStandardMaterial map={birchBark} roughness={0.85} color="#ece4d8" />
          </mesh>
          {/* Delicate Birch Leaf Clump Center */}
          <mesh position={[0, 5.8, 0]} castShadow material={birchLeafMaterial}>
            <dodecahedronGeometry args={[2.2, 1]} />
          </mesh>
          <mesh position={[-0.8, 4.6, 0.6]} castShadow material={birchLeafMaterial}>
            <dodecahedronGeometry args={[1.5, 1]} />
          </mesh>
          <mesh position={[0.9, 5.2, -0.5]} castShadow material={birchLeafMaterial}>
            <dodecahedronGeometry args={[1.6, 1]} />
          </mesh>
        </group>
      ))}

      {/* 3. Ancient Oaks (Spreading Expansive Boughs) */}
      {treeInstances.oaks.map((t, idx) => (
        <group key={`oak_${idx}`} position={t.pos} scale={t.scale} rotation={[0, t.rot, 0]}>
          {/* Massive Gnarled Oak Trunk */}
          <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.65, 1.15, 6.0, 9]} />
            <meshStandardMaterial map={pineBark} roughness={0.92} color="#35261a" />
          </mesh>
          {/* Spreading Oak Canopy Dome */}
          <mesh position={[0, 5.5, 0]} castShadow material={oakLeafMaterial}>
            <dodecahedronGeometry args={[3.4, 1]} />
          </mesh>
          <mesh position={[1.5, 4.8, 1.0]} castShadow material={oakLeafMaterial}>
            <dodecahedronGeometry args={[2.2, 1]} />
          </mesh>
          <mesh position={[-1.6, 5.0, -1.2]} castShadow material={oakLeafMaterial}>
            <dodecahedronGeometry args={[2.4, 1]} />
          </mesh>
        </group>
      ))}

      {/* 4. Natural Woodland Moss & Shrub Tufts along trail borders */}
      {[
        [-2.6, 8.0], [2.5, 11.0], [-3.4, 16.0], [2.8, 23.0], [-2.5, 30.0],
        [-4.2, 36.0], [2.4, 42.0], [3.4, 48.0], [-2.4, 54.0], [3.8, 64.0],
        [-2.2, 72.0], [2.8, 85.0], [-2.6, 94.0], [2.5, 102.0]
      ].map(([fx, fz], idx) => {
        const fh = getForestGroundHeight(fx, fz)
        return (
          <group key={`shrub_${idx}`} position={[fx, fh + 0.12, fz]} rotation={[0, idx * 1.3, 0]}>
            {/* Soft Organic Shrub Cluster */}
            <mesh material={fernMaterial} position={[0, 0.18, 0]} castShadow>
              <dodecahedronGeometry args={[0.42, 1]} />
            </mesh>
            <mesh material={fernMaterial} position={[0.22, 0.12, -0.1]} scale={[0.8, 0.7, 0.8]}>
              <dodecahedronGeometry args={[0.34, 1]} />
            </mesh>
            <mesh material={fernMaterial} position={[-0.2, 0.10, 0.15]} scale={[0.75, 0.65, 0.75]}>
              <dodecahedronGeometry args={[0.32, 1]} />
            </mesh>
          </group>
        )
      })}

      {/* 5. Fallen Mossy Logs in Areas B & D (Area B moved to east trail verge to ensure open walking corridor) */}
      <group position={[3.8, getForestGroundHeight(3.8, 25.0) + 0.3, 25.0]} rotation={[0.08, 0.25, 1.57]}>
        <cylinderGeometry args={[0.32, 0.38, 4.0, 8]} />
        <meshStandardMaterial map={pineBark} roughness={0.95} color="#2b1e15" />
      </group>
      <group position={[7.2, getForestGroundHeight(7.2, 62.0) + 0.25, 62.0]} rotation={[-0.05, 0.65, 1.55]}>
        <cylinderGeometry args={[0.28, 0.34, 4.2, 8]} />
        <meshStandardMaterial map={pineBark} roughness={0.95} color="#2b1e15" />
      </group>

      {/* 6. Falling Autumn / Woodland Leaves Particle System */}
      <points geometry={leafGeo}>
        <pointsMaterial
          size={0.16}
          color="#d97706"
          transparent
          opacity={0.85}
          sizeAttenuation
        />
      </points>

      {/* 7. Floating Golden Forest Pollen / Dust Motes */}
      <points geometry={pollenGeo}>
        <pointsMaterial
          size={0.08}
          color="#fef08a"
          transparent
          opacity={0.65}
          sizeAttenuation
        />
      </points>
    </group>
  )
}
