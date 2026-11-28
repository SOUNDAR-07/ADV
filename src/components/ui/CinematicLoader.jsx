import React from 'react'
import { Sparkles, Play, ShieldAlert } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function CinematicLoader() {
  const { hasStarted, startExperience, loadingProgress } = useGameState()

  if (hasStarted) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090e] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-950/20 via-[#07090e] to-black text-center p-6 select-none">
      <div className="max-w-md w-full glass-panel p-8 sm:p-10 border border-amber-500/40 relative overflow-hidden shadow-2xl">
        {/* Decorative corner accents */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-400/80" />
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-400/80" />
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-400/80" />
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-400/80" />

        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/10 border border-amber-400/40 text-amber-300 mb-6 shadow-[0_0_25px_rgba(245,158,11,0.3)]">
          <Sparkles size={30} className="animate-spin" style={{ animationDuration: '8s' }} />
        </div>

        <h3 className="text-xs uppercase tracking-[0.3em] font-serif font-bold text-amber-400 mb-2">
          An Interactive Odyssey
        </h3>
        <h1 className="text-2xl sm:text-3xl font-serif font-extrabold gold-gradient-text tracking-wider mb-3">
          The Grand Adventure
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-8 font-light">
          Step into a cinematic 3D journey filled with mystery, wonder, and noble quests. Experience handcrafted living realms from retro halls to the Kingdom of Harur.
        </p>

        {loadingProgress < 100 ? (
          <div className="space-y-2">
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden border border-amber-500/20">
              <div
                className="bg-gradient-to-r from-amber-500 to-amber-300 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-amber-300/80 font-mono">
              Loading 3D Engine & Assets ({Math.round(loadingProgress)}%)...
            </p>
          </div>
        ) : (
          <button
            onClick={startExperience}
            className="btn-cinematic w-full justify-center py-3.5 text-sm tracking-[0.2em] shadow-lg group relative overflow-hidden"
          >
            <Play size={16} className="fill-amber-300 group-hover:scale-110 transition-transform" />
            <span>Begin Adventure</span>
          </button>
        )}

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-sans">
          <span>Headphones recommended for spatial audio</span>
        </div>
      </div>
    </div>
  )
}
