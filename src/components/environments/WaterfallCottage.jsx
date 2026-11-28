/**
 * WaterfallCottage.jsx — The Mysterious Wooden Cottage (Chapter 5)
 * 
 * Features:
 * - Handcrafted rustic wooden timber cottage situated near the mountain waterfall
 * - Fully walkable interior with zero-obstruction doorways (front and rear)
 * - Interactive entrance door with smooth hinge opening animation
 * - Carved wooden dining table, chairs, bookshelves, fireplace with glowing embers
 * - Warm interior ambient lanterns casting a cozy golden light
 * - Exact collision alignment with waterfallCollision.js
 */

import React, { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { characterState } from '../../state/useGameState'

export default function WaterfallCottage({ onDoorClick }) {
  const frontDoorRef = useRef()
  const [doorOpen, setDoorOpen] = useState(false)
  const doorAngle = useRef(0)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const pPos = characterState.player?.pos || new THREE.Vector3(0, 0, 0)
    const distToDoor = Math.hypot(pPos.x - 0, pPos.z - 33.0)

    // Automatically open door when player is within 3.5m, or close when away
    const shouldOpen = distToDoor < 3.5 || doorOpen
    const targetAngle = shouldOpen ? -Math.PI * 0.5 : 0
    doorAngle.current = THREE.MathUtils.lerp(doorAngle.current, targetAngle, 6.0 * dt)

    if (frontDoorRef.current) {
      frontDoorRef.current.rotation.y = doorAngle.current
    }
  })

  return (
    <group name="WaterfallCottage" position={[0, 0, 0]}>
      {/* 1. Warm Interior Lighting */}
      <pointLight position={[0, 2.8, 37.5]} color="#fef08a" intensity={2.2} distance={10} decay={2} castShadow />
      <pointLight position={[3.2, 1.6, 37.0]} color="#f97316" intensity={2.8} distance={7} decay={2} /> {/* Fireplace glow */}
      <pointLight position={[0, 2.2, 32.5]} color="#fef08a" intensity={1.4} distance={6} decay={2} /> {/* Porch lantern */}

      {/* 2. Elevated Timber Foundation & Porch (Y=0.0..0.25) */}
      {/* Stone foundation base */}
      <mesh position={[0, 0.10, 37.5]} receiveShadow>
        <boxGeometry args={[8.8, 0.22, 10.4]} />
        <meshStandardMaterial color="#475569" roughness={0.95} />
      </mesh>
      {/* Wooden plank interior floor */}
      <mesh position={[0, 0.23, 37.5]} receiveShadow>
        <boxGeometry args={[8.2, 0.04, 9.8]} />
        <meshStandardMaterial color="#78350f" roughness={0.65} />
      </mesh>
      {/* Front Porch steps leading up from Z=31.2 to Z=32.5 (Width 3.6m) */}
      <mesh position={[0, 0.08, 31.8]} receiveShadow>
        <boxGeometry args={[3.6, 0.16, 1.2]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.16, 32.3]} receiveShadow>
        <boxGeometry args={[3.6, 0.16, 0.8]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>

      {/* Rear Porch steps leading down to Mountain Trail from Z=42.4 to Z=43.5 */}
      <mesh position={[0, 0.20, 42.6]} receiveShadow>
        <boxGeometry args={[3.6, 0.10, 0.6]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.25, 43.1]} receiveShadow>
        <boxGeometry args={[3.6, 0.10, 0.8]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>

      {/* 3. Exterior Timber Log Walls with Wide 2.5m Doorways */}
      {/* Left Wall (X = -4.1) */}
      <mesh position={[-4.1, 1.8, 37.5]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 3.2, 9.8]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Right Wall (X = 4.1) */}
      <mesh position={[4.1, 1.8, 37.5]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 3.2, 9.8]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>

      {/* Front Wall Left of Door (X = -2.75, Z = 32.6) */}
      <mesh position={[-2.75, 1.8, 32.6]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 3.2, 0.3]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Front Wall Right of Door (X = 2.75, Z = 32.6) */}
      <mesh position={[2.75, 1.8, 32.6]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 3.2, 0.3]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Front Door Lintel (Above doorway, Y=2.7..3.4, width 2.8) */}
      <mesh position={[0, 3.0, 32.6]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.8, 0.3]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>

      {/* Rear Wall Left of Exit (X = -2.75, Z = 42.4) */}
      <mesh position={[-2.75, 1.8, 42.4]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 3.2, 0.3]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Rear Wall Right of Exit (X = 2.75, Z = 42.4) */}
      <mesh position={[2.75, 1.8, 42.4]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 3.2, 0.3]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Rear Door Lintel */}
      <mesh position={[0, 3.0, 42.4]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.8, 0.3]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>

      {/* 4. Interactive Front Wooden Door (Hinged at X = -1.25, Z = 32.65) */}
      <group position={[-1.25, 0.25, 32.65]}>
        <group ref={frontDoorRef}>
          <mesh
            position={[1.15, 1.25, 0]}
            castShadow
            onClick={() => setDoorOpen(prev => !prev)}
          >
            <boxGeometry args={[2.3, 2.5, 0.12]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
          {/* Iron Door Handle */}
          <mesh position={[2.0, 1.25, 0.1]} castShadow>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* 5. Pitched Wooden Shingle Roof */}
      {/* Left Roof Slope */}
      <mesh position={[-2.4, 4.2, 37.5]} rotation={[0, 0, 0.55]} castShadow receiveShadow>
        <boxGeometry args={[5.2, 0.25, 10.8]} />
        <meshStandardMaterial color="#291b12" roughness={0.9} />
      </mesh>
      {/* Right Roof Slope */}
      <mesh position={[2.4, 4.2, 37.5]} rotation={[0, 0, -0.55]} castShadow receiveShadow>
        <boxGeometry args={[5.2, 0.25, 10.8]} />
        <meshStandardMaterial color="#291b12" roughness={0.9} />
      </mesh>
      {/* Stone Chimney */}
      <mesh position={[3.5, 4.5, 37.0]} castShadow>
        <boxGeometry args={[0.9, 3.2, 1.1]} />
        <meshStandardMaterial color="#334155" roughness={0.95} />
      </mesh>

      {/* 6. Cozy Interior Furniture */}
      {/* A. Heavy Rustic Wooden Dining Table (Centered at X = 0, Z = 37.5) */}
      <group position={[0, 0.25, 37.5]}>
        {/* Table top (Surface at Y = 0.95m) */}
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.08, 1.3]} />
          <meshStandardMaterial color="#5c2d12" roughness={0.6} />
        </mesh>
        {/* Velvet runner on table */}
        <mesh position={[0, 0.765, 0]}>
          <planeGeometry args={[1.8, 0.5]} />
          <meshStandardMaterial color="#065f46" roughness={0.8} />
        </mesh>
        {/* Table 4 Legs */}
        {[-0.85, 0.85].map(lx =>
          [-0.5, 0.5].map(lz => (
            <mesh key={`tleg_${lx}_${lz}`} position={[lx, 0.36, lz]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 0.72, 8]} />
              <meshStandardMaterial color="#451a03" roughness={0.8} />
            </mesh>
          ))
        )}
      </group>

      {/* B. Wooden Dining Chairs */}
      {/* Left Chair */}
      <group position={[-1.3, 0.25, 37.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.55, 0.06, 0.55]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 0.82, -0.24]} castShadow>
          <boxGeometry args={[0.55, 0.7, 0.06]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        {[-0.22, 0.22].map(cx => [-0.22, 0.22].map(cz => (
          <mesh key={`cl_${cx}_${cz}`} position={[cx, 0.22, cz]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.44, 6]} />
            <meshStandardMaterial color="#451a03" />
          </mesh>
        )))}
      </group>
      {/* Right Chair */}
      <group position={[1.3, 0.25, 37.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.55, 0.06, 0.55]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 0.82, -0.24]} castShadow>
          <boxGeometry args={[0.55, 0.7, 0.06]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        {[-0.22, 0.22].map(cx => [-0.22, 0.22].map(cz => (
          <mesh key={`cr_${cx}_${cz}`} position={[cx, 0.22, cz]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.44, 6]} />
            <meshStandardMaterial color="#451a03" />
          </mesh>
        )))}
      </group>

      {/* C. Tall Wooden Bookshelves on Left Wall (X = -3.5, Z = 37.2) */}
      <group position={[-3.6, 0.25, 37.2]}>
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 2.6, 3.8]} />
          <meshStandardMaterial color="#3b1f13" roughness={0.85} />
        </mesh>
        {/* Books on shelves */}
        {[-1.2, -0.4, 0.4, 1.2].map((bz, bidx) => (
          <mesh key={`book_${bidx}`} position={[0.1, 0.7 + (bidx % 3) * 0.7, bz]}>
            <boxGeometry args={[0.3, 0.38, 0.6]} />
            <meshStandardMaterial color={['#831843', '#1e3a8a', '#065f46', '#713f12'][bidx % 4]} />
          </mesh>
        ))}
      </group>

      {/* D. Stone Hearth & Fireplace on Right Wall (X = 3.5, Z = 37.0) */}
      <group position={[3.5, 0.25, 37.0]}>
        {/* Fireplace mantle */}
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 2.0, 2.2]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>
        {/* Inner hearth cavity */}
        <mesh position={[-0.1, 0.5, 0]}>
          <boxGeometry args={[0.5, 0.8, 1.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.99} />
        </mesh>
        {/* Glowing wood embers */}
        <mesh position={[-0.1, 0.25, 0]}>
          <cylinderGeometry args={[0.35, 0.4, 0.25, 8]} />
          <meshStandardMaterial color="#ea580c" emissive="#f97316" emissiveIntensity={3.2} roughness={0.3} />
        </mesh>
      </group>

      {/* E. Hanging Brass Lanterns */}
      <group position={[0, 2.6, 37.5]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.4, 4]} />
          <meshStandardMaterial color="#78716c" metalness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <octahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color="#fbbf24" emissive="#fef08a" emissiveIntensity={2.8} />
        </mesh>
      </group>
    </group>
  )
}
