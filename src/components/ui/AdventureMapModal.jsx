/**
 * Adventure Map Modal Component (Phase 3A.1)
 * 
 * Displays the 11-Chapter Odyssey Journey Map after the opening dialogue:
 * - Highlights Chapter 1 (Current Active Stage) and its specific objective
 * - Previews the upcoming realms across the Living World roadmap
 * - Includes a prominent "Start Adventure" button for seamless transition to free exploration
 */

import React, { useEffect } from 'react'
import {
  Compass,
  MapPin,
  Play,
  Key,
  Lock,
  ChevronRight,
  Sparkles,
  Volume2,
  RotateCcw,
  CheckCircle2
} from 'lucide-react'
import { useGameState, CHAPTERS } from '../../state/useGameState'

export default function AdventureMapModal() {
  const {
    isAdventureMapOpen,
    closeAdventureMap,
    confirmTutorial,
    explainAgain,
    isTutorialCompleted,
    currentChapterId,
    playerCustomization,
    playerPreferences
  } = useGameState()

  // Keyboard shortcut (Space / Enter / Esc)
  useEffect(() => {
    if (!isAdventureMapOpen) return

    const handleKeyDown = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur()
        }
        confirmTutorial()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur()
        }
        if (isTutorialCompleted) {
          closeAdventureMap()
        } else {
          confirmTutorial()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isAdventureMapOpen, closeAdventureMap, confirmTutorial, isTutorialCompleted])

  if (!isAdventureMapOpen) return null

  const playerName = playerCustomization?.playerName || 'Birthday Hero'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md select-none animate-fade-in">
      <div className="max-w-4xl w-full glass-panel p-6 sm:p-8 border border-amber-500/50 rounded-3xl relative overflow-hidden shadow-[0_0_50px_rgba(245,158,11,0.25)] flex flex-col max-h-[92vh]">
        
        {/* Decorative Art Deco Corner Embellishments */}
        <div className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-amber-400" />
        <div className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-amber-400" />
        <div className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-amber-400" />
        <div className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-amber-400" />

        {/* Modal Header */}
        <div className="text-center pb-4 mb-4 border-b border-amber-500/20 relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-[10px] font-mono uppercase tracking-widest mb-2">
            <Compass size={13} className="animate-spin text-amber-400" style={{ animationDuration: '10s' }} />
            <span>The Grand Adventure &bull; Living Chapters</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-extrabold gold-gradient-text tracking-wide mb-1">
            {playerName}'s Adventure Map
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-serif italic max-w-xl mx-auto">
            From the grand velvet theater to celestial clouds and terrace fireworks—your cinematic quest begins now.
          </p>
        </div>

        {/* 11 Chapters Scrollable Grid */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 my-2 custom-scrollbar">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {CHAPTERS.filter(c => c.id > 0).map((chapter) => {
              const isCurrent = chapter.id === currentChapterId
              const isUnlocked = chapter.id <= currentChapterId

              return (
                <div
                  key={chapter.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)] ring-1 ring-amber-400/50'
                      : isUnlocked
                      ? 'bg-white/5 border-white/10 hover:border-amber-400/30'
                      : 'bg-white/[0.02] border-white/5 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                        isCurrent
                          ? 'bg-amber-500 text-black'
                          : isUnlocked
                          ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {chapter.id}
                      </span>
                      <span className={`text-[9px] font-mono uppercase tracking-wider ${
                        isCurrent ? 'text-amber-300 font-bold' : 'text-slate-400'
                      }`}>
                        {chapter.location}
                      </span>
                    </div>

                    {isCurrent ? (
                      <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[8px] font-mono font-bold uppercase animate-pulse">
                        <MapPin size={9} />
                        Active
                      </span>
                    ) : chapter.id < currentChapterId ? (
                      <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[8px] font-mono font-bold uppercase">
                        <CheckCircle2 size={9} />
                        Completed
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        <Lock size={12} />
                      </span>
                    )}
                  </div>

                  <h3 className={`text-xs font-serif font-bold tracking-wide ${
                    isCurrent ? 'text-white' : 'text-slate-300'
                  }`}>
                    {chapter.title}
                  </h3>

                  <p className="text-[10px] text-slate-400 italic line-clamp-1 mt-0.5">
                    {chapter.subtitle}
                  </p>

                  {isCurrent && (
                    <div className="mt-2 pt-2 border-t border-amber-500/30 flex items-center gap-1.5 text-[10px] text-amber-200 font-serif">
                      <Key size={11} className="text-amber-400 shrink-0" />
                      <span className="font-medium">Objective: Find Golden Key & Unlock Exit</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Creator Confirmation Dialogue & Readiness Prompt (Phase 3A.8.2) */}
        <div className="pt-3 pb-2 my-2 border-t border-b border-amber-500/25 bg-amber-500/10 rounded-2xl px-4 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px] uppercase tracking-wider mb-1">
            <Sparkles size={12} className="text-amber-400" />
            <span>Host Briefing Confirmation</span>
          </div>
          <p className="text-xs sm:text-sm font-serif italic text-amber-100 max-w-xl mx-auto leading-relaxed">
            "These are the places we'll explore together. Have you understood everything? Are you ready to begin?"
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-3">
            <button
              onClick={() => {
                if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
                  document.activeElement.blur()
                }
                confirmTutorial()
              }}
              className="w-full sm:w-auto px-7 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-300 text-black font-serif font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-[0_0_25px_rgba(245,158,11,0.6)] hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles size={15} />
              <span>YES — I UNDERSTAND, LET'S BEGIN!</span>
            </button>

            <button
              onClick={() => {
                if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
                  document.activeElement.blur()
                }
                explainAgain()
              }}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 border border-amber-400/40 font-serif font-bold text-xs tracking-wide hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>EXPLAIN AGAIN</span>
            </button>
          </div>
        </div>

        {/* Modal Controls Tip */}
        <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 font-serif">
          <div className="flex items-center gap-2">
            <Sparkles size={13} className="text-amber-400" />
            <span>Use <strong className="text-amber-300">WASD</strong> to move &bull; <strong className="text-amber-300">Mouse Drag</strong> for 360&deg; Orbit &bull; <strong className="text-amber-300">[E]</strong> to Interact</span>
          </div>

          {isTutorialCompleted && (
            <button
              onClick={() => {
                if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
                  document.activeElement.blur()
                }
                closeAdventureMap()
              }}
              className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 text-xs font-serif font-bold cursor-pointer"
            >
              Close Map
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
