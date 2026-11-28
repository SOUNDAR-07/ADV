import React, { useState, useEffect, useRef } from 'react'
import {
  Volume2,
  FastForward,
  X,
  User,
  Bot
} from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'
import { speechLipSync } from '../../utils/speechLipSync'

export default function DialogueBox() {
  const {
    interactionState,
    advanceDialogue,
    skipDialogue,
    cancelInteraction
  } = useGameState()

  const {
    status,
    dialogueList = [],
    dialogueIndex = 0,
    activeSpeaker = null,
    activeText = '',
    activeSpeakerName = ''
  } = interactionState

  const [displayedText, setDisplayedText] = useState('')
  const [isTypewriterFinished, setIsTypewriterFinished] = useState(false)
  const typewriterTimerRef = useRef(null)
  const autoAdvanceTimerRef = useRef(null)

  const isVisible = status === 'INTERACT' && dialogueList.length > 0 && !!activeText

  // Reset & trigger typewriter + speech synthesis whenever activeText changes
  useEffect(() => {
    if (!isVisible) return

    setDisplayedText('')
    setIsTypewriterFinished(false)
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current)
      autoAdvanceTimerRef.current = null
    }

    // 1. Start Speech Synthesis & Lip Sync
    speechLipSync.speak(
      activeText,
      activeSpeaker || 'creator',
      (visemeLevel, visemeType, speaker) => {
        // Direct visemes to speaking avatar only; keep listener strictly neutral
        const isCreator = speaker === 'creator'
        const activeTarget = isCreator
          ? characterState.interaction.creatorFacial
          : characterState.interaction.playerFacial
        const inactiveTarget = isCreator
          ? characterState.interaction.playerFacial
          : characterState.interaction.creatorFacial

        if (activeTarget) {
          activeTarget.jawOpen = visemeLevel * 0.85
          activeTarget.mouthFunnel = visemeType === 'funnel' ? visemeLevel * 0.55 : 0
          activeTarget.mouthPucker = visemeType === 'pucker' ? visemeLevel * 0.45 : 0
          activeTarget.mouthLowerDown = visemeLevel * 0.40
        }
        if (inactiveTarget) {
          inactiveTarget.jawOpen = 0
          inactiveTarget.mouthFunnel = 0
          inactiveTarget.mouthPucker = 0
          inactiveTarget.mouthLowerDown = 0
        }
      },
      () => {
        // Speech finished: complete subtitle display and schedule automatic progression
        clearInterval(typewriterTimerRef.current)
        setDisplayedText(activeText)
        setIsTypewriterFinished(true)

        // Brief natural conversational pause before next speaker
        autoAdvanceTimerRef.current = setTimeout(() => {
          advanceDialogue()
        }, 550)
      }
    )

    // 2. Typewriter character-by-character reveal
    let charIndex = 0
    clearInterval(typewriterTimerRef.current)

    typewriterTimerRef.current = setInterval(() => {
      charIndex++
      setDisplayedText(activeText.slice(0, charIndex))
      if (charIndex >= activeText.length) {
        clearInterval(typewriterTimerRef.current)
        setIsTypewriterFinished(true)
      }
    }, 24)

    return () => {
      clearInterval(typewriterTimerRef.current)
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current)
        autoAdvanceTimerRef.current = null
      }
      speechLipSync.stop()
    }
  }, [activeText, activeSpeaker, isVisible, advanceDialogue])

  // Support Escape to cancel
  useEffect(() => {
    if (!isVisible) return

    const handleKeyDown = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault()
        cancelInteraction()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isVisible, cancelInteraction])

  if (!isVisible) return null

  const isCreatorSpeaker = activeSpeaker === 'creator'

  return (
    <div className="fixed bottom-6 inset-x-0 px-4 sm:px-8 z-40 select-none pointer-events-none flex justify-center animate-fade-in">
      <div className="max-w-2xl w-full glass-panel p-5 sm:p-6 border border-amber-500/40 shadow-2xl rounded-2xl relative overflow-hidden pointer-events-auto backdrop-blur-md">
        {/* Speaker Badge & Progress Counter */}
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-amber-500/20">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${isCreatorSpeaker ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40' : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'}`}>
              {isCreatorSpeaker ? <Bot size={14} /> : <User size={14} />}
            </div>
            <div>
              <span className="text-xs sm:text-sm font-serif font-extrabold tracking-wider gold-gradient-text uppercase">
                {activeSpeakerName || (isCreatorSpeaker ? 'Creator' : 'Player')}
              </span>
              <span className="text-[10px] text-slate-400 ml-2 font-serif hidden sm:inline">
                {isCreatorSpeaker ? 'Birthday Host & Guide' : 'The Birthday Hero'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-amber-300/80 font-mono px-2 py-0.5 rounded bg-amber-500/10 border border-amber-400/30">
              {dialogueIndex + 1} / {dialogueList.length}
            </span>
            <button
              onClick={cancelInteraction}
              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title="End Interaction (Esc)"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Subtitle Dialogue Text */}
        <div className="min-h-[50px] sm:min-h-[58px] mb-3">
          <p className="text-sm sm:text-base text-slate-100 font-serif font-normal leading-relaxed tracking-wide">
            {displayedText}
            {!isTypewriterFinished && (
              <span className="inline-block w-1.5 h-3.5 bg-amber-400 ml-1 animate-pulse" />
            )}
          </p>
        </div>

        {/* Status & Skip Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <div className="flex items-center gap-2 text-[11px] text-amber-300/80 font-mono">
            <Volume2 size={13} className="text-amber-400 animate-pulse" />
            <span>Automated Cinematic Playback</span>
          </div>

          <button
            onClick={skipDialogue}
            className="py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-serif transition-all flex items-center gap-1.5"
            title="Skip conversation to return immediately"
          >
            <FastForward size={12} />
            <span>Skip Dialogue</span>
          </button>
        </div>
      </div>
    </div>
  )
}
