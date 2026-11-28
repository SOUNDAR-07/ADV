/**
 * Opening Cinematic Sequence for Chapter 1: The Retro Auditorium
 * 
 * Choreography:
 * 1. Establishing high crane shot descending past the grand chandelier and auditorium seats
 * 2. Gliding down to reveal the illuminated stage and Player avatar
 * 3. Creator walks naturally out from stage right towards the Player
 * 4. Creator halts at comfortable conversational distance (1.35m) and faces Player
 * 5. Automatically launches the 45-60s Birthday Welcome dialogue sequence
 * 6. Dynamic alternating conversational camera angles
 * 7. Seamless handover to third-person gameplay exploration upon conclusion or skip
 */

import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState, characterState } from '../../state/useGameState'
import { AUDITORIUM_OPENING_DIALOGUE } from '../../config/auditoriumDialogue'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function AuditoriumCinematic() {
  const { camera } = useThree()
  const {
    isOpeningCinematicActive,
    skipOpeningCinematic,
    startInteraction,
    interactionState,
    playerCustomization,
    currentChapterId,
    triggerAudienceApplause,
    openAdventureMap
  } = useGameState()

  const cinematicTimeRef = useRef(0)
  const dialogueStartedRef = useRef(false)
  const audienceApplaudedRef = useRef(false)
  const currentCamPos = useRef(new THREE.Vector3(0, 7.8, 19.5))
  const currentCamLook = useRef(new THREE.Vector3(0, 1.2, 0))

  // Initial setup when cinematic activates
  useEffect(() => {
    if (isOpeningCinematicActive && currentChapterId === 1) {
      cinematicTimeRef.current = 0
      dialogueStartedRef.current = false
      audienceApplaudedRef.current = false

      // Initial avatar positions on stage (Phase 3A.1)
      // Player begins upstage, preparing for grand entrance to center stage
      characterState.player.pos.set(0, 0.8, -3.2)
      characterState.player.yaw = 0
      characterState.player.speed = 0

      // Creator begins just inside the stage right wing
      characterState.creator.pos.set(4.6, 0.8, -0.5)
      characterState.creator.yaw = -Math.PI * 0.65
      characterState.creator.speed = 0

      // Play opening music & audience ambience
      try {
        environmentalAudio.playCinematicOpeningMusic()
      } catch {}
    }
  }, [isOpeningCinematicActive, currentChapterId])

  useFrame((state, delta) => {
    if (!isOpeningCinematicActive || currentChapterId !== 1) return

    const dt = Math.min(delta, 0.05)
    cinematicTimeRef.current += dt
    const t = cinematicTimeRef.current

    const targetPos = new THREE.Vector3()
    const targetLook = new THREE.Vector3(0, 1.4, 0)

    if (t < 3.2) {
      // Phase 1: High Crane establishing shot descending past chandelier
      const progress = t / 3.2
      targetPos.set(
        Math.sin(progress * 0.4) * 1.5,
        THREE.MathUtils.lerp(7.8, 4.2, progress),
        THREE.MathUtils.lerp(19.5, 12.0, progress)
      )
      targetLook.set(0, 1.2, 0)
    } else if (t < 6.8) {
      // Phase 2: Player's Grand Entrance towards center stage (Phase 3A.1)
      const walkProg = Math.min(1.0, (t - 3.2) / 3.2)
      characterState.player.pos.z = THREE.MathUtils.lerp(-3.2, 0.2, walkProg)
      characterState.player.speed = walkProg < 0.95 ? 1.4 : 0.0
      characterState.player.yaw = 0

      // Trigger living audience applause & cheering as Player reaches center spotlight
      if (walkProg > 0.6 && !audienceApplaudedRef.current) {
        audienceApplaudedRef.current = true
        if (triggerAudienceApplause) {
          triggerAudienceApplause(6.5)
        }
      }

      // Camera glides down to medium full-body front stage view
      targetPos.set(
        THREE.MathUtils.lerp(1.5, 0.0, walkProg),
        THREE.MathUtils.lerp(4.2, 2.2, walkProg),
        THREE.MathUtils.lerp(12.0, 5.2, walkProg)
      )
      targetLook.set(0, 1.4, characterState.player.pos.z)
    } else if (t < 10.2) {
      // Phase 3: Creator's Entrance from stage right wing towards Player
      characterState.player.pos.set(0, 0.8, 0.2)
      characterState.player.speed = 0
      characterState.player.yaw = Math.PI * 0.12 // Turns gently toward stage right

      const walkProg = Math.min(1.0, (t - 6.8) / 3.0)
      characterState.creator.pos.x = THREE.MathUtils.lerp(4.6, 1.25, walkProg)
      characterState.creator.pos.z = THREE.MathUtils.lerp(-0.5, 0.35, walkProg)
      characterState.creator.speed = walkProg < 0.95 ? 1.35 : 0.0
      characterState.creator.yaw = -Math.PI * 0.65

      targetPos.set(2.4, 1.9, 3.2)
      targetLook.set(0.6, 1.45, 0.28)
    } else {
      // Phase 4: Creator halts at conversational distance; Launch Birthday Welcome Dialogue
      characterState.player.pos.set(0, 0.8, 0.2)
      characterState.player.speed = 0
      characterState.player.yaw = Math.PI * 0.12

      characterState.creator.pos.set(1.25, 0.8, 0.35)
      characterState.creator.speed = 0
      characterState.creator.yaw = -Math.PI * 0.65

      if (!dialogueStartedRef.current) {
        dialogueStartedRef.current = true
        startInteraction('wishes', 'auditorium_welcome')
      }

      // Dynamic alternating cinematic camera angles
      const shot = interactionState?.cameraShot || 'twoShot'
      if (shot === 'speakerB') {
        // Focus on Creator over Player's shoulder
        targetPos.set(-0.55, 1.75, -0.6)
        targetLook.set(1.25, 1.62, 0.35)
      } else if (shot === 'speakerA') {
        // Focus on Player over Creator's shoulder
        targetPos.set(1.85, 1.75, 1.2)
        targetLook.set(0.0, 1.62, 0.2)
      } else {
        // Dramatic two-shot showing both characters and audience
        targetPos.set(2.5, 1.85, 2.9)
        targetLook.set(0.6, 1.45, 0.28)
      }

      // Handover to Adventure Map when dialogue completes
      if (dialogueStartedRef.current && (interactionState?.status === 'IDLE' || interactionState?.status === 'RECOVER')) {
        useGameState.setState({
          isOpeningCinematicActive: false,
          isAdventureMapOpen: true,
          storyObjective: 'Find the mysterious golden key'
        })
        return
      }
    }

    // Smooth camera motion damping
    currentCamPos.current.lerp(targetPos, 4.5 * dt)
    currentCamLook.current.lerp(targetLook, 5.0 * dt)

    camera.position.copy(currentCamPos.current)
    camera.lookAt(currentCamLook.current)
  })

  return null
}
