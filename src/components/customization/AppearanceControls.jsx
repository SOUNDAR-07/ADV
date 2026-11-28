import React, { useState } from 'react'
import {
  Palette,
  Eye,
  Check,
  RotateCcw,
  Sparkles,
  Sliders
} from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import { COLOR_PALETTES } from '../../config/wardrobeConfig'

export default function AppearanceControls() {
  const { playerCustomization, updateCustomizationField } = useGameState()
  const [activeTab, setActiveTab] = useState('top') // 'top' | 'bottom' | 'shoes' | 'glasses'

  const {
    topColor = '#ffffff',
    bottomColor = '#ffffff',
    shoesColor = '#ffffff',
    glassesVisible = true,
    glassesColor = '#18181b'
  } = playerCustomization

  const tabs = [
    { id: 'top', label: 'Top / Shirt', activeColor: topColor },
    { id: 'bottom', label: 'Bottoms', activeColor: bottomColor },
    { id: 'shoes', label: 'Footwear', activeColor: shoesColor },
    { id: 'glasses', label: 'Glasses', activeColor: glassesColor }
  ]

  const currentPalette = COLOR_PALETTES[activeTab] || COLOR_PALETTES.top

  const handleColorChange = (hex) => {
    if (activeTab === 'top') updateCustomizationField('topColor', hex)
    else if (activeTab === 'bottom') updateCustomizationField('bottomColor', hex)
    else if (activeTab === 'shoes') updateCustomizationField('shoesColor', hex)
    else if (activeTab === 'glasses') updateCustomizationField('glassesColor', hex)
  }

  const getActiveHex = () => {
    if (activeTab === 'top') return topColor
    if (activeTab === 'bottom') return bottomColor
    if (activeTab === 'shoes') return shoesColor
    if (activeTab === 'glasses') return glassesColor
    return '#ffffff'
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <label className="text-[10px] uppercase tracking-[0.2em] font-serif font-bold text-amber-300 block">
          Appearance & Materials
        </label>
        <span className="text-[10px] text-slate-400 font-mono">
          Instance Shader
        </span>
      </div>

      {/* Part Selection Tabs */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-2 rounded-xl text-xs font-serif font-medium transition-all flex flex-col items-center gap-1 border ${
                isActive
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/60 shadow-lg shadow-amber-500/10 font-bold'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/5'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/40 shadow-sm"
                  style={{ backgroundColor: tab.activeColor }}
                />
                <span className="truncate">{tab.label}</span>
              </div>
            </button>
          )
        })}
      </div>

      {/* Glasses Toggle Accessory Banner (Only shown on Glasses tab) */}
      {activeTab === 'glasses' && (
        <div className="p-3 rounded-xl bg-white/5 border border-amber-500/30 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-serif font-bold text-slate-100 flex items-center gap-1.5">
              <Eye size={13} className="text-amber-400" />
              <span>Glasses Accessory</span>
            </h4>
            <p className="text-[11px] text-slate-300 font-light">
              Toggle frame visibility on player avatar
            </p>
          </div>
          <button
            onClick={() => updateCustomizationField('glassesVisible', !glassesVisible)}
            className={`px-3 py-1.5 rounded-lg text-xs font-serif font-bold transition-all shadow ${
              glassesVisible
                ? 'bg-amber-400 text-black shadow-amber-500/20'
                : 'bg-white/10 text-slate-400 hover:text-white'
            }`}
          >
            {glassesVisible ? 'Wearing' : 'Removed'}
          </button>
        </div>
      )}

      {/* Color Swatches Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-slate-300 font-serif font-semibold">
            {activeTab.toUpperCase()} Colorway
          </span>
          <span className="text-[10px] text-amber-300/80 font-mono">
            {getActiveHex()}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 max-h-[38vh] overflow-y-auto pr-1">
          {currentPalette.map((color) => {
            const isSelected = getActiveHex().toLowerCase() === color.hex.toLowerCase()
            return (
              <button
                key={color.hex}
                onClick={() => handleColorChange(color.hex)}
                className={`p-2 rounded-xl border transition-all flex items-center gap-2.5 text-left group ${
                  isSelected
                    ? 'bg-amber-950/40 border-amber-400/80 shadow-md shadow-amber-500/10'
                    : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-amber-500/30'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full border border-white/40 shadow shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: color.hex }}
                >
                  {isSelected && (
                    <Check
                      size={11}
                      strokeWidth={3}
                      className={color.hex === '#ffffff' || color.hex === '#fef3c7' ? 'text-black' : 'text-white'}
                    />
                  )}
                </span>
                <span className="text-xs text-slate-200 group-hover:text-amber-300 font-serif font-medium truncate">
                  {color.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Custom Hex Color Picker */}
      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
        <span className="text-xs text-slate-300 font-serif flex items-center gap-1.5">
          <Palette size={13} className="text-amber-400" />
          <span>Custom Hex Tint</span>
        </span>
        <input
          type="color"
          value={getActiveHex()}
          onChange={(e) => handleColorChange(e.target.value)}
          className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
          title="Pick custom material tint color"
        />
      </div>
    </div>
  )
}
