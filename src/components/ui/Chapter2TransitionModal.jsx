/**
 * Chapter 2 Transition Modal (Phase 3A.6 Section 8)
 * 
 * Cinematic transition screen displayed when the Player physically walks through
 * the unlocked backstage doorway past the exit trigger threshold:
 * - Displays "Chapter I Complete: The Velvet Curtain Rises!"
 * - Previews "Chapter 2 — City Escape (Coming Soon)"
 * - Clearly identifies Chapter 2 as in development per project specifications
 * - Allows returning to Chapter 1 free roam or replay
 */

import React, { useEffect } from 'react'
import {
  Sparkles,
  Compass,
  CheckCircle2,
  Building2,
  RotateCcw,
  Footprints
} from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { characterState } from '../../state/useGameState'

export default function Chapter2TransitionModal() {
  const {
    isChapter2ModalOpen,
    closeChapter2Modal,
    transitionToChapter2,
    playerCustomization
  } = useGameState()

  // Handle Escape / Enter to close modal
  useEffect(() => {
    if (!isChapter2ModalOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        closeChapter2Modal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isChapter2ModalOpen, closeChapter2Modal])

  if (!isChapter2ModalOpen) return null

  const playerName = playerCustomization?.playerName || 'Birthday Hero'

  const handleReturnToAuditorium = () => {
    // Step player slightly back onto stage near doorway so they don't immediately re-trigger exit
    characterState.player.pos.set(-10.5, 0.8, -3.5)
    characterState.player.yaw = 0
    closeChapter2Modal()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/95 backdrop-blur-lg select-none animate-fade-in">
      <div className="max-w-2xl w-full glass-panel p-6 sm:p-8 border-2 border-amber-500/60 rounded-3xl relative overflow-hidden shadow-[0_0_80px_rgba(245,158,11,0.4)] text-center bg-gradient-to-b from-[#1c140d] via-[#100b07] to-[#080503]">

        {/* Decorative Art Deco Corner Embellishments */}
        <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-amber-400" />
        <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-amber-400" />
        <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-amber-400" />
        <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-amber-400" />

        {/* Milestone Icon */}
        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 text-black flex items-center justify-center mx-auto mb-4 shadow-[0_0_30px_rgba(245,158,11,0.6)]">
          <CheckCircle2 size={36} />
        </div>

        {/* Chapter 1 Completion Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-400/40 text-amber-300 text-xs font-mono uppercase tracking-widest mb-3">
          <Sparkles size={13} className="text-amber-400" />
          <span>Chapter I Complete &bull; The Velvet Curtain Rises</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif font-extrabold gold-gradient-text tracking-wide mb-2">
          Bravo, {playerName}!
        </h1>

        <p className="text-sm text-slate-300 font-serif leading-relaxed max-w-lg mx-auto mb-6">
          You have successfully navigated the grand vintage auditorium, collected the antique Golden Key,
          unlocked the backstage passage, and taken your first steps into the world beyond.
        </p>

        {/* Upcoming Chapter Preview Card */}
        <div className="p-4 rounded-2xl bg-white/5 border border-amber-400/30 text-left mb-6 max-w-lg mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
              <Building2 size={22} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">Next Destination</span>
              <h3 className="text-base font-serif font-bold text-amber-200">Chapter II: City Escape</h3>
            </div>
          </div>
          <p className="text-xs text-slate-300 font-serif italic mb-2">
            "Beyond the velvet curtain lies a living metropolis—rain-slicked boulevards, warm café lights, and unforgettable memories."
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400/90 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
            <span>Status: Ready & Active (Phase 3B)</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
          <button
            onClick={transitionToChapter2}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-serif font-bold text-xs tracking-wide shadow-[0_0_20px_rgba(245,158,11,0.5)] cursor-pointer transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
          >
            <Compass size={15} />
            <span>Enter Chapter II: City Escape</span>
          </button>

          <button
            onClick={handleReturnToAuditorium}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 border border-amber-400/30 font-serif font-semibold text-xs tracking-wide cursor-pointer transition-all flex items-center justify-center gap-2"
          >
            <Footprints size={15} />
            <span>Stay in Chapter 1 Free Roam</span>
          </button>
        </div>
      </div>
    </div>
  )
}
