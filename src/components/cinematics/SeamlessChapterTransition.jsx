/**
 * Seamless Chapter Transition & Cinematic Title Overlay (Phase 3B.1 Section 4)
 * 
 * Provides:
 * 1. Warm golden passage light & fade effects during chapter transitions.
 * 2. Elegant cinematic chapter title card presentation (e.g. CHAPTER II — CITY ESCAPE).
 * 3. Smooth automatic fade-out into gameplay with zero unnecessary confirmation modals.
 */

import React, { useState, useEffect } from 'react'
import { Sparkles } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function SeamlessChapterTransition() {
  const { chapterTransitionOverlay } = useGameState()
  const [canManualDismiss, setCanManualDismiss] = useState(false)

  // Failsafe auto-dismissal: guarantees black screen overlay never gets permanently stuck (Phase 3E.2)
  useEffect(() => {
    if (chapterTransitionOverlay?.visible) {
      const failsafe = setTimeout(() => {
        useGameState.setState({
          chapterTransitionOverlay: { visible: false, title: '', subtitle: '', isGoldenLight: false, opacity: 0 },
          isMovementLocked: false,
          isTeleporting: false
        })
      }, 3500)

      const dismissTimer = setTimeout(() => {
        setCanManualDismiss(true)
      }, 2200)

      return () => {
        clearTimeout(failsafe)
        clearTimeout(dismissTimer)
        setCanManualDismiss(false)
      }
    }
  }, [chapterTransitionOverlay?.visible])

  if (!chapterTransitionOverlay || !chapterTransitionOverlay.visible) {
    return null
  }

  const { title, subtitle, isGoldenLight } = chapterTransitionOverlay

  const handleManualDismiss = () => {
    useGameState.setState({
      chapterTransitionOverlay: { visible: false, title: '', subtitle: '', isGoldenLight: false, opacity: 0 },
      isMovementLocked: false,
      isTeleporting: false
    })
  }

  const loadingText = chapterTransitionOverlay.loadingMessage ||
    (title?.includes('WATERFALL') || subtitle?.includes('Lara')
      ? 'Entering The Enchanted Waterfall...'
      : 'Entering New Realm...')

  return (
    <div
      onClick={canManualDismiss ? handleManualDismiss : undefined}
      className={`fixed inset-0 z-50 flex items-center justify-center p-6 select-none transition-opacity duration-1000 ${
        isGoldenLight
          ? 'bg-gradient-to-b from-[#2a1b0a] via-[#1a0f05] to-[#0d0702]'
          : 'bg-black'
      } ${canManualDismiss ? 'cursor-pointer' : ''}`}
      style={{
        opacity: chapterTransitionOverlay.opacity !== undefined ? chapterTransitionOverlay.opacity : 1
      }}
    >
      {/* Golden Passage Volumetric Radial Glow */}
      {isGoldenLight && (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-400/25 via-amber-600/10 to-transparent pointer-events-none animate-pulse" />
      )}

      <div className="text-center max-w-xl relative z-10 animate-fade-in">
        {/* Decorative Golden Icon */}
        <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 flex items-center justify-center mx-auto mb-4 shadow-[0_0_30px_rgba(245,158,11,0.5)]">
          <Sparkles size={28} className="animate-spin text-amber-300" style={{ animationDuration: '8s' }} />
        </div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-extrabold gold-gradient-text tracking-wider uppercase mb-3">
          {title || 'CHAPTER V — THE ENCHANTED WATERFALL'}
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-amber-200/90 font-serif italic tracking-wide font-light">
          {subtitle || 'The Roaring Cascades & Queen Lara Transformation'}
        </p>

        {/* Loading Indicator */}
        <div className="mt-8 flex flex-col items-center justify-center gap-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span className="text-[11px] font-mono text-amber-300/80 uppercase tracking-widest">
              {loadingText}
            </span>
          </div>
          {canManualDismiss && (
            <span className="text-[10px] text-amber-400/60 font-serif italic mt-1">
              Click anywhere to resume
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
