/**
 * Living Marine & Avian Wildlife System (Phase 3D)
 * 
 * Features:
 * - Flying seabirds (seagulls/pelicans) gliding across the sky and alongside the boat
 * - Surface dolphins leaping and swimming near the adventure boat
 * - Underwater tropical fish schools swimming through coral reefs
 * - Graceful sea turtles paddling with animated flippers
 * - Bioluminescent jellyfish drifting with pulsing bells
 * - Peaceful giant crabs and starfish on the sandy seabed
 * - Strictly non-blocking to the player
 */

import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function MarineWildlife({ isUnderwater = false, boatPos = [0, 0, 31] }) {
  const birdsRef = useRef([])
  const dolphinsRef = useRef([])
  const fishSchoolRef = useRef([])
  const turtlesRef = useRef([])
  const jellyfishRef = useRef([])

  // 1. Seabirds configuration
  const birdData = useMemo(() => [
    { baseRadius: 18, height: 12, speed: 0.35, phase: 0 },
    { baseRadius: 14, height: 10, speed: 0.42, phase: 2.1 },
    { baseRadius: 22, height: 14, speed: 0.30, phase: 4.2 }
  ], [])

  // 2. Dolphins configuration
  const dolphinData = useMemo(() => [
    { sideOffset: -4.5, lagOffset: -2.0, leapSpeed: 0.6, phase: 0 },
    { sideOffset: 4.8, lagOffset: 1.5, leapSpeed: 0.55, phase: 1.8 }
  ], [])

  // 3. Tropical fish schools configuration
  const fishData = useMemo(() => {
    const list = []
    const colors = ['#f97316', '#3b82f6', '#eab308', '#06b6d4', '#ec4899']
    for (let i = 0; i < 28; i++) {
      list.push({
        basePos: new THREE.Vector3(
          (Math.random() - 0.5) * 22,
          -10 - Math.random() * 5.5,
          180 + Math.random() * 45
        ),
        color: colors[i % colors.length],
        speed: 0.8 + Math.random() * 0.6,
        orbitRadius: 2.5 + Math.random() * 3.0,
        phase: Math.random() * Math.PI * 2
      })
    }
    return list
  }, [])

  // 4. Sea turtles configuration
  const turtleData = useMemo(() => [
    { baseX: -4.0, baseY: -12.5, baseZ: 175.0, speed: 0.25, phase: 0 },
    { baseX: 5.5, baseY: -14.0, baseZ: 205.0, speed: 0.22, phase: 2.5 }
  ], [])

  // 5. Jellyfish configuration
  const jellyData = useMemo(() => [
    { x: -6.5, y: -7.0, z: 160.0, pulseSpeed: 1.6, scale: 0.8 },
    { x: 7.2, y: -9.5, z: 185.0, pulseSpeed: 1.4, scale: 1.0 },
    { x: -3.8, y: -11.0, z: 215.0, pulseSpeed: 1.8, scale: 0.9 },
    { x: 4.5, y: -8.5, z: 225.0, pulseSpeed: 1.5, scale: 1.1 }
  ], [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()

    // A. Seabirds circling overhead
    birdsRef.current.forEach((bird, idx) => {
      if (bird) {
        const b = birdData[idx]
        const angle = t * b.speed + b.phase
        bird.position.x = boatPos[0] + Math.cos(angle) * b.baseRadius
        bird.position.z = boatPos[2] + Math.sin(angle) * b.baseRadius
        bird.position.y = b.height + Math.sin(t * 1.5 + idx) * 0.8
        bird.rotation.y = -angle + Math.PI / 2
        // Wing flapping
        const leftWing = bird.children[0]
        const rightWing = bird.children[1]
        if (leftWing && rightWing) {
          const flap = Math.sin(t * 8.0 + idx) * 0.35
          leftWing.rotation.z = flap
          rightWing.rotation.z = -flap
        }
      }
    })

    // B. Dolphins leaping gracefully near the boat
    dolphinsRef.current.forEach((dol, idx) => {
      if (dol) {
        const d = dolphinData[idx]
        const cycle = (t * d.leapSpeed + d.phase) % (Math.PI * 2)
        // Leap arc: leaps above water (Y > 0) then dives below (Y < 0)
        const leapY = Math.sin(cycle) * 1.6
        dol.position.x = boatPos[0] + d.sideOffset + Math.sin(t * 0.5 + idx) * 0.8
        dol.position.z = boatPos[2] + d.lagOffset + Math.cos(cycle) * 1.5
        dol.position.y = leapY
        dol.rotation.x = Math.cos(cycle) * 0.45
      }
    })

    // C. Underwater Fish Schools (swimming in coordinated circular schools)
    fishSchoolRef.current.forEach((fish, idx) => {
      if (fish) {
        const f = fishData[idx]
        const angle = t * f.speed + f.phase
        fish.position.x = f.basePos.x + Math.cos(angle) * f.orbitRadius
        fish.position.z = f.basePos.z + Math.sin(angle) * f.orbitRadius
        fish.position.y = f.basePos.y + Math.sin(t * 2.0 + idx) * 0.3
        fish.rotation.y = -angle + Math.PI / 2
        // Tail waggle
        const tail = fish.children[1]
        if (tail) {
          tail.rotation.y = Math.sin(t * 12.0 + idx) * 0.4
        }
      }
    })

    // D. Sea turtles slowly cruising
    turtlesRef.current.forEach((turtle, idx) => {
      if (turtle) {
        const tut = turtleData[idx]
        turtle.position.x = tut.baseX + Math.sin(t * tut.speed + tut.phase) * 3.5
        turtle.position.z = tut.baseZ + Math.cos(t * tut.speed + tut.phase) * 2.0
        turtle.position.y = tut.baseY + Math.sin(t * 0.8 + idx) * 0.25
        turtle.rotation.y = Math.sin(t * tut.speed + tut.phase) * 0.5
        // Flippers paddle
        const flipperL = turtle.children[1]
        const flipperR = turtle.children[2]
        if (flipperL && flipperR) {
          const paddle = Math.sin(t * 2.2 + idx) * 0.3
          flipperL.rotation.z = paddle
          flipperR.rotation.z = -paddle
        }
      }
    })

    // E. Pulsing bioluminescent jellyfish
    jellyfishRef.current.forEach((jelly, idx) => {
      if (jelly) {
        const jd = jellyData[idx]
        const pulse = Math.sin(t * jd.pulseSpeed) * 0.15
        jelly.scale.set(jd.scale * (1.0 + pulse), jd.scale * (1.0 - pulse * 0.5), jd.scale * (1.0 + pulse))
        jelly.position.y = jd.y + Math.sin(t * 0.6 + idx) * 0.4
      }
    })
  })

  return (
    <group name="MarineWildlife">
      {/* ================================================================= */}
      {/* 1. SEABIRDS GLIDING IN THE COASTAL / OCEAN SKY                     */}
      {/* ================================================================= */}
      {birdData.map((_, idx) => (
        <group
          key={`seabird_${idx}`}
          ref={el => (birdsRef.current[idx] = el)}
          position={[0, 10, 30]}
        >
          {/* Left Wing */}
          <mesh position={[-0.45, 0, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.7, 0.04, 0.3]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
          {/* Right Wing */}
          <mesh position={[0.45, 0, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.7, 0.04, 0.3]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
          {/* Bird Body & Yellow Beak */}
          <mesh position={[0, 0, 0]}>
            <coneGeometry args={[0.14, 0.65, 5]} />
            <meshStandardMaterial color="#ffffff" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.02, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.05, 0.22, 4]} />
            <meshStandardMaterial color="#eab308" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* 2. PLAYFUL SURFACE DOLPHINS                                       */}
      {/* ================================================================= */}
      {dolphinData.map((_, idx) => (
        <group
          key={`dolphin_${idx}`}
          ref={el => (dolphinsRef.current[idx] = el)}
          position={[0, -0.5, 30]}
        >
          {/* Smooth Grey Dolphin Body */}
          <mesh castShadow>
            <coneGeometry args={[0.38, 1.8, 8]} />
            <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.2} />
          </mesh>
          {/* Dorsal Fin */}
          <mesh position={[0, 0.3, -0.1]} rotation={[0.4, 0, 0]}>
            <coneGeometry args={[0.12, 0.45, 4]} />
            <meshStandardMaterial color="#334155" roughness={0.3} />
          </mesh>
          {/* Tail Fluke */}
          <mesh position={[0, 0, -0.9]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.55, 0.04, 0.25]} />
            <meshStandardMaterial color="#334155" roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* 3. UNDERWATER TROPICAL FISH SCHOOLS                                */}
      {/* ================================================================= */}
      {fishData.map((f, idx) => (
        <group
          key={`fish_${idx}`}
          ref={el => (fishSchoolRef.current[idx] = el)}
          position={[f.basePos.x, f.basePos.y, f.basePos.z]}
        >
          {/* Fish Body */}
          <mesh castShadow>
            <coneGeometry args={[0.14, 0.45, 6]} />
            <meshStandardMaterial color={f.color} roughness={0.4} />
          </mesh>
          {/* Waving Tail Fin */}
          <mesh position={[0, 0, -0.25]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.12, 0.22, 4]} />
            <meshStandardMaterial color={f.color} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* 4. SEA TURTLES                                                    */}
      {/* ================================================================= */}
      {turtleData.map((tut, idx) => (
        <group
          key={`turtle_${idx}`}
          ref={el => (turtlesRef.current[idx] = el)}
          position={[tut.baseX, tut.baseY, tut.baseZ]}
        >
          {/* Turtle Shell Carapace */}
          <mesh castShadow>
            <sphereGeometry args={[0.65, 8, 8]} />
            <meshStandardMaterial color="#15803d" roughness={0.8} />
          </mesh>
          {/* Left Front Flipper */}
          <mesh position={[-0.7, 0, 0.2]} rotation={[0, 0.4, 0]}>
            <boxGeometry args={[0.55, 0.05, 0.25]} />
            <meshStandardMaterial color="#166534" roughness={0.7} />
          </mesh>
          {/* Right Front Flipper */}
          <mesh position={[0.7, 0, 0.2]} rotation={[0, -0.4, 0]}>
            <boxGeometry args={[0.55, 0.05, 0.25]} />
            <meshStandardMaterial color="#166534" roughness={0.7} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 0.1, 0.75]}>
            <sphereGeometry args={[0.22, 6, 6]} />
            <meshStandardMaterial color="#166534" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* 5. BIOLUMINESCENT JELLYFISH                                       */}
      {/* ================================================================= */}
      {jellyData.map((jd, idx) => (
        <group
          key={`jelly_${idx}`}
          ref={el => (jellyfishRef.current[idx] = el)}
          position={[jd.x, jd.y, jd.z]}
        >
          {/* Glowing Translucent Bell */}
          <mesh>
            <sphereGeometry args={[0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.65}
              transparent
              opacity={0.68}
              roughness={0.2}
            />
          </mesh>
          {/* Trailing Tentacles */}
          {[-0.15, 0, 0.15].map((tx, tIdx) => (
            <mesh key={`tentacle_${tIdx}`} position={[tx, -0.6, 0]}>
              <cylinderGeometry args={[0.015, 0.005, 1.2, 4]} />
              <meshBasicMaterial color="#7dd3fc" transparent opacity={0.5} />
            </mesh>
          ))}
          {/* Subtle interior point light */}
          <pointLight color="#38bdf8" intensity={0.6} distance={4} />
        </group>
      ))}

      {/* ================================================================= */}
      {/* 6. GIANT SEABED CRABS & STARFISH (PEACEFUL AMBIENT CRITTERS)      */}
      {/* ================================================================= */}
      {[
        { x: -5.0, z: 200.0, rot: 0.4 },
        { x: 6.5, z: 220.0, rot: -0.8 }
      ].map((gc, idx) => (
        <group key={`giant_crab_${idx}`} position={[gc.x, -15.8, gc.z]} rotation={[0, gc.rot, 0]}>
          {/* Large Crab Carapace */}
          <mesh castShadow>
            <sphereGeometry args={[0.65, 8, 8]} />
            <meshStandardMaterial color="#991b1b" roughness={0.7} />
          </mesh>
          {/* Giant Claws */}
          <mesh position={[-0.8, 0.1, 0.5]} rotation={[0, 0.5, 0]}>
            <boxGeometry args={[0.35, 0.25, 0.65]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.65} />
          </mesh>
          <mesh position={[0.8, 0.1, 0.5]} rotation={[0, -0.5, 0]}>
            <boxGeometry args={[0.35, 0.25, 0.65]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Sea Starfish on Ancient Tiles */}
      {[
        { x: -2.5, z: 208.0, color: '#f97316' },
        { x: 3.2, z: 214.0, color: '#ec4899' },
        { x: 0.8, z: 224.0, color: '#eab308' }
      ].map((star, idx) => (
        <group key={`starfish_${idx}`} position={[star.x, -15.95, star.z]} rotation={[-Math.PI / 2, 0, idx]}>
          <mesh>
            <coneGeometry args={[0.35, 0.08, 5]} />
            <meshStandardMaterial color={star.color} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
