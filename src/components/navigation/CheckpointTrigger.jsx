/**
 * In-World Checkpoint Trigger & Beacon (Phase 3B.1 Section 8)
 * 
 * Manages proximity detection, one-time automatic briefing trigger,
 * and manual instruction replay for adventure checkpoints:
 * 1. Checks player proximity within checkpoint.radius (2.5 - 3.2m).
 * 2. Triggers reachCheckpoint() once upon first arrival.
 * 3. Renders the MiniatureHologramHost when this checkpoint is active.
 * 4. Provides a subtle manual replay prompt when already completed.
 */

import React, { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Sparkles, MessageCircle } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function CheckpointTrigger({ checkpoint }) {
  const {
    activeCheckpoint,
    completedCheckpoints,
    reachCheckpoint,
    currentHostMode,
    replayCheckpointInstructions,
    isBoatVoyageActive,
    movementMode,
    currentChapterId,
    getNavigationTarget
  } = useGameState()

  const [inRadius, setInRadius] = useState(false)
  const beaconRef = useRef()

  const isCompleted = completedCheckpoints[checkpoint.id] === true
  const isActive = activeCheckpoint?.id === checkpoint.id

  // Suppress intrusive replay prompts when:
  // 1. On boat deck or cruising across the ocean
  // 2. In Chapter 4 underwater (approaching palace or departure portal)
  // 3. In intermediate adventure chapters (2, 3, 4, 5) when exploring with an active forward objective
  const pPos = characterState.player?.pos
  const isBoatTraveling = isBoatVoyageActive || movementMode === 'BOAT_DECK' || (checkpoint.id === 'coastal_boat_dock' && pPos && pPos.z > 30.5)
  const isUnderwaterExploration = currentChapterId === 4 && (movementMode === 'UNDERWATER_WALK' || movementMode === 'SWIMMING' || (pPos && pPos.z >= 135.0))
  const hasActiveForwardTarget = Boolean(getNavigationTarget && getNavigationTarget())
  const suppressReplay = isBoatTraveling || isUnderwaterExploration || ([2, 3, 4, 5].includes(checkpoint.chapterId) && hasActiveForwardTarget)

  useFrame((state) => {
    const time = state.clock.getElapsedTime()
    const pPos = characterState.player?.pos

    if (!pPos) return

    const dist = pPos.distanceTo(checkpoint.pos)
    const withinRadius = dist <= (checkpoint.radius || 3.0)

    if (withinRadius !== inRadius) {
      setInRadius(withinRadius)
    }

    // Check prerequisites before triggering Chapter 2, 3, and 4 checkpoints (Phase 3D.2)
    let canTrigger = true
    if (checkpoint.id === 'city_memory' && !completedCheckpoints['city_arrival']) canTrigger = false
    if (checkpoint.id === 'city_departure' && !completedCheckpoints['city_memory']) canTrigger = false
    if (checkpoint.id === 'forest_wolf_encounter' && !completedCheckpoints['forest_arrival']) canTrigger = false
    if (checkpoint.id === 'forest_wolf_trusted' && !useGameState.getState().wolfTrustEarned) canTrigger = false
    if (checkpoint.id === 'forest_squirrel_guide' && (!useGameState.getState().wolfTrustEarned || !completedCheckpoints['forest_wolf_trusted'])) canTrigger = false
    if (checkpoint.id === 'forest_waterfall' && (!useGameState.getState().squirrelGuidanceCompleted || useGameState.getState().squirrelWaypointsCompleted < 6)) canTrigger = false
    if (checkpoint.id === 'forest_departure' && !completedCheckpoints['forest_waterfall']) canTrigger = false
    if (checkpoint.id === 'coastal_boat_dock' && !completedCheckpoints['coastal_arrival']) canTrigger = false
    if (checkpoint.id === 'ocean_diving_point' && !completedCheckpoints['coastal_boat_dock']) canTrigger = false
    if (checkpoint.id === 'underwater_kingdom_scenic' && !completedCheckpoints['ocean_diving_point']) canTrigger = false
    if (checkpoint.id === 'coastal_departure' && !completedCheckpoints['underwater_kingdom_scenic']) canTrigger = false

    // Automatic One-Time Trigger upon first arrival when prerequisites are met
    if (withinRadius && !isCompleted && !activeCheckpoint && canTrigger) {
      reachCheckpoint(checkpoint.id)
    }

    // Beacon rotation
    if (beaconRef.current) {
      beaconRef.current.rotation.y = time * 1.2
    }
  })

  // Compute miniature Host world position relative to checkpoint
  const hostPosition = [
    checkpoint.pos.x + (checkpoint.hostOffset?.x || 0.8),
    checkpoint.pos.y + (checkpoint.hostOffset?.y || 0.85),
    checkpoint.pos.z + (checkpoint.hostOffset?.z || 1.0)
  ]

  return (
    <group position={[checkpoint.pos.x, checkpoint.pos.y, checkpoint.pos.z]}>
      {/* 1. Ground Projection Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.6, 0.75, 32]} />
        <meshBasicMaterial
          color={isCompleted ? '#10b981' : '#fbbf24'}
          side={THREE.DoubleSide}
          transparent
          opacity={isCompleted ? 0.35 : 0.65}
        />
      </mesh>

      {/* 2. Floating Diamond Marker (Only when uncompleted or active) */}
      {!isCompleted && (
        <mesh ref={beaconRef} position={[0, 1.4, 0]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={2.0}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      )}

      {/* 3. Manual Instruction Replay Prompt (When completed and player returns) */}
      {isCompleted && inRadius && !activeCheckpoint && !suppressReplay && (
        <Html position={[0, 0.8, 0]} center distanceFactor={10}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              replayCheckpointInstructions(checkpoint.id)
            }}
            className="glass-panel px-3 py-1.5 rounded-xl border border-sky-400/80 shadow-[0_0_20px_rgba(56,189,248,0.4)] flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 active:scale-95 bg-black/85 text-sky-200 text-xs font-serif font-bold whitespace-nowrap"
            title="Click to replay checkpoint instructions"
          >
            <MessageCircle size={14} className="text-sky-300" />
            <span>Replay Guide Instructions</span>
          </button>
        </Html>
      )}
    </group>
  )
}
