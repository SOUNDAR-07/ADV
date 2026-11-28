/**
 * Alternative Virtual Screen Host Presentation Mode (Phase 3B.1 Section 7)
 * 
 * Lightweight alternative communication screen displayed when the active Host mode
 * is set to SCREEN_HOST:
 * - Floating communication interface
 * - Host portrait badge, speaker name, dialogue text
 * - Next objective instructions
 * - Continue / Understood button
 * - Replay Instructions button
 */

import React from 'react'
import { Sparkles, MessageSquare, Volume2, RotateCcw, Check, Radio } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function ScreenHostModal() {
  const {
    activeCheckpoint,
    confirmCheckpoint,
    replayCheckpointInstructions,
    currentHostMode,
    toggleHostPresentationMode
  } = useGameState()

  if (!activeCheckpoint || currentHostMode !== 'SCREEN_HOST') return null

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm select-none animate-fade-in pointer-events-auto">
      <div className="max-w-xl w-full glass-panel p-6 sm:p-7 border-2 border-sky-400/70 rounded-3xl relative overflow-hidden shadow-[0_0_60px_rgba(56,189,248,0.4)] text-left bg-gradient-to-b from-[#0c192c] via-[#07111e] to-[#03070d]">
        
        {/* Hologram Scanline Overlay Accent */}
        <div className="absolute inset-0 bg-gradient-to-b from-sky-500/5 via-transparent to-sky-500/10 pointer-events-none" />

        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-sky-500/30">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500/30 to-amber-500/20 border border-sky-400/60 flex items-center justify-center text-sky-300 shadow-inner">
              <Radio size={24} className="animate-pulse" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-mono uppercase tracking-wider font-bold">
                <Sparkles size={11} className="text-amber-400" />
                <span>Virtual Comm Link &bull; Active</span>
              </div>
              <h3 className="text-base font-serif font-bold text-white">
                {activeCheckpoint.speakerName || 'Creator (Host)'}
              </h3>
            </div>
          </div>

          {/* Host Mode Switcher Toggle */}
          <button
            onClick={toggleHostPresentationMode}
            className="px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[10px] font-mono transition-colors"
            title="Switch to 3D Miniature Hologram"
          >
            Switch to 3D Hologram
          </button>
        </div>

        {/* Dialogue Message */}
        <div className="p-4 rounded-2xl bg-black/40 border border-sky-500/20 mb-4">
          <p className="text-sm sm:text-base text-slate-100 font-serif leading-relaxed italic">
            "{activeCheckpoint.dialogue}"
          </p>
        </div>

        {/* Next Objective Callout */}
        {activeCheckpoint.nextObjective && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 mb-5">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
            <div className="text-xs font-serif text-amber-200">
              <span className="font-mono uppercase font-bold text-[10px] text-amber-400 block tracking-wider">
                Next Objective
              </span>
              <span>{activeCheckpoint.nextObjective}</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5">
          <button
            onClick={() => replayCheckpointInstructions(activeCheckpoint.id)}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-serif text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>Replay Voice</span>
          </button>

          <button
            onClick={confirmCheckpoint}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-black font-serif font-bold text-xs tracking-wide shadow-[0_0_20px_rgba(56,189,248,0.5)] transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Check size={15} />
            <span>Understood &bull; Continue Journey</span>
          </button>
        </div>
      </div>
    </div>
  )
}
