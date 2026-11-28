/**
 * Cinematic Forest Lighting & Soft Natural Daylight Atmosphere (Phase 3C.3.3 Visual Cleanup)
 * 
 * Clean natural illumination:
 * - Bright, warm natural daylight (5400K) with crisp yet soft shadows
 * - Lush green & sky ambient bounce lighting illuminating shadows naturally
 * - Forest ambient fill light ensuring balanced exposure across all canopies
 * - Atmospheric depth smoothly resolved via global scene fog without geometric polygon planes
 */

import React, { useRef } from 'react'
import * as THREE from 'three'

export default function ForestLighting() {
  const sunRef = useRef()

  return (
    <group name="ForestLighting">
      {/* 1. Primary Directional Sunlight (Bright Natural Morning/Midday Daylight) */}
      <directionalLight
        ref={sunRef}
        position={[24, 42, -12]}
        intensity={2.65}
        color="#fff6e5"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={110}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-bias={-0.0003}
      />

      {/* 2. Secondary Diffuse Skylight & Forest Canopy Bounce */}
      <hemisphereLight
        args={['#c8e8ff', '#2d4b35', 1.15]}
      />

      {/* 3. Forest Ambient Fill Light (Brightens dark shadows naturally) */}
      <ambientLight intensity={0.75} color="#e5f5eb" />
    </group>
  )
}
