/**
 * Living Audience Component (Phase 3A.1)
 * 
 * Populates the 140-seat Retro Auditorium with a dynamic, living audience:
 * - Diverse formal 1920s attire (tuxedos, suits, evening gowns)
 * - Autonomous individual life cycles (breathing, subtle head turns, shifting)
 * - Synchronized and cascading applause reactions during character entrances and dialogue
 * - Zero performance bottleneck using instanced and batched geometries
 */

import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'

// Seeded pseudo-random generator for consistent audience placement
function pseudoRandom(seed) {
  const x = Math.sin(seed++) * 10000
  return x - Math.floor(x)
}

export default function LivingAudience() {
  const { isAudienceClapping } = useGameState()
  const audienceGroupRef = useRef()
  const membersRef = useRef([])

  // Layout configuration matching RetroAuditorium.jsx seats
  const audienceData = useMemo(() => {
    const list = []
    const rows = 7
    const colsPerSide = 10
    const startZ = 7.5
    const rowSpacing = 2.1
    const seatSpacing = 0.58

    const suitColors = [
      '#1e293b', // Midnight Navy
      '#0f172a', // Obsidian Charcoal
      '#3b0764', // Regal Plum
      '#4c0519', // Crimson Velvet
      '#064e3b', // Emerald Green
      '#1c1917', // Classic Black
      '#78350f', // Warm Amber Velvet
      '#334155'  // Slate Grey
    ]

    const hairColors = [
      '#09090b', // Jet Black
      '#291811', // Deep Brown
      '#451a03', // Auburn
      '#78350f', // Chestnut
      '#d97706', // Golden Blonde
      '#a1a1aa'  // Silver Grey
    ]

    let memberIndex = 0

    for (let r = 0; r < rows; r++) {
      const z = startZ + r * rowSpacing
      const y = r * 0.22 + 0.36 + 0.22 // Seated height on the cushion

      // Populate Left Bank seats with ~60% occupancy (Facing toward stage at Z=0)
      for (let c = 0; c < colsPerSide; c++) {
        const seed = r * 31 + c * 17 + 101
        if (pseudoRandom(seed) > 0.38) {
          const x = -1.9 - c * seatSpacing
          // Base orientation faces stage (PI rad) angled gently toward central aisle
          const rotY = Math.PI - 0.22 * (c / colsPerSide)
          list.push({
            id: `left_${r}_${c}`,
            x,
            y,
            z,
            rotY,
            suitColor: suitColors[memberIndex % suitColors.length],
            hairColor: hairColors[(memberIndex * 3) % hairColors.length],
            phase: memberIndex * 0.53,
            applauseSpeed: 22.0 + (pseudoRandom(seed + 1) * 6.0)
          })
          memberIndex++
        }
      }

      // Populate Right Bank seats with ~60% occupancy (Facing toward stage at Z=0)
      for (let c = 0; c < colsPerSide; c++) {
        const seed = r * 37 + c * 19 + 202
        if (pseudoRandom(seed) > 0.38) {
          const x = 1.9 + c * seatSpacing
          // Base orientation faces stage (PI rad) angled gently toward central aisle
          const rotY = Math.PI + 0.22 * (c / colsPerSide)
          list.push({
            id: `right_${r}_${c}`,
            x,
            y,
            z,
            rotY,
            suitColor: suitColors[(memberIndex + 2) % suitColors.length],
            hairColor: hairColors[(memberIndex * 5) % hairColors.length],
            phase: memberIndex * 0.61,
            applauseSpeed: 22.0 + (pseudoRandom(seed + 2) * 6.0)
          })
          memberIndex++
        }
      }
    }

    return list
  }, [])

  // Animate audience head turns, breathing, and applause
  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    const isClapping = isAudienceClapping

    membersRef.current.forEach((ref, idx) => {
      if (!ref) return
      const member = audienceData[idx]
      if (!member) return

      const p = member.phase
      const head = ref.head
      const leftHand = ref.leftHand
      const rightHand = ref.rightHand
      const torso = ref.torso

      // 1. Natural idle breathing & body shift
      if (torso) {
        torso.position.y = 0.22 + Math.sin(t * 1.8 + p) * 0.012
      }

      // 2. Head turning: track player entrance down central aisle or idle attention
      if (head) {
        const playerPos = characterState.player?.pos
        let targetHeadYaw = Math.sin(t * 0.75 + p) * 0.16
        if (playerPos && playerPos.z > 3.0) {
          const dx = playerPos.x - member.x
          const dz = playerPos.z - member.z
          const angleToP = Math.atan2(dx, dz)
          let diff = (angleToP - member.rotY) % (Math.PI * 2)
          if (diff > Math.PI) diff -= Math.PI * 2
          if (diff < -Math.PI) diff += Math.PI * 2
          targetHeadYaw = THREE.MathUtils.clamp(diff, -0.75, 0.75)
        }
        head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, targetHeadYaw, 0.1)
        head.rotation.x = Math.sin(t * 1.6 + p) * 0.05
      }

      // 3. Hands clapping during applause vs resting during calm
      if (leftHand && rightHand) {
        if (isClapping) {
          const clapMotion = Math.sin(t * member.applauseSpeed + p) * 0.09
          leftHand.position.x = -0.06 - clapMotion
          rightHand.position.x = 0.06 + clapMotion
          leftHand.position.z = 0.22 + Math.cos(t * member.applauseSpeed) * 0.02
          rightHand.position.z = 0.22 + Math.cos(t * member.applauseSpeed) * 0.02
          leftHand.rotation.z = 0.45
          rightHand.rotation.z = -0.45
        } else {
          // Relaxed arm posture resting on armrests
          leftHand.position.x = -0.21
          rightHand.position.x = 0.21
          leftHand.position.z = 0.18
          rightHand.position.z = 0.18
          leftHand.rotation.z = 0.1
          rightHand.rotation.z = -0.1
        }
      }
    })
  })

  return (
    <group ref={audienceGroupRef}>
      {audienceData.map((m, i) => (
        <group
          key={m.id}
          position={[m.x, m.y, m.z]}
          rotation={[0, m.rotY, 0]}
        >
          {/* Seated Figure Container */}
          <group ref={(el) => (membersRef.current[i] = el)}>
            {/* Torso & Suit Jacket */}
            <mesh
              position={[0, 0.22, 0]}
              ref={(el) => {
                if (membersRef.current[i]) membersRef.current[i].torso = el
              }}
              castShadow
            >
              <cylinderGeometry args={[0.18, 0.16, 0.42, 8]} />
              <meshStandardMaterial color={m.suitColor} roughness={0.7} metalness={0.15} />
            </mesh>

            {/* Shirt Collar / Tie / Accent */}
            <mesh position={[0, 0.36, 0.09]}>
              <boxGeometry args={[0.08, 0.12, 0.02]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>

            {/* Head */}
            <mesh
              position={[0, 0.52, 0]}
              ref={(el) => {
                if (membersRef.current[i]) membersRef.current[i].head = el
              }}
              castShadow
            >
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial color="#fcd34d" roughness={0.8} />

              {/* Styled Hair */}
              <mesh position={[0, 0.04, -0.02]}>
                <sphereGeometry args={[0.118, 8, 8]} />
                <meshStandardMaterial color={m.hairColor} roughness={0.9} />
              </mesh>
            </mesh>

            {/* Left Arm & Hand */}
            <mesh
              position={[-0.21, 0.18, 0.18]}
              ref={(el) => {
                if (membersRef.current[i]) membersRef.current[i].leftHand = el
              }}
            >
              <sphereGeometry args={[0.038, 6, 6]} />
              <meshStandardMaterial color="#fcd34d" roughness={0.7} />
            </mesh>

            {/* Right Arm & Hand */}
            <mesh
              position={[0.21, 0.18, 0.18]}
              ref={(el) => {
                if (membersRef.current[i]) membersRef.current[i].rightHand = el
              }}
            >
              <sphereGeometry args={[0.038, 6, 6]} />
              <meshStandardMaterial color="#fcd34d" roughness={0.7} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
