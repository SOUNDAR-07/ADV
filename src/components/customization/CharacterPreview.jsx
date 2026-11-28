import React from 'react'
import {
  RotateCcw,
  Eye,
  User,
  Compass,
  ArrowRight,
  Move,
  Play,
  Pause,
  Maximize2
} from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function CharacterPreview() {
  const {
    customizationCameraView,
    setCustomizationCameraView,
    customizationTurntable,
    toggleCustomizationTurntable
  } = useGameState()

  const viewPresets = [
    { id: 'fullBody', label: 'Full Body', icon: User },
    { id: 'faceCloseUp', label: 'Face Close', icon: Eye },
    { id: 'front', label: 'Front', icon: ArrowRight },
    { id: 'side', label: 'Profile', icon: Compass },
    { id: 'back', label: 'Back', icon: RotateCcw }
  ]

  return (
    <div className="absolute inset-x-0 bottom-4 pointer-events-none flex flex-col items-center gap-2 z-20">
      {/* 3D Interaction Prompt Badge */}
      <div className="glass-panel px-3 py-1 rounded-full text-[10px] text-amber-200/80 font-mono flex items-center gap-2 border border-amber-500/20 shadow-lg pointer-events-auto backdrop-blur-md">
        <Move size={11} className="text-amber-400 animate-pulse" />
        <span>360° Drag to Orbit &bull; Scroll to Zoom</span>
      </div>

      {/* Camera View Switcher & Turntable Toggle */}
      <div className="glass-panel p-1.5 rounded-xl border border-amber-500/30 shadow-2xl backdrop-blur-md pointer-events-auto flex items-center gap-1">
        {viewPresets.map((preset) => {
          const Icon = preset.icon
          const isActive = customizationCameraView === preset.id
          return (
            <button
              key={preset.id}
              onClick={() => setCustomizationCameraView(preset.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all flex items-center gap-1.5 ${
                isActive
                  ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-black font-bold shadow-md shadow-amber-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon size={12} className={isActive ? 'text-black' : 'text-amber-400/80'} />
              <span>{preset.label}</span>
            </button>
          )
        })}

        <div className="w-[1px] h-5 bg-white/10 mx-1" />

        {/* Auto Turntable Toggle */}
        <button
          onClick={toggleCustomizationTurntable}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all flex items-center gap-1.5 ${
            customizationTurntable
              ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50 shadow'
              : 'text-slate-300 hover:text-white hover:bg-white/10'
          }`}
          title="Toggle 360-degree automatic studio turntable rotation"
        >
          {customizationTurntable ? (
            <>
              <Pause size={12} className="text-amber-300 animate-pulse" />
              <span>Turntable: ON</span>
            </>
          ) : (
            <>
              <Play size={12} className="text-slate-400" />
              <span>Turntable</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
