import React, { useState } from 'react'
import {
  Sparkles,
  Shirt,
  Palette,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw
} from 'lucide-react'
import { useGameState } from '../../state/useGameState'
import WardrobePanel from './WardrobePanel'
import AppearanceControls from './AppearanceControls'
import CharacterPreview from './CharacterPreview'
import CharacterConfirm from './CharacterConfirm'

export default function CharacterSelection() {
  const { isCustomizing } = useGameState()
  const [mobileTab, setMobileTab] = useState('wardrobe') // 'wardrobe' | 'appearance' | 'preview'

  if (!isCustomizing) return null

  return (
    <div className="fixed inset-0 z-40 select-none overflow-hidden pointer-events-none">
      {/* Cinematic Vignette & Ambient Backdrop Lighting */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60 pointer-events-none" />

      {/* Top Header Bar */}
      <header className="absolute top-4 inset-x-0 px-6 flex items-center justify-between pointer-events-none z-30">
        <div className="glass-panel px-5 py-2.5 pointer-events-auto flex items-center gap-3 border border-amber-500/30 shadow-2xl backdrop-blur-md">
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <div>
            <div className="text-[9px] uppercase tracking-[0.25em] font-serif font-bold text-amber-300">
              Cinematic Atelier
            </div>
            <h1 className="text-sm sm:text-base font-serif font-extrabold gold-gradient-text tracking-wider">
              Character & Costume Customization
            </h1>
          </div>
        </div>

        {/* Mobile View Switcher */}
        <div className="sm:hidden glass-panel p-1 rounded-xl pointer-events-auto flex items-center gap-1 border border-amber-500/30 backdrop-blur-md">
          <button
            onClick={() => setMobileTab('wardrobe')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-serif ${
              mobileTab === 'wardrobe' ? 'bg-amber-400 text-black font-bold' : 'text-slate-300'
            }`}
          >
            Wardrobe
          </button>
          <button
            onClick={() => setMobileTab('appearance')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-serif ${
              mobileTab === 'appearance' ? 'bg-amber-400 text-black font-bold' : 'text-slate-300'
            }`}
          >
            Colors
          </button>
          <button
            onClick={() => setMobileTab('preview')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-serif ${
              mobileTab === 'preview' ? 'bg-amber-400 text-black font-bold' : 'text-slate-300'
            }`}
          >
            Preview
          </button>
        </div>
      </header>

      {/* Desktop Triple-Column Studio Layout */}
      <div className="hidden sm:grid grid-cols-12 h-full w-full pt-20 pb-6 px-8 gap-6 pointer-events-none">
        {/* Left Column: Wardrobe Collection & Presets */}
        <div className="col-span-4 xl:col-span-3.5 h-full flex flex-col pointer-events-auto">
          <div className="glass-panel p-5 border border-amber-500/30 shadow-2xl backdrop-blur-md rounded-2xl flex-1 flex flex-col overflow-hidden">
            <WardrobePanel />
          </div>
        </div>

        {/* Center: 3D Viewport with Floating Controls */}
        <div className="col-span-4 xl:col-span-5 h-full relative flex flex-col justify-end pointer-events-none">
          <CharacterPreview />
        </div>

        {/* Right Column: Appearance & Confirm Action Panel */}
        <div className="col-span-4 xl:col-span-3.5 h-full flex flex-col gap-4 pointer-events-auto">
          <div className="glass-panel p-5 border border-amber-500/30 shadow-2xl backdrop-blur-md rounded-2xl flex-1 flex flex-col overflow-hidden">
            <AppearanceControls />
          </div>

          <div className="pointer-events-auto">
            <CharacterConfirm />
          </div>
        </div>
      </div>

      {/* Mobile Responsive Layout */}
      <div className="sm:hidden flex flex-col justify-between h-full w-full pt-16 pb-4 px-4 pointer-events-none">
        {/* Mobile Viewport Area */}
        <div className="flex-1 relative pointer-events-none">
          {mobileTab === 'preview' && <CharacterPreview />}
        </div>

        {/* Mobile Content Drawer */}
        <div className="pointer-events-auto space-y-3">
          {mobileTab === 'wardrobe' && (
            <div className="glass-panel p-4 rounded-2xl border border-amber-500/30 max-h-[48vh] overflow-y-auto">
              <WardrobePanel />
            </div>
          )}

          {mobileTab === 'appearance' && (
            <div className="glass-panel p-4 rounded-2xl border border-amber-500/30 max-h-[48vh] overflow-y-auto">
              <AppearanceControls />
            </div>
          )}

          <CharacterConfirm />
        </div>
      </div>
    </div>
  )
}
