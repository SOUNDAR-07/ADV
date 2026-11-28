/**
 * Theatrical Lighting & Atmospheric System for Retro Auditorium
 * 
 * Features:
 * - Dual soft-edged warm amber spotlights with contact shadows focused on the stage
 * - Subtle stage lip footlight fill ensuring clear avatar face visibility
 * - Suspended floating dust motes drifting through the theatrical light beams
 * - Deep moody hall ambient lighting with readable visual detail
 */

import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { characterState } from '../../state/useGameState'

// Floating atmospheric dust particles drifting through the spotlights
function AuditoriumDustParticles({ count = 90 }) {
  const meshRef = useRef()

  const particles = useMemo(() => {
    const list = []
    for (let i = 0; i < count; i++) {
      list.push({
        x: (Math.random() - 0.5) * 16,
        y: Math.random() * 7.5 + 0.8,
        z: Math.random() * 16 - 2,
        speedY: 0.05 + Math.random() * 0.1,
        speedDrift: 0.2 + Math.random() * 0.4,
        scale: 0.025 + Math.random() * 0.045
      })
    }
    return list
  }, [count])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, delta) => {
    if (!meshRef.current) return
    const t = state.clock.getElapsedTime()

    particles.forEach((p, i) => {
      p.y += p.speedY * delta
      if (p.y > 8.5) p.y = 0.9

      dummy.position.set(
        p.x + Math.sin(t * p.speedDrift + i) * 0.35,
        p.y,
        p.z + Math.cos(t * p.speedDrift + i) * 0.35
      )
      dummy.scale.setScalar(p.scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#fef08a" transparent opacity={0.45} />
    </instancedMesh>
  )
}

export default function AuditoriumLighting() {
  const spotStageRef = useRef()
  const followSpotRef = useRef()
  const followTargetRef = useRef(new THREE.Object3D())

  useFrame(() => {
    if (!followSpotRef.current || !characterState.player?.pos) return
    const p = characterState.player.pos
    // Position follow target at player's chest level
    followTargetRef.current.position.set(p.x, p.y + 1.1, p.z)
    followTargetRef.current.updateMatrixWorld()
    followSpotRef.current.target = followTargetRef.current

    // Follow spot light source tracks overhead slightly ahead of player along aisle
    followSpotRef.current.position.set(p.x * 0.4, 8.4, Math.min(24.0, p.z + 2.5))
  })

  return (
    <group>
      <primitive object={followTargetRef.current} />

      {/* Warm Follow-Spot Tracking the Player along the central aisle (Phase 3A.6 Section 3) */}
      <spotLight
        ref={followSpotRef}
        position={[0, 8.4, 22.0]}
        intensity={9.5}
        color="#fef08a"
        angle={Math.PI / 5.2}
        penumbra={0.65}
        distance={28}
        decay={1.8}
        castShadow
        shadow-bias={-0.0001}
      />

      {/* 1. Rich Warm Ambient Base Illumination (Phase 3A.1 Refined) */}
      <ambientLight intensity={1.35} color="#fff1e6" />

      {/* 2. Primary Theatrical Stage Spotlight (Center Stage) */}
      <spotLight
        ref={spotStageRef}
        position={[0, 9.6, 5.5]}
        target-position={[0, 0.8, 0.2]}
        intensity={14.0}
        color="#fffbeb"
        angle={Math.PI / 4.2}
        penumbra={0.6}
        distance={28}
        decay={1.8}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.00015}
        shadow-camera-near={1}
        shadow-camera-far={28}
      />

      {/* 3. Secondary Warm Amber Stage Spotlight (Cross-Key from Stage Right) */}
      <spotLight
        position={[6.5, 8.8, 5.0]}
        target-position={[0.5, 0.8, 0.2]}
        intensity={8.5}
        color="#fbbf24"
        angle={Math.PI / 4.8}
        penumbra={0.65}
        distance={25}
        decay={1.9}
      />

      {/* 4. Stage Left Warm Fill Spotlight (Balanced Illumination) */}
      <spotLight
        position={[-6.5, 8.8, 5.0]}
        target-position={[-0.5, 0.8, 0.2]}
        intensity={7.5}
        color="#fed7aa"
        angle={Math.PI / 4.8}
        penumbra={0.65}
        distance={25}
        decay={1.9}
      />

      {/* 5. Proscenium Arch & Curtain Warm Uplight */}
      <pointLight
        position={[0, 1.2, 3.6]}
        intensity={4.8}
        color="#f59e0b"
        distance={12.0}
        decay={1.8}
      />

      {/* 6. Stage Footlights Fill (Ensures brilliant facial visibility) */}
      <pointLight
        position={[0, 0.95, 3.8]}
        intensity={3.8}
        color="#fef08a"
        distance={9.5}
        decay={1.8}
      />

      {/* 7. Front Chandelier Radiance (Illuminates Front Auditorium Rows) */}
      <pointLight
        position={[0, 6.2, 8.5]}
        intensity={5.2}
        color="#fef3c7"
        distance={20.0}
        decay={1.8}
      />

      {/* 8. Rear Chandelier Radiance (Illuminates Back Auditorium Rows & Balcony) */}
      <pointLight
        position={[0, 6.2, 17.5]}
        intensity={5.0}
        color="#fef3c7"
        distance={22.0}
        decay={1.8}
      />

      {/* 9. Wall Sconces Fill Arrays (Left & Right Flanks) */}
      <pointLight
        position={[-10.2, 4.8, 12.0]}
        intensity={3.6}
        color="#fde68a"
        distance={15.0}
        decay={2.0}
      />
      <pointLight
        position={[10.2, 4.8, 12.0]}
        intensity={3.6}
        color="#fde68a"
        distance={15.0}
        decay={2.0}
      />

      {/* 10. Subtle Cool Rim Light from Upstage */}
      <directionalLight
        position={[0, 6.8, -5.5]}
        intensity={0.85}
        color="#bfdbfe"
      />

      {/* 11. Floating Dust Motes in Light Beams */}
      <AuditoriumDustParticles count={95} />
    </group>
  )
}
