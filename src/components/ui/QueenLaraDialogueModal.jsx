/**
 * QueenLaraDialogueModal.jsx — Automatic Cinematic Subtitles (Phase 3E.4.3)
 * 
 * Features:
 * 1. Automatic Cinematic Progression:
 *    - All 7 lines play in natural sequence in female English voice with lip-sync.
 *    - Advances automatically upon voice completion with 0.65s natural pause.
 *    - Fallback safety timer ensures speech synthesis or mute never blocks progress.
 *    - Automatically marks conversation completed after line 7 with zero confirmation buttons required.
 * 2. Minimal Cinematic Subtitle Presentation:
 *    - Displays only speaker tag ('QUEEN LARA') with crown icon and current spoken line.
 *    - Subtle transparent dark glass panel (bg-black/80) at bottom center.
 *    - Completely eliminates all Continue, Next, Replay, and Confirmation buttons.
 */

import React, { useEffect, useState, useRef } from 'react'
import { Crown } from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { speechLipSync } from '../../utils/speechLipSync'
import { interactionAudio } from '../../utils/interactionAudio'
import { LARA_DIALOGUE_LINES } from '../../config/laraDialogue'

export default function QueenLaraDialogueModal() {
  const {
    isLaraConversationActive,
    laraCameraReady,
    laraDialogueIndex,
    nextLaraDialogue,
    completeLaraConversation
  } = useGameState()

  const [displayedText, setDisplayedText] = useState('')
  const isAdvancing = useRef(false)
  const fallbackTimerRef = useRef(null)
  const pauseTimerRef = useRef(null)

  const currentLine = LARA_DIALOGUE_LINES[laraDialogueIndex] || ''
  const isFinalLine = laraDialogueIndex >= LARA_DIALOGUE_LINES.length - 1

  useEffect(() => {
    if (!isLaraConversationActive) {
      speechLipSync.stop()
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current)
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current)
      isAdvancing.current = false
      setDisplayedText('')
      return
    }

    // Do not start speech or display subtitles until camera transition into 2-character framing completes
    if (!laraCameraReady) {
      return
    }

    setDisplayedText(currentLine)
    isAdvancing.current = false

    const advanceSentence = () => {
      if (isAdvancing.current) return
      isAdvancing.current = true

      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current)

      // Natural 0.65s pause between sentences
      pauseTimerRef.current = setTimeout(() => {
        if (isFinalLine) {
          completeLaraConversation()
        } else {
          nextLaraDialogue()
        }
      }, 650)
    }

    // Safety fallback timer: guarantees sentence advancement even if speech synthesis fails, is blocked or muted
    const fallbackDuration = Math.max(2800, currentLine.length * 68) + 650
    fallbackTimerRef.current = setTimeout(() => {
      advanceSentence()
    }, fallbackDuration)

    // Spoken dialogue with real-time lip-sync
    speechLipSync.speak(
      currentLine,
      'lara',
      null, // visemes continuously modulate characterState.interaction.laraFacial
      () => {
        advanceSentence()
      }
    )

    if (interactionAudio.playChime && laraDialogueIndex === 0) {
      interactionAudio.playChime()
    }

    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current)
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current)
      speechLipSync.stop()
    }
  }, [isLaraConversationActive, laraCameraReady, laraDialogueIndex, currentLine, isFinalLine, nextLaraDialogue, completeLaraConversation])

  if (!isLaraConversationActive) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '36px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '92%',
        maxWidth: '740px',
        zIndex: 9999,
        pointerEvents: 'none',
        fontFamily: "'Cinzel', 'Trajan Pro', 'Georgia', serif"
      }}
    >
      <div
        style={{
          background: 'rgba(0, 0, 0, 0.82)',
          border: '1.5px solid rgba(251, 191, 36, 0.45)',
          borderRadius: '16px',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.8), 0 0 30px rgba(245, 158, 11, 0.25)',
          padding: '16px 28px',
          color: '#f8fafc',
          backdropFilter: 'blur(12px)',
          textAlign: 'center'
        }}
      >
        {/* Speaker Name Tag */}
        <div
          style={{
            fontSize: '13px',
            fontWeight: 'bold',
            letterSpacing: '2.5px',
            color: '#fbbf24',
            textTransform: 'uppercase',
            marginBottom: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <Crown size={16} />
          <span>QUEEN LARA</span>
        </div>

        {/* Minimal Subtitle Text */}
        <div
          style={{
            fontSize: '18px',
            lineHeight: '1.55',
            color: '#ffffff',
            fontStyle: 'italic',
            textShadow: '0 2px 4px rgba(0, 0, 0, 0.85)'
          }}
        >
          "{displayedText}"
        </div>
      </div>
    </div>
  )
}
