/**
 * Photorealistic Grey Wolf Narrative Character (Phase 3C.1 Upgrade)
 * 
 * Features:
 * - Decoupled interchangeable architecture using AnimalRenderer
 * - Sculpted organic lupine anatomy (deep tapered chest, lean flank, muscular haunches, arched neck)
 * - Wedge-shaped lupine cranium with sleek tapered snout, black nose pad, almond amber eyes, and alert ears
 * - Multi-segmented brush tail with natural curve and organic kinematics
 * - Articulated quadruped legs with muscular thighs, angled hocks, and digital paw pads
 * - High-resolution procedural fur texture map with variegated guard hairs, dark mantle, and silver flank
 * - Kinematic state machine: OBSERVE, ALERT, HOWLING, and FRIENDLY
 * - Safe interactive trust encounter trigger (Click in 3D, Press [E], or HUD button)
 */

import React, { useRef, useState, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Heart, Sparkles } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'
import { getForestGroundHeight } from '../../utils/forestCollision'
import { environmentalAudio } from '../../utils/environmentalAudio'
import AnimalRenderer from './AnimalRenderer'

// Generate procedural lupine fur texture with directional grain & color gradation
function createWolfFurTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Base silver-grey tone
  ctx.fillStyle = '#6b7280'
  ctx.fillRect(0, 0, 512, 512)

  // Gradient: dark dorsal ridge to lighter flanks
  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#2d333b')
  grad.addColorStop(0.35, '#4b5563')
  grad.addColorStop(0.7, '#9ca3af')
  grad.addColorStop(1.0, '#e5e7eb')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)

  // Fine guard hairs noise
  ctx.fillStyle = '#1f2937'
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const len = 4 + Math.random() * 8
    ctx.fillRect(x, y, 1.2, len)
  }

  ctx.fillStyle = '#f3f4f6'
  for (let i = 0; i < 2500; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const len = 3 + Math.random() * 6
    ctx.fillRect(x, y, 1.0, len)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 2)
  return texture
}

export default function ForestWolf({ position = [-7.0, 0, 43.0], onTrustEarned }) {
  const { wolfTrustEarned, earnWolfTrust, completedCheckpoints } = useGameState()

  const wolfGroupRef = useRef()
  const headRef = useRef()
  const tailRef = useRef()
  const spineRef = useRef()
  const frontLeftLeg = useRef()
  const frontRightLeg = useRef()
  const backLeftLeg = useRef()
  const backRightLeg = useRef()

  const [wolfState, setWolfState] = useState(wolfTrustEarned ? 'FRIENDLY' : 'OBSERVE')
  const [isInteracting, setIsInteracting] = useState(false)
  const [playerInRange, setPlayerInRange] = useState(false)

  // Procedural Fur Textures & Materials
  const furTexture = useMemo(() => {
    if (typeof document === 'undefined') return null
    return createWolfFurTexture()
  }, [])

  const wolfFurSilver = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#828790',
    map: furTexture || null,
    roughness: 0.85,
    metalness: 0.05
  }), [furTexture])

  const wolfFurDark = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2d3035',
    map: furTexture || null,
    roughness: 0.88,
    metalness: 0.04
  }), [furTexture])

  const wolfFurBelly = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#d4cfc5',
    roughness: 0.86,
    metalness: 0.02
  }), [])

  const wolfEyeMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.65,
    roughness: 0.15,
    metalness: 0.8
  }), [])

  const noseMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.35,
    metalness: 0.1
  }), [])

  // Kinematic animation and proximity detection loop
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const playerPos = characterState.player?.pos
    const wolfPos = position

    if (playerPos) {
      const distToPlayer = Math.hypot(playerPos.x - wolfPos[0], playerPos.z - wolfPos[2])
      const inRange = distToPlayer <= 3.8

      if (inRange !== playerInRange) {
        setPlayerInRange(inRange)
      }

      // 1. Natural Organic Breathing & Spinal Flexure
      if (spineRef.current) {
        const breathSpeed = wolfState === 'ALERT' ? 2.5 : 1.6
        spineRef.current.position.y = 0.58 + Math.sin(t * breathSpeed) * 0.015
        spineRef.current.rotation.z = Math.sin(t * breathSpeed) * 0.012
      }

      // 2. Smooth Head Tracking toward Player Avatar
      if (headRef.current && wolfGroupRef.current) {
        const dx = playerPos.x - (wolfPos[0] + wolfGroupRef.current.position.x)
        const dz = playerPos.z - (wolfPos[2] + wolfGroupRef.current.position.z)
        const targetYaw = Math.atan2(dx, dz) - wolfGroupRef.current.rotation.y

        // Clamp tracking to natural anatomical range (-75° to +75°)
        const clampedYaw = Math.max(-1.3, Math.min(1.3, targetYaw))
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, clampedYaw, 0.07)

        if (wolfState === 'HOWLING') {
          // Upward howl head pitch
          headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, -0.72, 0.08)
        } else if (wolfState === 'FRIENDLY') {
          // Relaxed gentle posture
          headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.04 + Math.sin(t * 1.5) * 0.02, 0.08)
        } else {
          // Alert observation tracking with occasional sniff
          headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.12 + Math.sin(t * 2.0) * 0.04, 0.08)
        }
      }

      // 3. Tail Kinematics
      if (tailRef.current) {
        if (wolfState === 'FRIENDLY') {
          // Gentle rhythmic wag
          tailRef.current.rotation.y = Math.sin(t * 4.2) * 0.38
          tailRef.current.rotation.x = -0.42 + Math.sin(t * 1.8) * 0.06
        } else if (wolfState === 'HOWLING') {
          // Low curved tail during howl
          tailRef.current.rotation.y = Math.sin(t * 1.0) * 0.08
          tailRef.current.rotation.x = -0.85
        } else {
          // Calm downward draped tail
          tailRef.current.rotation.y = Math.sin(t * 1.2) * 0.10
          tailRef.current.rotation.x = -0.72 + Math.sin(t * 1.4) * 0.03
        }
      }
    }
  })

  const canInteract = Boolean(completedCheckpoints['forest_arrival'])

  // Proximity keyboard listener for [E]
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if ((e.key === 'e' || e.key === 'E') && playerInRange && !wolfTrustEarned && canInteract) {
        handleEarnTrust()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [playerInRange, wolfTrustEarned, isInteracting, canInteract])

  // Safe interaction trigger with instant feedback and robust state transition
  const handleEarnTrust = () => {
    if (isInteracting || wolfTrustEarned || !canInteract) return

    setIsInteracting(true)
    setWolfState('HOWLING')

    if (earnWolfTrust) earnWolfTrust()
    if (onTrustEarned) onTrustEarned()

    setTimeout(() => {
      setWolfState('FRIENDLY')
      setIsInteracting(false)
    }, 2000)
  }

  const groundY = getForestGroundHeight(position[0], position[2])

  // Sculpted High-Fidelity Organic Lupine 3D Mesh
  const organicWolfProceduralMesh = (
    <group
      ref={wolfGroupRef}
      onClick={handleEarnTrust}
      cursor={playerInRange && !wolfTrustEarned && canInteract ? 'pointer' : 'default'}
    >
      {/* Reliable 3D Click & Tap Target */}
      <mesh
        visible={false}
        position={[0, 0.5, 0]}
        onClick={(e) => {
          e.stopPropagation()
          if (playerInRange && !wolfTrustEarned && canInteract) handleEarnTrust()
        }}
        onPointerDown={(e) => {
          e.stopPropagation()
          if (playerInRange && !wolfTrustEarned && canInteract) handleEarnTrust()
        }}
      >
        <sphereGeometry args={[2.5, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Floating Status & Interaction Badge */}
      <Html
        position={[0, 1.45, 0]}
        center
        distanceFactor={14}
        zIndexRange={[80, 0]}
        className="pointer-events-none select-none"
      >
        {playerInRange && !wolfTrustEarned && !isInteracting && !canInteract && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/90 border border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.4)] backdrop-blur-md whitespace-nowrap">
            <span className="text-xs font-serif font-bold text-rose-200">
              Meet the Virtual Host at the arrival clearing first
            </span>
          </div>
        )}
        {playerInRange && !wolfTrustEarned && !isInteracting && canInteract && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/85 border border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.5)] backdrop-blur-md animate-bounce whitespace-nowrap">
            <Heart size={12} className="text-amber-400 fill-amber-400" />
            <span className="text-xs font-serif font-bold text-amber-200">
              [E] Earn Wolf's Trust
            </span>
          </div>
        )}
        {isInteracting && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/90 border border-amber-300 shadow-[0_0_25px_rgba(251,191,36,0.6)] backdrop-blur-md animate-pulse whitespace-nowrap">
            <Sparkles size={12} className="text-amber-300 animate-spin" />
            <span className="text-xs font-serif font-bold text-amber-100">
              Offering Gentle Gesture...
            </span>
          </div>
        )}
      </Html>
      {/* ===================================================================== */}
      {/* 1. TORSO, SPINE, CHEST & FLANKS (Smooth Organic Geometry)              */}
      {/* ===================================================================== */}
      <group ref={spineRef} position={[0, 0.58, 0]}>
        {/* Muscular, Deep Chest / Ribcage */}
        <mesh position={[0, 0.06, 0.22]} scale={[0.88, 1.22, 1.35]} castShadow receiveShadow>
          <sphereGeometry args={[0.26, 14, 12]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>

        {/* Dark Dorsal Saddle / Fur Mantle along Spine */}
        <mesh position={[0, 0.22, 0.15]} scale={[0.72, 0.6, 1.4]} castShadow>
          <sphereGeometry args={[0.22, 12, 10]} />
          <primitive object={wolfFurDark} attach="material" />
        </mesh>

        {/* Lean Waist / Abdominal Tuck-Up */}
        <mesh position={[0, -0.01, -0.08]} scale={[0.76, 0.95, 1.1]} castShadow receiveShadow>
          <sphereGeometry args={[0.23, 12, 10]} />
          <primitive object={wolfFurBelly} attach="material" />
        </mesh>

        {/* Powerful Muscular Pelvis / Haunches */}
        <mesh position={[0, 0.02, -0.34]} scale={[0.82, 1.15, 1.25]} castShadow receiveShadow>
          <sphereGeometry args={[0.24, 14, 12]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>

        {/* =================================================================== */}
        {/* 2. ARCHED NECK & SCULPTED LUPINE HEAD (With Articulation)           */}
        {/* =================================================================== */}
        {/* Powerful Muscular Neck Angled 42° Upward */}
        <group position={[0, 0.18, 0.42]} rotation={[-0.72, 0, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.16, 0.22, 0.40, 12]} />
            <primitive object={wolfFurSilver} attach="material" />
          </mesh>
          {/* Dorsal Neck Fur Crest */}
          <mesh position={[0, 0.02, -0.1]} scale={[0.65, 1.0, 0.5]}>
            <cylinderGeometry args={[0.12, 0.16, 0.38, 8]} />
            <primitive object={wolfFurDark} attach="material" />
          </mesh>
        </group>

        {/* Articulated Head & Muzzle */}
        <group ref={headRef} position={[0, 0.32, 0.58]}>
          {/* Tapered Lupine Cranium */}
          <mesh position={[0, 0.05, 0.08]} scale={[0.92, 0.88, 1.15]} castShadow>
            <sphereGeometry args={[0.18, 12, 10]} />
            <primitive object={wolfFurSilver} attach="material" />
          </mesh>

          {/* Dark Forehead Brow Plane */}
          <mesh position={[0, 0.14, 0.09]} scale={[0.68, 0.4, 0.9]}>
            <sphereGeometry args={[0.14, 10, 8]} />
            <primitive object={wolfFurDark} attach="material" />
          </mesh>

          {/* Cheek Ruffs (Bilateral Fur Fluff) */}
          <mesh position={[-0.14, -0.02, 0.04]} rotation={[0, 0, 0.45]} scale={[0.5, 0.8, 1.0]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <primitive object={wolfFurSilver} attach="material" />
          </mesh>
          <mesh position={[0.14, -0.02, 0.04]} rotation={[0, 0, -0.45]} scale={[0.5, 0.8, 1.0]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <primitive object={wolfFurSilver} attach="material" />
          </mesh>

          {/* Elongated Tapered Lupine Muzzle / Snout */}
          <mesh position={[0, -0.02, 0.28]} rotation={[-0.08, 0, 0]} scale={[0.65, 0.72, 1.3]} castShadow>
            <cylinderGeometry args={[0.075, 0.12, 0.26, 10]} />
            <primitive object={wolfFurBelly} attach="material" />
          </mesh>

          {/* Sculpted Lower Jaw */}
          <mesh position={[0, -0.08, 0.26]} rotation={[-0.05, 0, 0]} scale={[0.55, 0.45, 1.2]}>
            <cylinderGeometry args={[0.065, 0.09, 0.24, 8]} />
            <primitive object={wolfFurBelly} attach="material" />
          </mesh>

          {/* Realistic Black Rhinarium (Nose Pad) */}
          <mesh position={[0, 0.015, 0.43]} scale={[1.2, 0.85, 0.8]}>
            <sphereGeometry args={[0.034, 8, 8]} />
            <primitive object={noseMat} attach="material" />
          </mesh>

          {/* Expressive Almond-Shaped Amber Eyes */}
          <group position={[-0.095, 0.08, 0.18]} rotation={[0.15, -0.32, 0.12]}>
            <mesh scale={[1.2, 0.7, 0.6]}>
              <sphereGeometry args={[0.028, 10, 10]} />
              <primitive object={wolfEyeMat} attach="material" />
            </mesh>
            {/* Dark Eyeliner Rim */}
            <mesh scale={[1.35, 0.85, 0.4]}>
              <ringGeometry args={[0.025, 0.034, 12]} />
              <meshBasicMaterial color="#111827" side={THREE.DoubleSide} />
            </mesh>
          </group>
          <group position={[0.095, 0.08, 0.18]} rotation={[0.15, 0.32, -0.12]}>
            <mesh scale={[1.2, 0.7, 0.6]}>
              <sphereGeometry args={[0.028, 10, 10]} />
              <primitive object={wolfEyeMat} attach="material" />
            </mesh>
            <mesh scale={[1.35, 0.85, 0.4]}>
              <ringGeometry args={[0.025, 0.034, 12]} />
              <meshBasicMaterial color="#111827" side={THREE.DoubleSide} />
            </mesh>
          </group>

          {/* Alert Upright Lupine Ears with Inner Cavity */}
          <group position={[-0.10, 0.21, 0.02]} rotation={[0.22, 0.12, -0.24]} castShadow>
            <mesh scale={[0.85, 1.35, 0.6]}>
              <coneGeometry args={[0.065, 0.18, 5]} />
              <primitive object={wolfFurDark} attach="material" />
            </mesh>
            {/* Inner Ear Surface */}
            <mesh position={[0, 0, 0.012]} scale={[0.65, 1.1, 0.3]}>
              <coneGeometry args={[0.045, 0.14, 4]} />
              <primitive object={wolfFurBelly} attach="material" />
            </mesh>
          </group>
          <group position={[0.10, 0.21, 0.02]} rotation={[0.22, -0.12, 0.24]} castShadow>
            <mesh scale={[0.85, 1.35, 0.6]}>
              <coneGeometry args={[0.065, 0.18, 5]} />
              <primitive object={wolfFurDark} attach="material" />
            </mesh>
            <mesh position={[0, 0, 0.012]} scale={[0.65, 1.1, 0.3]}>
              <coneGeometry args={[0.045, 0.14, 4]} />
              <primitive object={wolfFurBelly} attach="material" />
            </mesh>
          </group>
        </group>

        {/* =================================================================== */}
        {/* 3. BUSHY MULTI-SEGMENT BRUSH TAIL                                   */}
        {/* =================================================================== */}
        <group ref={tailRef} position={[0, 0.06, -0.52]}>
          {/* Segment 1: Base */}
          <mesh position={[0, -0.12, -0.08]} rotation={[-0.45, 0, 0]} scale={[0.85, 1.25, 0.85]} castShadow>
            <cylinderGeometry args={[0.07, 0.095, 0.26, 8]} />
            <primitive object={wolfFurDark} attach="material" />
          </mesh>
          {/* Segment 2: Mid Plume */}
          <mesh position={[0, -0.28, -0.16]} rotation={[-0.32, 0, 0]} scale={[1.05, 1.35, 1.05]} castShadow>
            <cylinderGeometry args={[0.095, 0.075, 0.28, 8]} />
            <primitive object={wolfFurSilver} attach="material" />
          </mesh>
          {/* Segment 3: Tapered Dark Tip */}
          <mesh position={[0, -0.44, -0.22]} rotation={[-0.22, 0, 0]} scale={[0.75, 1.1, 0.75]} castShadow>
            <coneGeometry args={[0.075, 0.22, 7]} />
            <primitive object={wolfFurDark} attach="material" />
          </mesh>
        </group>
      </group>

      {/* ===================================================================== */}
      {/* 4. QUADRUPED LEGS & DIGITIGRADE PAWS (Anatomical Skeletal Articulation) */}
      {/* ===================================================================== */}
      {/* Front Left Foreleg */}
      <group ref={frontLeftLeg} position={[-0.17, 0.32, 0.20]}>
        {/* Shoulder & Forearm */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.042, 0.40, 8]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        {/* Carpal Joint & Lower Shank */}
        <mesh position={[0, -0.20, 0.015]} castShadow>
          <cylinderGeometry args={[0.038, 0.034, 0.24, 7]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        {/* Padded Front Paw */}
        <mesh position={[0, -0.30, 0.04]} scale={[1.1, 0.75, 1.35]} castShadow>
          <sphereGeometry args={[0.048, 8, 8]} />
          <primitive object={wolfFurBelly} attach="material" />
        </mesh>
      </group>

      {/* Front Right Foreleg */}
      <group ref={frontRightLeg} position={[0.17, 0.32, 0.20]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.042, 0.40, 8]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        <mesh position={[0, -0.20, 0.015]} castShadow>
          <cylinderGeometry args={[0.038, 0.034, 0.24, 7]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        <mesh position={[0, -0.30, 0.04]} scale={[1.1, 0.75, 1.35]} castShadow>
          <sphereGeometry args={[0.048, 8, 8]} />
          <primitive object={wolfFurBelly} attach="material" />
        </mesh>
      </group>

      {/* Back Left Hindleg (Prominent Muscular Thigh & Angled Hock) */}
      <group ref={backLeftLeg} position={[-0.16, 0.32, -0.32]}>
        {/* Muscular Thigh (Femur) */}
        <mesh position={[0, 0.05, -0.03]} rotation={[0.28, 0, 0]} scale={[0.85, 1.25, 1.1]} castShadow>
          <cylinderGeometry args={[0.08, 0.052, 0.36, 8]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        {/* Angled Hock & Metatarsus */}
        <mesh position={[0, -0.16, 0.04]} rotation={[-0.25, 0, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.036, 0.32, 7]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        {/* Padded Hind Paw */}
        <mesh position={[0, -0.30, 0.02]} scale={[1.05, 0.75, 1.3]} castShadow>
          <sphereGeometry args={[0.048, 8, 8]} />
          <primitive object={wolfFurBelly} attach="material" />
        </mesh>
      </group>

      {/* Back Right Hindleg */}
      <group ref={backRightLeg} position={[0.16, 0.32, -0.32]}>
        <mesh position={[0, 0.05, -0.03]} rotation={[0.28, 0, 0]} scale={[0.85, 1.25, 1.1]} castShadow>
          <cylinderGeometry args={[0.08, 0.052, 0.36, 8]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        <mesh position={[0, -0.16, 0.04]} rotation={[-0.25, 0, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.036, 0.32, 7]} />
          <primitive object={wolfFurSilver} attach="material" />
        </mesh>
        <mesh position={[0, -0.30, 0.02]} scale={[1.05, 0.75, 1.3]} castShadow>
          <sphereGeometry args={[0.048, 8, 8]} />
          <primitive object={wolfFurBelly} attach="material" />
        </mesh>
      </group>

      {/* 5. Golden Friendly Aura Particles when Trust is Earned */}
      {wolfState === 'FRIENDLY' && (
        <group position={[0, 0.7, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={`aura_${i}`}
              position={[
                Math.sin(i * 1.05) * 0.75,
                0.2 + Math.cos(i * 0.9) * 0.25,
                Math.cos(i * 1.05) * 0.75
              ]}
              scale={[0.04, 0.04, 0.04]}
            >
              <sphereGeometry args={[1, 6, 6]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.7} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )

  return (
    <group
      name="ForestWolfNarrativeCharacter"
      position={[position[0], groundY, position[2]]}
      rotation={[0, 0.45, 0]}
    >
      <AnimalRenderer
        type="wolf"
        mode="AUTO"
        modelPath="/ADV/models/animals/wolf/wolf.glb"
        currentState={wolfState}
        proceduralMesh={organicWolfProceduralMesh}
      />
    </group>
  )
}
