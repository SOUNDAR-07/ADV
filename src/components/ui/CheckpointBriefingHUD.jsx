/**
 * Checkpoint Briefing HUD Overlay (Phase 3B.1 Section 8)
 * 
 * Displayed when the Player reaches a checkpoint in HOLOGRAM_HOST mode:
 * 1. Subtitle card showing the Host's live dialogue.
 * 2. Next Objective banner.
 * 3. Continue / Understood button to confirm and resume movement.
 * 4. Replay Instructions button.
 */

import React from 'react'
import { Sparkles, Check, RotateCcw, Compass } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function CheckpointBriefingHUD() {
  const {
    activeCheckpoint,
    confirmCheckpoint,
    replayCheckpointInstructions,
    currentHostMode
  } = useGameState()

  // Only render when a checkpoint is active
  if (!activeCheckpoint) return null

  return (
    <aside className="fixed bottom-10 left-0 right-0 px-4 sm:px-6 flex justify-center z-40 pointer-events-none animate-fade-in select-none">
      <div className="max-w-2xl w-full glass-panel p-5 sm:p-6 border-2 border-amber-400/80 rounded-3xl shadow-[0_0_50px_rgba(245,158,11,0.45)] bg-gradient-to-b from-[#18120c]/95 via-[#0e0a07]/95 to-[#060403]/98 pointer-events-auto">
        
        {/* Top Tag & Speaker Name */}
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-amber-500/30">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono uppercase tracking-wider font-bold">
            <Sparkles size={11} className="text-amber-400" />
            <span>Mission Guidance &bull; {activeCheckpoint.name}</span>
          </div>
          <span className="text-xs font-serif font-bold text-slate-300">
            {activeCheckpoint.speakerName || 'Mission Guidance'}
          </span>
        </div>

        {/* Live Subtitle Dialogue */}
        <p className="text-sm sm:text-base text-slate-100 font-serif leading-relaxed italic mb-4">
          "{activeCheckpoint.dialogue}"
        </p>

        {/* Next Objective Callout */}
        {activeCheckpoint.nextObjective && (
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 mb-4">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
            <div className="text-xs font-serif text-amber-200">
              <span className="font-mono uppercase font-bold text-[9px] text-amber-400 block tracking-wider">
                Next Mission Objective
              </span>
              <span>{activeCheckpoint.nextObjective}</span>
            </div>
          </div>
        )}

        {/* Interactive Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5">
          <button
            onClick={() => replayCheckpointInstructions(activeCheckpoint.id)}
            className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-serif text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title="Replay Voice Chime"
          >
            <RotateCcw size={13} />
            <span>Replay Voice</span>
          </button>

          <button
            onClick={confirmCheckpoint}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-serif font-bold text-xs tracking-wide shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all cursor-pointer flex items-center justify-center gap-1.5 hover:scale-105 active:scale-95"
          >
            <Check size={14} />
            <span>Understood &bull; Continue</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
