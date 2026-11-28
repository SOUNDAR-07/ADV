/**
 * Chapter 3 Transition Modal (Phase 3B)
 * 
 * Cinematic transition screen displayed when the Player reaches the outskirts
 * forest threshold (Z >= 90.0m) and completes Chapter 2: City Escape.
 */

import React, { useEffect } from 'react'
import {
  Sparkles,
  CheckCircle2,
  Trees,
  Footprints,
  Compass
} from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function Chapter3TransitionModal() {
  const {
    isChapter3ModalOpen,
    closeChapter3Modal,
    playerCustomization
  } = useGameState()

  useEffect(() => {
    if (!isChapter3ModalOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        closeChapter3Modal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isChapter3ModalOpen, closeChapter3Modal])

  if (!isChapter3ModalOpen) return null

  const playerName = playerCustomization?.playerName || 'Birthday Hero'

  const handleReturnToCity = () => {
    // Step player back from the forest gate so they don't immediately re-trigger exit
    characterState.player.pos.set(0, 0.15, 86.0)
    characterState.player.yaw = Math.PI
    closeChapter3Modal()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/95 backdrop-blur-lg select-none animate-fade-in">
      <div className="max-w-2xl w-full glass-panel p-6 sm:p-8 border-2 border-emerald-500/60 rounded-3xl relative overflow-hidden shadow-[0_0_80px_rgba(16,185,129,0.4)] text-center bg-gradient-to-b from-[#091a13] via-[#050d0a] to-[#020504]">
        
        {/* Milestone Icon */}
        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300 text-black flex items-center justify-center mx-auto mb-4 shadow-[0_0_30px_rgba(16,185,129,0.6)]">
          <CheckCircle2 size={36} />
        </div>

        {/* Chapter 2 Completion Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-mono uppercase tracking-widest mb-3">
          <Sparkles size={13} className="text-emerald-400" />
          <span>Chapter II Complete &bull; Beyond the Velvet Curtain</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif font-extrabold text-emerald-200 tracking-wide mb-2">
          Splendid Navigation, {playerName}!
        </h1>

        <p className="text-sm text-slate-300 font-serif leading-relaxed max-w-lg mx-auto mb-6">
          You have navigated the rain-slicked metropolitan streets, discovered timeless memories outside the café,
          and safely reached the outskirts where the city meets nature.
        </p>

        {/* Upcoming Chapter Preview Card */}
        <div className="p-4 rounded-2xl bg-white/5 border border-emerald-400/30 text-left mb-6 max-w-lg mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <Trees size={22} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider">Next Realm</span>
              <h3 className="text-base font-serif font-bold text-emerald-200">Chapter III: The Mysterious Forest</h3>
            </div>
          </div>
          <p className="text-xs text-slate-300 font-serif italic mb-2">
            "Whispering canopies, woodland wildlife, bioluminescent flora, and the gentle wolf guide."
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400/80 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
            <span>Status: Awaiting Chapter 3 Development</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
          <button
            onClick={handleReturnToCity}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-black font-serif font-bold text-xs tracking-wide shadow-[0_0_20px_rgba(16,185,129,0.5)] cursor-pointer transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
          >
            <Footprints size={15} />
            <span>Stay in City Free Roam</span>
          </button>

          <button
            onClick={handleReturnToCity}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-200 border border-emerald-400/30 font-serif font-semibold text-xs tracking-wide cursor-pointer transition-all flex items-center justify-center gap-2"
          >
            <span>Close Overview</span>
          </button>
        </div>
      </div>
    </div>
  )
}
