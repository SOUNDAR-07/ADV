import React, { useState } from 'react'
import {
  Shirt,
  Award,
  Sparkles,
  Compass,
  Check,
  Lock,
  Info,
  Palette
} from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { WARDROBE_CATEGORIES, WARDROBE_PRESETS } from '../../config/wardrobeConfig'

const CATEGORY_ICONS = {
  Shirt: Shirt,
  Award: Award,
  Sparkles: Sparkles,
  Compass: Compass
}

export default function WardrobePanel() {
  const { playerCustomization, applyCustomizationPreset } = useGameState()
  const [activeCategory, setActiveCategory] = useState(playerCustomization.category || 'casual')
  const [pendingNotice, setPendingNotice] = useState(null)

  const filteredPresets = WARDROBE_PRESETS.filter((p) => p.category === activeCategory)

  const handleSelectPreset = (preset) => {
    if (preset.status === 'asset_pending') {
      setPendingNotice(preset)
      return
    }
    setPendingNotice(null)
    applyCustomizationPreset(preset)
  }

  return (
    <div className="space-y-4">
      {/* Category Navigation Pills */}
      <div>
        <label className="text-[10px] uppercase tracking-[0.2em] font-serif font-bold text-amber-300 block mb-2">
          Wardrobe Collection
        </label>
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {WARDROBE_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] || Shirt
            const isActive = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-serif font-medium transition-all flex items-center justify-center gap-1.5 ${
                  isActive
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/60 shadow-lg shadow-amber-500/10 font-bold'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5'
                }`}
              >
                <Icon size={13} className={isActive ? 'text-amber-400' : 'text-slate-400'} />
                <span>{cat.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Outfit Presets List */}
      <div className="space-y-2 max-h-[46vh] sm:max-h-[50vh] overflow-y-auto pr-1">
        {filteredPresets.map((preset) => {
          const isSelected = playerCustomization.outfitId === preset.id
          const isPending = preset.status === 'asset_pending'

          return (
            <div
              key={preset.id}
              onClick={() => handleSelectPreset(preset)}
              className={`p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                isSelected
                  ? 'bg-amber-950/40 border-amber-400/80 shadow-xl shadow-amber-500/10'
                  : isPending
                  ? 'bg-black/30 border-white/10 opacity-75 hover:opacity-100 hover:border-amber-500/30'
                  : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-amber-500/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-serif font-bold text-sm text-slate-100 group-hover:text-amber-300 transition-colors">
                    {preset.name}
                  </span>
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-amber-400 text-black flex items-center justify-center">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <span
                  className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold ${
                    isPending
                      ? 'bg-slate-800 text-slate-400 border border-slate-700'
                      : preset.badge === 'Celebration'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {preset.badge}
                </span>
              </div>

              <p className="text-xs text-slate-300 font-light leading-relaxed mb-2.5">
                {preset.description}
              </p>

              {/* Color Swatch Indicators & Status */}
              <div className="flex items-center justify-between pt-1 border-t border-white/5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 font-mono">Palette:</span>
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/30 shadow-sm"
                    style={{ backgroundColor: preset.topColor }}
                    title="Top Color"
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/30 shadow-sm"
                    style={{ backgroundColor: preset.bottomColor }}
                    title="Bottom Color"
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/30 shadow-sm"
                    style={{ backgroundColor: preset.shoesColor }}
                    title="Shoes Color"
                  />
                </div>

                {isPending && (
                  <span className="text-[10px] text-amber-400/80 flex items-center gap-1 font-mono">
                    <Lock size={10} />
                    <span>Requires 3D Mesh</span>
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Asset Pending Modal / Banner */}
      {pendingNotice && (
        <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-400/50 shadow-xl backdrop-blur-md animate-fade-in">
          <div className="flex items-start gap-2.5">
            <Info size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-serif font-bold text-amber-200">
                {pendingNotice.name} &bull; Asset Specification
              </h4>
              <p className="text-[11px] text-slate-300 leading-relaxed font-light">
                {pendingNotice.requirementNote || 'This costume design requires an external rigged MetaPerson GLB mesh.'}
              </p>
              <p className="text-[10px] text-amber-300/80 italic">
                Active functional outfit has been preserved. Available colorways can be customized on the right panel.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
