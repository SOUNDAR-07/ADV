/**
 * Magical Teleportation Portal Component (Phase 3B.1 Section 10)
 * 
 * Cinematic inter-chapter teleportation portal:
 * 1. Glowing golden circular ground platform with runes.
 * 2. Counter-rotating magical rings.
 * 3. Vertical luminous golden-white light pillar.
 * 4. Ascending golden light particles.
 * 5. Destination name floating above the portal.
 * 6. States: 'LOCKED' | 'ACTIVATING' | 'READY' | 'TELEPORTING' | 'COMPLETED'.
 * 7. Entering active portal triggers seamless chapter teleportation.
 */

import React, { useRef, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Sparkles, Compass, Lock } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function MagicalTeleportationPortal({
  position = [0.0, 0.08, 91.5],
  destinationName = 'The Mysterious Forest',
  destinationChapterId = 3,
  arrivalKey = 'forest_trail_arrival',
  portalId = 'city_to_forest_portal',
  sourceChapterId = 2
}) {
  const {
    portalState,
    enterTeleportationPortal,
    isTeleporting,
    consumedPortals,
    currentChapterId,
    isChapterComplete
  } = useGameState()

  const [nearLockedPortal, setNearLockedPortal] = useState(false)
  const [missingReqText, setMissingReqText] = useState('')

  const isConsumed = Boolean(consumedPortals?.[portalId])

  const ring1Ref = useRef()
  const ring2Ref = useRef()
  const pillarRef = useRef()
  const particlesRef = useRef()

  const isSourceComplete = isChapterComplete ? isChapterComplete(sourceChapterId) : true
  const isReady = !isConsumed && (portalState === 'READY' || portalState === 'ACTIVATING' || isSourceComplete)

  // Platform Geometries & Materials
  const baseGeom = useMemo(() => new THREE.CylinderGeometry(2.2, 2.4, 0.12, 32), [])
  const baseMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3f2e18',
    roughness: 0.6,
    metalness: 0.8
  }), [])

  const runeDiscGeom = useMemo(() => new THREE.RingGeometry(0.8, 2.0, 32), [])
  const runeDiscMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: isReady ? '#fbbf24' : '#64748b',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: isReady ? 0.85 : 0.25
  }), [isReady])

  const innerRingGeom = useMemo(() => new THREE.RingGeometry(0.3, 0.75, 32), [])
  const innerRingMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: isReady ? '#fde047' : '#475569',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: isReady ? 0.9 : 0.2
  }), [isReady])

  // Vertical Light Beam
  const pillarGeom = useMemo(() => new THREE.CylinderGeometry(1.4, 1.8, 8.0, 24, 1, true), [])
  const pillarMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: isReady ? 0.28 : 0.04,
    depthWrite: false
  }), [isReady])

  // Ascending Particles
  const pCount = 45
  const particlesGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = Math.random() * 1.6
      pos[i * 3] = Math.cos(angle) * radius
      pos[i * 3 + 1] = Math.random() * 6.0
      pos[i * 3 + 2] = Math.sin(angle) * radius
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return geo
  }, [pCount])

  const particlesMat = useMemo(() => new THREE.PointsMaterial({
    color: '#fef08a',
    size: 0.08,
    transparent: true,
    opacity: isReady ? 0.9 : 0.15
  }), [isReady])

  // Frame Loop (Rotation, light pulsation, portal proximity detection)
  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime()
    const dt = Math.min(delta, 0.05)

    // Counter-rotating magical rings
    if (ring1Ref.current) ring1Ref.current.rotation.z = time * 0.7
    if (ring2Ref.current) ring2Ref.current.rotation.z = -time * 0.9

    // Light pillar pulsation
    if (pillarRef.current && isReady) {
      pillarRef.current.rotation.y = time * 0.35
      const pulse = 1.0 + Math.sin(time * 3.0) * 0.08
      pillarRef.current.scale.set(pulse, 1.0, pulse)
    }

    // Particles rising inside the beam
    if (particlesRef.current && isReady) {
      const posAttr = particlesRef.current.geometry.attributes.position
      const arr = posAttr.array
      for (let i = 0; i < pCount; i++) {
        arr[i * 3 + 1] += dt * 1.8
        if (arr[i * 3 + 1] > 7.5) {
          arr[i * 3 + 1] = 0.2
        }
      }
      posAttr.needsUpdate = true
    }

    // Proximity checks and trigger handling
    const playerPos = characterState.player?.pos
    if (playerPos) {
      const dist = Math.hypot(playerPos.x - position[0], playerPos.z - position[2])
      const vertDist = Math.abs(playerPos.y - position[1])

      // If portal is locked and player approaches within 4.5m, display exact missing objective
      if (!isReady && !isConsumed) {
        if (dist <= 4.5 && vertDist <= 4.5) {
          const gState = useGameState.getState()
          const cp = gState.completedCheckpoints || {}
          let missing = 'Complete current chapter missions first'
          if (sourceChapterId === 2) {
            if (!cp['city_arrival']) missing = 'Visit City Arrival Checkpoint first'
            else if (!cp['city_memory']) missing = 'Discover the memory at Café de la Nuit first'
            else if (!cp['city_departure'] && !cp['forest_departure']) missing = 'Acknowledge the Forest Outskirts guide briefing first'
          } else if (sourceChapterId === 3) {
            if (!cp['forest_arrival']) missing = 'Complete forest arrival briefing first'
            else if (!gState.wolfTrustEarned) missing = "Earn the Mysterious Wolf's trust first"
            else if (!gState.squirrelGuidanceCompleted) missing = 'Complete squirrel guidance first'
            else if (!cp['forest_waterfall']) missing = 'Visit waterfall checkpoint first'
            else if (!cp['forest_departure']) missing = 'Acknowledge forest departure briefing first'
          } else if (sourceChapterId === 4) {
            if (!cp['coastal_arrival']) missing = 'Explore Golden Shore first'
            else if (!cp['coastal_boat_dock']) missing = 'Board the adventure boat first'
            else if (!cp['ocean_diving_point']) missing = 'Dive into the deep ocean first'
            else if (!cp['underwater_kingdom_scenic']) missing = 'Explore the underwater kingdom first'
          }
          setMissingReqText(missing)
          setNearLockedPortal(true)
        } else {
          setNearLockedPortal(false)
        }
      } else {
        setNearLockedPortal(false)
      }

      // Trigger Teleportation when Player walks inside active portal (Phase 3B.1 & Phase 3C.3.1)
      if (isReady && !isTeleporting && dist <= 2.2 && vertDist <= 4.0) {
        enterTeleportationPortal({
          destinationChapterId,
          destinationName,
          arrivalKey,
          sourcePortalId: portalId
        })
      }
    }
  })

  // Consumed portal is completely removed from the world (Phase 3C.3.1 Section 7)
  if (isConsumed) return null

  return (
    <group position={position}>
      {/* 1. Base Carved Stone Dais */}
      <mesh position={[0, 0.06, 0]} geometry={baseGeom} material={baseMat} receiveShadow />

      {/* 2. Runic Discs */}
      <mesh ref={ring1Ref} position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={runeDiscGeom} material={runeDiscMat} />
      <mesh ref={ring2Ref} position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={innerRingGeom} material={innerRingMat} />

      {/* 3. Vertical Golden Light Pillar (Active State) */}
      <mesh ref={pillarRef} position={[0, 4.0, 0]} geometry={pillarGeom} material={pillarMat} />

      {/* 4. Ascending Golden Particles */}
      <points ref={particlesRef} position={[0, 0.2, 0]} geometry={particlesGeo} material={particlesMat} />

      {/* 5. Portal Ambient Light */}
      <pointLight
        color="#fbbf24"
        intensity={isReady ? 3.5 : 0.5}
        distance={10.0}
        decay={2}
        position={[0, 2.0, 0]}
      />

      {/* 6A. Floating Locked Notice When Requirements Incomplete (Phase 3C.3.1 Section 6 & 7) */}
      {!isReady && nearLockedPortal && (
        <Html position={[0, 2.4, 0]} center distanceFactor={12}>
          <div className="glass-panel px-4 py-2 rounded-2xl border border-amber-500/80 shadow-[0_0_25px_rgba(245,158,11,0.5)] text-center whitespace-nowrap bg-black/90 select-none animate-pulse">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono uppercase text-amber-400 font-bold tracking-wider">
              <Lock size={12} className="text-amber-400" />
              <span>Portal Locked</span>
            </div>
            <span className="text-xs text-amber-200 font-serif font-bold block mt-0.5">
              {missingReqText}
            </span>
          </div>
        </Html>
      )}

      {/* 6B. Floating In-World Destination Name Badge When Active */}
      {isReady && (
        <Html position={[0, 3.2, 0]} center distanceFactor={12}>
          <div className="glass-panel px-4 py-2 rounded-2xl border-2 border-amber-400/90 shadow-[0_0_30px_rgba(245,158,11,0.6)] text-center whitespace-nowrap bg-black/85 select-none animate-pulse">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono uppercase text-amber-300 font-bold tracking-wider">
              <Sparkles size={12} className="text-amber-400" />
              <span>Magical Portal Active</span>
            </div>
            <h4 className="text-sm font-serif font-extrabold gold-gradient-text">
              To Chapter {destinationChapterId === 3 ? 'III' : (destinationChapterId === 4 ? 'IV' : (destinationChapterId === 5 ? 'V' : (destinationChapterId === 6 ? 'VI' : destinationChapterId)))}: {destinationName}
            </h4>
            <span className="text-[10px] text-slate-300 font-serif italic block mt-0.5">
              Step into the light to travel
            </span>
          </div>
        </Html>
      )}
    </group>
  )
}
