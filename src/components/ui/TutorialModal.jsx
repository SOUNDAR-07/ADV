/**
 * Interactive Game Tutorial & Player Confirmation Modal (Phase 3A.6 Sections 5, 6 & 7)
 * 
 * Elegant Art Deco presentation modal synchronized with the stage screen:
 * - Section A: Welcome to Your Birthday Adventure
 * - Section B: Movement and Camera Controls
 * - Section C: Adventure Destinations (11 Chapters)
 * - Section D: Living World and Exploration
 * - Section E: Missions and Rewards
 * - Section F: First Mission (The Golden Key & Backstage Door)
 * - Confirmation: "YES — I UNDERSTAND, LET'S BEGIN!" and "EXPLAIN AGAIN"
 */

import React, { useEffect, useState } from 'react'
import {
  Compass,
  Gamepad2,
  MapPin,
  Trees,
  Award,
  Key,
  CheckCircle2,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  MousePointer,
  Keyboard,
  Eye,
  ArrowRight,
  Volume2
} from 'lucide-react'
import { useGameState, CHAPTERS } from '../../state/useGameState'
import { environmentalAudio } from '../../utils/environmentalAudio'

export default function TutorialModal() {
  const {
    isTutorialModalOpen,
    tutorialSection,
    setTutorialSection,
    openAdventureMapFromTutorial,
    confirmTutorial,
    explainAgain,
    playerCustomization
  } = useGameState()

  const [activeTab, setActiveTab] = useState('A')

  // Sync internal activeTab with zustand tutorialSection
  useEffect(() => {
    if (tutorialSection) {
      setActiveTab(tutorialSection)
    }
  }, [tutorialSection])

  // Clear focus when modal opens/closes to prevent key interception
  useEffect(() => {
    if (isTutorialModalOpen && typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur()
    }
  }, [isTutorialModalOpen])

  if (!isTutorialModalOpen) return null

  const playerName = playerCustomization?.playerName || 'Hero'

  const tabs = [
    { id: 'A', label: 'Welcome', icon: Sparkles },
    { id: 'B', label: 'Controls', icon: Gamepad2 },
    { id: 'C', label: 'Destinations', icon: Compass },
    { id: 'D', label: 'Living World', icon: Trees },
    { id: 'E', label: 'Missions', icon: Award },
    { id: 'F', label: 'First Mission', icon: Key }
  ]

  const handleTabChange = (tabId) => {
    try {
      environmentalAudio.playKeyPickup()
    } catch {}
    setActiveTab(tabId)
    setTutorialSection(tabId)
  }

  const handleNext = () => {
    const currentIndex = tabs.findIndex(t => t.id === activeTab)
    if (currentIndex < tabs.length - 1) {
      handleTabChange(tabs[currentIndex + 1].id)
    } else if (activeTab === 'F') {
      openAdventureMapFromTutorial()
    }
  }

  const handlePrev = () => {
    const currentIndex = tabs.findIndex(t => t.id === activeTab)
    if (currentIndex > 0) {
      handleTabChange(tabs[currentIndex - 1].id)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md select-none animate-fade-in">
      <div className="max-w-4xl w-full glass-panel p-5 sm:p-8 border-2 border-amber-500/50 rounded-3xl relative overflow-hidden shadow-[0_0_60px_rgba(245,158,11,0.3)] flex flex-col max-h-[92vh] bg-gradient-to-b from-[#18120c] via-[#120d09] to-[#0a0705]">
        
        {/* Decorative Art Deco Corner Embellishments */}
        <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-amber-400" />
        <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-amber-400" />
        <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-amber-400" />
        <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-amber-400" />

        {/* Modal Header */}
        <div className="text-center pb-3 mb-3 border-b border-amber-500/30 relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-[11px] font-mono uppercase tracking-widest mb-1.5">
            <Sparkles size={13} className="text-amber-400 animate-pulse" />
            <span>Interactive Guide &bull; Chapter 1 Stage Presentation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-extrabold gold-gradient-text tracking-wide">
            Adventure Briefing & Tutorial
          </h1>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center justify-between gap-1.5 overflow-x-auto pb-2 mb-3 border-b border-amber-500/20 custom-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-serif font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                    : 'bg-white/5 text-amber-200/70 hover:bg-white/10 hover:text-amber-200 border border-white/5'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Active Section Content Display */}
        <div className="flex-1 overflow-y-auto pr-1 my-2 custom-scrollbar">
          {/* Section A: Welcome */}
          {activeTab === 'A' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-center">
                <h2 className="text-xl font-serif font-bold text-amber-300 mb-2">
                  Welcome to Your Grand Adventure, {playerName}!
                </h2>
                <p className="text-sm text-slate-200 font-serif leading-relaxed max-w-2xl mx-auto">
                  Today marks the milestone threshold of a grand interactive journey created especially for you.
                  This is not an ordinary virtual world—it is a living tapestry filled with hand-crafted adventures, 
                  mysterious wonders, noble companions, hidden surprises, and breathtaking vistas.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-2">
                    <Sparkles size={18} />
                  </div>
                  <h3 className="text-sm font-bold text-amber-200 font-serif mb-1">Mysterious Discoveries</h3>
                  <p className="text-xs text-slate-300">Discover hidden landmarks, ancient relics, and secret passages across each realm.</p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-2">
                    <Compass size={18} />
                  </div>
                  <h3 className="text-sm font-bold text-amber-200 font-serif mb-1">11 Living Realms</h3>
                  <p className="text-xs text-slate-300">From neon alleyways and deep oceans to clouds and grand firework terraces.</p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-2">
                    <Award size={18} />
                  </div>
                  <h3 className="text-sm font-bold text-amber-200 font-serif mb-1">Cinematic Finale</h3>
                  <p className="text-xs text-slate-300">An extraordinary royal climax awaiting at the grand finale.</p>
                </div>
              </div>
            </div>
          )}

          {/* Section B: Controls */}
          {activeTab === 'B' && (
            <div className="space-y-4 animate-fade-in">
              <div className="text-center mb-3">
                <h2 className="text-xl font-serif font-bold text-amber-300">Movement & Camera Controls</h2>
                <p className="text-xs text-slate-300 font-serif">Intuitive keyboard, mouse, and mobile virtual touch controls.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-300 font-bold text-sm border-b border-white/10 pb-1.5">
                    <Keyboard size={16} />
                    <span>Avatar Locomotion</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Move Forward / Back / Strafe</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">W A S D / &uarr;&larr;&darr;&rarr;</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Athletic Sprint / Run</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">Shift</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Physical Jump (Walk & Sprint)</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">Space</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Interact / Collect Key / Doors</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">E</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-300 font-bold text-sm border-b border-white/10 pb-1.5">
                    <MousePointer size={16} />
                    <span>360° Third-Person Camera</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Orbit & Rotate Around Avatar</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">Left Mouse Drag</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Smooth Distance Zoom (3m - 10m)</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">Scroll Wheel</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Reset Behind Avatar</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">R Key</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-300">Mobile Touch Support</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold">Touch Joystick & Pinch</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section C: Destinations */}
          {activeTab === 'C' && (
            <div className="space-y-3 animate-fade-in">
              <div className="text-center mb-2">
                <h2 className="text-xl font-serif font-bold text-amber-300">The 11 Odyssey Destinations</h2>
                <p className="text-xs text-slate-300 font-serif">A rich progression of unique environments crafted across the Living World roadmap.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {CHAPTERS.filter(c => c.id > 0).map((ch) => (
                  <div
                    key={ch.id}
                    className={`p-2.5 rounded-xl border text-left ${
                      ch.id === 1
                        ? 'bg-amber-500/15 border-amber-400/70 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-mono font-bold ${
                        ch.id === 1 ? 'bg-amber-400 text-black' : 'bg-white/20 text-white'
                      }`}>
                        {ch.id}
                      </span>
                      <span className="text-xs font-serif font-bold text-amber-200 truncate">{ch.title.split(': ')[1] || ch.title}</span>
                    </div>
                    <p className="text-[10px] text-slate-300 italic truncate">{ch.subtitle}</p>
                    <p className="text-[9px] text-amber-400/80 font-mono mt-1">&bull; {ch.location}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section D: Living World */}
          {activeTab === 'D' && (
            <div className="space-y-4 animate-fade-in">
              <div className="text-center mb-2">
                <h2 className="text-xl font-serif font-bold text-amber-300">Living World & Exploration</h2>
                <p className="text-xs text-slate-300 font-serif">Every realm breathes with natural life, wildlife ecosystems, and interactive discoveries.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Trees size={16} />
                  </div>
                  <h3 className="text-sm font-bold text-amber-200 font-serif">Animated Wildlife & Nature</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Encounter deer grazing in sunlit clearings, wolves moving with quiet grace, peafowl with shimmering feathers,
                    butterflies dancing above meadows, eagles soaring overhead, and schools of glowing deep-sea fauna.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Sparkles size={16} />
                  </div>
                  <h3 className="text-sm font-bold text-amber-200 font-serif">Hidden Wonders & Relics</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Selected animals and scenic landmarks hold secret interactions. Approaching them can reveal ancient relics,
                    atmospheric melodies, and hidden blessings as you journey across the world.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Section E: Missions & Progression */}
          {activeTab === 'E' && (
            <div className="space-y-4 animate-fade-in">
              <div className="text-center mb-2">
                <h2 className="text-xl font-serif font-bold text-amber-300">Missions & Progression</h2>
                <p className="text-xs text-slate-300 font-serif">How to explore and unlock chapters in your grand adventure.</p>
              </div>

              <div className="space-y-2.5 max-w-2xl mx-auto">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-mono font-bold text-xs shrink-0">1</span>
                  <div>
                    <h4 className="text-xs font-bold text-amber-200">Follow the Active Story Objective</h4>
                    <p className="text-[11px] text-slate-300">The HUD banner always highlights your next meaningful discovery or physical interaction.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-mono font-bold text-xs shrink-0">2</span>
                  <div>
                    <h4 className="text-xs font-bold text-amber-200">Collect Key Relics & Equipment</h4>
                    <p className="text-[11px] text-slate-300">Collect ancient keys, compasses, lanterns, and special artifacts stored in your inventory.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-mono font-bold text-xs shrink-0">3</span>
                  <div>
                    <h4 className="text-xs font-bold text-amber-200">Unlock Gateways & New Horizons</h4>
                    <p className="text-[11px] text-slate-300">Completing challenges unlocks the portal or path forward to the next living world chapter.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section F: First Mission */}
          {activeTab === 'F' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-2xl bg-amber-500/15 border-2 border-amber-400/40 text-center">
                <div className="w-12 h-12 rounded-full bg-amber-400/20 text-amber-300 flex items-center justify-center mx-auto mb-2.5 shadow-[0_0_20px_rgba(245,158,11,0.4)]">
                  <Key size={24} />
                </div>
                <h2 className="text-lg sm:text-xl font-serif font-bold text-amber-300 mb-1.5">
                  Your First Chapter Objective: The Golden Key
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 font-serif italic max-w-xl mx-auto mb-3">
                  "Your first challenge is simple. Find the Golden Key resting upon the antique pedestal on stage,
                  unlock the backstage door, and walk through it. Your real adventure begins on the other side."
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-200 font-mono text-xs mb-4">
                  <Key size={12} />
                  <span>Objective: Collect Key &rarr; Unlock Backstage Door &rarr; Walk Through Passage</span>
                </div>

                <div className="pt-2">
                  <button
                    onClick={openAdventureMapFromTutorial}
                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-300 text-black font-serif font-extrabold text-sm tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.6)] cursor-pointer transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2 mx-auto"
                  >
                    <Compass size={16} />
                    <span>PROCEED TO ADVENTURE MAP & CONFIRM JOURNEY</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="pt-3 border-t border-amber-500/20 flex items-center justify-between">
          <button
            onClick={handlePrev}
            disabled={activeTab === 'A'}
            className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-amber-200 border border-white/10 text-xs font-serif font-semibold disabled:opacity-30 disabled:pointer-events-none cursor-pointer flex items-center gap-1"
          >
            <ChevronLeft size={14} />
            <span>Previous</span>
          </button>

          <span className="text-[11px] font-mono text-amber-400/80">
            Section {tabs.findIndex(t => t.id === activeTab) + 1} of {tabs.length}
          </span>

          {activeTab !== 'F' ? (
            <button
              onClick={handleNext}
              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-serif font-bold cursor-pointer flex items-center gap-1 shadow-[0_0_15px_rgba(245,158,11,0.4)]"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          ) : (
            <button
              onClick={openAdventureMapFromTutorial}
              className="px-5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black text-xs font-serif font-bold cursor-pointer flex items-center gap-1.5 shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all hover:scale-105 active:scale-95"
            >
              <Compass size={14} />
              <span>Adventure Map</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
