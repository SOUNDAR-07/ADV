/**
 * Cinematic City Lighting System for Chapter 2: Photorealistic City
 * 
 * Provides:
 * 1. Warm amber streetlights (2800K) along the sidewalks with downward soft spotlight cones.
 * 2. Cool evening ambient light creating high cinematic contrast with wet surfaces.
 * 3. Soft directional moonlight casting subtle contact shadows.
 * 4. Localized point lights for shop window displays and neon signs.
 * 5. Optimized for high performance and smooth frame rates.
 */

import React, { useMemo } from 'react'
import * as THREE from 'three'

export default function CityLighting() {
  const streetlightPositions = useMemo(() => [
    [-6.0, 4.6, 6.0],
    [-6.0, 4.6, 20.0],
    [-6.0, 4.6, 34.0],
    [-6.0, 4.6, 48.0],
    [-6.0, 4.6, 62.0],

    [6.0, 4.6, 6.0],
    [6.0, 4.6, 20.0],
    [6.0, 4.6, 34.0],
    [6.0, 4.6, 48.0],
    [6.0, 4.6, 62.0]
  ], [])

  return (
    <group>
      {/* 1. Cool Evening Atmospheric Ambient Light */}
      <ambientLight intensity={0.52} color="#1c2436" />

      {/* 2. Soft Directional Moonlight */}
      <directionalLight
        position={[25, 45, -15]}
        intensity={0.65}
        color="#7ca4cc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={10}
        shadow-camera-far={120}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={65}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />

      {/* 3. Hemisphere Sky / Ground Bounce Light */}
      <hemisphereLight
        args={['#334155', '#0f172a', 0.45]}
      />

      {/* 4. Warm Amber Streetlights along West & East Curbs */}
      {streetlightPositions.map((pos, idx) => (
        <group key={idx} position={pos}>
          {/* Glowing Bulb Mesh */}
          <mesh position={[0, -0.1, 0]}>
            <sphereGeometry args={[0.18, 12, 12]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={2.5}
            />
          </mesh>

          {/* Localized Point Light Pool */}
          <pointLight
            color="#fbbf24"
            intensity={1.8}
            distance={11.0}
            decay={1.8}
          />
        </group>
      ))}

      {/* 5. Warm Accent Lights for Shop Fronts */}
      {/* Café de la Nuit */}
      <pointLight position={[-8.5, 2.5, 26.0]} color="#fde047" intensity={2.2} distance={8.5} decay={2} />
      {/* Boulangerie Dorée */}
      <pointLight position={[8.5, 2.5, 26.0]} color="#fbbf24" intensity={2.0} distance={8.5} decay={2} />
      {/* Jazz Club Neon Accent */}
      <pointLight position={[-8.5, 3.2, 42.0]} color="#38bdf8" intensity={1.6} distance={7.0} decay={2} />
      {/* Bookstore Accent */}
      <pointLight position={[8.5, 2.5, 42.0]} color="#fed7aa" intensity={1.8} distance={7.5} decay={2} />

      {/* 6. Outskirts Transition Lanterns */}
      <pointLight position={[-2.8, 2.2, 92.0]} color="#f59e0b" intensity={1.6} distance={6.0} />
      <pointLight position={[2.8, 2.2, 92.0]} color="#f59e0b" intensity={1.6} distance={6.0} />
    </group>
  )
}
