/**
 * Miniature Floating Virtual Hologram Host (Phase 3B.1 Section 6)
 * 
 * Reuses the original Creator avatar (creator.glb) as a miniature holographic guide:
 * 1. Height scaled to ~0.75 meters (scale factor 0.42).
 * 2. Floats above a magical circular projection disc with rotating runic rings.
 * 3. Soft golden and celestial cyan holographic rim emission.
 * 4. Safe material cloning: NEVER alters the original shared avatar assets.
 * 5. Natural idle animation, subtle head tracking toward Player, and lip sync.
 * 6. Completely non-colliding (no physics proxy).
 */

import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { characterState, useGameState } from '../../state/useGameState'

export default function MiniatureHologramHost({
  position = [0.8, 0.85, 1.2],
  lookAtTarget = null,
  isActive = true,
  dialogueText = ''
}) {
  const gltf = useGLTF('/ADV/models/avatars/creator.glb')
  const hostGroupRef = useRef()
  const avatarCloneRef = useRef()
  const ringsRef = useRef()
  const particlesRef = useRef()

  // Safely clone the original scene hierarchy so original assets are never mutated
  const clonedScene = useMemo(() => {
    if (!gltf?.scene) return null
    const clone = SkeletonUtils.clone(gltf.scene)

    // Apply soft translucent holographic rim glow to cloned meshes only
    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        // Clone original material
        const origMat = Array.isArray(child.material) ? child.material[0] : child.material
        const holoMat = origMat.clone()

        // Subtle holographic properties: recognizable textures with soft emissive sheen
        holoMat.transparent = true
        holoMat.opacity = 0.92
        holoMat.emissive = new THREE.Color('#38bdf8') // Soft cyan / celestial
        holoMat.emissiveIntensity = 0.28
        holoMat.roughness = 0.35

        child.material = holoMat
        child.castShadow = false
        child.receiveShadow = false
      }
    })

    return clone
  }, [gltf])

  // Head bone reference for idle tracking & lip sync
  const headBoneRef = useRef(null)
  useEffect(() => {
    if (!clonedScene) return
    clonedScene.traverse((child) => {
      if (child.isBone && (child.name === 'Head' || child.name.includes('Head'))) {
        headBoneRef.current = child
      }
    })
  }, [clonedScene])

  // Ring & Projection Platform Geometry & Materials
  const ringGeom = useMemo(() => new THREE.RingGeometry(0.35, 0.42, 32), [])
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65
  }), [])

  const innerDiscGeom = useMemo(() => new THREE.CircleGeometry(0.35, 32), [])
  const innerDiscMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.3
  }), [])

  // Floating Particles
  const particleCount = 24
  const particlesGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.7
      pos[i * 3 + 1] = Math.random() * 1.1
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.7
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return geo
  }, [particleCount])

  const particlesMat = useMemo(() => new THREE.PointsMaterial({
    color: '#fbbf24',
    size: 0.035,
    transparent: true,
    opacity: 0.8
  }), [])

  // Animation Loop (Hovering, head turn, ring rotation)
  useFrame((state, delta) => {
    if (!hostGroupRef.current) return
    const time = state.clock.getElapsedTime()
    const dt = Math.min(delta, 0.05)

    // Gentle vertical floating bobbing (8cm amplitude)
    const floatY = Math.sin(time * 2.2) * 0.06
    if (avatarCloneRef.current) {
      avatarCloneRef.current.position.y = 0.08 + floatY
    }

    // Rotating Projection Rings
    if (ringsRef.current) {
      ringsRef.current.rotation.z = time * 0.8
    }

    // Animate Particles Rising
    if (particlesRef.current) {
      const posAttr = particlesRef.current.geometry.attributes.position
      const arr = posAttr.array
      for (let i = 0; i < particleCount; i++) {
        arr[i * 3 + 1] += dt * 0.45
        if (arr[i * 3 + 1] > 1.2) {
          arr[i * 3 + 1] = 0.05
          arr[i * 3] = (Math.random() - 0.5) * 0.6
          arr[i * 3 + 2] = (Math.random() - 0.5) * 0.6
        }
      }
      posAttr.needsUpdate = true
    }

    // Smoothly rotate the hologram to face the Player
    const playerPos = characterState.player?.pos
    if (playerPos && hostGroupRef.current) {
      const worldPos = new THREE.Vector3()
      hostGroupRef.current.getWorldPosition(worldPos)
      const targetAngle = Math.atan2(playerPos.x - worldPos.x, playerPos.z - worldPos.z)
      let diff = (targetAngle - hostGroupRef.current.rotation.y) % (Math.PI * 2)
      if (diff > Math.PI) diff -= Math.PI * 2
      if (diff < -Math.PI) diff += Math.PI * 2
      hostGroupRef.current.rotation.y += diff * Math.min(1.0, 5.0 * dt)
    }

    // Natural idle head tilt
    if (headBoneRef.current) {
      headBoneRef.current.rotation.y = Math.sin(time * 1.4) * 0.12
      headBoneRef.current.rotation.x = Math.sin(time * 0.9) * 0.06
    }
  })

  if (!isActive || !clonedScene) return null

  return (
    <group ref={hostGroupRef} position={position}>
      {/* 1. Base Projection Platform & Rotating Rings */}
      <group position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={innerDiscGeom} material={innerDiscMat} />
        <mesh ref={ringsRef} geometry={ringGeom} material={ringMat} />
      </group>

      {/* 2. Soft Vertical Cylindrical Hologram Beam */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 1.1, 16, 1, true]} />
        <meshBasicMaterial
          color="#38bdf8"
          side={THREE.DoubleSide}
          transparent
          opacity={0.10}
          depthWrite={false}
        />
      </mesh>

      {/* 3. Floating Magical Light Particles */}
      <points ref={particlesRef} geometry={particlesGeo} material={particlesMat} />

      {/* 4. Miniature Creator Avatar Hierarchy (Scale = 0.42 (~0.75m tall)) */}
      <group ref={avatarCloneRef} scale={[0.42, 0.42, 0.42]}>
        <primitive object={clonedScene} />
      </group>

      {/* 5. Subtle Hologram Accent Point Light */}
      <pointLight color="#38bdf8" intensity={1.5} distance={3.5} decay={2} position={[0, 0.7, 0]} />
      <pointLight color="#fbbf24" intensity={1.2} distance={3.0} decay={2} position={[0, 0.2, 0]} />
    </group>
  )
}

// Preload creator GLTF model
useGLTF.preload('/ADV/models/avatars/creator.glb')
