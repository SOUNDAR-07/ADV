/**
 * EnchantedWand.jsx — The Royal Magic Wand of Harur (Chapter 5)
 * 
 * Features:
 * - Spiral polished mahogany shaft with embossed golden filigree
 * - Faceted brilliant quartz crystal tip with pulsing golden emissive glow
 * - Dynamic orbiting magical spark particles
 * - Interactive proximity beacon and clickable collection trigger
 * - Attaches visibly to Player's hand upon collection
 */

import React, { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Sparkles } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'
import { interactionAudio } from '../../utils/interactionAudio'

export default function EnchantedWand({ onCollect }) {
  const { hasCollectedWand } = useGameState()
  const wandGroupRef = useRef()
  const crystalRef = useRef()
  const particlesRef = useRef()
  const beaconRef = useRef()
  const [isInRange, setIsInRange] = useState(false)

  useFrame((state, delta) => {
    if (hasCollectedWand) return

    const t = state.clock.getElapsedTime()

    // 1. Gentle floating levitation and slow rotation
    if (wandGroupRef.current) {
      wandGroupRef.current.position.y = 0.99 + Math.sin(t * 2.2) * 0.03
      wandGroupRef.current.rotation.y = t * 0.8
      wandGroupRef.current.rotation.z = Math.sin(t * 1.5) * 0.08
    }

    // 2. Crystal pulsating glow
    if (crystalRef.current) {
      const pulse = 1.8 + Math.sin(t * 3.5) * 0.8
      crystalRef.current.material.emissiveIntensity = pulse
    }

    // 3. Orbiting magical spark particles
    if (particlesRef.current) {
      particlesRef.current.children.forEach((p, idx) => {
        const orbitSpeed = 2.0 + idx * 0.5
        const radius = 0.15 + (idx % 3) * 0.06
        p.position.x = Math.sin(t * orbitSpeed + idx * 1.2) * radius
        p.position.z = Math.cos(t * orbitSpeed + idx * 1.2) * radius
        p.position.y = 0.22 + Math.sin(t * 3.0 + idx) * 0.1
      })
    }

    // 4. Update distance for beacon and prompt (within ~2.7m of table center)
    const pPos = characterState.player?.pos || new THREE.Vector3(0, 0, 0)
    const dist = Math.hypot(pPos.x - 0, pPos.z - 37.5)
    setIsInRange(dist <= 2.7)
    if (beaconRef.current) {
      beaconRef.current.visible = dist < 7.0
    }
  })

  if (hasCollectedWand) return null

  const handlePickup = (e) => {
    if (e) e.stopPropagation()
    if (onCollect) {
      onCollect()
    } else if (window.__handleWandCollection) {
      window.__handleWandCollection()
    } else {
      useGameState.getState().collectMagicWand()
    }
  }

  return (
    <group name="EnchantedWandCollectible" position={[0, 0.98, 37.5]}>
      {/* 1. Golden Point Light from Crystal */}
      <pointLight color="#fbbf24" intensity={2.8} distance={5} decay={2} />

      {/* 2. Floating Wand Geometry */}
      <group ref={wandGroupRef} onClick={handlePickup} style={{ cursor: 'pointer' }}>
        {/* Wand Shaft (Spiral Mahogany Wood) */}
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.015, 0.022, 0.42, 12]} />
          <meshStandardMaterial color="#3b1f13" roughness={0.4} metalness={0.2} />
        </mesh>
        {/* Golden Spiraling Ribbons */}
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.018, 0.024, 0.38, 8]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.2} metalness={0.9} wireframe />
        </mesh>
        {/* Crystal Setting Collar (Pure Gold) */}
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.025, 0.02, 0.05, 8]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.15} metalness={0.95} />
        </mesh>
        {/* Brilliant Quartz Crystal Tip */}
        <mesh ref={crystalRef} position={[0, 0.22, 0]}>
          <octahedronGeometry args={[0.045, 0]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#fbbf24"
            emissiveIntensity={2.2}
            roughness={0.1}
            metalness={0.8}
            transparent
            opacity={0.92}
          />
        </mesh>

        {/* Orbiting Magical Spark Particles */}
        <group ref={particlesRef}>
          {[0, 1, 2, 3].map(pidx => (
            <mesh key={`wspark_${pidx}`}>
              <sphereGeometry args={[0.012, 6, 6]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          ))}
        </group>
      </group>

      {/* 3. Floating Collectible Beacon & Label */}
      <group position={[0, 0.55, 0]}>
        <mesh ref={beaconRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.15, 0.22, 16]} />
          <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>

        {isInRange && (
          <Html center position={[0, 0.45, 0]} distanceFactor={6} style={{ pointerEvents: 'auto' }}>
            <button
              onClick={handlePickup}
              className="px-4 py-2 rounded-full bg-black/90 border-2 border-amber-400 text-amber-200 font-serif font-extrabold text-xs shadow-[0_0_20px_rgba(245,158,11,0.7)] flex items-center gap-2 whitespace-nowrap hover:bg-amber-500 hover:text-black transition-all cursor-pointer animate-pulse select-none"
            >
              <Sparkles size={14} className="text-amber-400" />
              <span>COLLECT MAGIC WAND</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-300 border border-amber-400/60 font-mono text-[11px] font-bold">
                K
              </span>
            </button>
          </Html>
        )}
      </group>
    </group>
  )
}
