/**
 * Living Beach Environment for Chapter 4 (Phase 3D)
 * 
 * Contains:
 * - Golden sand dunes with natural slope and shoreline curve
 * - Coconut palm trees with wind-animated canopies
 * - Coastal boulders, driftwood, and scattered seashells
 * - Small decorative crabs scuttling on the sand (non-blocking)
 * - Wooden adventure pier with railings extending into shallow water
 */

import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getCoastalGroundHeight, COASTAL_CYLINDER_OBSTACLES } from '../../utils/oceanCollision'

export default function BeachEnvironment() {
  const palmFoliageRef = useRef([])
  const crabsRef = useRef([])

  // Procedural palm tree positions
  const palmTrees = useMemo(() => [
    { x: -5.0, z: 3.5, scale: 1.15, rot: 0.15 },
    { x: -7.0, z: 10.0, scale: 1.05, rot: -0.2 },
    { x: 5.2, z: 4.0, scale: 1.1, rot: 0.25 },
    { x: 7.5, z: 11.5, scale: 1.2, rot: -0.18 },
    { x: -9.5, z: 18.0, scale: 0.95, rot: 0.12 },
    { x: 9.0, z: 19.5, scale: 1.0, rot: -0.22 }
  ], [])

  // Decorative scuttling crabs
  const crabs = useMemo(() => [
    { baseX: -3.5, baseZ: 14.0, speed: 0.8, range: 1.2 },
    { baseX: 4.0, baseZ: 12.0, speed: 0.9, range: 1.5 },
    { baseX: -6.0, baseZ: 21.0, speed: 0.7, range: 1.0 },
    { baseX: 5.5, baseZ: 22.0, speed: 0.85, range: 1.3 }
  ], [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()

    // 1. Wind rustle in palm fronds
    palmFoliageRef.current.forEach((mesh, idx) => {
      if (mesh) {
        mesh.rotation.z = Math.sin(t * 1.5 + idx) * 0.06
        mesh.rotation.x = Math.cos(t * 1.2 + idx * 0.7) * 0.05
      }
    })

    // 2. Animated crabs scuttling sideways along the wet sand
    crabsRef.current.forEach((crab, idx) => {
      if (crab) {
        const c = crabs[idx]
        const offset = Math.sin(t * c.speed + idx * 1.5) * c.range
        crab.position.x = c.baseX + offset
        crab.position.y = getCoastalGroundHeight(crab.position.x, c.baseZ) + 0.04
        crab.rotation.y = Math.cos(t * c.speed + idx * 1.5) > 0 ? 0.3 : -0.3
      }
    })
  })

  return (
    <group name="BeachEnvironment">
      {/* ================================================================= */}
      {/* 1. GOLDEN SAND DUNES TERRAIN PLANE                                */}
      {/* ================================================================= */}
      <mesh position={[0, 0, 10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 42, 32, 32]} />
        <meshStandardMaterial
          color="#d4af37"
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>

      {/* Wet sand sheen near shoreline */}
      <mesh position={[0, 0.02, 23.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[36, 8]} />
        <meshStandardMaterial
          color="#c29b28"
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>

      {/* ================================================================= */}
      {/* 2. COCONUT PALM TREES                                             */}
      {/* ================================================================= */}
      {palmTrees.map((pt, idx) => {
        const groundY = getCoastalGroundHeight(pt.x, pt.z)
        return (
          <group key={`palm_${idx}`} position={[pt.x, groundY, pt.z]} scale={[pt.scale, pt.scale, pt.scale]}>
            {/* Curved Palm Trunk */}
            <mesh position={[0, 2.5, 0]} rotation={[0, 0, pt.rot]} castShadow>
              <cylinderGeometry args={[0.22, 0.38, 5.2, 10]} />
              <meshStandardMaterial color="#6b4c2b" roughness={0.9} />
            </mesh>
            {/* Trunk Ring Ridges */}
            {[1.2, 2.4, 3.6, 4.6].map((ry, rIdx) => (
              <mesh key={`ring_${rIdx}`} position={[Math.sin(pt.rot) * (ry - 2.5), ry, 0]} rotation={[0, 0, pt.rot]}>
                <torusGeometry args={[0.26, 0.04, 6, 12]} />
                <meshStandardMaterial color="#4a331c" roughness={0.95} />
              </mesh>
            ))}

            {/* Lush Palm Fronds Canopy */}
            <group
              ref={el => (palmFoliageRef.current[idx] = el)}
              position={[Math.sin(pt.rot) * 2.6, 5.1, 0]}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7].map((frondIdx) => {
                const angle = (frondIdx / 8) * Math.PI * 2
                return (
                  <group key={`frond_${frondIdx}`} rotation={[0, angle, 0.45]}>
                    <mesh position={[1.4, 0, 0]} rotation={[0, 0, -0.25]} castShadow>
                      <coneGeometry args={[0.55, 3.2, 5]} />
                      <meshStandardMaterial color="#2d7a38" roughness={0.7} />
                    </mesh>
                  </group>
                )
              })}
              {/* Coconuts Cluster */}
              {[0, 1.8, 3.6].map((ang, cIdx) => (
                <mesh
                  key={`coconut_${cIdx}`}
                  position={[Math.cos(ang) * 0.3, -0.2, Math.sin(ang) * 0.3]}
                >
                  <sphereGeometry args={[0.18, 8, 8]} />
                  <meshStandardMaterial color="#3d2817" roughness={0.8} />
                </mesh>
              ))}
            </group>
          </group>
        )
      })}

      {/* ================================================================= */}
      {/* 3. COASTAL BOULDERS & DRIFTWOOD                                   */}
      {/* ================================================================= */}
      {COASTAL_CYLINDER_OBSTACLES.filter(o => o.name.includes('Boulder')).map((b, idx) => {
        const groundY = getCoastalGroundHeight(b.x, b.z)
        return (
          <group key={`boulder_${idx}`} position={[b.x, groundY + 0.4, b.z]} rotation={[0.1, idx * 1.2, 0.08]}>
            <mesh castShadow receiveShadow>
              <dodecahedronGeometry args={[b.r * 0.85, 1]} />
              <meshStandardMaterial color="#78716c" roughness={0.92} />
            </mesh>
            {/* Moss / Sea salt encrustation on lower base */}
            <mesh position={[0, -b.r * 0.4, 0]} scale={[1.05, 0.3, 1.05]}>
              <dodecahedronGeometry args={[b.r * 0.8, 0]} />
              <meshStandardMaterial color="#57534e" roughness={0.95} />
            </mesh>
          </group>
        )
      })}

      {/* Weathered Driftwood Log on Dunes */}
      <group position={[-2.8, getCoastalGroundHeight(-2.8, 8.5) + 0.15, 8.5]} rotation={[0.05, 0.65, 1.52]}>
        <cylinderGeometry args={[0.16, 0.22, 2.8, 8]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.95} />
      </group>

      {/* Scattered Seashells */}
      {[
        { x: -1.8, z: 14.5 },
        { x: 2.5, z: 15.0 },
        { x: -3.2, z: 18.2 },
        { x: 3.8, z: 17.5 }
      ].map((sh, idx) => (
        <mesh key={`shell_${idx}`} position={[sh.x, getCoastalGroundHeight(sh.x, sh.z) + 0.03, sh.z]} rotation={[-Math.PI / 2, 0, idx]}>
          <coneGeometry args={[0.12, 0.18, 5]} />
          <meshStandardMaterial color="#fef08a" roughness={0.4} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* 4. SCUTTLING CRABS (DECORATIVE NON-BLOCKING FAUNA)                 */}
      {/* ================================================================= */}
      {crabs.map((c, idx) => (
        <group
          key={`crab_${idx}`}
          ref={el => (crabsRef.current[idx] = el)}
          position={[c.baseX, 0.1, c.baseZ]}
        >
          {/* Crab Shell */}
          <mesh position={[0, 0.06, 0]} castShadow>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color="#ea580c" roughness={0.65} />
          </mesh>
          {/* Left Pincer */}
          <mesh position={[-0.18, 0.08, 0.1]} rotation={[0, 0.4, 0]}>
            <boxGeometry args={[0.08, 0.06, 0.14]} />
            <meshStandardMaterial color="#c2410c" roughness={0.6} />
          </mesh>
          {/* Right Pincer */}
          <mesh position={[0.18, 0.08, 0.1]} rotation={[0, -0.4, 0]}>
            <boxGeometry args={[0.08, 0.06, 0.14]} />
            <meshStandardMaterial color="#c2410c" roughness={0.6} />
          </mesh>
          {/* Walking Legs */}
          {[-0.1, 0, 0.1].map((lz, lIdx) => (
            <React.Fragment key={`legs_${lIdx}`}>
              <mesh position={[-0.18, 0.02, lz]}>
                <cylinderGeometry args={[0.015, 0.015, 0.14, 4]} />
                <meshStandardMaterial color="#9a3412" />
              </mesh>
              <mesh position={[0.18, 0.02, lz]}>
                <cylinderGeometry args={[0.015, 0.015, 0.14, 4]} />
                <meshStandardMaterial color="#9a3412" />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      ))}

      {/* ================================================================= */}
      {/* 5. WOODEN ADVENTURE PIER DOCK (Walkway to Adventure Boat)         */}
      {/* ================================================================= */}
      <group position={[0, 0.42, 25.5]}>
        {/* Main Deck Walkway Planks (Length 15m from Z=18 to Z=33) */}
        <mesh position={[0, 0, 0]} receiveShadow>
          <boxGeometry args={[2.7, 0.18, 15.0]} />
          <meshStandardMaterial color="#5c3d24" roughness={0.88} />
        </mesh>

        {/* Individual Wooden Deck Planks Grooves */}
        {Array.from({ length: 24 }).map((_, pIdx) => (
          <mesh key={`plank_${pIdx}`} position={[0, 0.10, -7.0 + pIdx * 0.6]}>
            <boxGeometry args={[2.72, 0.02, 0.04]} />
            <meshStandardMaterial color="#3d2817" roughness={0.95} />
          </mesh>
        ))}

        {/* Pier Support Pilings in Water */}
        {[-6.0, -2.0, 2.0, 6.0].map((pz, idx) => (
          <React.Fragment key={`pilings_${idx}`}>
            <mesh position={[-1.3, -1.2, pz]} castShadow>
              <cylinderGeometry args={[0.16, 0.18, 2.4, 8]} />
              <meshStandardMaterial color="#3b2617" roughness={0.95} />
            </mesh>
            <mesh position={[1.3, -1.2, pz]} castShadow>
              <cylinderGeometry args={[0.16, 0.18, 2.4, 8]} />
              <meshStandardMaterial color="#3b2617" roughness={0.95} />
            </mesh>
            {/* Marine barnacles encrusting bottom of pilings */}
            <mesh position={[-1.3, -2.0, pz]}>
              <cylinderGeometry args={[0.20, 0.22, 0.6, 8]} />
              <meshStandardMaterial color="#292524" roughness={0.98} />
            </mesh>
            <mesh position={[1.3, -2.0, pz]}>
              <cylinderGeometry args={[0.20, 0.22, 0.6, 8]} />
              <meshStandardMaterial color="#292524" roughness={0.98} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Pier Side Railings */}
        {/* West Railing */}
        <mesh position={[-1.35, 0.65, -1.5]}>
          <boxGeometry args={[0.1, 0.12, 12.0]} />
          <meshStandardMaterial color="#6b4423" roughness={0.85} />
        </mesh>
        {/* East Railing */}
        <mesh position={[1.35, 0.65, -1.5]}>
          <boxGeometry args={[0.1, 0.12, 12.0]} />
          <meshStandardMaterial color="#6b4423" roughness={0.85} />
        </mesh>

        {/* Railing Posts */}
        {[-7.0, -4.5, -2.0, 0.5, 3.0, 4.5].map((rz, rIdx) => (
          <React.Fragment key={`rpost_${rIdx}`}>
            <mesh position={[-1.35, 0.35, rz]}>
              <boxGeometry args={[0.12, 0.7, 0.12]} />
              <meshStandardMaterial color="#543319" roughness={0.88} />
            </mesh>
            <mesh position={[1.35, 0.35, rz]}>
              <boxGeometry args={[0.12, 0.7, 0.12]} />
              <meshStandardMaterial color="#543319" roughness={0.88} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Pier Mooring Bollard at End */}
        <mesh position={[1.2, 0.25, 7.0]}>
          <cylinderGeometry args={[0.12, 0.14, 0.45, 8]} />
          <meshStandardMaterial color="#1c1917" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[-1.2, 0.25, 7.0]}>
          <cylinderGeometry args={[0.12, 0.14, 0.45, 8]} />
          <meshStandardMaterial color="#1c1917" roughness={0.4} metalness={0.8} />
        </mesh>
      </group>
    </group>
  )
}
