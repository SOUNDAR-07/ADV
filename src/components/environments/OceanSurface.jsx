/**
 * Cinematic Animated Ocean Surface (Phase 3D)
 * 
 * Provides:
 * - Large-scale animated ocean surface from shoreline (Z=22) to deep horizon (Z=280)
 * - Turquoise shallows transitioning into rich deep oceanic blue
 * - Subtle animated wave swells and specular sun reflection
 * - Dynamic shoreline white foam line in the surf zone
 */

import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function OceanSurface() {
  const oceanMeshRef = useRef()
  const foamMeshRef = useRef()

  // Generate a subdivided water grid for gentle vertex wave ripples
  const { geometry, posArray } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(160, 260, 48, 64)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position.array
    // Store original Y values
    const origY = new Float32Array(pos.length / 3)
    for (let i = 0; i < origY.length; i++) {
      origY[i] = pos[i * 3 + 1]
    }
    return { geometry: geo, posArray: origY }
  }, [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (oceanMeshRef.current) {
      const pos = oceanMeshRef.current.geometry.attributes.position.array
      for (let i = 0; i < posArray.length; i++) {
        const x = pos[i * 3]
        const z = pos[i * 3 + 2]
        // Dual harmonic wave swell
        const wave1 = Math.sin(x * 0.08 + t * 1.6 + z * 0.05) * 0.16
        const wave2 = Math.cos(x * 0.12 - t * 1.2 + z * 0.09) * 0.10
        pos[i * 3 + 1] = posArray[i] + wave1 + wave2
      }
      oceanMeshRef.current.geometry.attributes.position.needsUpdate = true
    }

    if (foamMeshRef.current) {
      // Shoreline foam pulsing in and out with the surf
      const surf = (Math.sin(t * 1.2) + 1.0) * 0.5
      foamMeshRef.current.position.z = 23.8 + surf * 1.4
      foamMeshRef.current.scale.x = 1.0 + surf * 0.05
    }
  })

  return (
    <group name="OceanSurface">
      {/* 1. Main Animated Ocean Water Surface */}
      <mesh
        ref={oceanMeshRef}
        geometry={geometry}
        position={[0, 0, 150]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#0284c7"
          roughness={0.12}
          metalness={0.82}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* 2. Shoreline Surf Foam Line */}
      <mesh
        ref={foamMeshRef}
        position={[0, 0.04, 23.8]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[48, 1.6]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.65}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
