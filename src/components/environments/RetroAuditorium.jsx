/**
 * Chapter 1: The Retro Auditorium (1920s Art Deco Grand Vintage Theater)
 * 
 * Features:
 * - Grand theatrical stage with polished mahogany parquet flooring
 * - Rich crimson velvet curtains with realistic folds, gold trims & tassels
 * - Stepped Art Deco gilded proscenium arch with ornamental sunburst medallions
 * - Instanced rows of detailed crimson velvet auditorium seats
 * - Central aisle with ornate gold-bordered carpet
 * - Tiered balcony mezzanine with brass balustrades
 * - Tiered crystal & brass chandeliers with gentle ambient sway
 * - Fluted gold wall pilasters, vintage framed artwork, and amber wall sconces
 * - Backstage corridor with the locked Vintage Wooden Exit Door
 * - The Mysterious Golden Key with velvet pedestal and particle shimmer
 * - Fully integrated collision detection & height mapping for avatars
 */

import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import {
  getMahoganyParquetTexture,
  getVelvetFabricTexture,
  getOrnateCarpetTexture,
  getArtDecoGoldTexture,
  getVintagePosterTexture,
  getBackstageBrickTexture
} from '../../utils/proceduralTextures'
import LivingAudience from './LivingAudience'

// =========================================================================
// RETRO AUDITORIUM 3D COMPONENT
// Dynamic Canvas Texture Generator for Stage Presentation Screen (Phase 3A.6 Section 5)
function createPresentationScreenTexture(section = 'A') {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 680
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Background gradient: midnight blue & Art Deco gold undertones
  const bg = ctx.createLinearGradient(0, 0, 1024, 680)
  bg.addColorStop(0, '#0c1220')
  bg.addColorStop(0.5, '#070a12')
  bg.addColorStop(1, '#160f08')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1024, 680)

  // Gold Double Borders
  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 6
  ctx.strokeRect(20, 20, 984, 640)
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 2
  ctx.strokeRect(32, 32, 960, 616)

  // Art Deco Corner Accents
  ctx.fillStyle = '#fbbf24'
  ctx.fillRect(24, 24, 16, 16)
  ctx.fillRect(984, 24, 16, 16)
  ctx.fillRect(24, 640, 16, 16)
  ctx.fillRect(984, 640, 16, 16)

  // Header Banner
  ctx.fillStyle = '#f59e0b'
  ctx.font = 'bold 22px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText('THE GRAND ADVENTURE • STAGE BRIEFING', 512, 75)

  // Section Content
  if (section === 'B') {
    ctx.font = 'bold 36px Georgia, serif'
    ctx.fillStyle = '#fde68a'
    ctx.fillText('MOVEMENT & CAMERA CONTROLS', 512, 160)
    ctx.font = 'bold 24px monospace'
    ctx.fillStyle = '#ffffff'
    ctx.fillText('[W A S D] Move  •  [SHIFT] Sprint  •  [SPACE] Jump', 512, 240)
    ctx.fillText('[E] Interact  •  [DRAG] Orbit Camera  •  [R] Reset', 512, 300)
    ctx.font = '22px Georgia, serif'
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('Full 360-degree freedom across all 11 Living Realms.', 512, 380)
  } else if (section === 'C') {
    ctx.font = 'bold 36px Georgia, serif'
    ctx.fillStyle = '#fde68a'
    ctx.fillText('THE 11 ADVENTURE CHAPTERS', 512, 150)
    ctx.font = '22px Georgia, serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText('1. Retro Auditorium  •  2. City Escape  •  3. Forest Pact', 512, 220)
    ctx.fillText('4. Golden Shore  •  5. Giant Crab  •  6. Abyssal Palace', 512, 270)
    ctx.fillText('7. Cloud Balloon  •  8. Cascades  •  9. Celestial Shrine', 512, 320)
    ctx.fillText('10. Retro Ballroom  •  11. Fireworks & Finale', 512, 370)
  } else if (section === 'D') {
    ctx.font = 'bold 36px Georgia, serif'
    ctx.fillStyle = '#fde68a'
    ctx.fillText('LIVING NATURE & EXPLORATION', 512, 160)
    ctx.font = '24px Georgia, serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText('Encounter deer, wolves, peafowl, and marine life.', 512, 240)
    ctx.fillText('Discover hidden landmarks, secrets, and magical relics.', 512, 300)
  } else if (section === 'E') {
    ctx.font = 'bold 36px Georgia, serif'
    ctx.fillStyle = '#fde68a'
    ctx.fillText('QUEST MISSIONS & REWARDS', 512, 160)
    ctx.font = '24px Georgia, serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText('Follow objectives  •  Collect ancient relics  •  Unlock realms', 512, 240)
    ctx.fillText('Your companions and wildlife will guide your path.', 512, 300)
  } else if (section === 'F' || section === 'CONFIRM') {
    ctx.font = 'bold 36px Georgia, serif'
    ctx.fillStyle = '#fde68a'
    ctx.fillText('ACTIVE MISSION: THE GOLDEN KEY', 512, 160)
    ctx.font = '24px Georgia, serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText('1. Approach the velvet pedestal on stage.', 512, 240)
    ctx.fillText('2. Press [E] to collect the Golden Key.', 512, 300)
    ctx.fillText('3. Unlock and walk through the backstage door.', 512, 360)
  } else {
    ctx.font = 'bold 40px Georgia, serif'
    ctx.fillStyle = '#fde68a'
    ctx.fillText('WELCOME TO THE GRAND ADVENTURE', 512, 160)
    ctx.font = '26px Georgia, serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText('A personalized cinematic adventure crafted just for you.', 512, 250)
    ctx.fillText('Click [Guide] on HUD or talk with Creator on stage.', 512, 310)
  }

  // Footer
  ctx.font = '19px monospace'
  ctx.fillStyle = '#f59e0b'
  ctx.fillText('PRESS [GUIDE] IN HUD OR TALK WITH HOST TO INTERACT', 512, 590)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

// =========================================================================
export default function RetroAuditorium() {
  const {
    hasGoldenKey,
    isTutorialCompleted,
    isBackstageDoorUnlocked,
    isBackstageDoorOpen,
    pickupGoldenKey,
    unlockBackstageDoor,
    tutorialSection
  } = useGameState()

  // Dynamic presentation screen texture
  const screenTex = useMemo(() => createPresentationScreenTexture(tutorialSection), [tutorialSection])

  // Procedural PBR Textures
  const parquetTex = useMemo(() => getMahoganyParquetTexture(), [])
  const velvetTex = useMemo(() => getVelvetFabricTexture(), [])
  const carpetTex = useMemo(() => getOrnateCarpetTexture(), [])
  const goldTex = useMemo(() => getArtDecoGoldTexture(), [])
  const brickTex = useMemo(() => getBackstageBrickTexture(), [])
  const poster1Tex = useMemo(() => getVintagePosterTexture('METROPOLIS PREMIERE', '1926'), [])
  const poster2Tex = useMemo(() => getVintagePosterTexture('THE JAZZ SYMPHONY', '1927'), [])

  // Animation Refs
  const chandelierRef = useRef()
  const chandelierLRef = useRef()
  const chandelierRRef = useRef()
  const doorHingeRef = useRef()
  const keyMeshRef = useRef()
  const keyAuraRef = useRef()
  const curtainsWaveRef = useRef()

  // Door angle state
  const doorAngle = useRef(0)

  // Configure texture repeat scales
  useEffect(() => {
    parquetTex.repeat.set(8, 6)
    carpetTex.repeat.set(1, 12)
    brickTex.repeat.set(4, 4)
  }, [parquetTex, carpetTex, brickTex])

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime()

    // 1. Gentle ambient chandelier oscillation
    if (chandelierRef.current) {
      chandelierRef.current.rotation.z = Math.sin(t * 0.8) * 0.015
      chandelierRef.current.rotation.x = Math.cos(t * 0.7) * 0.012
    }
    if (chandelierLRef.current) {
      chandelierLRef.current.rotation.z = Math.sin(t * 0.9 + 1) * 0.018
    }
    if (chandelierRRef.current) {
      chandelierRRef.current.rotation.z = Math.sin(t * 0.9 + 2) * 0.018
    }

    // 2. Subtle curtain breath/wave
    if (curtainsWaveRef.current) {
      curtainsWaveRef.current.position.y = Math.sin(t * 1.4) * 0.01
    }

    // 3. Smooth door opening animation
    const targetDoorAngle = isBackstageDoorOpen ? -Math.PI * 0.48 : 0
    doorAngle.current = THREE.MathUtils.lerp(doorAngle.current, targetDoorAngle, 4.0 * delta)
    if (doorHingeRef.current) {
      doorHingeRef.current.rotation.y = doorAngle.current
    }

    // 4. Golden key floating & shimmer
    if (keyMeshRef.current && !hasGoldenKey) {
      keyMeshRef.current.rotation.y += delta * 1.2
      keyMeshRef.current.position.y = 1.38 + Math.sin(t * 2.5) * 0.04
    }
    if (keyAuraRef.current && !hasGoldenKey) {
      keyAuraRef.current.rotation.z -= delta * 1.8
      const auraScale = 1.0 + Math.sin(t * 4.0) * 0.15
      keyAuraRef.current.scale.set(auraScale, auraScale, auraScale)
    }

    // 5. Proximity detection for Golden Key & Backstage Door
    const pPos = characterState.player?.pos
    if (pPos) {
      // Key Proximity: Pedestal at X=5.2, Z=2.0, Y=0.8
      // Golden Key can only be collected after the adventure tutorial is confirmed (Phase 3A.8.2)
      if (!hasGoldenKey && isTutorialCompleted) {
        const distKey = Math.hypot(pPos.x - 5.2, pPos.z - 2.0)
        useGameState.setState({ keyInteractionPrompt: distKey < 1.9 })
      } else {
        useGameState.setState({ keyInteractionPrompt: false })
      }

      // Backstage Door Proximity: Reachable interaction distance ~1.5 - 2.0m from door center
      const distDoor = Math.hypot(pPos.x - (-11.5), pPos.z - (-3.5))
      if (distDoor <= 2.0) {
        if (!isBackstageDoorUnlocked) {
          useGameState.setState({ doorInteractionPrompt: hasGoldenKey ? 'unlock_ready' : 'inspect_locked' })
        } else {
          useGameState.setState({ doorInteractionPrompt: 'open_ready' })
        }
      } else {
        useGameState.setState({ doorInteractionPrompt: null })
      }
    }
  })

  // Instanced Seating Rows Generation (140 Seats total)
  const seatInstances = useMemo(() => {
    const matrices = []
    const dummy = new THREE.Object3D()

    const rows = 7
    const colsPerSide = 10
    const startZ = 7.5
    const rowSpacing = 2.1
    const seatSpacing = 0.58

    for (let r = 0; r < rows; r++) {
      const z = startZ + r * rowSpacing
      const y = r * 0.06 // Gentle tiered slope

      // Left Bank
      for (let c = 0; c < colsPerSide; c++) {
        const x = -1.9 - c * seatSpacing
        dummy.position.set(x, y, z)
        // Slight curved orientation facing stage center
        dummy.rotation.y = Math.atan2(x, -z) * 0.18
        dummy.updateMatrix()
        matrices.push(dummy.matrix.clone())
      }

      // Right Bank
      for (let c = 0; c < colsPerSide; c++) {
        const x = 1.9 + c * seatSpacing
        dummy.position.set(x, y, z)
        dummy.rotation.y = Math.atan2(x, -z) * 0.18
        dummy.updateMatrix()
        matrices.push(dummy.matrix.clone())
      }
    }
    return matrices
  }, [])

  return (
    <group>
      {/* ================================================================= */}
      {/* 1. THE GRAND THEATRICAL STAGE                                     */}
      {/* ================================================================= */}
      <group position={[0, 0, 0]}>
        {/* Stage Main Platform (18m wide, 11m deep, 0.8m high) */}
        <mesh position={[0, 0.4, -0.5]} receiveShadow castShadow>
          <boxGeometry args={[18.4, 0.8, 11.0]} />
          <meshStandardMaterial
            map={parquetTex}
            roughness={0.28}
            metalness={0.12}
          />
        </mesh>

        {/* Gold Leaf Stage Fascia Trim */}
        <mesh position={[0, 0.79, 4.98]} rotation={[0, 0, 0]}>
          <boxGeometry args={[17.8, 0.04, 0.1]} />
          <meshStandardMaterial map={goldTex} roughness={0.25} metalness={0.9} color="#d4af37" />
        </mesh>

        {/* Recessed Footlights along Front Lip */}
        <group position={[0, 0.82, 4.75]}>
          {[-7, -5, -3, -1, 1, 3, 5, 7].map((fx) => (
            <group key={fx} position={[fx, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.4, 0.08, 0.15]} />
                <meshStandardMaterial color="#2d1d0f" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.04, -0.04]}>
                <sphereGeometry args={[0.04, 16, 16]} />
                <meshStandardMaterial
                  color="#fde68a"
                  emissive="#f59e0b"
                  emissiveIntensity={1.2}
                />
              </mesh>
            </group>
          ))}
          {/* Subtle warm stage lip wash */}
          <pointLight position={[0, 0.9, 4.2]} intensity={1.8} color="#fde047" distance={7} decay={2} />
        </group>

        {/* Grand Center Stage Stairs (Direct access from Central Aisle to Stage) */}
        <group position={[0, 0, 4.8]}>
          {[0, 1, 2, 3].map((step) => (
            <mesh key={`center_step_${step}`} position={[0, (3 - step) * 0.2 + 0.1, step * 0.28]} receiveShadow castShadow>
              <boxGeometry args={[3.2, 0.2, 0.32]} />
              <meshStandardMaterial map={parquetTex} roughness={0.35} color="#451e0e" />
            </mesh>
          ))}
          {/* Gold nosing on center steps */}
          {[0, 1, 2, 3].map((step) => (
            <mesh key={`center_trim_${step}`} position={[0, (3 - step) * 0.2 + 0.201, step * 0.28 + 0.15]}>
              <boxGeometry args={[3.2, 0.02, 0.04]} />
              <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#fbbf24" />
            </mesh>
          ))}
        </group>

        {/* Left Stage Stairs (Stepping from Y=0.8m down to 0.0m) */}
        <group position={[-8.4, 0, 4.3]}>
          {[0, 1, 2, 3].map((step) => (
            <mesh key={step} position={[0, (3 - step) * 0.2 + 0.1, step * 0.32]} receiveShadow castShadow>
              <boxGeometry args={[1.6, 0.2, 0.36]} />
              <meshStandardMaterial map={parquetTex} roughness={0.35} color="#451e0e" />
            </mesh>
          ))}
          {/* Brass Railing */}
          <mesh position={[-0.75, 0.9, 0.45]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 1.8, 16]} />
            <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#f59e0b" />
          </mesh>
        </group>

        {/* Right Stage Stairs */}
        <group position={[8.4, 0, 4.3]}>
          {[0, 1, 2, 3].map((step) => (
            <mesh key={step} position={[0, (3 - step) * 0.2 + 0.1, step * 0.32]} receiveShadow castShadow>
              <boxGeometry args={[1.6, 0.2, 0.36]} />
              <meshStandardMaterial map={parquetTex} roughness={0.35} color="#451e0e" />
            </mesh>
          ))}
          <mesh position={[0.75, 0.9, 0.45]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 1.8, 16]} />
            <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#f59e0b" />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 2. ART DECO PROSCENIUM ARCH & CRIMSON VELVET CURTAINS             */}
      {/* ================================================================= */}
      <group position={[0, 0, 4.2]}>
        {/* Left Grand Proscenium Column */}
        <mesh position={[-9.6, 4.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 9.6, 1.4]} />
          <meshStandardMaterial color="#1a1512" roughness={0.3} metalness={0.3} />
        </mesh>
        {/* Left Golden Molding Trim */}
        <mesh position={[-9.0, 4.8, 0.55]}>
          <boxGeometry args={[0.2, 9.4, 0.25]} />
          <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#d4af37" />
        </mesh>

        {/* Right Grand Proscenium Column */}
        <mesh position={[9.6, 4.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 9.6, 1.4]} />
          <meshStandardMaterial color="#1a1512" roughness={0.3} metalness={0.3} />
        </mesh>
        <mesh position={[9.0, 4.8, 0.55]}>
          <boxGeometry args={[0.2, 9.4, 0.25]} />
          <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#d4af37" />
        </mesh>

        {/* Grand Overhead Proscenium Arch Beam */}
        <mesh position={[0, 9.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[20.4, 1.2, 1.4]} />
          <meshStandardMaterial color="#1a1512" roughness={0.3} metalness={0.3} />
        </mesh>

        {/* Center Art Deco Golden Sunburst Medallion */}
        <group position={[0, 9.2, 0.72]}>
          <mesh>
            <circleGeometry args={[0.7, 32]} />
            <meshStandardMaterial map={goldTex} metalness={0.95} roughness={0.15} color="#fbbf24" />
          </mesh>
          {/* Stepped crown layers */}
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[2.4, 0.35, 0.1]} />
            <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#f59e0b" />
          </mesh>
        </group>

        {/* Crimson Velvet Traveler Curtains with Folds (Gathered at Proscenium Pillars) */}
        <group ref={curtainsWaveRef}>
          {/* Left Curtain Drapery (Neatly gathered at Left Proscenium Column) */}
          <mesh position={[-9.2, 4.8, 0.2]} receiveShadow castShadow>
            <boxGeometry args={[1.6, 8.4, 0.5]} />
            <meshStandardMaterial
              map={velvetTex}
              color="#80081d"
              roughness={0.85}
              metalness={0.05}
            />
          </mesh>
          {/* Left Golden Curtain Tieback & Tassel */}
          <group position={[-8.4, 3.8, 0.45]}>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <torusGeometry args={[0.26, 0.035, 16, 32]} />
              <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#fbbf24" />
            </mesh>
            <mesh position={[0, -0.38, 0]}>
              <coneGeometry args={[0.08, 0.4, 16]} />
              <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#f59e0b" />
            </mesh>
          </group>

          {/* Right Curtain Drapery (Neatly gathered at Right Proscenium Column) */}
          <mesh position={[9.2, 4.8, 0.2]} receiveShadow castShadow>
            <boxGeometry args={[1.6, 8.4, 0.5]} />
            <meshStandardMaterial
              map={velvetTex}
              color="#80081d"
              roughness={0.85}
              metalness={0.05}
            />
          </mesh>
          {/* Right Golden Curtain Tieback & Tassel */}
          <group position={[8.4, 3.8, 0.45]}>
            <mesh rotation={[0, 0, -Math.PI / 4]}>
              <torusGeometry args={[0.26, 0.035, 16, 32]} />
              <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#fbbf24" />
            </mesh>
            <mesh position={[0, -0.38, 0]}>
              <coneGeometry args={[0.08, 0.4, 16]} />
              <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#f59e0b" />
            </mesh>
          </group>

          {/* Overhead Velvet Scalloped Valance / Grand Border spanning proscenium */}
          <mesh position={[0, 8.4, 0.3]} castShadow>
            <boxGeometry args={[19.6, 1.2, 0.3]} />
            <meshStandardMaterial
              map={velvetTex}
              color="#80081d"
              roughness={0.85}
              metalness={0.05}
            />
          </mesh>
          {/* Golden Fringe along Valance bottom */}
          <mesh position={[0, 7.75, 0.35]}>
            <boxGeometry args={[19.6, 0.1, 0.08]} />
            <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#fbbf24" />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 3. AUDITORIUM HALL, FLOORS & CARPETED AISLES                      */}
      {/* ================================================================= */}
      <group position={[0, 0, 0]}>
        {/* Main Floor (Under Seating Area, Z from 4.6 to 25.0) */}
        <mesh position={[0, -0.01, 15.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24.4, 21.0]} />
          <meshStandardMaterial color="#0c0e14" roughness={0.8} metalness={0.2} />
        </mesh>

        {/* Central Red Carpet Aisle (Z from 4.8 to 24.5, Width 2.4m) */}
        <mesh position={[0, 0.005, 14.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[2.5, 20.0]} />
          <meshStandardMaterial
            map={carpetTex}
            roughness={0.7}
            metalness={0.1}
          />
        </mesh>

        {/* Left Side Aisle Carpet */}
        <mesh position={[-8.8, 0.005, 14.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.5, 20.0]} />
          <meshStandardMaterial map={carpetTex} roughness={0.7} color="#4c0612" />
        </mesh>

        {/* Right Side Aisle Carpet */}
        <mesh position={[8.8, 0.005, 14.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.5, 20.0]} />
          <meshStandardMaterial map={carpetTex} roughness={0.7} color="#4c0612" />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 4. INSTANCED RED VELVET AUDITORIUM SEATS & LIVING AUDIENCE        */}
      {/* ================================================================= */}
      <InstancedAuditoriumSeats matrices={seatInstances} velvetTex={velvetTex} goldTex={goldTex} />
      <LivingAudience />

      {/* ================================================================= */}
      {/* 5. TIERED BALCONY MEZZANINE & BRASS BALUSTRADES                   */}
      {/* ================================================================= */}
      <group position={[0, 4.6, 21.5]}>
        {/* Balcony Overhang Floor */}
        <mesh receiveShadow castShadow>
          <boxGeometry args={[24.4, 0.5, 7.0]} />
          <meshStandardMaterial color="#1a1512" roughness={0.4} metalness={0.2} />
        </mesh>

        {/* Balcony Velvet Underside Fascia */}
        <mesh position={[0, -0.28, -3.45]}>
          <boxGeometry args={[24.4, 0.15, 0.1]} />
          <meshStandardMaterial map={goldTex} metalness={0.9} color="#d4af37" />
        </mesh>

        {/* Balcony Brass Railing */}
        <group position={[0, 0.6, -3.4]}>
          {/* Top Rail */}
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[24.2, 0.08, 0.12]} />
            <meshStandardMaterial map={goldTex} metalness={0.92} roughness={0.18} color="#fbbf24" />
          </mesh>
          {/* Balusters */}
          {[-11, -9, -7, -5, -3, -1, 1, 3, 5, 7, 9, 11].map((bx) => (
            <mesh key={bx} position={[bx, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.9, 12]} />
              <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#f59e0b" />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================================================================= */}
      {/* 6. WALLS, PILASTERS, FRAMED ARTWORK & WALL SCONCES                */}
      {/* ================================================================= */}
      <group>
        {/* Left Wall (X = -12.2) */}
        <mesh position={[-12.2, 4.8, 10.0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[32.0, 9.6]} />
          <meshStandardMaterial color="#0f131c" roughness={0.65} metalness={0.2} />
        </mesh>

        {/* Right Wall (X = 12.2) */}
        <mesh position={[12.2, 4.8, 10.0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[32.0, 9.6]} />
          <meshStandardMaterial color="#0f131c" roughness={0.65} metalness={0.2} />
        </mesh>

        {/* Back Wall (Z = 25.0) */}
        <mesh position={[0, 4.8, 25.0]} rotation={[0, Math.PI, 0]} receiveShadow>
          <planeGeometry args={[24.4, 9.6]} />
          <meshStandardMaterial color="#0f131c" roughness={0.65} metalness={0.2} />
        </mesh>

        {/* Ceiling (Y = 9.4) */}
        <mesh position={[0, 9.4, 10.0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24.4, 32.0]} />
          <meshStandardMaterial color="#0a0d14" roughness={0.8} />
        </mesh>

        {/* Fluted Gold Pilasters along Side Walls */}
        {[-8, -4, 0, 4, 8, 12, 16, 20].map((pz) => (
          <React.Fragment key={pz}>
            {/* Left Pilaster */}
            <group position={[-12.0, 4.8, pz]}>
              <mesh castShadow>
                <boxGeometry args={[0.3, 9.6, 0.45]} />
                <meshStandardMaterial map={goldTex} metalness={0.88} roughness={0.22} color="#c59b27" />
              </mesh>
              {/* Art Deco Wall Sconce Lamp */}
              <group position={[0.22, -0.6, 0]}>
                <mesh>
                  <sphereGeometry args={[0.16, 16, 16]} />
                  <meshStandardMaterial
                    color="#fef3c7"
                    emissive="#f59e0b"
                    emissiveIntensity={1.4}
                    roughness={0.1}
                  />
                </mesh>
                <pointLight intensity={1.2} color="#fde047" distance={6} decay={2} />
              </group>
            </group>

            {/* Right Pilaster */}
            <group position={[12.0, 4.8, pz]}>
              <mesh castShadow>
                <boxGeometry args={[0.3, 9.6, 0.45]} />
                <meshStandardMaterial map={goldTex} metalness={0.88} roughness={0.22} color="#c59b27" />
              </mesh>
              <group position={[-0.22, -0.6, 0]}>
                <mesh>
                  <sphereGeometry args={[0.16, 16, 16]} />
                  <meshStandardMaterial
                    color="#fef3c7"
                    emissive="#f59e0b"
                    emissiveIntensity={1.4}
                    roughness={0.1}
                  />
                </mesh>
                <pointLight intensity={1.2} color="#fde047" distance={6} decay={2} />
              </group>
            </group>
          </React.Fragment>
        ))}

        {/* Framed Vintage Theater Artwork on Left & Right Walls */}
        <group position={[-12.05, 3.8, 8.0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh receiveShadow>
            <planeGeometry args={[1.6, 2.4]} />
            <meshStandardMaterial map={poster1Tex} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <boxGeometry args={[1.75, 2.55, 0.05]} />
            <meshStandardMaterial map={goldTex} metalness={0.9} color="#d4af37" />
          </mesh>
        </group>

        <group position={[12.05, 3.8, 8.0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh receiveShadow>
            <planeGeometry args={[1.6, 2.4]} />
            <meshStandardMaterial map={poster2Tex} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <boxGeometry args={[1.75, 2.55, 0.05]} />
            <meshStandardMaterial map={goldTex} metalness={0.9} color="#d4af37" />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 7. GRAND TIERED CRYSTAL & BRASS CHANDELIERS                       */}
      {/* ================================================================= */}
      {/* Center Grand Chandelier */}
      <group ref={chandelierRef} position={[0, 7.4, 11.5]}>
        {/* Brass Mounting Chain */}
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 2.0, 8]} />
          <meshStandardMaterial map={goldTex} metalness={0.92} roughness={0.15} color="#d4af37" />
        </mesh>
        {/* Tier 1 Brass Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.8, 0.06, 16, 48]} />
          <meshStandardMaterial map={goldTex} metalness={0.95} roughness={0.15} color="#fbbf24" />
        </mesh>
        {/* Tier 2 Brass Ring */}
        <mesh position={[0, -0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.2, 0.05, 16, 36]} />
          <meshStandardMaterial map={goldTex} metalness={0.95} roughness={0.15} color="#fbbf24" />
        </mesh>
        {/* Tier 3 Brass Ring */}
        <mesh position={[0, -1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6, 0.04, 16, 24]} />
          <meshStandardMaterial map={goldTex} metalness={0.95} roughness={0.15} color="#fbbf24" />
        </mesh>
        {/* Radiant Crystal Core */}
        <mesh position={[0, -0.5, 0]}>
          <octahedronGeometry args={[0.45, 1]} />
          <meshStandardMaterial
            color="#fffbeb"
            emissive="#fde047"
            emissiveIntensity={2.2}
            roughness={0.05}
          />
        </mesh>
        {/* Chandelier Radiant Ambient Light */}
        <pointLight position={[0, -0.5, 0]} intensity={4.5} color="#fef3c7" distance={18} decay={2} castShadow />
      </group>

      {/* Left Chandelier */}
      <group ref={chandelierLRef} position={[-5.8, 6.8, 6.5]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.9, 0.04, 12, 32]} />
          <meshStandardMaterial map={goldTex} metalness={0.9} color="#d4af37" />
        </mesh>
        <mesh position={[0, -0.3, 0]}>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.8} />
        </mesh>
        <pointLight position={[0, -0.3, 0]} intensity={2.0} color="#fde047" distance={10} decay={2} />
      </group>

      {/* Right Chandelier */}
      <group ref={chandelierRRef} position={[5.8, 6.8, 6.5]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.9, 0.04, 12, 32]} />
          <meshStandardMaterial map={goldTex} metalness={0.9} color="#d4af37" />
        </mesh>
        <mesh position={[0, -0.3, 0]}>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.8} />
        </mesh>
        <pointLight position={[0, -0.3, 0]} intensity={2.0} color="#fde047" distance={10} decay={2} />
      </group>

      {/* ================================================================= */}
      {/* 8. BACKSTAGE WINGS & LOCKED VINTAGE EXIT DOOR                     */}
      {/* ================================================================= */}
      <group position={[-11.5, 0.8, -3.5]}>
        {/* Backstage Brick Wall Facade with Real Navigable Doorway Opening */}
        {/* Upstage Jamb Wall Segment (Z < -0.75 in local group) */}
        <mesh position={[0, 2.2, -1.65]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.5, 4.4, 0.3]} />
          <meshStandardMaterial map={brickTex} roughness={0.8} />
        </mesh>

        {/* Downstage Jamb Wall Segment (Z > 0.75 in local group) */}
        <mesh position={[0, 2.2, 1.65]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.5, 4.4, 0.3]} />
          <meshStandardMaterial map={brickTex} roughness={0.8} />
        </mesh>

        {/* Overhead Lintel Header Segment above Door Opening */}
        <mesh position={[0, 3.55, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.8, 1.7, 0.3]} />
          <meshStandardMaterial map={brickTex} roughness={0.8} />
        </mesh>

        {/* Door Frame Surround */}
        <mesh position={[0, 1.45, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.55, 2.85, 0.35]} />
          <meshStandardMaterial color="#2d1d0f" roughness={0.4} />
        </mesh>

        {/* Open Doorway Passage Floor Ramp to Illuminated Passage */}
        <mesh position={[-0.8, 0.01, 0]} receiveShadow>
          <boxGeometry args={[1.6, 0.04, 1.4]} />
          <meshStandardMaterial map={parquetTex} roughness={0.4} color="#351a0c" />
        </mesh>

        {/* Vintage Wooden Door with Animated Hinge */}
        <group ref={doorHingeRef} position={[0, 0.05, 0.72]}>
          <mesh position={[0, 1.35, -0.72]} castShadow receiveShadow>
            <boxGeometry args={[0.12, 2.65, 1.38]} />
            <meshStandardMaterial
              map={parquetTex}
              color="#3a1c0d"
              roughness={0.35}
              metalness={0.15}
            />
          </mesh>
          {/* Heavy Antique Brass Keyhole Plate & Knob */}
          <group position={[0.07, 1.25, -0.3]}>
            <mesh>
              <boxGeometry args={[0.02, 0.32, 0.12]} />
              <meshStandardMaterial map={goldTex} metalness={0.92} roughness={0.2} color="#fbbf24" />
            </mesh>
            <mesh position={[0.03, 0.05, 0]}>
              <sphereGeometry args={[0.045, 16, 16]} />
              <meshStandardMaterial map={goldTex} metalness={0.95} color="#d4af37" />
            </mesh>
            {/* Keyhole slot */}
            <mesh position={[0.012, -0.06, 0]}>
              <boxGeometry args={[0.005, 0.06, 0.015]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
          </group>
        </group>

        {/* Lantern above Door */}
        <group position={[0.25, 3.0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.1, 0.15, 0.3, 8]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive={isBackstageDoorUnlocked ? '#10b981' : '#f59e0b'}
              emissiveIntensity={isBackstageDoorUnlocked ? 2.5 : 1.2}
            />
          </mesh>
          <pointLight
            position={[0, 0, 0]}
            intensity={isBackstageDoorUnlocked ? 3.0 : 1.5}
            color={isBackstageDoorUnlocked ? '#34d399' : '#fde047'}
            distance={5}
          />
        </group>

        {/* Illuminated Passage revealed behind opened door */}
        {isBackstageDoorOpen && (
          <group position={[-1.2, 1.4, 0]}>
            <mesh>
              <planeGeometry args={[2.5, 3.2]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.35} side={THREE.DoubleSide} />
            </mesh>
            <pointLight position={[0, 0, 0]} intensity={4.0} color="#fbbf24" distance={8} decay={1.5} />
          </group>
        )}
      </group>

      {/* ================================================================= */}
      {/* 9. THE MYSTERIOUS GOLDEN KEY & PEDESTAL                          */}
      {/* ================================================================= */}
      <group position={[5.2, 0.8, 2.0]}>
        {/* Ornate Mahogany Pedestal */}
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.48, 1.1, 24]} />
          <meshStandardMaterial map={parquetTex} roughness={0.3} color="#2b1409" />
        </mesh>
        {/* Gold Trim Ring */}
        <mesh position={[0, 1.11, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.04, 24]} />
          <meshStandardMaterial map={goldTex} metalness={0.9} color="#d4af37" />
        </mesh>
        {/* Velvet Presentation Cushion */}
        <mesh position={[0, 1.14, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.04, 24]} />
          <meshStandardMaterial map={velvetTex} color="#6a081a" roughness={0.8} />
        </mesh>

        {/* Floating Golden Key (Visible until collected) */}
        {!hasGoldenKey && (
          <group position={[0, 0, 0]}>
            <group ref={keyMeshRef} position={[0, 1.38, 0]} rotation={[0, 0, -Math.PI / 4]}>
              {/* Key Bow (Ornate Ring) */}
              <mesh position={[0, 0.22, 0]}>
                <torusGeometry args={[0.09, 0.022, 16, 32]} />
                <meshStandardMaterial
                  map={goldTex}
                  metalness={0.95}
                  roughness={0.12}
                  color="#fbbf24"
                  emissive="#f59e0b"
                  emissiveIntensity={0.35}
                />
              </mesh>
              {/* Key Stem / Shaft */}
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.32, 16]} />
                <meshStandardMaterial map={goldTex} metalness={0.95} roughness={0.12} color="#fbbf24" />
              </mesh>
              {/* Key Bitted Teeth */}
              <mesh position={[0.04, -0.1, 0]}>
                <boxGeometry args={[0.07, 0.08, 0.02]} />
                <meshStandardMaterial map={goldTex} metalness={0.95} roughness={0.12} color="#fbbf24" />
              </mesh>
            </group>

            {/* Glowing Golden Shimmer Aura Ring */}
            <mesh ref={keyAuraRef} position={[0, 1.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.18, 0.3, 32]} />
              <meshBasicMaterial color="#fde047" transparent opacity={0.6} side={THREE.DoubleSide} />
            </mesh>

            {/* Radiant Key Point Light */}
            <pointLight position={[0, 1.45, 0]} intensity={2.5} color="#fbbf24" distance={4} />
          </group>
        )}
      </group>

      {/* ================================================================= */}
      {/* 10. VINTAGE RETRO MICROPHONE ON STAGE                            */}
      {/* ================================================================= */}
      <group position={[0, 0.8, 1.6]}>
        {/* Cast Iron Base */}
        <mesh position={[0, 0.025, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 0.05, 24]} />
          <meshStandardMaterial color="#1a1512" roughness={0.5} metalness={0.7} />
        </mesh>
        {/* Brass Telescoping Stand */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 1.25, 16]} />
          <meshStandardMaterial map={goldTex} metalness={0.92} roughness={0.18} color="#d4af37" />
        </mesh>
        {/* 1920s Spring-Mounted Ribbon Microphone Capsule */}
        <group position={[0, 1.32, 0]}>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.1, 0.012, 16, 32]} />
            <meshStandardMaterial map={goldTex} metalness={0.95} color="#fbbf24" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.055, 0.055, 0.12, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.15} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 11. GRAND RETRO STAGE PRESENTATION DISPLAY (Phase 3A.6 Section 5) */}
      {/* ================================================================= */}
      <group position={[-2.8, 0.8, -1.2]} rotation={[0, 0.22, 0]}>
        {/* Support Brass Pedestal Stand */}
        <mesh position={[0, 0.8, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, 1.6, 16]} />
          <meshStandardMaterial map={goldTex} metalness={0.9} roughness={0.2} color="#fbbf24" />
        </mesh>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.42, 0.08, 24]} />
          <meshStandardMaterial color="#1a1512" roughness={0.4} metalness={0.6} />
        </mesh>

        {/* Large Art Deco Gilded Frame (3.2m wide x 2.2m tall) */}
        <group position={[0, 2.2, 0]}>
          {/* Main Beveled Gold Frame */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.2, 2.2, 0.14]} />
            <meshStandardMaterial map={goldTex} metalness={0.92} roughness={0.18} color="#d4af37" />
          </mesh>
          {/* Inner Stepped Decorative Inset */}
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[3.04, 2.04, 0.08]} />
            <meshStandardMaterial color="#111827" roughness={0.8} />
          </mesh>
          {/* High-Resolution Presentation Screen Face */}
          <mesh position={[0, 0, 0.085]}>
            <planeGeometry args={[2.92, 1.92]} />
            <meshBasicMaterial map={screenTex} />
          </mesh>
          {/* Subtle Ambient Gold Glow Wash */}
          <pointLight position={[0, 0, 0.4]} intensity={2.2} color="#fbbf24" distance={5} decay={2} />
        </group>
      </group>
    </group>
  )
}

/**
 * High-performance instanced theater seats component (140 seats).
 */
function InstancedAuditoriumSeats({ matrices, velvetTex, goldTex }) {
  const meshRef = useRef()

  useEffect(() => {
    if (!meshRef.current || !matrices) return
    matrices.forEach((mat, i) => {
      meshRef.current.setMatrixAt(i, mat)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  }, [matrices])

  return (
    <instancedMesh ref={meshRef} args={[null, null, matrices.length]} castShadow receiveShadow>
      {/* Compound seat geometry: cushion + curved backrest */}
      <boxGeometry args={[0.52, 0.72, 0.48]} />
      <meshStandardMaterial
        map={velvetTex}
        color="#700618"
        roughness={0.8}
        metalness={0.1}
      />
    </instancedMesh>
  )
}
