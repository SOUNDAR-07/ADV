/**
 * 3D Interactive Memory Beacon for Café de la Nuit Window (Phase 3B)
 * 
 * Renders a glowing golden memory frame and diamond marker in 3D world space.
 * When Player approaches within 3.0 meters, enables [E] key or direct click to view.
 */

import React, { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Sparkles, Heart } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function CityMemoryBeacon({ position = [-7.8, 1.4, 26.5] }) {
  const { openCityMemoryModal } = useGameState()
  const [inRange, setInRange] = useState(false)
  const beaconRef = useRef()

  useFrame((state) => {
    const time = state.clock.getElapsedTime()
    const pPos = characterState.player?.pos

    if (pPos) {
      const dist = pPos.distanceTo(new THREE.Vector3(...position))
      const isNear = dist <= 3.2
      if (isNear !== inRange) {
        setInRange(isNear)
      }
    }

    if (beaconRef.current) {
      beaconRef.current.rotation.y = time * 1.5
      beaconRef.current.position.y = position[1] + Math.sin(time * 3.0) * 0.08
    }
  })

  return (
    <group position={position}>
      {/* Floating Glowing Diamond Shimmer */}
      <mesh
        ref={beaconRef}
        onClick={(e) => {
          e.stopPropagation()
          openCityMemoryModal()
        }}
        className="cursor-pointer"
      >
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#fbbf24"
          emissiveIntensity={2.5}
          metalness={0.9}
          roughness={0.1}
        />
      </mesh>

      {/* Floating 3D Proximity Prompt */}
      {inRange && (
        <Html position={[0, 0.45, 0]} center distanceFactor={10}>
          <div
            onClick={openCityMemoryModal}
            className="glass-panel px-3 py-1.5 rounded-xl border border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.5)] flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 whitespace-nowrap bg-black/85"
          >
            <Heart size={14} className="text-amber-400 fill-amber-400 animate-pulse" />
            <div className="text-left">
              <span className="text-[9px] font-mono uppercase text-amber-400 font-bold block">
                Optional Memory
              </span>
              <span className="text-xs font-serif font-extrabold text-white block">
                Press [E] or Click to View
              </span>
            </div>
          </div>
        </Html>
      )}
    </group>
  )
}
