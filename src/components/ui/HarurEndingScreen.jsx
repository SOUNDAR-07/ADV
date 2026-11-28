/**
 * HarurEndingScreen.jsx — Final Black-and-Gold Cinematic Ending Interface (Phase 3F)
 * 
 * Displays:
 * HAPPY 25TH BIRTHDAY
 * Every adventure has an ending.
 * But beautiful memories last forever.
 * Thank you for being part of this journey.
 * 
 * Provides 3 functional buttons:
 * 1. "Explore Harur Kingdom" -> Restores free movement with Queen Lara as companion
 * 2. "Replay Birthday Celebration" -> Resets Chapter 6 celebration states without corrupting saved progress
 * 3. "Return to Main Menu" -> Navigates to Chapter 1 or welcome menu safely
 */

import React from 'react'
import { Crown, Sparkles, RotateCcw, Compass, Home } from 'lucide-react'

export default function HarurEndingScreen({
  isOpen = false,
  onExplore = () => {},
  onReplay = () => {},
  onMainMenu = () => {}
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in pointer-events-auto">
      {/* Decorative Gold Border Container */}
      <div className="relative max-w-xl w-full p-8 sm:p-10 rounded-3xl bg-gradient-to-b from-slate-950 via-neutral-900 to-black border-2 border-amber-500/70 shadow-[0_0_60px_rgba(245,158,11,0.45)] text-center">
        {/* Top Floating Golden Crown */}
        <div className="absolute -top-7 left-1/2 -translate-x-1/2 p-3 rounded-full bg-slate-950 border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.6)]">
          <Crown className="w-8 h-8 text-amber-400" />
        </div>

        {/* Grand Headline */}
        <div className="mt-3">
          <div className="text-xs uppercase tracking-widest text-amber-400/80 font-serif font-bold">
            KINGDOM OF HARUR &bull; GRAND FINALE
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-serif gold-gradient-text tracking-wide mt-2">
            HAPPY BIRTHDAY KING
          </h1>
          <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent mx-auto my-4" />
        </div>

        {/* Emotionally Rewarding Closing Prose */}
        <div className="space-y-3 my-6 font-serif text-slate-200 text-sm sm:text-base leading-relaxed">
          <p className="italic text-amber-200/90 font-medium">
            "Every adventure has an ending.<br />
            But beautiful memories last forever."
          </p>
          <p className="text-slate-300 text-xs sm:text-sm">
            Thank you for being part of this magical journey through auditoriums, cities, forests, oceans, and waterfalls.
          </p>
        </div>

        {/* 3 Interactive Choices */}
        <div className="flex flex-col gap-3 mt-8">
          {/* 1. Explore Harur Kingdom */}
          <button
            onClick={onExplore}
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-serif font-extrabold text-sm tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <Compass size={18} />
            <span>EXPLORE HARUR KINGDOM</span>
          </button>

          {/* 2. Replay Birthday Celebration */}
          <button
            onClick={onReplay}
            className="w-full py-3 px-6 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-500/50 text-amber-200 font-serif font-semibold text-xs tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <RotateCcw size={16} />
            <span>REPLAY BIRTHDAY CELEBRATION</span>
          </button>

          {/* 3. Return to Main Menu */}
          <button
            onClick={onMainMenu}
            className="w-full py-2.5 px-6 rounded-xl bg-transparent hover:bg-white/5 text-slate-400 hover:text-slate-200 font-serif text-xs tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home size={15} />
            <span>RETURN TO MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  )
}
