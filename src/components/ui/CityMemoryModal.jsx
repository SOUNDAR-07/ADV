/**
 * Interactive Memory Photograph Viewer Modal for Chapter 2: City Escape
 * 
 * Opens when interacting with the Café Window Memory Beacon.
 * Displays a framed nostalgic personal photograph and heartfelt birthday message,
 * loaded from memoryConfig.js.
 */

import React, { useEffect } from 'react'
import { Sparkles, Heart, X, BookOpen } from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { CITY_MEMORIES } from '../../config/memoryConfig'

export default function CityMemoryModal() {
  const { isCityMemoryModalOpen, closeCityMemoryModal } = useGameState()

  const memory = CITY_MEMORIES[0] // Primary Café Window Memory

  useEffect(() => {
    if (!isCityMemoryModalOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') {
        closeCityMemoryModal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isCityMemoryModalOpen, closeCityMemoryModal])

  if (!isCityMemoryModalOpen || !memory) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md select-none animate-fade-in">
      <div className="max-w-xl w-full glass-panel p-6 sm:p-8 border-2 border-amber-400/80 rounded-3xl relative overflow-hidden shadow-[0_0_60px_rgba(245,158,11,0.45)] text-center bg-gradient-to-b from-[#18120c] via-[#0d0906] to-[#050302]">
        
        {/* Close Button */}
        <button
          onClick={closeCityMemoryModal}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-amber-300 transition-colors cursor-pointer"
          title="Close Memory Viewer (Esc)"
        >
          <X size={20} />
        </button>

        {/* Milestone Icon */}
        <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 flex items-center justify-center mx-auto mb-3 shadow-[0_0_20px_rgba(245,158,11,0.4)]">
          <Heart size={26} className="text-amber-400 fill-amber-400/30" />
        </div>

        {/* Location Tag */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-mono uppercase tracking-wider mb-2">
          <Sparkles size={12} className="text-amber-400" />
          <span>{memory.location}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-serif font-extrabold gold-gradient-text tracking-wide mb-2">
          {memory.title}
        </h2>

        {/* Nostalgic Framed Photograph Container */}
        <div className="my-4 p-3 rounded-2xl bg-black/50 border border-amber-500/30 shadow-inner max-w-sm mx-auto">
          <div className="w-full h-44 rounded-xl overflow-hidden relative flex items-center justify-center bg-gradient-to-tr from-[#1e1b4b] via-[#312e81] to-[#4338ca] border border-amber-300/20">
            {/* Elegant Procedural Nostalgia Artwork */}
            <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-400 via-transparent to-transparent" />
            <div className="text-center p-4 relative z-10">
              <span className="text-4xl block mb-1">☕✨</span>
              <span className="text-xs font-serif italic text-amber-200/90 font-medium block">
                "Café de la Nuit — Midnight Reflection"
              </span>
              <span className="text-[10px] font-mono text-slate-300 block mt-1">
                {memory.date}
              </span>
            </div>
          </div>
        </div>

        {/* Heartfelt Memory Message */}
        <p className="text-sm text-slate-200 font-serif leading-relaxed max-w-md mx-auto mb-6 italic">
          "{memory.message}"
        </p>

        <div className="flex items-center justify-center gap-2 text-xs font-mono text-amber-400/90 mb-6">
          <BookOpen size={14} />
          <span>Contributed by: {memory.author}</span>
        </div>

        {/* Action Button */}
        <button
          onClick={closeCityMemoryModal}
          className="btn-cinematic w-full sm:w-auto px-8 py-2.5 text-xs font-serif font-bold tracking-wider mx-auto"
        >
          <span>Resume City Exploration (Press E or Esc)</span>
        </button>
      </div>
    </div>
  )
}
