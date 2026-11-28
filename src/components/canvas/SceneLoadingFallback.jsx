/**
 * SceneLoadingFallback.jsx — 3D Scene Suspense Loading Fallback (Phase 3E.2)
 * 
 * Rendered whenever any asset (GLB, texture, audio buffer) is suspending.
 * Guarantees that the 3D canvas is never an empty or black void.
 */

import React from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Sparkles } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function SceneLoadingFallback() {
  const chapterId = useGameState.getState().currentChapterId || 5
  const message = chapterId === 5 ? 'Entering The Enchanted Waterfall...' : `Loading Chapter ${chapterId}...`

  return (
    <group name="SceneLoadingFallback">
      {/* 1. Basic Ambient & Directional Lighting */}
      <ambientLight intensity={0.9} color="#bae6fd" />
      <directionalLight position={[10, 20, 10]} intensity={1.5} color="#fffbeb" />

      {/* 2. Neutral Safety Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} />
      </mesh>

      {/* 3. Golden Loading Beacon Indicator */}
      <group position={[0, 1.2, 2.0]}>
        <pointLight color="#fbbf24" intensity={2.5} distance={8} decay={2} />
        <mesh position={[0, 0, 0]}>
          <octahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={2.5} roughness={0.2} metalness={0.8} />
        </mesh>
      </group>

      {/* 4. In-World Loading Banner */}
      <Html position={[0, 1.8, 2.0]} center distanceFactor={10}>
        <div className="glass-panel px-6 py-3.5 rounded-2xl border border-amber-400/80 shadow-[0_0_30px_rgba(245,158,11,0.5)] flex items-center gap-3 bg-black/90 select-none animate-pulse">
          <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 flex items-center justify-center">
            <Sparkles size={18} className="animate-spin text-amber-300" style={{ animationDuration: '6s' }} />
          </div>
          <div className="text-left">
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-amber-400 block">
              3D Realm Loading
            </span>
            <span className="text-sm font-serif font-extrabold gold-gradient-text block">
              {message}
            </span>
          </div>
        </div>
      </Html>
    </group>
  )
}
