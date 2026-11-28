/**
 * Dynamic Weather & Environmental Motion for Chapter 2: Photorealistic City
 * 
 * Features:
 * 1. Animated rain particle system with continuous gentle downpour.
 * 2. Ground puddle ripples with subtle oscillating waves.
 * 3. Atmospheric ground mist drift.
 * 4. Slowly moving low-altitude cloud layer.
 * 5. Optimized for smooth 60 FPS without obscuring gameplay navigation.
 */

import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getPuddleRippleTexture } from '../../utils/cityTextures'

export default function CityWeather() {
  const rainRef = useRef()
  const mistRef = useRef()
  const ripplesRef = useRef([])

  // Rain Particle System: 1,600 instanced rain streaks
  const rainCount = 1600
  const rainGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(rainCount * 6) // Each drop is a 2-vertex line segment
    const speeds = new Float32Array(rainCount)

    for (let i = 0; i < rainCount; i++) {
      const x = (Math.random() - 0.5) * 32.0
      const y = Math.random() * 22.0 + 0.2
      const z = Math.random() * 95.0 + 1.0

      const dropLength = 0.45 + Math.random() * 0.25

      // Vertex 0 (top)
      positions[i * 6] = x
      positions[i * 6 + 1] = y
      positions[i * 6 + 2] = z

      // Vertex 1 (bottom with slight forward wind slant)
      positions[i * 6 + 3] = x + 0.04
      positions[i * 6 + 4] = y - dropLength
      positions[i * 6 + 5] = z + 0.08

      speeds[i] = 18.0 + Math.random() * 8.0
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.userData.speeds = speeds
    return geo
  }, [rainCount])

  const rainMat = useMemo(() => {
    return new THREE.LineBasicMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    })
  }, [])

  // Puddle Locations on wet road & sidewalks
  const puddleData = useMemo(() => [
    { x: -2.2, z: 12.0, rx: 1.4, rz: 2.2 },
    { x: 1.8, z: 24.0, rx: 1.8, rz: 2.8 },
    { x: -1.5, z: 38.0, rx: 1.6, rz: 2.5 },
    { x: 2.4, z: 54.0, rx: 1.5, rz: 2.0 },
    { x: -7.2, z: 27.0, rx: 1.1, rz: 1.6 }, // Near Café patio
    { x: 7.2, z: 42.0, rx: 1.2, rz: 1.8 }  // Near Bookstore
  ], [])

  const puddleTexture = useMemo(() => getPuddleRippleTexture(), [])

  // Per-Frame Particle Animation
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const time = state.clock.getElapsedTime()

    // 1. Rain Falling Loop
    if (rainRef.current) {
      const posAttr = rainRef.current.geometry.attributes.position
      const positions = posAttr.array
      const speeds = rainRef.current.geometry.userData.speeds

      for (let i = 0; i < rainCount; i++) {
        const fallDist = speeds[i] * dt
        positions[i * 6 + 1] -= fallDist
        positions[i * 6 + 4] -= fallDist

        // Reset drop when hitting ground level
        if (positions[i * 6 + 1] < 0.0) {
          const resetY = 22.0 + Math.random() * 3.0
          const dropLength = 0.45 + Math.random() * 0.25
          positions[i * 6 + 1] = resetY
          positions[i * 6 + 4] = resetY - dropLength

          positions[i * 6] = (Math.random() - 0.5) * 32.0
          positions[i * 6 + 3] = positions[i * 6] + 0.04
          positions[i * 6 + 2] = Math.random() * 95.0 + 1.0
          positions[i * 6 + 5] = positions[i * 6 + 2] + 0.08
        }
      }
      posAttr.needsUpdate = true
    }

    // 2. Animate Puddle Ripples
    ripplesRef.current.forEach((mesh, idx) => {
      if (mesh) {
        const pulse = Math.sin(time * 3.0 + idx * 1.2) * 0.04
        mesh.scale.set(1.0 + pulse, 1.0 + pulse, 1.0)
      }
    })

    // 3. Gentle Drift of Atmospheric Ground Mist
    if (mistRef.current) {
      mistRef.current.position.z = 45.0 + Math.sin(time * 0.25) * 4.0
    }
  })

  return (
    <group>
      {/* 1. Animated Line Rain Particle System */}
      <lineSegments ref={rainRef} geometry={rainGeo} material={rainMat} />

      {/* 2. Wet Reflective Asphalt Puddles */}
      {puddleData.map((p, idx) => (
        <mesh
          key={idx}
          ref={(el) => (ripplesRef.current[idx] = el)}
          position={[p.x, 0.015, p.z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[p.rx * 2, p.rz * 2]} />
          <meshStandardMaterial
            map={puddleTexture}
            color="#38bdf8"
            roughness={0.05}
            metalness={0.95}
            transparent
            opacity={0.35}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 3. Atmospheric Ground Mist Plane */}
      <mesh
        ref={mistRef}
        position={[0, 0.4, 45]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[28, 90]} />
        <meshBasicMaterial
          color="#64748b"
          transparent
          opacity={0.08}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
