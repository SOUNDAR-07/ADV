/**
 * HarurFireworksFinale.jsx — Grand Royal Fireworks & Confetti Director (Phase 3F)
 * 
 * Orchestrates Scene 8:
 * - Dynamic rocket launches and blossoming spherical bursts in gold, crimson, emerald, sapphire, and violet.
 * - Drifting golden & colorful confetti ribbons.
 * - Synchronized explosion audio bursts via Web Audio API.
 * - Grand cinematic completion banner:
 *   "HAPPY BIRTHDAY KING - KING OF HARUR - YOUR ADVENTURE IS COMPLETE"
 * - Smooth fade trigger into the final ending screen.
 */

import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function HarurFireworksFinale({
  isActive = false,
  onComplete = null
}) {
  const fireworksGroupRef = useRef()
  const confettiGroupRef = useRef()
  const burstTimer = useRef(0)
  const totalElapsed = useRef(0)
  const soundCooldown = useRef(0)

  // 1. Multi-Burst Rocket Shells State
  const shells = useMemo(() => {
    return [
      { x: -8, y: 12, z: 60, color: '#fbbf24', delay: 0.2, active: false, timer: 0 },
      { x: 8, y: 14, z: 62, color: '#ef4444', delay: 1.0, active: false, timer: 0 },
      { x: 0, y: 16, z: 68, color: '#38bdf8', delay: 1.8, active: false, timer: 0 },
      { x: -12, y: 15, z: 64, color: '#10b981', delay: 2.6, active: false, timer: 0 },
      { x: 12, y: 13, z: 58, color: '#a855f7', delay: 3.4, active: false, timer: 0 },
      { x: -4, y: 18, z: 70, color: '#fbbf24', delay: 4.2, active: false, timer: 0 },
      { x: 4, y: 17, z: 68, color: '#f43f5e', delay: 5.0, active: false, timer: 0 },
      { x: 0, y: 19, z: 72, color: '#eab308', delay: 5.8, active: false, timer: 0 }
    ]
  }, [])

  // 2. Confetti Particle Simulation (300 Floating Golden & Colorful Streamers)
  const { confettiGeom, confettiPositions, confettiVelocities, confettiRotations } = useMemo(() => {
    const count = 300
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count * 3)
    const rotations = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)

    const palette = [
      [0.98, 0.75, 0.15], // Gold
      [0.94, 0.25, 0.35], // Crimson
      [0.22, 0.74, 0.97], // Sky blue
      [0.10, 0.82, 0.45], // Emerald
      [0.78, 0.35, 0.96]  // Purple
    ]

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 22.0
      positions[i * 3 + 1] = 4.0 + Math.random() * 8.0
      positions[i * 3 + 2] = 42.0 + Math.random() * 30.0

      velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.8
      velocities[i * 3 + 1] = -0.4 - Math.random() * 0.5
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8

      rotations[i * 3 + 0] = Math.random() * Math.PI
      rotations[i * 3 + 1] = Math.random() * Math.PI
      rotations[i * 3 + 2] = Math.random() * Math.PI

      const col = palette[i % palette.length]
      colors[i * 3 + 0] = col[0]
      colors[i * 3 + 1] = col[1]
      colors[i * 3 + 2] = col[2]
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return { confettiGeom: geom, confettiPositions: positions, confettiVelocities: velocities, confettiRotations: rotations }
  }, [])

  // Start celebration audio loop on activation
  useEffect(() => {
    if (isActive) {
      environmentalAudio.playBirthdayCelebrationMusic()
      environmentalAudio.playAudienceApplause(12.0)
    }
  }, [isActive])

  useFrame((_, delta) => {
    if (!isActive) return
    const dt = Math.min(delta, 0.05)
    totalElapsed.current += dt
    burstTimer.current += dt
    soundCooldown.current -= dt

    // A. Confetti Fluttering Simulation
    if (confettiGroupRef.current) {
      const posAttr = confettiGroupRef.current.geometry.attributes.position
      const pos = posAttr.array
      for (let i = 0; i < 300; i++) {
        pos[i * 3 + 0] += Math.sin(totalElapsed.current * 2.0 + i) * 0.02
        pos[i * 3 + 1] += confettiVelocities[i * 3 + 1] * dt
        pos[i * 3 + 2] += confettiVelocities[i * 3 + 2] * dt

        // Recycle confetti particle
        if (pos[i * 3 + 1] < 0.3) {
          pos[i * 3 + 1] = 9.0 + Math.random() * 3.0
          pos[i * 3 + 0] = (Math.random() - 0.5) * 20.0
          pos[i * 3 + 2] = 46.0 + Math.random() * 26.0
        }
      }
      posAttr.needsUpdate = true
    }

    // B. Trigger Periodic Fireworks Shells
    shells.forEach((shell) => {
      if (totalElapsed.current >= shell.delay && !shell.active) {
        shell.active = true
        shell.timer = 0
        if (soundCooldown.current <= 0) {
          environmentalAudio.playFireworksBurst()
          soundCooldown.current = 0.65
        }
      }
      if (shell.active) {
        shell.timer += dt
        // Reset shell after 2.8s for continuous grandeur
        if (shell.timer > 2.8) {
          shell.timer = 0
          if (soundCooldown.current <= 0) {
            environmentalAudio.playFireworksBurst()
            soundCooldown.current = 0.65
          }
        }
      }
    })

    // C. Transition to Final Ending Screen after 9.0 seconds of celebration
    if (totalElapsed.current >= 9.0 && onComplete) {
      onComplete()
    }
  })

  if (!isActive) return null

  return (
    <group ref={fireworksGroupRef} name="HarurFireworksFinale">
      {/* 1. Confetti Particle Shower */}
      <points ref={confettiGroupRef} geometry={confettiGeom}>
        <pointsMaterial size={0.22} vertexColors transparent opacity={0.92} sizeAttenuation />
      </points>

      {/* 2. Visual Fireworks Spherical Burst Shells */}
      {shells.map((s, idx) => {
        if (!s.active) return null
        const progress = Math.min(1.0, s.timer / 2.2)
        const radius = 0.5 + progress * 5.5
        const opacity = Math.max(0, 1.0 - progress * 1.1)

        return (
          <group key={`shell_${idx}`} position={[s.x, s.y, s.z]}>
            {/* Expanding Shell Particle Ring */}
            <mesh rotation={[progress * 2, progress * 3, 0]}>
              <ringGeometry args={[radius * 0.92, radius, 24]} />
              <meshBasicMaterial color={s.color} transparent opacity={opacity * 0.85} side={THREE.DoubleSide} />
            </mesh>
            <mesh rotation={[progress * 1.5, 0, progress * 2]}>
              <ringGeometry args={[radius * 0.75, radius * 0.82, 20]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={opacity * 0.7} side={THREE.DoubleSide} />
            </mesh>
            {/* Flashing Core Light */}
            {progress < 0.35 && (
              <pointLight color={s.color} intensity={5.0 * (1.0 - progress / 0.35)} distance={18} decay={2} />
            )}
          </group>
        )
      })}
    </group>
  )
}
