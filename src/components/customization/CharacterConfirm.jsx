import React, { useState } from 'react'
import {
  User,
  ArrowRight,
  RotateCcw,
  ChevronLeft,
  Sparkles,
  Check,
  Edit2
} from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { WARDROBE_PRESETS } from '../../config/wardrobeConfig'

export default function CharacterConfirm() {
  const {
    playerCustomization,
    setPlayerName,
    resetCustomizationToDefault,
    confirmCustomization,
    cancelCustomization
  } = useGameState()

  const [isEditingName, setIsEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(playerCustomization.playerName || 'Player')

  const activePreset = WARDROBE_PRESETS.find((p) => p.id === playerCustomization.outfitId) || WARDROBE_PRESETS[0]

  const handleNameSave = () => {
    const trimmed = nameInput.trim() || 'Player'
    setPlayerName(trimmed)
    setNameInput(trimmed)
    setIsEditingName(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleNameSave()
    if (e.key === 'Escape') {
      setNameInput(playerCustomization.playerName || 'Player')
      setIsEditingName(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Player Identity Input */}
      <div className="p-3.5 rounded-2xl glass-panel border border-amber-500/30 shadow-xl backdrop-blur-md">
        <label className="text-[10px] uppercase tracking-[0.2em] font-serif font-bold text-amber-300 block mb-1.5">
          Character Identity
        </label>

        {isEditingName ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={24}
              value={nameInput}
              autoFocus
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleNameSave}
              className="flex-1 bg-black/60 border border-amber-400 rounded-lg px-3 py-1.5 text-sm font-serif font-bold text-amber-200 outline-none shadow-inner"
              placeholder="Enter character name..."
            />
            <button
              onClick={handleNameSave}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-serif font-bold hover:bg-amber-400 shadow"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User size={16} className="text-amber-400" />
              <span className="text-base font-serif font-extrabold gold-gradient-text tracking-wide">
                {playerCustomization.playerName || 'Player'}
              </span>
            </div>
            <button
              onClick={() => setIsEditingName(true)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-amber-300 transition-colors flex items-center gap-1 text-[11px] font-serif"
              title="Edit Player Name"
            >
              <Edit2 size={12} />
              <span>Edit Name</span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 mt-2 border-t border-white/5 font-serif">
          <span>Active Style: <strong className="text-slate-200">{activePreset.name}</strong></span>
          <span className="text-amber-400/90 font-mono text-[10px]">
            {playerCustomization.glassesVisible ? 'Glasses Equipped' : 'No Glasses'}
          </span>
        </div>
      </div>

      {/* Confirmation & Navigation Action Buttons */}
      <div className="flex items-center gap-2.5 pt-1">
        {/* Back Button */}
        <button
          onClick={cancelCustomization}
          className="py-3 px-4 rounded-xl border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-serif font-semibold transition-all flex items-center gap-1.5"
          title="Return to Welcome Screen"
        >
          <ChevronLeft size={14} />
          <span>Back</span>
        </button>

        {/* Reset Appearance Button */}
        <button
          onClick={resetCustomizationToDefault}
          className="py-3 px-3.5 rounded-xl border border-white/10 hover:border-amber-500/30 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-amber-300 text-xs font-serif font-semibold transition-all flex items-center gap-1.5"
          title="Reset to Original Default Appearance"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>

        {/* Primary Confirm Character Button */}
        <button
          onClick={confirmCustomization}
          className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-black text-xs sm:text-sm font-serif font-extrabold tracking-wider transition-all shadow-xl shadow-amber-500/20 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 group overflow-hidden relative"
        >
          <Sparkles size={15} className="text-black group-hover:rotate-12 transition-transform" />
          <span>Confirm Character</span>
          <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  )
}
