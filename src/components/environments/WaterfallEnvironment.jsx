/**
 * WaterfallEnvironment.jsx — The Enchanted Waterfall (Chapter 5)
 * 
 * Implements a high-fidelity natural mountain waterfall environment:
 * - Riverbank arrival with crystal-clear flowing stream
 * - Multiple animated cascading waterfalls with vertical UV flow, splash aprons, and rising mist
 * - Towering rocky cliff faces flanking the canyon
 * - Dynamic living wildlife: dancing butterflies over flowerbeds and gliding eagles/birds overhead
 * - Lush mountain flora: pine conifers, weeping ferns, alpine bluebells, marigolds
 * - Secret hidden cavern entrance behind the main waterfall curtain with glowing amber crystals
 */

import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getWaterfallGroundHeight } from '../../utils/waterfallCollision'

export default function WaterfallEnvironment() {
  const waterfallMatRef1 = useRef()
  const waterfallMatRef2 = useRef()
  const waterfallMatRef3 = useRef()
  const riverMatRef = useRef()
  const mistGroupRef = useRef()
  const butterfliesRef = useRef()
  const birdsRef = useRef()

  // Generate instanced pine trees along cliffs and riverbank
  const pineInstances = useMemo(() => {
    const list = []
    // Left cliff pines
    for (let i = 0; i < 18; i++) {
      const z = 4.0 + i * 4.6 + (Math.sin(i * 1.7) * 2.0)
      const x = -8.0 - Math.random() * 6.0
      const scale = 0.8 + Math.random() * 0.6
      list.push({ x, z, scale })
    }
    // Right cliff pines
    for (let i = 0; i < 18; i++) {
      const z = 4.0 + i * 4.6 + (Math.cos(i * 1.9) * 2.0)
      const x = 8.0 + Math.random() * 6.0
      const scale = 0.8 + Math.random() * 0.6
      list.push({ x, z, scale })
    }
    return list
  }, [])

  // Wildflower clusters
  const flowerClusters = useMemo(() => {
    const flowers = []
    for (let i = 0; i < 35; i++) {
      const t = i / 35
      const z = 3.0 + t * 62.0
      const side = (i % 2 === 0 ? 1 : -1)
      const x = side * (2.8 + Math.random() * 2.4)
      const color = ['#38bdf8', '#f43f5e', '#fbbf24', '#a855f7', '#ec4899'][i % 5]
      flowers.push({ x, z, color, y: getWaterfallGroundHeight(x, z) })
    }
    return flowers
  }, [])

  // Procedural soft feathered mist texture (replaces harsh geometric circle artifacts)
  const featheredMistTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.45)')
    grad.addColorStop(0.35, 'rgba(224, 242, 254, 0.22)')
    grad.addColorStop(0.7, 'rgba(224, 242, 254, 0.08)')
    grad.addColorStop(1, 'rgba(224, 242, 254, 0.0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
    const tex = new THREE.CanvasTexture(canvas)
    return tex
  }, [])

  // Feathered mist particle instances
  const softMistInstances = useMemo(() => {
    const list = []
    for (let i = 0; i < 16; i++) {
      const x = (Math.random() - 0.5) * 9.0
      const y = 0.8 + Math.random() * 2.5
      const z = 65.5 + Math.random() * 3.5
      const scale = 1.8 + Math.random() * 1.6
      const rot = Math.random() * Math.PI * 2
      list.push({ x, y, z, scale, rot, speed: 0.2 + Math.random() * 0.3 })
    }
    return list
  }, [])

  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime()

    // 1. Vertical UV flow for waterfalls (null-safe)
    if (waterfallMatRef1.current?.map) {
      waterfallMatRef1.current.map.offset.y = -(time * 1.4) % 1
    }
    if (waterfallMatRef2.current?.map) {
      waterfallMatRef2.current.map.offset.y = -(time * 1.6) % 1
    }
    if (waterfallMatRef3.current?.map) {
      waterfallMatRef3.current.map.offset.y = -(time * 1.5) % 1
    }

    // 2. River surface flow (null-safe)
    if (riverMatRef.current?.map) {
      riverMatRef.current.map.offset.y = -(time * 0.45) % 1
    }

    // 3. Floating mist gentle swaying, rising, and slow rotation
    if (mistGroupRef.current) {
      mistGroupRef.current.children.forEach((cloud, idx) => {
        const p = softMistInstances[idx] || { speed: 0.3, rot: 0 }
        cloud.position.y = 0.8 + Math.sin(time * 0.6 + idx * 0.5) * 0.4 + (idx * 0.12)
        cloud.rotation.z = p.rot + time * 0.08 * (idx % 2 === 0 ? 1 : -1)
      })
    }

    // 4. Fluttering butterflies
    if (butterfliesRef.current) {
      butterfliesRef.current.children.forEach((bf, idx) => {
        const speed = 1.2 + (idx % 3) * 0.3
        const radius = 1.4 + (idx % 4) * 0.4
        bf.position.x = bf.userData.originX + Math.sin(time * speed + idx) * radius
        bf.position.z = bf.userData.originZ + Math.cos(time * speed + idx) * radius
        bf.position.y = bf.userData.originY + 0.5 + Math.sin(time * 3.0 + idx) * 0.25
        bf.rotation.y = time * speed + Math.PI / 2
      })
    }

    // 5. Overhead soaring birds
    if (birdsRef.current) {
      birdsRef.current.children.forEach((bird, idx) => {
        const flightTime = time * 0.35 + idx * 2.0
        bird.position.x = Math.sin(flightTime) * 22.0
        bird.position.z = 40.0 + Math.cos(flightTime) * 35.0
        bird.position.y = 18.0 + Math.sin(flightTime * 2.0) * 2.5
        bird.rotation.y = flightTime + Math.PI / 2
      })
    }
  })

  // Procedural waterfall texture canvas
  const waterfallTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const grad = ctx.createLinearGradient(0, 0, 128, 256)
    grad.addColorStop(0, '#bae6fd')
    grad.addColorStop(0.3, '#38bdf8')
    grad.addColorStop(0.6, '#0284c7')
    grad.addColorStop(1, '#e0f2fe')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 256)

    // Add vertical foam streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 128
      const w = 2 + Math.random() * 4
      ctx.fillRect(x, 0, w, 256)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(1, 2)
    return tex
  }, [])

  // Procedural river texture canvas
  const riverTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#0369a1'
    ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)'
    for (let i = 0; i < 20; i++) {
      ctx.beginPath()
      ctx.arc(Math.random() * 128, Math.random() * 128, 8 + Math.random() * 14, 0, Math.PI * 2)
      ctx.fill()
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(2, 6)
    return tex
  }, [])

  return (
    <group name="WaterfallEnvironment">
      {/* 1. Sunlight & Atmospheric Canyon Lighting */}
      <directionalLight
        position={[25, 38, 20]}
        intensity={2.8}
        color="#fffbeb"
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <ambientLight intensity={0.75} color="#e0f2fe" />
      <hemisphereLight skyColor="#bae6fd" groundColor="#334155" intensity={0.6} />

      {/* 2. Walkable Riverside Trail & Ground Terraces */}
      {/* Section A: Riverbank arrival clearing (Z=0..32) */}
      <mesh position={[0, 0, 16]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 34]} />
        <meshStandardMaterial color="#1e3a29" roughness={0.88} />
      </mesh>

      {/* Riverside gravel path */}
      <mesh position={[0, 0.02, 16]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.2, 34]} />
        <meshStandardMaterial color="#78716c" roughness={0.92} />
      </mesh>

      {/* Section B: Cottage clearing terrace (Z=32..43.5, height 0.15m safely beneath cottage floor) */}
      <mesh position={[0, 0.15, 37.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 15]} />
        <meshStandardMaterial color="#14532d" roughness={0.85} />
      </mesh>

      {/* Rear trail transition ramp (Z=43..47, smooth slope from 0.26m to 0.38m) */}
      <mesh position={[0, 0.28, 45.0]} rotation={[-Math.PI / 2 + 0.03, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 5]} />
        <meshStandardMaterial color="#1e3a29" roughness={0.88} />
      </mesh>

      {/* Section C: Mountain trail to waterfall (Z=47..68) */}
      <mesh position={[0, 0.65, 57.5]} rotation={[-Math.PI / 2 + 0.028, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 21]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>

      {/* Section D: Secret Waterfall Cavern Floor (Z=68..88) */}
      <mesh position={[0, 0.98, 78]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>

      {/* 3. Mountain River (flowing alongside trail on left X=-6.5..-12.0) */}
      <mesh position={[-7.5, -0.15, 20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 44]} />
        <meshStandardMaterial
          ref={riverMatRef}
          map={riverTexture}
          color="#38bdf8"
          roughness={0.12}
          metalness={0.7}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* 4. Towering Canyon Cliff Walls (Left & Right) */}
      {/* Left cliff wall */}
      <mesh position={[-11.5, 9.0, 42]} receiveShadow>
        <boxGeometry args={[4, 20, 86]} />
        <meshStandardMaterial color="#1e293b" roughness={0.95} />
      </mesh>
      {/* Right cliff wall */}
      <mesh position={[11.5, 9.0, 42]} receiveShadow>
        <boxGeometry args={[4, 20, 86]} />
        <meshStandardMaterial color="#1e293b" roughness={0.95} />
      </mesh>

      {/* 5. The Great Waterfall (Main central cascade at Z=68, behind which lies the secret cave) */}
      {/* Main Cascade Cliff Face */}
      <mesh position={[0, 11.0, 69.5]} receiveShadow>
        <boxGeometry args={[20, 22, 2.5]} />
        <meshStandardMaterial color="#0f172a" roughness={0.95} />
      </mesh>

      {/* Cave Entrance Arch Cutout (Passage at Z=68..72, X=-1.8..1.8) */}
      <mesh position={[-3.2, 3.0, 68.2]}>
        <boxGeometry args={[3.2, 6, 1.5]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>
      <mesh position={[3.2, 3.0, 68.2]}>
        <boxGeometry args={[3.2, 6, 1.5]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 5.2, 68.2]}>
        <boxGeometry args={[3.6, 1.8, 1.5]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>

      {/* Main Waterfall Curtain (Translucent falling sheet with vertical flow) */}
      <mesh position={[0, 9.5, 67.8]}>
        <planeGeometry args={[7.5, 18]} />
        <meshStandardMaterial
          ref={waterfallMatRef1}
          map={waterfallTexture}
          color="#bae6fd"
          roughness={0.15}
          metalness={0.65}
          transparent
          opacity={0.82}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Secondary Left Waterfall */}
      <mesh position={[-6.2, 8.0, 68.2]}>
        <planeGeometry args={[3.5, 15]} />
        <meshStandardMaterial
          ref={waterfallMatRef2}
          map={waterfallTexture}
          color="#7dd3fc"
          roughness={0.2}
          metalness={0.6}
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Secondary Right Waterfall */}
      <mesh position={[6.2, 8.0, 68.2]}>
        <planeGeometry args={[3.5, 15]} />
        <meshStandardMaterial
          ref={waterfallMatRef3}
          map={waterfallTexture}
          color="#7dd3fc"
          roughness={0.2}
          metalness={0.6}
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Waterfall Splash Apron & Foam Basin */}
      <mesh position={[0, 0.45, 67.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 4.8, 32]} />
        <meshStandardMaterial color="#e0f2fe" roughness={0.1} metalness={0.8} transparent opacity={0.75} />
      </mesh>

      {/* 6. Rising Mist Clouds (Soft feathered vapor particles without geometric circular edges) */}
      <group ref={mistGroupRef}>
        {softMistInstances.map((m, idx) => (
          <mesh
            key={`soft_mist_${idx}`}
            position={[m.x, m.y, m.z]}
            rotation={[-Math.PI / 4, 0, m.rot]}
            scale={m.scale}
          >
            <planeGeometry args={[2.4, 2.4]} />
            <meshBasicMaterial
              map={featheredMistTexture}
              transparent
              opacity={0.14}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* 7. Secret Cavern Interior Lighting & Glowing Amber Crystals */}
      <pointLight position={[0, 3.5, 76]} color="#fbbf24" intensity={3.5} distance={18} decay={2} />
      <pointLight position={[0, 2.5, 82]} color="#f59e0b" intensity={4.0} distance={14} decay={2} />

      {/* Cavern Ceiling & Enclosure (Z=70..88) */}
      <mesh position={[0, 5.5, 78]}>
        <boxGeometry args={[11, 0.8, 20]} />
        <meshStandardMaterial color="#0f172a" roughness={0.98} />
      </mesh>
      <mesh position={[0, 2.5, 87.5]}>
        <boxGeometry args={[11, 5.5, 1.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.98} />
      </mesh>

      {/* Glowing cavern crystal clusters */}
      {[-2.8, 2.8, -2.5, 2.5].map((cx, idx) => (
        <group key={`crystal_${idx}`} position={[cx, 1.0, 74.0 + idx * 3.2]}>
          <mesh position={[0, 0.6, 0]} rotation={[0.1, idx * 0.8, 0.15]}>
            <coneGeometry args={[0.22, 1.2, 6]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={2.2} roughness={0.1} metalness={0.9} />
          </mesh>
          <mesh position={[0.2, 0.4, 0.1]} rotation={[-0.2, idx, -0.3]}>
            <coneGeometry args={[0.15, 0.8, 6]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.8} roughness={0.1} metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 8. Mountain Conifer Pines */}
      {pineInstances.map((p, idx) => (
        <group key={`pine_${idx}`} position={[p.x, getWaterfallGroundHeight(p.x, p.z), p.z]} scale={p.scale}>
          {/* Trunk */}
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.35, 2.4, 8]} />
            <meshStandardMaterial color="#3b1f13" roughness={0.95} />
          </mesh>
          {/* Tiered Pine Foliage */}
          <mesh position={[0, 2.6, 0]} castShadow>
            <coneGeometry args={[1.6, 2.4, 7]} />
            <meshStandardMaterial color="#14532d" roughness={0.8} />
          </mesh>
          <mesh position={[0, 4.0, 0]} castShadow>
            <coneGeometry args={[1.2, 2.2, 7]} />
            <meshStandardMaterial color="#166534" roughness={0.75} />
          </mesh>
          <mesh position={[0, 5.2, 0]} castShadow>
            <coneGeometry args={[0.8, 1.8, 7]} />
            <meshStandardMaterial color="#15803d" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* 9. Alpine Wildflowers */}
      {flowerClusters.map((f, idx) => (
        <group key={`flower_${idx}`} position={[f.x, f.y, f.z]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.3, 4]} />
            <meshStandardMaterial color="#15803d" />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <sphereGeometry args={[0.12, 6, 6]} />
            <meshStandardMaterial color={f.color} emissive={f.color} emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}

      {/* 10. Fluttering Butterflies */}
      <group ref={butterfliesRef}>
        {[
          { x: 2.0, z: 12.0, y: 0.1 },
          { x: -2.5, z: 20.0, y: 0.12 },
          { x: 3.2, z: 28.0, y: 0.15 },
          { x: -1.8, z: 35.0, y: 0.25 },
          { x: 2.2, z: 48.0, y: 0.45 }
        ].map((b, idx) => (
          <group
            key={`bf_${idx}`}
            position={[b.x, b.y + 0.6, b.z]}
            userData={{ originX: b.x, originY: b.y, originZ: b.z }}
          >
            <mesh position={[-0.08, 0, 0]} rotation={[0, 0, 0.4]}>
              <planeGeometry args={[0.14, 0.12]} />
              <meshStandardMaterial color="#38bdf8" side={THREE.DoubleSide} roughness={0.4} />
            </mesh>
            <mesh position={[0.08, 0, 0]} rotation={[0, 0, -0.4]}>
              <planeGeometry args={[0.14, 0.12]} />
              <meshStandardMaterial color="#38bdf8" side={THREE.DoubleSide} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 11. Soaring Overhead Birds */}
      <group ref={birdsRef}>
        {[0, 1, 2].map((birdIdx) => (
          <group key={`bird_${birdIdx}`} position={[0, 20, 40]}>
            {/* Bird body */}
            <mesh>
              <coneGeometry args={[0.2, 0.8, 5]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            {/* Wings */}
            <mesh position={[-0.6, 0, 0]} rotation={[0, 0, 0.1]}>
              <boxGeometry args={[1.0, 0.04, 0.25]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[0.6, 0, 0]} rotation={[0, 0, -0.1]}>
              <boxGeometry args={[1.0, 0.04, 0.25]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
