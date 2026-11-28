/**
 * Interactive Forest Memory Photograph Viewer Modal (Phase 3C)
 * 
 * Displays memories discovered from animals (squirrel, wolf, peacock) or scenic landmarks (waterfall).
 */

import React, { useEffect } from 'react'
import { Sparkles, Heart, X, BookOpen } from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { FOREST_MEMORIES } from '../../config/memoryConfig'

export default function ForestMemoryModal() {
  const {
    isForestMemoryModalOpen,
    activeForestMemory,
    closeForestMemoryModal
  } = useGameState()

  const memory = activeForestMemory || FOREST_MEMORIES[0]

  useEffect(() => {
    if (!isForestMemoryModalOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') {
        closeForestMemoryModal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isForestMemoryModalOpen, closeForestMemoryModal])

  if (!isForestMemoryModalOpen || !memory) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md select-none animate-fade-in">
      <div className="max-w-xl w-full glass-panel p-6 sm:p-8 border-2 border-emerald-400/80 rounded-3xl relative overflow-hidden shadow-[0_0_60px_rgba(16,185,129,0.35)] text-center bg-gradient-to-b from-[#0f1f17] via-[#091510] to-[#040806]">
        
        {/* Close Button */}
        <button
          onClick={closeForestMemoryModal}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-emerald-300 transition-colors cursor-pointer"
          title="Close Memory Viewer (Esc)"
        >
          <X size={20} />
        </button>

        {/* Milestone Icon */}
        <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 flex items-center justify-center mx-auto mb-3 shadow-[0_0_20px_rgba(16,185,129,0.4)]">
          <Heart size={26} className="text-emerald-400 fill-emerald-400/30" />
        </div>

        {/* Location Tag */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-mono uppercase tracking-wider mb-2">
          <Sparkles size={12} className="text-emerald-400" />
          <span>{memory.location}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-serif font-extrabold gold-gradient-text tracking-wide mb-2">
          {memory.title}
        </h2>

        {/* Nostalgic Framed Photograph Container */}
        <div className="my-4 p-3 rounded-2xl bg-black/50 border border-emerald-500/30 shadow-inner max-w-sm mx-auto">
          <div className="w-full h-44 rounded-xl overflow-hidden relative flex items-center justify-center bg-gradient-to-tr from-[#064e3b] via-[#047857] to-[#10b981] border border-emerald-300/20">
            <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-300 via-transparent to-transparent" />
            <div className="text-center p-4 relative z-10">
              <span className="text-4xl block mb-1">🌲✨</span>
              <span className="text-xs font-serif italic text-emerald-100 font-medium block">
                "{memory.title}"
              </span>
              <span className="text-[10px] font-mono text-emerald-200/80 block mt-1">
                {memory.date}
              </span>
            </div>
          </div>
        </div>

        {/* Heartfelt Memory Message */}
        <p className="text-sm text-slate-200 font-serif leading-relaxed max-w-md mx-auto mb-6 italic">
          "{memory.message}"
        </p>

        <div className="flex items-center justify-center gap-2 text-xs font-mono text-emerald-400/90 mb-6">
          <BookOpen size={14} />
          <span>Milestone Journal &bull; {memory.author}</span>
        </div>

        {/* Action Button */}
        <button
          onClick={closeForestMemoryModal}
          className="btn-cinematic w-full sm:w-auto px-8 py-2.5 text-xs font-serif font-bold tracking-wider mx-auto"
        >
          <span>Resume Forest Adventure (Press E or Esc)</span>
        </button>
      </div>
    </div>
  )
}
