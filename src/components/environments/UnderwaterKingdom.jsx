/**
 * The Lost Underwater Kingdom (Phase 3D)
 * 
 * An Atlantis-inspired fantasy sunken kingdom:
 * - Submerged marble palace facade, grand colonnade, and classical pillars
 * - Ancient ceremonial archway with embedded Magical Teleportation Portal
 * - Sunken central plaza, carved stone statues, and trident pedestals
 * - Bioluminescent coral reefs, glowing sea anemones, and swaying kelp forests
 * - Emerald and cyan crystal lanterns illuminating the ancient ruins
 */

import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import MagicalTeleportationPortal from '../navigation/MagicalTeleportationPortal'
import { UNDERWATER_CYLINDER_OBSTACLES } from '../../utils/oceanCollision'

export default function UnderwaterKingdom() {
  const kelpGroupRef = useRef([])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    // Gentle underwater current swaying kelp ribbons
    kelpGroupRef.current.forEach((k, idx) => {
      if (k) {
        k.rotation.z = Math.sin(t * 1.2 + idx) * 0.12
        k.rotation.x = Math.cos(t * 0.9 + idx * 0.6) * 0.08
      }
    })
  })

  return (
    <group name="UnderwaterKingdom">
      {/* ================================================================= */}
      {/* 0. APPROACH CANYON SEABED FLOOR (Z in [130, 190], Y: -8m to -16m)  */}
      {/* ================================================================= */}
      <mesh position={[0, -12.0, 160.0]} rotation={[-Math.PI / 2 + 0.133, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 62, 16, 16]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.88}
          metalness={0.12}
        />
      </mesh>

      {/* ================================================================= */}
      {/* 1. SUNKEN STONE PLAZA PAVEMENT (Y = -16.0m)                       */}
      {/* ================================================================= */}
      <mesh position={[0, -16.05, 214]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 52]} />
        <meshStandardMaterial
          color="#334155"
          roughness={0.82}
          metalness={0.15}
        />
      </mesh>

      {/* Sunken Mosaic Medallion in Center Plaza (Z = 210) */}
      <mesh position={[0, -16.02, 210]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.5, 5.5, 32]} />
        <meshStandardMaterial color="#0f766e" roughness={0.65} metalness={0.4} />
      </mesh>
      <mesh position={[0, -16.01, 210]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 32]} />
        <meshStandardMaterial color="#d97706" roughness={0.4} metalness={0.8} />
      </mesh>

      {/* ================================================================= */}
      {/* 2. GRAND CLASSICAL MARBLE PILLARS                                 */}
      {/* ================================================================= */}
      {UNDERWATER_CYLINDER_OBSTACLES.filter(o => o.name.includes('Pillar')).map((pil, idx) => (
        <group key={`pillar_${idx}`} position={[pil.x, -16.0, pil.z]}>
          {/* Base Pedestal */}
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[1.6, 0.9, 1.6]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.75} />
          </mesh>
          {/* Fluted Column Shaft (Height 7m from Y=-16 to Y=-9) */}
          <mesh position={[0, 4.4, 0]} castShadow>
            <cylinderGeometry args={[pil.r * 0.9, pil.r, 7.0, 16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
          </mesh>
          {/* Corinthian Capital Header */}
          <mesh position={[0, 8.2, 0]} castShadow>
            <boxGeometry args={[1.7, 0.7, 1.7]} />
            <meshStandardMaterial color="#d97706" roughness={0.45} metalness={0.7} />
          </mesh>
          {/* Coral Encrustation on Pillar Base */}
          <mesh position={[pil.x > 0 ? -0.5 : 0.5, 1.1, 0.4]}>
            <dodecahedronGeometry args={[0.35, 1]} />
            <meshStandardMaterial color="#f43f5e" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* 3. PALACE FACADE & BACK WALL WITH ENTABLATURE                    */}
      {/* ================================================================= */}
      {/* West Wing Wall */}
      <mesh position={[-7.5, -12.5, 233.0]} castShadow receiveShadow>
        <boxGeometry args={[9.5, 7.0, 1.6]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>
      {/* East Wing Wall */}
      <mesh position={[7.5, -12.5, 233.0]} castShadow receiveShadow>
        <boxGeometry args={[9.5, 7.0, 1.6]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>

      {/* Classical Pediment Header over Palace */}
      <mesh position={[0, -8.2, 233.0]}>
        <boxGeometry args={[26.0, 1.2, 2.0]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.7} />
      </mesh>

      {/* ================================================================= */}
      {/* 4. CEREMONIAL ARCHWAY & MAGICAL DEPARTURE PORTAL                 */}
      {/* ================================================================= */}
      <group position={[0, -16.0, 228.0]}>
        {/* Archway Left Pillar */}
        <mesh position={[-2.4, 3.8, 0]} castShadow>
          <boxGeometry args={[0.9, 7.6, 1.1]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
        {/* Archway Right Pillar */}
        <mesh position={[2.4, 3.8, 0]} castShadow>
          <boxGeometry args={[0.9, 7.6, 1.1]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
        {/* Curved Keystone Arch Crown */}
        <mesh position={[0, 7.8, 0]}>
          <boxGeometry args={[5.8, 0.9, 1.3]} />
          <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Archway Golden Beacon Light */}
        <pointLight position={[0, 4.0, 0]} color="#fbbf24" intensity={3.8} distance={18} />
      </group>

      {/* Embedded Magical Teleportation Portal to Chapter 5: Waterfall Adventure (World Coords) */}
      <MagicalTeleportationPortal
        position={[0.0, -15.8, 228.0]}
        destinationChapterId={5}
        destinationName="The Enchanted Waterfall"
        arrivalKey="waterfall_arrival"
        portalId="coastal_to_waterfall_portal"
        sourceChapterId={4}
      />

      {/* ================================================================= */}
      {/* 5. ANCIENT STATUES & TRIDENT PEDESTALS                            */}
      {/* ================================================================= */}
      {/* Ancient Sea God Statue on West Pedestal */}
      <group position={[-8.5, -16.0, 205.0]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[1.8, 2.4, 1.8]} />
          <meshStandardMaterial color="#64748b" roughness={0.8} />
        </mesh>
        {/* Carved Statue Torso */}
        <mesh position={[0, 3.2, 0]} castShadow>
          <cylinderGeometry args={[0.5, 0.65, 1.8, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
        </mesh>
        {/* Golden Ceremonial Trident */}
        <mesh position={[0.65, 4.0, 0.3]} rotation={[0, 0, 0.15]}>
          <cylinderGeometry args={[0.04, 0.05, 2.8, 8]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Winged Sea Stallion on East Pedestal */}
      <group position={[8.5, -16.0, 205.0]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[1.8, 2.4, 1.8]} />
          <meshStandardMaterial color="#64748b" roughness={0.8} />
        </mesh>
        <mesh position={[0, 3.2, 0]} castShadow>
          <sphereGeometry args={[0.75, 8, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 6. BIOLUMINESCENT CORALS & GLOWING CRYSTAL LANTERNS               */}
      {/* ================================================================= */}
      {/* Glowing Crystal Lanterns on Colonnade Pillars (Phase 3D.2 Enhanced Visibility) */}
      {[
        { x: -5.5, y: -10.5, z: 198.0, color: '#38bdf8' },
        { x: 5.5, y: -10.5, z: 198.0, color: '#38bdf8' },
        { x: -5.5, y: -10.5, z: 210.0, color: '#06b6d4' },
        { x: 5.5, y: -10.5, z: 210.0, color: '#06b6d4' },
        { x: -5.5, y: -10.5, z: 222.0, color: '#fbbf24' },
        { x: 5.5, y: -10.5, z: 222.0, color: '#fbbf24' }
      ].map((lan, idx) => (
        <group key={`lantern_${idx}`} position={[lan.x, lan.y, lan.z]}>
          <mesh>
            <octahedronGeometry args={[0.35, 0]} />
            <meshStandardMaterial
              color={lan.color}
              emissive={lan.color}
              emissiveIntensity={2.2}
              roughness={0.15}
            />
          </mesh>
          <pointLight color={lan.color} intensity={3.2} distance={16} />
        </group>
      ))}

      {/* Central Plaza Bioluminescent Illumination (Z = 210m) */}
      <pointLight position={[0, -13.5, 210.0]} color="#38bdf8" intensity={4.2} distance={26} />
      <pointLight position={[0, -11.0, 224.0]} color="#fbbf24" intensity={3.5} distance={20} />

      {/* Colorful Brain & Staghorn Corals */}
      {[
        { x: -3.5, z: 198.0, color: '#f43f5e', r: 0.6 },
        { x: 4.2, z: 202.0, color: '#a855f7', r: 0.7 },
        { x: -7.0, z: 218.0, color: '#06b6d4', r: 0.8 },
        { x: 6.8, z: 224.0, color: '#f97316', r: 0.75 },
        { x: -1.8, z: 226.0, color: '#10b981', r: 0.55 }
      ].map((c, idx) => (
        <group key={`coral_${idx}`} position={[c.x, -15.8, c.z]}>
          <mesh castShadow>
            <dodecahedronGeometry args={[c.r, 1]} />
            <meshStandardMaterial
              color={c.color}
              roughness={0.7}
              emissive={c.color}
              emissiveIntensity={0.25}
            />
          </mesh>
        </group>
      ))}

      {/* Swaying Giant Kelp Ribbons */}
      {[-8.0, -10.5, 10.0, 11.5].map((kx, kIdx) => (
        <group
          key={`kelp_${kIdx}`}
          ref={el => (kelpGroupRef.current[kIdx] = el)}
          position={[kx, -16.0, 195.0 + kIdx * 8]}
        >
          {Array.from({ length: 6 }).map((_, segIdx) => (
            <mesh key={`seg_${segIdx}`} position={[0, segIdx * 1.6 + 0.8, 0]}>
              <boxGeometry args={[0.35, 1.5, 0.04]} />
              <meshStandardMaterial color="#047857" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
