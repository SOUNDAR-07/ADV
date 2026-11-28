import React, { useRef } from 'react'
import * as THREE from 'three'
import { useGameState } from '../../state/useGameState'

export default function CinematicLighting() {
  const dirLightRef = useRef()
  const { currentChapterId } = useGameState()

  // Chapter 1 (Retro Auditorium) uses dedicated theatrical stage lighting & spotlights
  if (currentChapterId === 1) return null

  return (
    <>
      {/* Subtle ambient light for deep shadows */}
      <ambientLight intensity={0.5} color="#e0e7ff" />

      {/* Main Key Light (Golden Hour / Warm Cinematic Sun) */}
      <directionalLight
        ref={dirLightRef}
        position={[25, 35, 20]}
        intensity={2.2}
        color="#fff1d6"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={120}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-bias={-0.0001}
      />

      {/* Secondary Fill / Rim Light (Cool Sky Blue) */}
      <directionalLight
        position={[-20, 20, -20]}
        intensity={0.8}
        color="#60a5fa"
      />

      {/* Ground Bounce / Underlight */}
      <hemisphereLight
        args={['#fde68a', '#1e1b4b', 0.4]}
      />
    </>
  )
}
