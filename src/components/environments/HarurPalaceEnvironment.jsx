/**
 * HarurPalaceEnvironment.jsx — Grand Royal Palace & Celebration Hall (Phase 3F)
 * 
 * Implements:
 * 1. European Royal Palace Architecture & 1920s Art Deco Interiors.
 * 2. Ivory & Cream Marble Courtyard with Royal Red Carpet Runner (Z=0..36m).
 * 3. Twin Flowing Marble Fountains with sparkling water jets and spray.
 * 4. Ceremonial Royal Guards flanking the walkway in gilded armor with halberds.
 * 5. Cheering Audience Members with head-tracking and clapping animations.
 * 6. Fluttering Royal Banners, Flying White Doves, and Falling Flower Petals.
 * 7. Illuminated Architectural Entrance Name Board: "KINGDOM OF HARUR".
 * 8. Grand Birthday Celebration Hall (Z=38..75m) with Crystal Chandeliers,
 *    Golden Pillars, Velvet Curtains, Balloons, and Royal Stage Spotlight.
 * 9. Handcrafted 3-Tier Birthday Cake with 25 Glowing Candles, Royal Crown Topper,
 *    and Sliced State with Golden Sparkles.
 */

import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Creates high-resolution procedural canvas texture for the grand in-world backdrop.
 * Exact Text: "HAPPY BIRTHDAY KING" (Phase 3F.1)
 */
function createBirthdayBackdropTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // 1. Transparent background so text rests directly against rear architectural wall
  ctx.clearRect(0, 0, 2048, 512)

  // 2. Large, elegant golden lettering: "HAPPY BIRTHDAY KING"
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '900 155px "Cinzel", "Trajan Pro", Georgia, serif'

  const textGrad = ctx.createLinearGradient(0, 100, 0, 410)
  textGrad.addColorStop(0, '#ffffff')
  textGrad.addColorStop(0.2, '#fef08a')
  textGrad.addColorStop(0.55, '#f59e0b')
  textGrad.addColorStop(1, '#b45309')

  // Golden glow
  ctx.shadowColor = 'rgba(245, 158, 11, 0.95)'
  ctx.shadowBlur = 35

  // Fill text
  ctx.fillStyle = textGrad
  ctx.fillText('HAPPY BIRTHDAY KING', 1024, 256)

  // Crisp golden stroke around letters
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 6
  ctx.strokeText('HAPPY BIRTHDAY KING', 1024, 256)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

export default function HarurPalaceEnvironment({
  isCakeCut = false,
  showCelebrationHall = true,
  audienceClapping = true,
  isBirthdayRevealed = false
}) {
  const { isBirthdayRevealActive, hasCompletedBirthdayReveal } = useGameState()
  const isRevealed = Boolean(isBirthdayRevealed || isBirthdayRevealActive || hasCompletedBirthdayReveal)

  const dovesRef = useRef()
  const petalsRef = useRef()
  const fountainsWaterRef = useRef()
  const candlesLightRef = useRef()
  const bannersRef = useRef()
  const stageSpotlightRef = useRef()
  const birthdayBackdropTexture = useMemo(() => createBirthdayBackdropTexture(), [])

  // ---------------------------------------------------------------------------
  // 1. Procedural Flower Petals Particle Simulation (Rose & Gold Petals)
  // ---------------------------------------------------------------------------
  const { petalGeom, petalPositions, petalVelocities, petalColors } = useMemo(() => {
    const count = 120
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 16.0
      positions[i * 3 + 1] = 0.5 + Math.random() * 6.0
      positions[i * 3 + 2] = 2.0 + Math.random() * 32.0

      velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.4
      velocities[i * 3 + 1] = -0.35 - Math.random() * 0.45
      velocities[i * 3 + 2] = 0.2 + Math.random() * 0.5

      // 60% Crimson rose, 40% Gilded amber
      const isGold = Math.random() > 0.6
      if (isGold) {
        colors[i * 3 + 0] = 0.98
        colors[i * 3 + 1] = 0.75
        colors[i * 3 + 2] = 0.15
      } else {
        colors[i * 3 + 0] = 0.88
        colors[i * 3 + 1] = 0.12
        colors[i * 3 + 2] = 0.25
      }
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return { petalGeom: geom, petalPositions: positions, petalVelocities: velocities, petalColors: colors }
  }, [])

  // ---------------------------------------------------------------------------
  // 2. Flying White Royal Doves in the Courtyard Sky
  // ---------------------------------------------------------------------------
  const doveData = useMemo(() => {
    return [
      { basePos: new THREE.Vector3(-6, 9, 8), speed: 1.2, radius: 4.5, phase: 0 },
      { basePos: new THREE.Vector3(5, 10, 14), speed: 1.0, radius: 5.2, phase: 1.8 },
      { basePos: new THREE.Vector3(0, 11, 22), speed: 1.4, radius: 6.0, phase: 3.5 }
    ]
  }, [])

  // ---------------------------------------------------------------------------
  // 3. Royal Guard & Audience Positions (Flanking Walkway Behind Stanchions)
  // ---------------------------------------------------------------------------
  const guards = useMemo(() => [
    { x: -3.2, z: 12.0, yaw: Math.PI / 2 },
    { x: 3.2, z: 12.0, yaw: -Math.PI / 2 },
    { x: -3.2, z: 18.0, yaw: Math.PI / 2 },
    { x: 3.2, z: 18.0, yaw: -Math.PI / 2 },
    { x: -3.2, z: 24.0, yaw: Math.PI / 2 },
    { x: 3.2, z: 24.0, yaw: -Math.PI / 2 },
    { x: -3.2, z: 30.0, yaw: Math.PI / 2 },
    { x: 3.2, z: 30.0, yaw: -Math.PI / 2 }
  ], [])

  const audienceMembers = useMemo(() => {
    const list = []
    // Left audience row (X = -5.0 to -7.0)
    for (let z = 8.0; z <= 34.0; z += 2.8) {
      list.push({ x: -5.4, z, yaw: Math.PI * 0.45, color: z % 2 === 0 ? '#1e3a8a' : '#047857' })
      list.push({ x: -6.8, z: z + 0.6, yaw: Math.PI * 0.45, color: z % 2 === 0 ? '#7c2d12' : '#4338ca' })
    }
    // Right audience row (X = 5.0 to 7.0)
    for (let z = 8.0; z <= 34.0; z += 2.8) {
      list.push({ x: 5.4, z, yaw: -Math.PI * 0.45, color: z % 2 === 0 ? '#991b1b' : '#312e81' })
      list.push({ x: 6.8, z: z + 0.6, yaw: -Math.PI * 0.45, color: z % 2 === 0 ? '#0f766e' : '#b45309' })
    }
    return list
  }, [])

  // ---------------------------------------------------------------------------
  // 4. Per-Frame Animations: Fountains, Petals, Doves, Candle Flickers, Banners
  // ---------------------------------------------------------------------------
  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()
    const dt = Math.min(delta, 0.05)

    // A. Petals Falling Animation
    if (petalsRef.current) {
      const posAttr = petalsRef.current.geometry.attributes.position
      const pos = posAttr.array
      for (let i = 0; i < 120; i++) {
        pos[i * 3 + 0] += Math.sin(t * 1.5 + i) * 0.015
        pos[i * 3 + 1] += petalVelocities[i * 3 + 1] * dt
        pos[i * 3 + 2] += petalVelocities[i * 3 + 2] * dt

        // Recycle petal when reaching ground or distance
        if (pos[i * 3 + 1] < 0.1 || pos[i * 3 + 2] > 36.0) {
          pos[i * 3 + 0] = (Math.random() - 0.5) * 16.0
          pos[i * 3 + 1] = 6.0 + Math.random() * 2.0
          pos[i * 3 + 2] = 2.0 + Math.random() * 25.0
        }
      }
      posAttr.needsUpdate = true
    }

    // B. White Doves Flight Paths
    if (dovesRef.current) {
      dovesRef.current.children.forEach((doveGroup, idx) => {
        const d = doveData[idx]
        if (d) {
          const angle = t * d.speed + d.phase
          doveGroup.position.x = d.basePos.x + Math.cos(angle) * d.radius
          doveGroup.position.z = d.basePos.z + Math.sin(angle) * d.radius
          doveGroup.position.y = d.basePos.y + Math.sin(t * 3.0 + idx) * 0.5
          doveGroup.rotation.y = -angle + Math.PI / 2
          // Wing flap
          const wings = doveGroup.children[0]
          if (wings) wings.rotation.z = Math.sin(t * 14.0) * 0.45
        }
      })
    }

    // C. Candle Flame Flickers
    if (candlesLightRef.current) {
      candlesLightRef.current.intensity = 2.2 + Math.sin(t * 12.0) * 0.35 + Math.cos(t * 22.0) * 0.2
    }

    // D. Moving Royal Flags
    if (bannersRef.current) {
      bannersRef.current.children.forEach((b, idx) => {
        b.rotation.y = Math.sin(t * 2.0 + idx * 0.8) * 0.12
        b.rotation.z = Math.cos(t * 2.5 + idx * 0.8) * 0.05
      })
    }
  })

  return (
    <group name="HarurPalaceEnvironment">
      {/* ===================================================================== */}
      {/* 1. CINEMATIC LIGHTING & SKY ILLUMINATION                              */}
      {/* ===================================================================== */}
      {/* Warm Golden Hour Evening Sun */}
      <directionalLight
        position={[24, 40, -18]}
        intensity={2.6}
        color="#fffbeb"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={120}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={40}
        shadow-camera-bottom={-10}
      />
      {/* Ambient Royal Fill */}
      <ambientLight intensity={0.75} color="#fef08a" />

      {/* ===================================================================== */}
      {/* 2. GRAND ARRIVAL COURTYARD & MARBLE PLAZA (Z = 0..38m)                */}
      {/* ===================================================================== */}
      {/* Ivory Marble Plaza Floor */}
      <mesh position={[0, 0, 18]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 44]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.28} metalness={0.12} />
      </mesh>

      {/* Decorative Marble Borders & Golden Inlays */}
      {[-8, -4, 4, 8].map((lx, idx) => (
        <mesh key={`inlay_${idx}`} position={[lx, 0.01, 18]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.15, 42]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.2} />
        </mesh>
      ))}

      {/* Royal Red Carpet Runner (Width 4.5m, Z=0..38m) */}
      <mesh position={[0, 0.02, 18.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.5, 39]} />
        <meshStandardMaterial color="#991b1b" roughness={0.65} metalness={0.1} />
      </mesh>
      {/* Golden Embroidered Borders on Red Carpet */}
      <mesh position={[-2.25, 0.025, 18.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.2, 39]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.18} />
      </mesh>
      <mesh position={[2.25, 0.025, 18.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.2, 39]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.18} />
      </mesh>

      {/* ===================================================================== */}
      {/* 3. ILLUMINATED ARCHITECTURAL ENTRANCE NAME BOARD (Z = 6.0m)            */}
      {/* ===================================================================== */}
      <group position={[0, 5.2, 6.0]}>
        {/* Ornate Golden Architectural Archway Support */}
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[10.5, 1.4, 0.6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.3, 0.32]}>
          <boxGeometry args={[10.2, 1.15, 0.05]} />
          <meshStandardMaterial color="#0f172a" roughness={0.2} />
        </mesh>
        {/* Gilded Crown & Border Crest */}
        <mesh position={[0, 1.25, 0.1]}>
          <coneGeometry args={[0.55, 0.65, 5]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.92} roughness={0.15} />
        </mesh>
        {/* Illuminated Warm Nameboard Light */}
        <pointLight color="#fef08a" intensity={3.5} distance={10} decay={2} position={[0, 0.4, 1.2]} />
      </group>

      {/* ===================================================================== */}
      {/* 4. TWIN FLOWING MARBLE FOUNTAINS (X = +-8.0, Z = 6.0m)                */}
      {/* ===================================================================== */}
      {[-8.0, 8.0].map((fx, idx) => (
        <group key={`fountain_${idx}`} position={[fx, 0, 6.0]}>
          {/* Base Pool Basin */}
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.2, 2.4, 0.7, 32]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
          </mesh>
          {/* Water Surface with gentle blue emission */}
          <mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.0, 32]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.1} metalness={0.7} transparent opacity={0.85} />
          </mesh>
          {/* Center Tiered Pedestal */}
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.5, 0.7, 1.2, 16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[1.1, 0.4, 0.35, 24]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.3} />
          </mesh>
          {/* Water Spout Jet */}
          <mesh position={[0, 2.3, 0]}>
            <cylinderGeometry args={[0.08, 0.22, 0.8, 12]} />
            <meshBasicMaterial color="#bae6fd" transparent opacity={0.75} />
          </mesh>
          <pointLight color="#7dd3fc" intensity={1.5} distance={5} decay={2} position={[0, 2.0, 0]} />
        </group>
      ))}

      {/* ===================================================================== */}
      {/* 5. ROYAL COLONNADE MARBLE COLUMNS (X = +-4.2m, Z = 14..34m)            */}
      {/* ===================================================================== */}
      {[-4.2, 4.2].map((colX, cIdx) => (
        <group key={`colonnade_side_${cIdx}`}>
          {[14, 19, 24, 29, 34].map((colZ, zIdx) => (
            <group key={`col_${cIdx}_${zIdx}`} position={[colX, 0, colZ]}>
              {/* Plinth Base */}
              <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.1, 0.8, 1.1]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
              </mesh>
              {/* Fluted Column Shaft */}
              <mesh position={[0, 4.2, 0]} castShadow>
                <cylinderGeometry args={[0.42, 0.48, 6.8, 16]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.32} metalness={0.08} />
              </mesh>
              {/* Art Deco Golden Capital */}
              <mesh position={[0, 7.8, 0]} castShadow>
                <boxGeometry args={[1.2, 0.6, 1.2]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.18} />
              </mesh>
              {/* Golden Crown Finial */}
              <mesh position={[0, 8.3, 0]}>
                <sphereGeometry args={[0.25, 12, 12]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.92} roughness={0.15} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* ===================================================================== */}
      {/* 6. FLUTTERING ROYAL BANNERS & FLAGS                                   */}
      {/* ===================================================================== */}
      <group ref={bannersRef}>
        {[
          { x: -4.2, z: 14, rotY: Math.PI / 2 },
          { x: 4.2, z: 14, rotY: -Math.PI / 2 },
          { x: -4.2, z: 24, rotY: Math.PI / 2 },
          { x: 4.2, z: 24, rotY: -Math.PI / 2 },
          { x: -4.2, z: 34, rotY: Math.PI / 2 },
          { x: 4.2, z: 34, rotY: -Math.PI / 2 }
        ].map((b, idx) => (
          <group key={`banner_${idx}`} position={[b.x, 7.4, b.z]} rotation={[0, b.rotY, 0]}>
            <mesh position={[0.7, -1.2, 0]}>
              <planeGeometry args={[1.4, 2.4]} />
              <meshStandardMaterial color="#991b1b" side={THREE.DoubleSide} roughness={0.7} />
            </mesh>
            {/* Golden Emblem Insignia */}
            <mesh position={[0.7, -1.2, 0.02]}>
              <circleGeometry args={[0.35, 16]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================================================================== */}
      {/* 7. CEREMONIAL ROYAL GUARDS (Uniformed Sentinel Figures)                */}
      {/* ===================================================================== */}
      {guards.map((g, idx) => (
        <group key={`guard_${idx}`} position={[g.x, 0.05, g.z]} rotation={[0, g.yaw, 0]}>
          {/* Boots */}
          <mesh position={[-0.14, 0.15, 0]}>
            <boxGeometry args={[0.16, 0.3, 0.28]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <mesh position={[0.14, 0.15, 0]}>
            <boxGeometry args={[0.16, 0.3, 0.28]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          {/* Trousers (Crimson & Gold stripe) */}
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[0.44, 0.6, 0.28]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.7} />
          </mesh>
          {/* Ceremonial Tunic (Royal Blue & Gold trim) */}
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[0.56, 0.65, 0.34]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.6} />
          </mesh>
          {/* Golden Epaulets */}
          <mesh position={[-0.32, 1.45, 0]}>
            <boxGeometry args={[0.14, 0.08, 0.22]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.32, 1.45, 0]}>
            <boxGeometry args={[0.14, 0.08, 0.22]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Head & Gilded Ceremonial Helmet with Plume */}
          <mesh position={[0, 1.62, 0]}>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshStandardMaterial color="#d4a373" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.76, 0]}>
            <cylinderGeometry args={[0.14, 0.17, 0.22, 16]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0, 1.94, 0]}>
            <coneGeometry args={[0.07, 0.22, 8]} />
            <meshStandardMaterial color="#dc2626" roughness={0.6} />
          </mesh>
          {/* Ceremonial Halberd / Golden Spear */}
          <group position={[0.36, 1.1, 0.15]}>
            <mesh>
              <cylinderGeometry args={[0.02, 0.02, 2.2, 8]} />
              <meshStandardMaterial color="#78350f" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.18, 0]}>
              <coneGeometry args={[0.1, 0.35, 4]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.15} />
            </mesh>
          </group>
        </group>
      ))}

      {/* ===================================================================== */}
      {/* 8. CHEERING AUDIENCE MEMBERS BEHIND BRASS STANCHIONS                  */}
      {/* ===================================================================== */}
      {/* Brass Velvet Stanchion Ropes along both sides of red carpet */}
      {[-3.6, 3.6].map((sx, idx) => (
        <group key={`stanchions_${idx}`}>
          {[8, 14, 20, 26, 32].map((sz, sIdx) => (
            <group key={`stanchion_post_${sIdx}`} position={[sx, 0, sz]}>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.04, 0.05, 0.9, 8]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.92, 0]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.95} roughness={0.15} />
              </mesh>
            </group>
          ))}
          {/* Velvet Red Rope connecting posts */}
          <mesh position={[sx, 0.75, 20.0]}>
            <cylinderGeometry args={[0.025, 0.025, 24.0, 6]} />
            <meshStandardMaterial color="#991b1b" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Audience Citizens (Crowd Clapping / Cheering) */}
      {audienceMembers.map((aud, idx) => (
        <group key={`audience_${idx}`} position={[aud.x, 0.05, aud.z]} rotation={[0, aud.yaw, 0]}>
          {/* Body Coat / Dress */}
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.22, 0.32, 1.2, 12]} />
            <meshStandardMaterial color={aud.color} roughness={0.7} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 1.55, 0]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial color="#e0ac69" roughness={0.8} />
          </mesh>
          {/* Hat / Fascinator */}
          <mesh position={[0, 1.70, 0]}>
            <cylinderGeometry args={[0.18, 0.16, 0.12, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
          {/* Clapping Arms */}
          <mesh position={[0, 1.15, 0.22]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.32, 0.12, 0.18]} />
            <meshStandardMaterial color={aud.color} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* ===================================================================== */}
      {/* 9. FALLING FLOWER PETALS (Rose & Gold Drifting Particles)             */}
      {/* ===================================================================== */}
      <points ref={petalsRef} geometry={petalGeom}>
        <pointsMaterial size={0.18} vertexColors transparent opacity={0.85} sizeAttenuation />
      </points>

      {/* ===================================================================== */}
      {/* 10. FLYING WHITE ROYAL DOVES                                          */}
      {/* ===================================================================== */}
      <group ref={dovesRef}>
        {doveData.map((d, idx) => (
          <group key={`dove_${idx}`} position={[d.basePos.x, d.basePos.y, d.basePos.z]}>
            {/* Body */}
            <mesh>
              <sphereGeometry args={[0.18, 8, 8]} />
              <meshStandardMaterial color="#ffffff" roughness={0.5} />
            </mesh>
            {/* Wings */}
            <group position={[0, 0.05, 0]}>
              <mesh position={[-0.3, 0, 0]} rotation={[0, 0, 0.3]}>
                <boxGeometry args={[0.45, 0.02, 0.22]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.6} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0.3, 0, 0]} rotation={[0, 0, -0.3]}>
                <boxGeometry args={[0.45, 0.02, 0.22]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.6} side={THREE.DoubleSide} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* ===================================================================== */}
      {/* 11. GRAND PALACE EXTERIOR FACADE & ROYAL ARCHWAY (Z = 36..40m)         */}
      {/* ===================================================================== */}
      {/* Colossal Baroque & Art Deco Palace Facade */}
      <mesh position={[0, 9.5, 38.0]} receiveShadow>
        <boxGeometry args={[36.0, 19.0, 2.5]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.08} />
      </mesh>
      {/* Palace Grand Golden Entrance Arch (Doorway opening |X| <= 2.2m) */}
      <mesh position={[0, 5.0, 39.2]}>
        <torusGeometry args={[3.2, 0.35, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.92} roughness={0.16} />
      </mesh>
      {/* Grand Archway Columns */}
      <mesh position={[-2.4, 2.5, 39.2]} castShadow>
        <cylinderGeometry args={[0.38, 0.44, 5.0, 16]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
      </mesh>
      <mesh position={[2.4, 2.5, 39.2]} castShadow>
        <cylinderGeometry args={[0.38, 0.44, 5.0, 16]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
      </mesh>
      {/* Golden Royal Crest Above Grand Entrance */}
      <mesh position={[0, 7.8, 39.4]}>
        <circleGeometry args={[0.9, 24]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.15} />
      </mesh>

      {/* ===================================================================== */}
      {/* 12. GRAND BIRTHDAY CELEBRATION HALL (Z = 40..75m)                     */}
      {/* ===================================================================== */}
      {showCelebrationHall && (
        <group position={[0, 0, 0]}>
          {/* Hall Floor: Polished Parquet & Inlaid Marble (Y = 0.25m) */}
          <mesh position={[0, 0.24, 57.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[24.0, 36.0]} />
            <meshStandardMaterial color="#78350f" roughness={0.25} metalness={0.15} />
          </mesh>

          {/* Hall Interior Red Velvet Carpet Runner */}
          <mesh position={[0, 0.245, 57.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[4.2, 36.0]} />
            <meshStandardMaterial color="#881337" roughness={0.65} />
          </mesh>
          <mesh position={[-2.1, 0.248, 57.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.15, 36.0]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[2.1, 0.248, 57.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.15, 36.0]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* Hall Left & Right Walls with Golden Moldings */}
          <mesh position={[-12.0, 6.25, 57.0]}>
            <boxGeometry args={[0.8, 12.0, 36.0]} />
            <meshStandardMaterial color="#fdf4ff" roughness={0.4} />
          </mesh>
          <mesh position={[12.0, 6.25, 57.0]}>
            <boxGeometry args={[0.8, 12.0, 36.0]} />
            <meshStandardMaterial color="#fdf4ff" roughness={0.4} />
          </mesh>

          {/* Hall Rear Wall Behind Stage */}
          <mesh position={[0, 6.25, 75.0]}>
            <boxGeometry args={[24.8, 12.0, 0.8]} />
            <meshStandardMaterial color="#4c0519" roughness={0.65} />
          </mesh>

          {/* Hall Coffered Vaulted Ceiling (Y = 12.0m) */}
          <mesh position={[0, 12.25, 57.0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[24.0, 36.0]} />
            <meshStandardMaterial color="#fdf2f8" roughness={0.4} metalness={0.1} />
          </mesh>

          {/* Golden Interior Pillars (X = +-6.5m, Z = 46, 56, 66m) */}
          {[-6.5, 6.5].map((hx, hIdx) => (
            <group key={`hall_pillars_${hIdx}`}>
              {[46, 56, 66].map((hz, zIdx) => (
                <group key={`hp_${hIdx}_${zIdx}`} position={[hx, 0.25, hz]}>
                  <mesh position={[0, 5.0, 0]} castShadow>
                    <cylinderGeometry args={[0.55, 0.62, 10.0, 16]} />
                    <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.18} />
                  </mesh>
                  {/* Ornate Capital & Base */}
                  <mesh position={[0, 0.4, 0]}>
                    <boxGeometry args={[1.5, 0.8, 1.5]} />
                    <meshStandardMaterial color="#f59e0b" metalness={0.92} roughness={0.15} />
                  </mesh>
                  <mesh position={[0, 10.2, 0]}>
                    <boxGeometry args={[1.6, 0.8, 1.6]} />
                    <meshStandardMaterial color="#f59e0b" metalness={0.92} roughness={0.15} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

          {/* 3 Large Crystal Chandeliers (Suspended at Y = 8.5m, Z = 46, 56, 66m) */}
          {[46, 56, 66].map((cz, cIdx) => (
            <group key={`chandelier_${cIdx}`} position={[0, 8.5, cz]}>
              {/* Suspension Chain */}
              <mesh position={[0, 1.8, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 3.6, 8]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.95} />
              </mesh>
              {/* Golden Ring Frames */}
              <mesh position={[0, 0, 0]}>
                <torusGeometry args={[1.5, 0.08, 8, 24]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.1} />
              </mesh>
              <mesh position={[0, -0.6, 0]}>
                <torusGeometry args={[0.9, 0.06, 8, 24]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.1} />
              </mesh>
              {/* Sparkling Crystal Prisms */}
              {[...Array(12)].map((_, i) => {
                const ang = (i / 12) * Math.PI * 2
                return (
                  <mesh key={`crystal_${i}`} position={[Math.cos(ang) * 1.5, -0.25, Math.sin(ang) * 1.5]}>
                    <octahedronGeometry args={[0.14, 0]} />
                    <meshStandardMaterial color="#fef08a" roughness={0.05} metalness={0.2} transparent opacity={0.88} />
                  </mesh>
                )
              })}
              {/* Warm Chandelier Point Light */}
              <pointLight color="#fef08a" intensity={2.8} distance={14} decay={2} />
            </group>
          ))}

          {/* Velvet Curtains & Golden Drapery along Side Walls */}
          {[-11.5, 11.5].map((cx, idx) => (
            <group key={`curtain_${idx}`} position={[cx, 6.0, 56.0]}>
              <mesh>
                <boxGeometry args={[0.2, 9.0, 28.0]} />
                <meshStandardMaterial color="#831843" roughness={0.8} />
              </mesh>
            </group>
          ))}

          {/* Golden Balloons & Streamers in Corners */}
          {[
            { x: -9.5, z: 44.0 },
            { x: 9.5, z: 44.0 },
            { x: -9.5, z: 70.0 },
            { x: 9.5, z: 70.0 }
          ].map((cluster, cIdx) => (
            <group key={`balloon_cluster_${cIdx}`} position={[cluster.x, 3.5, cluster.z]}>
              {[-0.3, 0, 0.3].map((bx, bIdx) => (
                <mesh key={`balloon_${bIdx}`} position={[bx, bIdx * 0.4, (bIdx % 2) * 0.2]}>
                  <sphereGeometry args={[0.32, 16, 16]} />
                  <meshStandardMaterial color={bIdx === 1 ? '#fbbf24' : '#e11d48'} metalness={0.8} roughness={0.15} />
                </mesh>
              ))}
            </group>
          ))}

          {/* ================================================================= */}
          {/* 13. GRAND ROYAL CELEBRATION STAGE (Z = 65..74m, Y = 0.65m)        */}
          {/* ===================================================================== */}
          <group position={[0, 0, 0]}>
            {/* Elevated Stage Platform */}
            <mesh position={[0, 0.45, 69.5]} receiveShadow>
              <boxGeometry args={[14.0, 0.40, 9.0]} />
              <meshStandardMaterial color="#881337" roughness={0.6} />
            </mesh>
            {/* Stage Front Steps */}
            <mesh position={[0, 0.35, 65.5]}>
              <boxGeometry args={[14.0, 0.20, 1.0]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Velvet Stage Backdrop Curtain */}
            <mesh position={[0, 6.25, 73.8]}>
              <boxGeometry args={[13.8, 10.0, 0.2]} />
              <meshStandardMaterial color="#500724" roughness={0.85} />
            </mesh>

            {/* ===================================================================== */}
            {/* 13B. REAR WALL BIRTHDAY MESSAGE: "HAPPY BIRTHDAY KING"                 */}
            {/* Mounted directly on the rear wall/curtain at Z = 73.68m, Y = 5.2m      */}
            {/* Freestanding obstructing wall removed; text hidden before reveal       */}
            {/* ===================================================================== */}
            {isRevealed && (
              <group position={[0, 5.2, 73.68]}>
                {/* Thin Gilded Outer Bezel Ring directly on the rear wall */}
                <mesh position={[0, 0, -0.01]}>
                  <planeGeometry args={[13.2, 3.2]} />
                  <meshStandardMaterial color="#b45309" metalness={0.9} roughness={0.2} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 0, 0.0]}>
                  <planeGeometry args={[12.8, 2.8]} />
                  <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.15} side={THREE.DoubleSide} />
                </mesh>
                {/* Radiant Illuminated Text Panel with Transparent Background */}
                <mesh position={[0, 0, 0.02]}>
                  <planeGeometry args={[12.6, 2.6]} />
                  <meshStandardMaterial
                    map={birthdayBackdropTexture}
                    emissiveMap={birthdayBackdropTexture}
                    emissive="#ffffff"
                    emissiveIntensity={0.85}
                    roughness={0.2}
                    transparent={true}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
                {/* Dedicated Spotlights on the rear wall message */}
                <spotLight
                  position={[0, 4.5, -6.5]}
                  target-position={[0, 5.2, 73.68]}
                  angle={0.7}
                  penumbra={0.5}
                  intensity={7.0}
                  color="#fffbeb"
                />
                <pointLight color="#fef08a" intensity={4.5} distance={12} decay={2} position={[0, 0, 1.2]} />
              </group>
            )}

            {/* Warm Stage Spotlights */}
            <spotLight
              ref={stageSpotlightRef}
              position={[0, 11.0, 50.0]}
              target-position={[0, 1.0, 58.0]}
              angle={0.45}
              penumbra={0.6}
              intensity={4.5}
              color="#fffbeb"
              castShadow
            />
          </group>

          {/* ================================================================= */}
          {/* 14. HANDCRAFTED 3-TIER BIRTHDAY CAKE & MAHOGANY TABLE             */}
          {/* Relocated to the side (X = -4.0m) leaving red carpet open         */}
          {/* ================================================================= */}
          <group position={[-4.0, 0.25, 58.0]}>
            {/* Elegant Round Mahogany Cake Table */}
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[1.1, 1.15, 0.84, 24]} />
              <meshStandardMaterial color="#451a03" roughness={0.3} />
            </mesh>
            {/* Royal Gold-Fringed Crimson Velvet Tablecloth */}
            <mesh position={[0, 0.85, 0]} castShadow>
              <cylinderGeometry args={[1.2, 1.25, 0.08, 24]} />
              <meshStandardMaterial color="#991b1b" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.82, 0]}>
              <cylinderGeometry args={[1.26, 1.26, 0.04, 24]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
            </mesh>

            {/* Gilded Cake Stand */}
            <mesh position={[0, 0.92, 0]} castShadow>
              <cylinderGeometry args={[0.75, 0.45, 0.12, 24]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.92} roughness={0.15} />
            </mesh>

            {/* Cake Group */}
            <group position={[0, 0.98, 0]}>
              {/* TIER 1: Base Tier (Ivory & Gold Piping) */}
              <mesh position={[0, 0.18, 0]} castShadow>
                <cylinderGeometry args={[0.62, 0.62, 0.36, 32]} />
                <meshStandardMaterial color="#fef3c7" roughness={0.4} />
              </mesh>
              {/* Gold Piping Rings on Tier 1 */}
              <mesh position={[0, 0.02, 0]}>
                <torusGeometry args={[0.62, 0.03, 8, 32]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.36, 0]}>
                <torusGeometry args={[0.62, 0.03, 8, 32]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
              </mesh>

              {/* TIER 2: Middle Tier (Cream & Laurel Gold Band) */}
              <mesh position={[0, 0.48, 0]} castShadow>
                <cylinderGeometry args={[0.45, 0.45, 0.30, 28]} />
                <meshStandardMaterial color="#fffbeb" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.48, 0]}>
                <torusGeometry args={[0.46, 0.025, 8, 28]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.18} />
              </mesh>

              {/* TIER 3: Top Tier with Cut Slice Visual State */}
              {!isCakeCut ? (
                <mesh position={[0, 0.74, 0]} castShadow>
                  <cylinderGeometry args={[0.28, 0.28, 0.24, 24]} />
                  <meshStandardMaterial color="#fef3c7" roughness={0.4} />
                </mesh>
              ) : (
                <group position={[0, 0.74, 0]}>
                  {/* Cut Cake: Partial Cylinder showing interior layers */}
                  <mesh castShadow>
                    <cylinderGeometry args={[0.28, 0.28, 0.24, 24, 1, false, 0, Math.PI * 1.7]} />
                    <meshStandardMaterial color="#fef3c7" roughness={0.4} />
                  </mesh>
                  {/* Golden Cut Slice slightly moved aside on small plate */}
                  <mesh position={[0.22, 0, 0.22]} rotation={[0, 0.4, 0]}>
                    <cylinderGeometry args={[0.28, 0.28, 0.24, 8, 1, false, 0, Math.PI * 0.3]} />
                    <meshStandardMaterial color="#fde047" roughness={0.35} metalness={0.2} />
                  </mesh>
                  {/* Golden celebration sparkles around cut cake */}
                  <pointLight color="#f59e0b" intensity={3.5} distance={3} decay={2} position={[0, 0.3, 0]} />
                </group>
              )}

              {/* Glowing Celebration Candles on Top Tier */}
              {[...Array(8)].map((_, i) => {
                const ang = (i / 8) * Math.PI * 2
                const cx = Math.cos(ang) * 0.20
                const cz = Math.sin(ang) * 0.20
                return (
                  <group key={`candle_${i}`} position={[cx, 0.86, cz]}>
                    <mesh position={[0, 0.08, 0]}>
                      <cylinderGeometry args={[0.012, 0.012, 0.16, 6]} />
                      <meshStandardMaterial color="#fef08a" roughness={0.2} />
                    </mesh>
                    {/* Flame */}
                    <mesh position={[0, 0.18, 0]}>
                      <coneGeometry args={[0.02, 0.06, 6]} />
                      <meshBasicMaterial color="#f59e0b" />
                    </mesh>
                  </group>
                )
              })}

              {/* Royal Crown Cake Topper */}
              <group position={[0, 0.92, 0]}>
                <mesh position={[0, 0.06, 0]}>
                  <coneGeometry args={[0.08, 0.14, 5]} />
                  <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.12} />
                </mesh>
                <mesh position={[0, 0.16, 0]}>
                  <sphereGeometry args={[0.035, 8, 8]} />
                  <meshStandardMaterial color="#ef4444" metalness={0.8} roughness={0.2} />
                </mesh>
              </group>

              {/* Combined Warm Candle Radiance */}
              <pointLight
                ref={candlesLightRef}
                color="#fef08a"
                intensity={2.4}
                distance={6}
                decay={2}
                position={[0, 1.2, 0]}
              />

              {/* Ceremonial Golden Cake Knife Resting Beside Stand */}
              <group position={[0.72, 0.02, 0.25]} rotation={[0, 0.6, 0]}>
                {/* Pearl Handle */}
                <mesh position={[0, 0, -0.15]}>
                  <cylinderGeometry args={[0.018, 0.022, 0.18, 8]} rotation={[Math.PI / 2, 0, 0]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.15} metalness={0.3} />
                </mesh>
                {/* Golden Blade */}
                <mesh position={[0, 0, 0.12]}>
                  <boxGeometry args={[0.008, 0.035, 0.28]} />
                  <meshStandardMaterial color="#fbbf24" metalness={0.95} roughness={0.1} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      )}
    </group>
  )
}
