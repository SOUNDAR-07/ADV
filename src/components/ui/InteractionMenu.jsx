import React, { useEffect } from 'react'
import {
  MessageSquare,
  Handshake,
  Heart,
  Sparkles,
  Gift,
  Hand,
  Trophy,
  X
} from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { INTERACTION_MENU_ITEMS } from '../../config/dialogueConfig'

const ITEM_ICONS = {
  MessageSquare,
  Handshake,
  Heart,
  Sparkles,
  Gift,
  Hand,
  Trophy
}

export default function InteractionMenu() {
  const {
    interactionMenuOpen,
    setInteractionMenuOpen,
    startInteraction,
    cancelInteraction
  } = useGameState()

  // Support Escape key to safely close menu
  useEffect(() => {
    if (!interactionMenuOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setInteractionMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [interactionMenuOpen, setInteractionMenuOpen])

  if (!interactionMenuOpen) return null

  const handleSelect = (item) => {
    startInteraction(item.id)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none animate-fade-in pointer-events-auto">
      <div className="max-w-md w-full glass-panel p-6 border border-amber-500/40 shadow-2xl rounded-2xl relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-amber-500/20">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <div>
              <div className="text-[9px] uppercase tracking-[0.25em] font-serif font-bold text-amber-300">
                Companion Interaction
              </div>
              <h2 className="text-base font-serif font-extrabold gold-gradient-text tracking-wide">
                Choose an Interaction
              </h2>
            </div>
          </div>

          <button
            onClick={() => setInteractionMenuOpen(false)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title="Cancel (or press Escape)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[55vh] overflow-y-auto pr-1">
          {INTERACTION_MENU_ITEMS.map((item) => {
            const Icon = ITEM_ICONS[item.icon] || Sparkles
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item)}
                className="p-3 rounded-xl border border-white/10 hover:border-amber-400/80 bg-white/5 hover:bg-amber-950/40 text-left transition-all group flex items-start gap-3 shadow-md hover:shadow-amber-500/10 cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 group-hover:bg-amber-500 group-hover:text-black transition-colors shrink-0">
                  <Icon size={16} />
                </div>
                <div className="space-y-0.5">
                  <div className="font-serif font-bold text-xs text-slate-100 group-hover:text-amber-300 transition-colors">
                    {item.label}
                  </div>
                  <div className="text-[10px] text-slate-300 font-light leading-snug">
                    {item.desc}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Footer Hint */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-serif">
          <span>Press <strong className="text-amber-300 font-mono">Esc</strong> to cancel anytime</span>
          <button
            onClick={() => setInteractionMenuOpen(false)}
            className="text-amber-300/80 hover:text-amber-200 underline text-[11px]"
          >
            Resume Gameplay
          </button>
        </div>
      </div>
    </div>
  )
}
