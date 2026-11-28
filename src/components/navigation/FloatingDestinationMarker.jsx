/**
 * Animated Floating Destination Marker (Phase 3A.7 Section 2)
 * 
 * Features:
 * 1. 3D Gilded Diamond Beacon hovering over the active mission target.
 * 2. Gentle bobbing elevation oscillation and continuous axial rotation.
 * 3. Dynamic distance readout in meters to the Player avatar.
 * 4. Contextual interaction prompt when within interaction range (e.g. "Press [E] to Collect").
 * 5. Screen-oriented, crisp badge visible and readable from any camera angle.
 * 6. Automatically hides when destination is reached, during cutscenes, or when disabled.
 */

import React, { useRef, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { MapPin, Sparkles, Navigation, Key, ArrowDown } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function FloatingDestinationMarker() {
  const { isNavigationEnabled, getNavigationTarget } = useGameState()
  const diamondRef = useRef()
  const ringRef = useRef()
  const [distanceMeters, setDistanceMeters] = useState(0)
  const [isNearby, setIsNearby] = useState(false)

  // Floating Diamond Geometry (Double-Cone Octahedron)
  const diamondGeom = useMemo(() => new THREE.OctahedronGeometry(0.24, 0), [])

  // Gilded Gold Material with Amber Emissive Radiance
  const diamondMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#fbbf24',
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.95
    })
  }, [])

  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime()
    const target = getNavigationTarget()
    if (!target || !isNavigationEnabled) return

    const playerPos = characterState.player.pos
    if (playerPos) {
      const dist = playerPos.distanceTo(target.pos)
      setDistanceMeters(Math.max(0, Math.round(dist)))
      setIsNearby(dist <= (target.interactionRadius || 2.2))
    }

    // Bobbing & Rotation Animation
    if (diamondRef.current) {
      diamondRef.current.rotation.y += delta * 1.8
      diamondRef.current.position.y = (target.markerOffset || 2.0) + Math.sin(time * 3.5) * 0.12
    }

    if (ringRef.current) {
      const scale = 1.0 + Math.sin(time * 4.0) * 0.25
      ringRef.current.scale.set(scale, scale, 1)
    }
  })

  const target = getNavigationTarget()
  if (!target || !isNavigationEnabled) return null

  return (
    <group position={[target.pos.x, target.pos.y, target.pos.z]}>
      {/* 1. 3D Floating Gilded Diamond */}
      <mesh
        ref={diamondRef}
        position={[0, target.markerOffset || 2.0, 0]}
        geometry={diamondGeom}
        material={diamondMaterial}
        castShadow
      />

      {/* 2. Concentric Ground Target Rings */}
      <group position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh ref={ringRef}>
          <ringGeometry args={[0.35, 0.45, 32]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <ringGeometry args={[0.15, 0.22, 24]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 3. Floating Screen-Oriented Badge */}
      <Html
        position={[0, (target.markerOffset || 2.0) + 0.48, 0]}
        center
        distanceFactor={15}
        zIndexRange={[100, 0]}
        className="pointer-events-none select-none"
      >
        <div className="flex flex-col items-center animate-fade-in whitespace-nowrap">
          {/* Main Destination Badge */}
          <div className={`px-3 py-1.5 rounded-2xl flex items-center gap-2 border shadow-2xl backdrop-blur-md transition-all ${
            isNearby
              ? 'bg-amber-500/95 text-black border-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.8)] scale-105'
              : 'bg-black/85 text-amber-200 border-amber-500/50 shadow-[0_0_20px_rgba(0,0,0,0.8)]'
          }`}>
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span className="font-serif font-bold text-xs tracking-wide">
              {target.name}
            </span>
            <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-extrabold ${
              isNearby ? 'bg-black/20 text-black' : 'bg-amber-500/20 text-amber-300'
            }`}>
              {distanceMeters}m
            </span>
          </div>

          {/* Contextual Nearby Action Pill */}
          {isNearby && target.nearbyInstruction && (
            <div className="mt-1 px-2.5 py-0.5 rounded-lg bg-black/90 text-amber-300 border border-amber-400/80 text-[10px] font-mono font-bold shadow-lg animate-bounce">
              {target.nearbyInstruction}
            </div>
          )}

          {/* Downward Direction Arrow Pointer */}
          <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-amber-400 mt-0.5" />
        </div>
      </Html>
    </group>
  )
}
