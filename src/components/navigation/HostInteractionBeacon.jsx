/**
 * Host Interaction Beacon & 3D Proximity Highlight (Phase 3A.8.1)
 * 
 * Provides an interactive, manual interaction system for the Creator/Host on stage:
 * 1. Proximity detection within 5 meters of the Host.
 * 2. Floating golden dialogue beacon and personalized name badge over the Host's head.
 * 3. Soft golden highlight aura on the stage floor under the Host.
 * 4. Clickable/tappable 3D avatar collision volume that distinguishes clicks from camera drags.
 * 5. Automatically hidden outside 5m or during active conversations/tutorials.
 */

import React, { useRef, useState, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { MessageSquare, Sparkles } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function HostInteractionBeacon({ hostPosRef }) {
  const {
    isCustomizing,
    isTutorialModalOpen,
    isChapter2ModalOpen,
    initiateHostInteraction,
    playerPreferences
  } = useGameState()

  const [inRange, setInRange] = useState(false)
  const [distanceM, setDistanceM] = useState(0)
  const pointerDownRef = useRef({ x: 0, y: 0, time: 0 })
  const auraRef = useRef()

  const creatorName = playerPreferences?.creatorName || 'Creator'

  useFrame((state) => {
    const time = state.clock.getElapsedTime()
    const pPos = characterState.player?.pos
    const hPos = hostPosRef?.current || characterState.creator?.pos

    const isInteracting = characterState.interaction?.status && characterState.interaction.status !== 'IDLE'

    if (!pPos || !hPos || isCustomizing || isInteracting || isTutorialModalOpen || isChapter2ModalOpen) {
      if (inRange) setInRange(false)
      return
    }

    const dist = pPos.distanceTo(hPos)
    const isWithin5m = dist <= 5.0

    if (isWithin5m !== inRange) {
      setInRange(isWithin5m)
    }

    if (isWithin5m) {
      setDistanceM(Math.max(0, Math.round(dist * 10) / 10))
    }

    // Animate ground highlight ring
    if (auraRef.current && isWithin5m) {
      const scale = 1.0 + Math.sin(time * 3.5) * 0.08
      auraRef.current.scale.set(scale, scale, 1)
      auraRef.current.rotation.z += 0.008
    }
  })

  // Handle pointer down / up to distinguish intentional clicks from camera dragging
  const handlePointerDown = (e) => {
    e.stopPropagation()
    pointerDownRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now()
    }
  }

  const handlePointerUp = (e) => {
    e.stopPropagation()
    const dx = e.clientX - pointerDownRef.current.x
    const dy = e.clientY - pointerDownRef.current.y
    const elapsed = performance.now() - pointerDownRef.current.time

    // Threshold: moved less than 8 pixels and released within 600ms = intentional click
    if (Math.hypot(dx, dy) < 8 && elapsed < 600) {
      initiateHostInteraction()
    }
  }

  if (!inRange) return null

  const hostPos = hostPosRef?.current || characterState.creator?.pos || new THREE.Vector3(0.6, 0.8, 0.2)

  return (
    <group position={[hostPos.x, hostPos.y, hostPos.z]}>
      {/* 1. Subtle Golden Ground Highlight Aura at Host's Feet */}
      <mesh
        ref={auraRef}
        position={[0, 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.55, 0.85, 32]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* 2. Interactive Clickable Hit Volume around Host Avatar */}
      <mesh
        position={[0, 1.0, 0]}
        onClick={(e) => {
          e.stopPropagation()
          initiateHostInteraction()
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          if (typeof document !== 'undefined') document.body.style.cursor = 'auto'
        }}
      >
        <cylinderGeometry args={[0.65, 0.65, 2.0, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* 3. Floating 3D/HTML Dialogue Beacon above Host's Head */}
      <Html
        position={[0, 2.25, 0]}
        center
        distanceFactor={11}
        zIndexRange={[100, 0]}
      >
        <div
          onClick={(e) => {
            e.stopPropagation()
            initiateHostInteraction()
          }}
          className="flex flex-col items-center pointer-events-auto cursor-pointer group select-none animate-bounce"
          style={{ animationDuration: '2.5s' }}
          title={`Click to talk with ${creatorName}`}
        >
          {/* Glowing Speech Bubble Icon Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/85 border border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.5)] backdrop-blur-md group-hover:scale-105 group-hover:border-amber-300 transition-all">
            <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/60 group-hover:bg-amber-400 group-hover:text-black transition-colors">
              <MessageSquare size={12} className="animate-pulse" />
            </div>

            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-serif font-extrabold gold-gradient-text tracking-wider uppercase">
                  {creatorName}
                </span>
                <span className="text-[8.5px] font-mono px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                  {distanceM}m
                </span>
              </div>
              <span className="text-[9.5px] text-slate-200 font-serif font-semibold block whitespace-nowrap">
                Click Host to Interact
              </span>
            </div>
          </div>

          {/* Golden Pointer Chevron Tip */}
          <div className="w-2 h-2 bg-amber-400 rotate-45 -mt-1 shadow-sm" />
        </div>
      </Html>
    </group>
  )
}
