import React from 'react'
import { X, Navigation, MousePointer, Eye, Volume2 } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function ControlsModal() {
  const { showControlsModal, setShowControlsModal } = useGameState()

  if (!showControlsModal) return null

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="glass-panel max-w-lg w-full p-6 relative border border-amber-500/40 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={() => setShowControlsModal(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>

        <h2 className="text-lg font-serif font-bold gold-gradient-text mb-4 flex items-center gap-2">
          <Navigation size={18} className="text-amber-400" />
          <span>Adventure Controls</span>
        </h2>

        <div className="space-y-4 text-xs sm:text-sm text-slate-200">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="flex items-center gap-2 text-slate-300">
              <span className="font-semibold text-white">Movement</span>
            </span>
            <div className="flex gap-1">
              <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-xs">W</kbd>
              <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-xs">A</kbd>
              <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-xs">S</kbd>
              <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-xs">D</kbd>
            </div>
          </div>

          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-slate-300">Look & Orbit</span>
            <span className="flex items-center gap-1.5 text-amber-300 font-mono text-xs">
              <MousePointer size={14} /> Click & Drag Left Mouse
            </span>
          </div>

          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-slate-300">Zoom In / Out</span>
            <span className="text-amber-300 font-mono text-xs">Mouse Scroll Wheel</span>
          </div>

          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-slate-300">Sprint</span>
            <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-xs">Shift</kbd>
          </div>

          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-slate-300">Jump / Action</span>
            <kbd className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-xs">Spacebar</kbd>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">Mobile / Tablet</span>
            <span className="text-amber-300 text-xs">Touch drag to orbit & move</span>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={() => setShowControlsModal(false)}
            className="btn-cinematic text-xs py-2 px-4"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  )
}
