/**
 * MagicalTransformationSequence.jsx — Cinematic Transformation Director (Phase 3E)
 * 
 * Orchestrates the 7.0-second magical transformation sequence:
 * - Wand crystal flashes with brilliant golden intensity
 * - Energy beam connects player wand tip to squirrel companion
 * - Swirling golden particle rings & glowing silhouette envelop companion
 * - Squirrel seamlessly transforms into Queen Lara
 * - Dissipation of magical sparkles and seamless handover to gameplay
 */

import React, { useRef, useState, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { interactionAudio } from '../../utils/interactionAudio'

export default function MagicalTransformationSequence({
  wandPos = new THREE.Vector3(0, 1.2, 35.5),
  squirrelPos = new THREE.Vector3(0, 0.25, 38.0),
  onSequenceComplete
}) {
  const {
    isTransformationActive,
    hasCompletedTransformation,
    completeTransformation
  } = useGameState()

  const { camera } = useThree()

  const beamRef = useRef()
  const ringsRef = useRef()
  const auraLightRef = useRef()
  const transformTimer = useRef(0)
  const [stageProgress, setStageProgress] = useState(0)

  // Camera transition storage
  const savedCamPos = useRef(new THREE.Vector3())
  const targetCamPos = useRef(new THREE.Vector3())

  useEffect(() => {
    if (isTransformationActive) {
      transformTimer.current = 0
      savedCamPos.current.copy(camera.position)

      // Play magical chimes
      if (interactionAudio.playChime) {
        interactionAudio.playChime()
      }
    }
  }, [isTransformationActive, camera])

  useFrame((state, delta) => {
    if (!isTransformationActive || hasCompletedTransformation) return

    const dt = Math.min(delta, 0.05)
    transformTimer.current += dt
    const elapsed = transformTimer.current
    const duration = 7.0
    const progress = Math.min(1.0, elapsed / duration)
    setStageProgress(progress)

    // Calculate midpoint for camera framing
    const pPos = characterState.player?.pos || new THREE.Vector3(0, 0.25, 35.0)
    const midX = (pPos.x + squirrelPos.x) * 0.5
    const midZ = (pPos.z + squirrelPos.z) * 0.5
    const midY = 1.2

    // Cinematic two-character camera framing
    if (elapsed < 6.0) {
      targetCamPos.current.set(midX + 3.2, midY + 0.8, midZ - 0.5)
      camera.position.lerp(targetCamPos.current, 3.0 * dt)
      camera.lookAt(midX, midY, midZ)
    } else {
      // Smoothly return toward gameplay camera
      camera.position.lerp(savedCamPos.current, 2.5 * dt)
    }

    // 1. Stage 1 & 2: Beam from Wand to Squirrel (elapsed 1.2s to 5.0s)
    if (beamRef.current) {
      if (elapsed >= 1.0 && elapsed <= 5.2) {
        beamRef.current.visible = true
        const beamIntensity = elapsed < 3.0 ? (elapsed - 1.0) / 2.0 : (5.2 - elapsed) / 2.2
        beamRef.current.material.opacity = Math.max(0, Math.min(0.95, beamIntensity))

        // Position beam between wand and squirrel
        const start = wandPos
        const end = new THREE.Vector3(squirrelPos.x, squirrelPos.y + 0.5, squirrelPos.z)
        const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5)
        beamRef.current.position.copy(mid)
        beamRef.current.lookAt(end)
        beamRef.current.scale.set(1.0, 1.0, start.distanceTo(end))
      } else {
        beamRef.current.visible = false
      }
    }

    // 2. Stage 2 & 3: Swirling energy rings & aura light (elapsed 2.0s to 5.8s)
    if (ringsRef.current) {
      if (elapsed >= 1.5 && elapsed <= 6.2) {
        ringsRef.current.visible = true
        ringsRef.current.children.forEach((ring, idx) => {
          ring.rotation.z += (3.5 + idx * 1.5) * dt
          ring.rotation.x = Math.sin(elapsed * 2.0 + idx) * 0.4
          const ringScale = 0.8 + Math.sin(elapsed * 4.0 + idx) * 0.3
          ring.scale.set(ringScale, ringScale, ringScale)
        })
      } else {
        ringsRef.current.visible = false
      }
    }

    // 3. Pulsing magical illumination
    if (auraLightRef.current) {
      if (elapsed >= 1.2 && elapsed <= 6.0) {
        auraLightRef.current.intensity = 2.0 + Math.sin(elapsed * 8.0) * 2.0
      } else {
        auraLightRef.current.intensity = THREE.MathUtils.lerp(auraLightRef.current.intensity, 0, 5.0 * dt)
      }
    }

    // Sequence Completion Handover at 7.0s
    if (elapsed >= duration) {
      if (onSequenceComplete) {
        onSequenceComplete()
      } else {
        completeTransformation()
      }
    }
  })

  if (!isTransformationActive && !hasCompletedTransformation) return null

  return (
    <group name="TransformationCinematics">
      {/* 1. Wand-to-Companion Energy Beam */}
      <mesh ref={beamRef} visible={false}>
        <cylinderGeometry args={[0.04, 0.08, 1.0, 8]} />
        <meshBasicMaterial color="#fef08a" transparent opacity={0.8} />
      </mesh>

      {/* 2. Swirling Golden Energy Rings around Squirrel */}
      <group ref={ringsRef} position={[squirrelPos.x, squirrelPos.y + 0.5, squirrelPos.z]} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.4, 0.55, 32]} />
          <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 3, 0.4, 0]}>
          <ringGeometry args={[0.6, 0.72, 32]} />
          <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} transparent opacity={0.75} />
        </mesh>
        <mesh rotation={[Math.PI / 4, -0.3, 0]}>
          <ringGeometry args={[0.8, 0.95, 32]} />
          <meshBasicMaterial color="#f59e0b" side={THREE.DoubleSide} transparent opacity={0.7} />
        </mesh>
      </group>

      {/* 3. Radiant Aura Point Light */}
      <pointLight
        ref={auraLightRef}
        position={[squirrelPos.x, squirrelPos.y + 0.8, squirrelPos.z]}
        color="#fbbf24"
        intensity={0}
        distance={8}
        decay={2}
      />
    </group>
  )
}
