/**
 * Interactive Forest Memory Beacon (Phase 3C)
 * 
 * In-world floating golden marker for discovering animal and scenic memories:
 * - Proximity prompt "[E] View Memory"
 * - Click and key interaction
 * - Renders gentle vertical bobbing and ground projection ring
 */

import React, { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { characterState, useGameState } from '../../state/useGameState'
import { getForestGroundHeight } from '../../utils/forestCollision'

export default function ForestMemoryBeacon({ memory, position = [7.5, 0, 62.0] }) {
  const { openForestMemoryModal, isForestMemoryModalOpen, isMovementLocked } = useGameState()

  const beaconGroupRef = useRef()
  const diamondRef = useRef()
  const ringRef = useRef()
  const [inRange, setInRange] = useState(false)

  const groundY = getForestGroundHeight(position[0], position[2])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const pPos = characterState.player.pos
    const dist = Math.hypot(pPos.x - position[0], pPos.z - position[2])

    const nowInRange = dist <= 2.8
    if (nowInRange !== inRange) {
      setInRange(nowInRange)
    }

    if (diamondRef.current) {
      diamondRef.current.rotation.y = t * 1.5
      diamondRef.current.position.y = 1.25 + Math.sin(t * 2.2) * 0.12
    }

    if (ringRef.current) {
      ringRef.current.rotation.z = -t * 0.8
    }
  })

  const handleInteract = () => {
    if (isForestMemoryModalOpen || isMovementLocked) return
    openForestMemoryModal(memory)
  }

  return (
    <group
      ref={beaconGroupRef}
      position={[position[0], groundY, position[2]]}
      onClick={handleInteract}
    >
      {/* Ground Projection Ring */}
      <mesh ref={ringRef} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.6, 1.2, 24]} />
        <meshBasicMaterial
          color="#10b981"
          transparent
          opacity={inRange ? 0.75 : 0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Floating Golden/Emerald Octahedron Marker */}
      <group ref={diamondRef} position={[0, 1.25, 0]}>
        <mesh>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={inRange ? 0.9 : 0.4}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>
        <pointLight
          color="#34d399"
          intensity={inRange ? 2.0 : 0.8}
          distance={3.5}
        />
      </group>
    </group>
  )
}
