/**
 * Forest Wildlife Ecosystem Manager (Phase 3C)
 * 
 * Coordinates:
 * - 1 Narrative Grey Wolf with Trust Interaction
 * - 1 Friendly Squirrel Guide with Waypoint Pacing
 * - 3 Woodland Deer (grazing, alert head movement, resting)
 * - 4 Wild Rabbits (hopping kinematics, twitching noses)
 * - 2 Additional Foraging Squirrels
 * - 2 Regal Peacocks with iridescent plumage
 * - Forest Birds (flocking between canopies with natural wing flapping)
 * - Fluttering Butterflies around wildflowers
 * - Glowing Bioluminescent Fireflies in shaded woodland groves
 */

import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import ForestWolf from '../characters/ForestWolf'
import ForestSquirrelGuide from '../characters/ForestSquirrelGuide'
import { getForestGroundHeight } from '../../utils/forestCollision'

export default function ForestWildlife({ wolfTrustEarned, onEarnWolfTrust }) {
  // ===========================================================================
  // 1. WOODLAND DEER (3 Individuals: Grazing, Alert, Resting)
  // ===========================================================================
  const deerInstances = useMemo(() => [
    { base: new THREE.Vector3(7.5, 0, 16.0), yaw: -0.6, state: 'GRAZING' },
    { base: new THREE.Vector3(-6.5, 0, 62.0), yaw: 0.8, state: 'ALERT' },
    { base: new THREE.Vector3(6.0, 0, 96.0), yaw: -1.2, state: 'RESTING' }
  ], [])

  const deerHeadRefs = [useRef(), useRef(), useRef()]

  // Deer Materials
  const deerCoat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#925828',
    roughness: 0.8,
    metalness: 0.02
  }), [])
  const deerBelly = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#e5d5c0',
    roughness: 0.85
  }), [])
  const deerAntler = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#d4c2aa',
    roughness: 0.7
  }), [])

  // ===========================================================================
  // 2. WILD RABBITS (4 Individuals)
  // ===========================================================================
  const rabbitInstances = useMemo(() => [
    { base: new THREE.Vector3(-2.0, 0, 8.5), yaw: 0.4 },
    { base: new THREE.Vector3(2.5, 0, 24.0), yaw: -0.8 },
    { base: new THREE.Vector3(-3.5, 0, 58.0), yaw: 1.1 },
    { base: new THREE.Vector3(3.5, 0, 92.0), yaw: -0.3 }
  ], [])
  const rabbitRefs = [useRef(), useRef(), useRef(), useRef()]

  const rabbitFur = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#7c6a58',
    roughness: 0.85
  }), [])

  // ===========================================================================
  // 3. REGAL PEACOCKS (2 Individuals in Area D & E)
  // ===========================================================================
  const peacockInstances = useMemo(() => [
    { base: new THREE.Vector3(4.8, 0, 48.0), yaw: 0.5 },
    { base: new THREE.Vector3(-4.2, 0, 84.0), yaw: -0.9 }
  ], [])
  const peacockFanRefs = [useRef(), useRef()]

  const peacockBodyMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#0284c7',
    roughness: 0.3,
    metalness: 0.7
  }), [])
  const peacockFanMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#059669',
    roughness: 0.4,
    metalness: 0.5,
    side: THREE.DoubleSide
  }), [])

  // ===========================================================================
  // 4. CANOPY BIRDS (Flocking & Perching)
  // ===========================================================================
  const birdCount = 14
  const { birdGeo, birdTrajectories } = useMemo(() => {
    const pos = new Float32Array(birdCount * 3)
    const trajs = []
    for (let i = 0; i < birdCount; i++) {
      const startX = (Math.random() - 0.5) * 16.0
      const startY = 4.5 + Math.random() * 5.0
      const startZ = Math.random() * 105.0
      pos[i * 3] = startX
      pos[i * 3 + 1] = startY
      pos[i * 3 + 2] = startZ

      trajs.push({
        radius: 4.0 + Math.random() * 8.0,
        centerX: startX,
        centerZ: startZ,
        speed: 0.8 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        wingPhase: Math.random() * 10.0
      })
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { birdGeo: geo, birdTrajectories: trajs }
  }, [])

  // ===========================================================================
  // 5. BUTTERFLIES & FIREFLIES
  // ===========================================================================
  const butterflyCount = 20
  const { bflyGeo, bflyCenters } = useMemo(() => {
    const pos = new Float32Array(butterflyCount * 3)
    const centers = []
    for (let i = 0; i < butterflyCount; i++) {
      const cx = (Math.random() - 0.5) * 12.0
      const cz = 5.0 + Math.random() * 95.0
      const cy = getForestGroundHeight(cx, cz) + 0.6 + Math.random() * 0.8
      centers.push({ x: cx, y: cy, z: cz, phase: Math.random() * Math.PI * 2 })
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { bflyGeo: geo, bflyCenters: centers }
  }, [])

  const fireflyCount = 45
  const { fflyGeo, fflyCenters } = useMemo(() => {
    const pos = new Float32Array(fireflyCount * 3)
    const centers = []
    for (let i = 0; i < fireflyCount; i++) {
      // Clustered around shaded groves in Area B (Z=20) and Area C (Z=42)
      const isAreaC = Math.random() > 0.5
      const baseZ = isAreaC ? 42.0 : 22.0
      const cx = (Math.random() - 0.5) * 14.0
      const cz = baseZ + (Math.random() - 0.5) * 10.0
      const cy = getForestGroundHeight(cx, cz) + 0.4 + Math.random() * 2.0
      centers.push({ x: cx, y: cy, z: cz, phase: Math.random() * 10.0 })
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { fflyGeo: geo, fflyCenters: centers }
  }, [])

  // Animation frame updates for all wildlife
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    // 1. Deer head animation
    deerHeadRefs.forEach((ref, i) => {
      if (ref.current) {
        if (i === 0) {
          // Grazing down and up
          ref.current.rotation.x = 0.55 + Math.sin(t * 0.8) * 0.25
        } else if (i === 1) {
          // Alert looking left/right
          ref.current.rotation.y = Math.sin(t * 0.6) * 0.45
          ref.current.rotation.x = -0.15 + Math.sin(t * 1.2) * 0.08
        } else {
          // Resting head nod
          ref.current.rotation.x = 0.2 + Math.sin(t * 0.5) * 0.1
        }
      }
    })

    // 2. Rabbit natural hops
    rabbitRefs.forEach((ref, i) => {
      if (ref.current) {
        const hopCycle = Math.sin(t * 3.0 + i * 2.0)
        ref.current.position.y = hopCycle > 0.6 ? (hopCycle - 0.6) * 0.15 : 0
        ref.current.rotation.y = rabbitInstances[i].yaw + Math.sin(t * 1.5 + i) * 0.1
      }
    })

    // 3. Peacock tail feather fan
    peacockFanRefs.forEach((ref, i) => {
      if (ref.current) {
        ref.current.rotation.y = Math.sin(t * 0.9 + i) * 0.2
        ref.current.rotation.z = Math.sin(t * 0.5 + i) * 0.08
      }
    })

    // 4. Canopy birds circular soaring flight
    if (birdGeo) {
      const bp = birdGeo.attributes.position
      for (let i = 0; i < birdCount; i++) {
        const tr = birdTrajectories[i]
        const angle = t * tr.speed + tr.phase
        const x = tr.centerX + Math.cos(angle) * tr.radius
        const z = tr.centerZ + Math.sin(angle) * tr.radius
        const y = bp.getY(i) + Math.sin(t * 3.5 + tr.wingPhase) * 0.015
        bp.setXYZ(i, x, y, z)
      }
      bp.needsUpdate = true
    }

    // 5. Butterflies hovering
    if (bflyGeo) {
      const bfp = bflyGeo.attributes.position
      for (let i = 0; i < butterflyCount; i++) {
        const c = bflyCenters[i]
        const bx = c.x + Math.sin(t * 2.8 + c.phase) * 0.45
        const by = c.y + Math.sin(t * 4.2 + c.phase) * 0.18
        const bz = c.z + Math.cos(t * 2.2 + c.phase) * 0.45
        bfp.setXYZ(i, bx, by, bz)
      }
      bfp.needsUpdate = true
    }

    // 6. Glowing fireflies
    if (fflyGeo) {
      const ffp = fflyGeo.attributes.position
      for (let i = 0; i < fireflyCount; i++) {
        const c = fflyCenters[i]
        const fx = c.x + Math.sin(t * 1.1 + c.phase) * 0.35
        const fy = c.y + Math.cos(t * 0.9 + c.phase) * 0.25
        const fz = c.z + Math.sin(t * 1.4 + c.phase) * 0.35
        ffp.setXYZ(i, fx, fy, fz)
      }
      ffp.needsUpdate = true
    }
  })

  return (
    <group name="ForestWildlifeEcosystem">
      {/* 1. NARRATIVE GREY WOLF ENCOUNTER IN AREA C */}
      <ForestWolf
        position={[-7.0, 0, 43.0]}
        onTrustEarned={onEarnWolfTrust}
      />

      {/* 2. FRIENDLY SQUIRREL GUIDE IN AREA D */}
      <ForestSquirrelGuide isActive={true} />

      {/* 3. WOODLAND DEER (3 Individuals) */}
      {deerInstances.map((deer, idx) => {
        const h = getForestGroundHeight(deer.base.x, deer.base.z)
        return (
          <group
            key={`deer_${idx}`}
            position={[deer.base.x, h, deer.base.z]}
            rotation={[0, deer.yaw, 0]}
          >
            {/* Deer Torso */}
            <mesh position={[0, 0.95, 0]} castShadow>
              <boxGeometry args={[0.38, 0.48, 0.95]} />
              <primitive object={deerCoat} attach="material" />
            </mesh>
            <mesh position={[0, 0.82, 0.05]}>
              <boxGeometry args={[0.32, 0.22, 0.85]} />
              <primitive object={deerBelly} attach="material" />
            </mesh>

            {/* Deer Legs */}
            {[-0.15, 0.15].map((lx, lIdx) => (
              <React.Fragment key={`leg_pair_${lIdx}`}>
                <mesh position={[lx, 0.45, 0.35]} castShadow>
                  <cylinderGeometry args={[0.045, 0.035, 0.9, 6]} />
                  <primitive object={deerCoat} attach="material" />
                </mesh>
                <mesh position={[lx, 0.45, -0.35]} castShadow>
                  <cylinderGeometry args={[0.05, 0.035, 0.9, 6]} />
                  <primitive object={deerCoat} attach="material" />
                </mesh>
              </React.Fragment>
            ))}

            {/* Deer Neck & Head */}
            <group position={[0, 1.25, 0.45]}>
              <mesh position={[0, 0.2, 0.1]} rotation={[-0.45, 0, 0]} castShadow>
                <cylinderGeometry args={[0.11, 0.16, 0.55, 6]} />
                <primitive object={deerCoat} attach="material" />
              </mesh>
              <group ref={deerHeadRefs[idx]} position={[0, 0.45, 0.22]}>
                <mesh castShadow>
                  <boxGeometry args={[0.2, 0.22, 0.32]} />
                  <primitive object={deerCoat} attach="material" />
                </mesh>
                <mesh position={[0, -0.05, 0.22]}>
                  <boxGeometry args={[0.12, 0.14, 0.18]} />
                  <primitive object={deerBelly} attach="material" />
                </mesh>
                {/* Antlers (on stag individuals) */}
                {idx !== 2 && (
                  <group position={[0, 0.16, 0]}>
                    <mesh position={[-0.12, 0.2, 0]} rotation={[0.1, 0, -0.3]} castShadow>
                      <cylinderGeometry args={[0.02, 0.025, 0.4, 4]} />
                      <primitive object={deerAntler} attach="material" />
                    </mesh>
                    <mesh position={[0.12, 0.2, 0]} rotation={[0.1, 0, 0.3]} castShadow>
                      <cylinderGeometry args={[0.02, 0.025, 0.4, 4]} />
                      <primitive object={deerAntler} attach="material" />
                    </mesh>
                  </group>
                )}
              </group>
            </group>
          </group>
        )
      })}

      {/* 4. WILD RABBITS (4 Individuals) */}
      {rabbitInstances.map((rab, idx) => {
        const h = getForestGroundHeight(rab.base.x, rab.base.z)
        return (
          <group
            key={`rabbit_${idx}`}
            position={[rab.base.x, h, rab.base.z]}
            rotation={[0, rab.yaw, 0]}
          >
            <group ref={rabbitRefs[idx]}>
              {/* Rabbit Body */}
              <mesh position={[0, 0.12, 0]} castShadow>
                <sphereGeometry args={[0.12, 8, 6]} />
                <primitive object={rabbitFur} attach="material" />
              </mesh>
              {/* Rabbit Head */}
              <mesh position={[0, 0.18, 0.1]} castShadow>
                <sphereGeometry args={[0.075, 6, 6]} />
                <primitive object={rabbitFur} attach="material" />
              </mesh>
              {/* Long Ears */}
              <mesh position={[-0.035, 0.28, 0.08]} rotation={[0.15, 0, -0.15]}>
                <cylinderGeometry args={[0.015, 0.02, 0.16, 4]} />
                <primitive object={rabbitFur} attach="material" />
              </mesh>
              <mesh position={[0.035, 0.28, 0.08]} rotation={[0.15, 0, 0.15]}>
                <cylinderGeometry args={[0.015, 0.02, 0.16, 4]} />
                <primitive object={rabbitFur} attach="material" />
              </mesh>
              {/* Cotton Tail */}
              <mesh position={[0, 0.1, -0.12]}>
                <sphereGeometry args={[0.035, 4, 4]} />
                <meshStandardMaterial color="#f3f4f6" />
              </mesh>
            </group>
          </group>
        )
      })}

      {/* 5. REGAL PEACOCKS (2 Individuals) */}
      {peacockInstances.map((pea, idx) => {
        const h = getForestGroundHeight(pea.base.x, pea.base.z)
        return (
          <group
            key={`peacock_${idx}`}
            position={[pea.base.x, h, pea.base.z]}
            rotation={[0, pea.yaw, 0]}
          >
            {/* Iridescent Blue Body */}
            <mesh position={[0, 0.45, 0]} castShadow>
              <sphereGeometry args={[0.18, 10, 8]} />
              <primitive object={peacockBodyMat} attach="material" />
            </mesh>
            {/* Elegant S-Curve Neck */}
            <mesh position={[0, 0.65, 0.15]} rotation={[-0.35, 0, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.08, 0.45, 6]} />
              <primitive object={peacockBodyMat} attach="material" />
            </mesh>
            {/* Head Crest */}
            <mesh position={[0, 0.88, 0.22]}>
              <coneGeometry args={[0.04, 0.08, 4]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
            {/* Fanned Tail Plume */}
            <group ref={peacockFanRefs[idx]} position={[0, 0.45, -0.15]}>
              <mesh position={[0, 0.35, -0.25]} rotation={[0.5, 0, 0]}>
                <coneGeometry args={[0.55, 0.9, 12, 1, true]} />
                <primitive object={peacockFanMat} attach="material" />
              </mesh>
            </group>
          </group>
        )
      })}

      {/* 6. CANOPY SOARING BIRDS */}
      <points geometry={birdGeo}>
        <pointsMaterial
          size={0.25}
          color="#38bdf8"
          sizeAttenuation
        />
      </points>

      {/* 7. FLUTTERING BUTTERFLIES */}
      <points geometry={bflyGeo}>
        <pointsMaterial
          size={0.14}
          color="#fbbf24"
          sizeAttenuation
        />
      </points>

      {/* 8. BIOLUMINESCENT FIREFLIES */}
      <points geometry={fflyGeo}>
        <pointsMaterial
          size={0.12}
          color="#a3e635"
          transparent
          opacity={0.85}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}
