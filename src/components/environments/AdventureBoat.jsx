/**
 * Beautiful Wooden Adventure Boat (Phase 3D)
 * 
 * Features:
 * - Realistically scaled wooden hull (8.5m length, 3.4m beam)
 * - Safe walkable wooden deck for Player & Squirrel
 * - Front bow diving platform with safe diving edge
 * - Mast, yardarm, furled canvas sails, rigging lines, brass ship lantern
 * - Gentle ocean wave rocking and bobbing
 * - Dynamic water wake particles trailing behind during the voyage
 */

import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function AdventureBoat({ position = [0, 0, 31], isMoving = false, boatYaw = 0 }) {
  const boatGroupRef = useRef()
  const wakeRef = useRef()

  useFrame((state) => {
    const t = state.clock.getElapsedTime()

    if (boatGroupRef.current) {
      // Gentle natural buoyancy bobbing and rocking
      const bobY = Math.sin(t * 1.8) * 0.08
      const pitch = Math.sin(t * 1.3) * 0.025
      const roll = Math.cos(t * 1.0) * 0.035

      const pX = typeof position?.x === 'number' ? position.x : (Array.isArray(position) ? position[0] : 0)
      const pY = typeof position?.y === 'number' ? position.y : (Array.isArray(position) ? position[1] : 0)
      const pZ = typeof position?.z === 'number' ? position.z : (Array.isArray(position) ? position[2] : 31)

      boatGroupRef.current.position.set(pX, pY + bobY, pZ)
      boatGroupRef.current.rotation.x = pitch
      boatGroupRef.current.rotation.z = roll
    }

    if (wakeRef.current) {
      // Wake pulses and expands when moving
      if (isMoving) {
        wakeRef.current.visible = true
        const waveScale = 1.0 + Math.sin(t * 6.0) * 0.15
        wakeRef.current.scale.set(waveScale, 1.0, 1.0 + Math.cos(t * 4.0) * 0.1)
      } else {
        wakeRef.current.visible = false
      }
    }
  })

  return (
    <group
      ref={boatGroupRef}
      name="AdventureBoat"
      position={[position[0], position[1], position[2]]}
      rotation={[0, boatYaw, 0]}
    >
      {/* ================================================================= */}
      {/* 1. WOODEN BOAT HULL & KEEL                                        */}
      {/* ================================================================= */}
      {/* Main Hull Body */}
      <mesh position={[0, -0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 1.2, 8.4]} />
        <meshStandardMaterial color="#452c16" roughness={0.85} />
      </mesh>

      {/* Tapered Bow Nose (Pointing forward toward +Z) */}
      <mesh position={[0, -0.2, 4.6]} rotation={[0, 0, 0]} castShadow>
        <coneGeometry args={[1.7, 1.8, 4]} />
        <meshStandardMaterial color="#3b2411" roughness={0.88} />
      </mesh>

      {/* Rounded Stern (Aft at -Z) */}
      <mesh position={[0, -0.2, -4.3]} rotation={[0, Math.PI, 0]} castShadow>
        <cylinderGeometry args={[1.7, 1.5, 1.2, 8]} />
        <meshStandardMaterial color="#3b2411" roughness={0.88} />
      </mesh>

      {/* Lower Waterline Hull Trim */}
      <mesh position={[0, -0.9, 0]}>
        <boxGeometry args={[3.2, 0.35, 8.2]} />
        <meshStandardMaterial color="#881337" roughness={0.8} />
      </mesh>

      {/* ================================================================= */}
      {/* 2. WALKABLE DECK PLANKS (Floor at Y = 0.22m relative to boat)    */}
      {/* ================================================================= */}
      <mesh position={[0, 0.22, 0]} receiveShadow>
        <boxGeometry args={[3.1, 0.08, 8.0]} />
        <meshStandardMaterial color="#784e28" roughness={0.78} />
      </mesh>

      {/* Individual Deck Planks Grooves */}
      {Array.from({ length: 16 }).map((_, idx) => (
        <mesh key={`deck_plank_${idx}`} position={[0, 0.27, -3.7 + idx * 0.5]}>
          <boxGeometry args={[3.08, 0.015, 0.03]} />
          <meshStandardMaterial color="#3b2411" roughness={0.95} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* 3. PERIMETER RAILINGS & GUNWALE                                   */}
      {/* ================================================================= */}
      {/* Port (West) Railing */}
      <mesh position={[-1.55, 0.65, 0]}>
        <boxGeometry args={[0.08, 0.12, 7.8]} />
        <meshStandardMaterial color="#543319" roughness={0.82} />
      </mesh>
      {/* Starboard (East) Railing */}
      <mesh position={[1.55, 0.65, 0]}>
        <boxGeometry args={[0.08, 0.12, 7.8]} />
        <meshStandardMaterial color="#543319" roughness={0.82} />
      </mesh>
      {/* Stern (Aft) Railing */}
      <mesh position={[0, 0.65, -4.0]}>
        <boxGeometry args={[3.1, 0.12, 0.08]} />
        <meshStandardMaterial color="#543319" roughness={0.82} />
      </mesh>

      {/* Railing Balusters */}
      {[-3.5, -2.1, -0.7, 0.7, 2.1, 3.5].map((rz, idx) => (
        <React.Fragment key={`baluster_${idx}`}>
          <mesh position={[-1.55, 0.44, rz]}>
            <cylinderGeometry args={[0.04, 0.04, 0.45, 6]} />
            <meshStandardMaterial color="#3b2411" roughness={0.85} />
          </mesh>
          <mesh position={[1.55, 0.44, rz]}>
            <cylinderGeometry args={[0.04, 0.04, 0.45, 6]} />
            <meshStandardMaterial color="#3b2411" roughness={0.85} />
          </mesh>
        </React.Fragment>
      ))}

      {/* ================================================================= */}
      {/* 4. BOW DIVING PLATFORM (Safe Diving Edge at +Z)                   */}
      {/* ================================================================= */}
      <group position={[0, 0.24, 4.4]}>
        {/* Forward extension plank for safe diving into ocean */}
        <mesh position={[0, 0, 0.3]} receiveShadow>
          <boxGeometry args={[1.2, 0.08, 1.4]} />
          <meshStandardMaterial color="#8a5a2e" roughness={0.75} />
        </mesh>
        {/* Brass Bowsprit Pole */}
        <mesh position={[0, 0.3, 1.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 2.2, 8]} />
          <meshStandardMaterial color="#d97706" roughness={0.3} metalness={0.8} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 5. MAST, YARDARM, FURLED SAILS & SHIP LANTERN                     */}
      {/* ================================================================= */}
      <group position={[0, 0.22, -0.8]}>
        {/* Center Mast */}
        <mesh position={[0, 2.8, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.16, 5.8, 10]} />
          <meshStandardMaterial color="#452c16" roughness={0.85} />
        </mesh>

        {/* Yardarm Crossbeam */}
        <mesh position={[0, 4.5, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.09, 3.6, 8]} />
          <meshStandardMaterial color="#543319" roughness={0.85} />
        </mesh>

        {/* Furled White/Cream Canvas Sail */}
        <mesh position={[0, 4.4, 0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.24, 3.4, 10]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.92} />
        </mesh>

        {/* Rigging Ropes */}
        <mesh position={[-0.75, 2.6, 0]} rotation={[0, 0, -0.3]}>
          <cylinderGeometry args={[0.015, 0.015, 5.4, 4]} />
          <meshStandardMaterial color="#e5e5e5" roughness={0.95} />
        </mesh>
        <mesh position={[0.75, 2.6, 0]} rotation={[0, 0, 0.3]}>
          <cylinderGeometry args={[0.015, 0.015, 5.4, 4]} />
          <meshStandardMaterial color="#e5e5e5" roughness={0.95} />
        </mesh>

        {/* Brass Adventure Lantern */}
        <group position={[0, 2.2, 0.35]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.1, 0.28, 8]} />
            <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
          </mesh>
          <pointLight color="#fef08a" intensity={1.8} distance={6} />
        </group>
      </group>

      {/* Steering Helm Wheel near Stern */}
      <group position={[0, 0.7, -3.2]}>
        <mesh rotation={[0, 0, 0]}>
          <torusGeometry args={[0.35, 0.035, 8, 16]} />
          <meshStandardMaterial color="#543319" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.3, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 0.6, 8]} />
          <meshStandardMaterial color="#3b2411" roughness={0.85} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 6. DYNAMIC WATER WAKE FOAM (Behind Stern during Voyage)           */}
      {/* ================================================================= */}
      <group ref={wakeRef} position={[0, -0.35, -4.8]} visible={false}>
        {/* Trailing V-Shape White Foam Mesh */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 4.5]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} />
        </mesh>
        <mesh position={[-1.2, 0, -1.8]} rotation={[-Math.PI / 2, 0, 0.25]}>
          <planeGeometry args={[1.2, 3.8]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.4} depthWrite={false} />
        </mesh>
        <mesh position={[1.2, 0, -1.8]} rotation={[-Math.PI / 2, 0, -0.25]}>
          <planeGeometry args={[1.2, 3.8]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}
