/**
 * HarurDialogueSubtitle.jsx — Cinematic Subtitle Display for Chapter 6 (Phase 3F)
 * 
 * Features:
 * - Displays speaker name badge ("The Host", "Queen Lara") with distinctive gold/emerald badges.
 * - Displays currently spoken sentence with clear typography and soft shadow.
 * - Strictly zero continue, next, or confirmation buttons (100% automated speech-driven progression).
 * - Smooth fade-in animation.
 */

import React from 'react'
import { Sparkles, Crown, MessageSquare } from 'lucide-react'

export default function HarurDialogueSubtitle({
  speaker = 'The Host',
  text = '',
  isVisible = false
}) {
  if (!isVisible || !text) return null

  const isLara = speaker.toLowerCase().includes('lara')

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-full max-w-2xl px-4 animate-fade-in">
      <div className="bg-slate-950/85 backdrop-blur-md border border-amber-500/40 rounded-2xl p-5 shadow-[0_0_35px_rgba(0,0,0,0.85)] flex flex-col items-center text-center">
        {/* Speaker Name Pill */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-serif font-bold uppercase tracking-widest mb-2 shadow-sm border border-amber-400/30"
          style={{
            backgroundColor: isLara ? 'rgba(6, 78, 59, 0.7)' : 'rgba(120, 53, 15, 0.7)',
            color: isLara ? '#a7f3d0' : '#fef08a'
          }}
        >
          {isLara ? <Crown size={14} className="text-emerald-300" /> : <Sparkles size={14} className="text-amber-300" />}
          <span>{speaker}</span>
        </div>

        {/* Spoken Dialogue Sentence */}
        <p className="text-base sm:text-lg text-slate-100 font-serif leading-relaxed tracking-wide text-shadow font-medium">
          "{text}"
        </p>

        {/* Subtle royal indicator bar */}
        <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent mt-3" />
      </div>
    </div>
  )
}
