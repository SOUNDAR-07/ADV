/**
 * Cinematic Gameplay HUD for Phase 3A: The Retro Auditorium
 * 
 * Features:
 * - Dynamic Chapter Title & Scene Location Banner
 * - Story Objective Indicator ("Find the mysterious golden key" / "Unlock the backstage exit door")
 * - Interactive Inventory Slot displaying collected items (Golden Key)
 * - Skip Cinematic Button during the opening cutscene
 * - Story Discovery & Chapter Completion Cinematic Modals
 * - Audio & Viewport Quick Controls
 * - Developer Mode Toggle for isolated rig/telemetry access
 */

import React, { useState, useEffect } from 'react'
import {
  Volume2,
  VolumeX,
  Maximize2,
  Camera,
  Film,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Compass,
  Shirt,
  Key,
  Target,
  FastForward,
  CheckCircle2,
  Sparkles,
  Sliders,
  RotateCcw,
  Navigation,
  Lock
} from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function CinematicHUD() {
  const {
    currentChapterId,
    chapters,
    setChapter,
    nextChapter,
    prevChapter,
    isCinematicLetterbox,
    toggleCinematicLetterbox,
    cameraMode,
    setCameraMode,
    isAudioMuted,
    toggleAudio,
    showControlsModal,
    setShowControlsModal,
    isCustomizing,
    openCustomization,
    storyObjective,
    hasGoldenKey,
    isOpeningCinematicActive,
    skipOpeningCinematic,
    openAdventureMap,
    triggerCameraReset,
    keyDiscoveryNotification,
    dismissKeyDiscovery,
    chapterCompletionNotification,
    dismissChapterCompletion,
    isDevMode,
    toggleDevMode,
    introSequenceStep,
    openTutorialModal,
    isNavigationEnabled,
    toggleNavigation,
    getNavigationTarget,
    canAdvanceToChapter,
    movementMode,
    isBoatVoyageActive,
    hasCollectedWand,
    isWandEquipped,
    hasCompletedTransformation,
    isTransformationActive,
    hasCompletedLaraDialogue,
    isLaraConversationActive,
    transformationNotification,
    dismissTransformationNotification,
    wandCollectedNotification,
    dismissWandCollectedNotification,
    transformationState,
    collectMagicWand,
    startTransformation,
    startLaraConversation,
    hasCompletedHostReunion,
    isHostConversationActive,
    isCakeCut
  } = useGameState()

  const [navDistance, setNavDistance] = useState(0)
  const [voyageProgress, setVoyageProgress] = useState(0)
  const [playerDepth, setPlayerDepth] = useState(0)
  const [targetDepth, setTargetDepth] = useState(0)
  const [verticalGuidance, setVerticalGuidance] = useState('')
  const navTarget = getNavigationTarget ? getNavigationTarget() : null

  useEffect(() => {
    const interval = setInterval(() => {
      const p = characterState.player?.pos
      const target = getNavigationTarget ? getNavigationTarget() : null
      if (p && target?.pos) {
        setNavDistance(Math.max(0, Math.round(p.distanceTo(target.pos))))
        const curD = Math.max(0, -p.y)
        const tgtD = Math.max(0, -target.pos.y)
        setPlayerDepth(curD)
        setTargetDepth(tgtD)

        if (target.pos.y < p.y - 1.0) {
          setVerticalGuidance('Swim Deeper — Hold Q')
        } else if (target.pos.y > p.y + 1.0) {
          setVerticalGuidance('Swim Up — Hold E or Space')
        } else {
          setVerticalGuidance('Swim Forward — Hold W')
        }
      }
      if (characterState.boat) {
        setVoyageProgress(characterState.boat.isArrived ? 100 : (characterState.boat.progress || 0))
      }
    }, 100)
    return () => clearInterval(interval)
  }, [getNavigationTarget])

  useEffect(() => {
    if (wandCollectedNotification) {
      const timer = setTimeout(() => {
        dismissWandCollectedNotification?.()
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [wandCollectedNotification, dismissWandCollectedNotification])

  if (isCustomizing) return null

  const currentChapter = chapters[currentChapterId] || chapters[0]
  const pPos = characterState.player?.pos
  const isNearWand = currentChapterId === 5 && !hasCollectedWand && Boolean(pPos && Math.hypot(pPos.x - 0, pPos.z - 37.5) <= 2.7)

  const cycleCameraMode = () => {
    if (cameraMode === 'orbit') setCameraMode('cinematicRail')
    else if (cameraMode === 'cinematicRail') setCameraMode('thirdPerson')
    else setCameraMode('orbit')
  }

  const cameraModeLabels = {
    orbit: 'Orbit Cam',
    cinematicRail: 'Cinematic Rail',
    thirdPerson: 'Avatar Follow'
  }

  return (
    <>
      {/* ================================================================= */}
      {/* 1. TOP HEADER & CHAPTER BADGE                                     */}
      {/* ================================================================= */}
      <header className="fixed top-4 left-0 right-0 px-6 flex justify-between items-start pointer-events-none z-30">
        <div className="glass-panel px-5 py-3 pointer-events-auto flex items-center gap-4">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold font-serif">
              {currentChapter.location} &bull; Scene {Math.min(6, Math.max(1, currentChapterId))}/6
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[8px] font-mono font-bold tracking-tight">
                BUILD: PHASE-3F.3.2 — OCEAN DIVING RECOVERY
              </span>
              <span className="px-1 py-0.5 rounded bg-sky-500/10 border border-sky-400/30 text-sky-300 text-[7.5px] font-mono">
                Port 3005
              </span>
            </div>
            <h1 className="text-base sm:text-lg font-bold font-serif gold-gradient-text tracking-wide">
              {currentChapter.title}
            </h1>
            <p className="text-xs text-slate-300 italic hidden sm:block">
              {currentChapter.subtitle}
            </p>
          </div>
        </div>

        {/* Center: Minimal, Premium Current Objective HUD (Phase 3A.7 Section 5 & Phase 3D.1) */}
        {!isOpeningCinematicActive && navTarget && (
          <div className="flex glass-panel px-4 py-2 pointer-events-auto items-center gap-3 border border-amber-500/50 shadow-[0_0_25px_rgba(245,158,11,0.25)] animate-fade-in bg-black/85">
            <div className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/50 shadow-inner">
              <Compass size={15} className="text-amber-400 animate-spin" style={{ animationDuration: '12s' }} />
            </div>
            <div className="text-left pr-1">
              <div className="flex items-center gap-2">
                <span className="text-[9px] uppercase tracking-wider text-amber-400 font-mono font-bold">
                  {currentChapterId === 4 && (movementMode === 'BOAT_DECK' || isBoatVoyageActive)
                    ? 'Chapter IV \u2022 Ocean Voyage'
                    : currentChapterId === 4 && (movementMode === 'SWIMMING' || movementMode === 'UNDERWATER_WALK')
                    ? 'Chapter IV \u2022 Underwater Exploration'
                    : `${currentChapter.title.split(':')[0]} \u2022 Mission`}
                </span>
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono text-[9px] font-bold">
                  {navDistance}m
                </span>
                {currentChapterId === 4 && (movementMode === 'BOAT_DECK' || isBoatVoyageActive) && (
                  <span className="px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 font-mono text-[9px] font-bold">
                    {voyageProgress}%
                  </span>
                )}
                {currentChapterId === 4 && (movementMode === 'SWIMMING' || movementMode === 'UNDERWATER_WALK') && (
                  <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[9px] font-bold">
                    Depth: {playerDepth.toFixed(1)}m / {targetDepth.toFixed(1)}m
                  </span>
                )}
              </div>
              <span className="text-xs font-serif font-extrabold text-slate-100 block">
                {navTarget.name}
              </span>
              <span className="text-[10px] text-amber-200/80 font-serif italic block">
                {currentChapterId === 4 && (movementMode === 'SWIMMING' || movementMode === 'UNDERWATER_WALK') && verticalGuidance
                  ? `${navTarget.nearbyInstruction || navTarget.instruction} \u2022 [${verticalGuidance}]`
                  : (navTarget.nearbyInstruction || navTarget.instruction)}
              </span>

              {/* Voyage Progress Bar (Boat Deck Mode) */}
              {currentChapterId === 4 && (movementMode === 'BOAT_DECK' || isBoatVoyageActive) && (
                <div className="w-full bg-slate-800/80 h-1 rounded-full mt-1 overflow-hidden border border-sky-400/30">
                  <div
                    className="bg-gradient-to-r from-sky-400 to-amber-300 h-full transition-all duration-200"
                    style={{ width: `${Math.max(0, Math.min(100, voyageProgress))}%` }}
                  />
                </div>
              )}
            </div>

            {/* Quick Navigation Guide ON/OFF Switch */}
            <button
              onClick={toggleNavigation}
              title={isNavigationEnabled ? 'Disable Navigation Guide' : 'Enable Navigation Guide'}
              className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-all ${isNavigationEnabled
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : 'bg-white/5 border-white/10 text-slate-400'
                }`}
            >
              <Navigation size={11} className={isNavigationEnabled ? 'text-amber-400' : 'text-slate-500'} />
              <span>{isNavigationEnabled ? 'GUIDE ON' : 'GUIDE OFF'}</span>
            </button>
          </div>
        )}

        {/* Top Right Quick Controls */}
        <div className="glass-panel px-3 py-2 flex items-center gap-2 pointer-events-auto">
          {/* Navigation Guide Toggle Button */}
          <button
            onClick={toggleNavigation}
            title={isNavigationEnabled ? 'Navigation Guide Active (Click to Hide)' : 'Navigation Guide Disabled (Click to Show)'}
            className={`p-2 rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${isNavigationEnabled ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40 shadow-sm' : 'hover:bg-white/10 text-slate-400'
              }`}
          >
            <Navigation size={17} className={isNavigationEnabled ? 'text-amber-400' : 'text-slate-400'} />
            <span className="text-[11px] font-serif font-bold hidden sm:inline">{isNavigationEnabled ? 'Guide' : 'Guide Off'}</span>
          </button>

          {/* Skip Intro Button (Active during walk-in entrance or welcome dialogue) */}
          {(isOpeningCinematicActive || introSequenceStep === 'WALK_TO_STAGE' || introSequenceStep === 'WELCOME_CONVERSATION') && (
            <button
              onClick={skipOpeningCinematic}
              className="px-3 py-1.5 rounded-lg bg-amber-500/30 hover:bg-amber-500/50 border border-amber-400/60 text-amber-200 font-serif font-bold text-xs flex items-center gap-1.5 transition-all shadow-md animate-pulse cursor-pointer"
              title="Skip Introduction to Tutorial"
            >
              <FastForward size={14} />
              <span>Skip Intro</span>
            </button>
          )}

          <button
            onClick={openTutorialModal}
            title="Open Interactive Tutorial & Stage Presentation"
            className="p-2 rounded-lg hover:bg-white/10 text-amber-300 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Sparkles size={18} />
            <span className="text-[11px] font-serif font-bold hidden sm:inline">Tutorial</span>
          </button>

          <button
            onClick={openAdventureMap}
            title="Open 11-Chapter Adventure Map"
            className="p-2 rounded-lg hover:bg-white/10 text-amber-300 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Compass size={18} />
            <span className="text-[11px] font-serif font-bold hidden sm:inline">Map</span>
          </button>

          <button
            onClick={triggerCameraReset}
            title="Reset Camera Behind Player (R)"
            className="p-2 rounded-lg hover:bg-white/10 text-amber-300 transition-colors flex items-center gap-1"
          >
            <RotateCcw size={18} />
            <span className="text-[11px] font-serif font-bold hidden sm:inline">Reset</span>
          </button>

          <button
            onClick={toggleAudio}
            title={isAudioMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-2 rounded-lg hover:bg-white/10 text-amber-200 transition-colors"
          >
            {isAudioMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <button
            onClick={toggleCinematicLetterbox}
            title="Toggle Cinematic Widescreen Letterbox"
            className={`p-2 rounded-lg transition-colors ${isCinematicLetterbox ? 'bg-amber-500/30 text-amber-200' : 'hover:bg-white/10 text-slate-300'
              }`}
          >
            <Film size={18} />
          </button>

          <button
            onClick={openCustomization}
            title="Character Customization & Wardrobe"
            className="p-2 rounded-lg hover:bg-white/10 text-amber-200 transition-colors flex items-center gap-1"
          >
            <Shirt size={18} />
          </button>

          <button
            onClick={toggleDevMode}
            title={isDevMode ? 'Hide Developer Inspector' : 'Show Developer Inspector'}
            className={`p-2 rounded-lg transition-colors ${isDevMode ? 'bg-emerald-500/30 text-emerald-200' : 'hover:bg-white/10 text-slate-400'
              }`}
          >
            <Sliders size={18} />
          </button>

          <button
            onClick={() => setShowControlsModal(!showControlsModal)}
            title="Control Instructions"
            className="p-2 rounded-lg hover:bg-white/10 text-amber-200 transition-colors"
          >
            <HelpCircle size={18} />
          </button>
        </div>
      </header>

      {/* ================================================================= */}
      {/* 2. INVENTORY QUICK TRAY (Left Side)                              */}
      {/* ================================================================= */}
      {!isOpeningCinematicActive && (
        <aside className="fixed left-6 top-32 pointer-events-none z-30 select-none">
          <div className="glass-panel p-2.5 pointer-events-auto border-amber-500/30 shadow-lg flex flex-col items-center gap-1.5">
            <span className="text-[8px] font-mono uppercase tracking-widest text-amber-300/80 font-bold">
              Inventory
            </span>
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all ${hasGoldenKey
                ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)] text-amber-300'
                : 'bg-black/30 border-white/10 text-slate-600'
                }`}
              title={hasGoldenKey ? 'Mysterious Golden Key (Equipped)' : 'Empty Slot'}
            >
              {hasGoldenKey ? (
                <Key size={20} className="animate-pulse" />
              ) : (
                <div className="w-2.5 h-2.5 rounded-full border border-dashed border-slate-600" />
              )}
            </div>
          </div>
        </aside>
      )}

      {/* ================================================================= */}
      {/* 3. STORY DISCOVERY & COMPLETION NOTIFICATION MODALS               */}
      {/* ================================================================= */}
      {/* Key Discovery Notification Modal */}
      {keyDiscoveryNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm select-none animate-fade-in">
          <div className="glass-panel p-6 sm:p-8 max-w-md w-full border border-amber-400/80 shadow-[0_0_30px_rgba(245,158,11,0.4)] text-center relative">
            <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 mx-auto mb-4 flex items-center justify-center shadow-inner">
              <Key size={28} className="animate-bounce" />
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-bold gold-gradient-text tracking-wide mb-2">
              {keyDiscoveryNotification.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-light mb-6 italic">
              {keyDiscoveryNotification.message}
            </p>
            <button
              onClick={dismissKeyDiscovery}
              className="btn-cinematic w-full justify-center py-2.5 text-xs font-serif font-bold tracking-wider"
            >
              <span>Continue Journey (Press E or Click)</span>
            </button>
          </div>
        </div>
      )}

      {/* Chapter 1 Completion Notification Modal */}
      {chapterCompletionNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/75 backdrop-blur-md select-none animate-fade-in">
          <div className="glass-panel p-8 max-w-lg w-full border border-emerald-400/80 shadow-[0_0_40px_rgba(16,185,129,0.4)] text-center relative overflow-hidden">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 mx-auto mb-4 flex items-center justify-center shadow-lg">
              <Sparkles size={32} className="animate-spin" style={{ animationDuration: '6s' }} />
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-extrabold text-emerald-300 tracking-wide mb-2">
              {chapterCompletionNotification.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-light mb-6">
              {chapterCompletionNotification.message}
            </p>
            <button
              onClick={dismissChapterCompletion}
              className="btn-cinematic w-full justify-center py-3 text-sm font-serif font-bold tracking-wider bg-emerald-500/30 border-emerald-400 text-emerald-200 hover:bg-emerald-500/50"
            >
              <CheckCircle2 size={16} />
              <span>Proceed to Chapter 2: City Escape</span>
            </button>
          </div>
        </div>
      )}

      {/* Queen Lara Transformation Notification Modal (Phase 3E) */}
      {transformationNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/75 backdrop-blur-md select-none animate-fade-in">
          <div className="glass-panel p-8 max-w-lg w-full border border-emerald-400/80 shadow-[0_0_50px_rgba(16,185,129,0.5)] text-center relative overflow-hidden">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 mx-auto mb-4 flex items-center justify-center shadow-lg">
              <Sparkles size={32} className="animate-spin" style={{ animationDuration: '6s' }} />
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-extrabold text-emerald-300 tracking-wide mb-2">
              QUEEN LARA — NEW COMPANION UNLOCKED
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-light mb-6">
              The ancient curse has been lifted! Queen Lara of Harur Kingdom has awakened and will accompany you throughout the remainder of your royal adventure.
            </p>
            <button
              onClick={() => {
                dismissTransformationNotification()
                startLaraConversation()
              }}
              className="btn-cinematic w-full justify-center py-3 text-sm font-serif font-bold tracking-wider bg-emerald-500/30 border-emerald-400 text-emerald-200 hover:bg-emerald-500/50"
            >
              <CheckCircle2 size={16} />
              <span>Speak with Queen Lara</span>
            </button>
          </div>
        </div>
      )}

      {/* Chapter 5 Transformation & Conversation Floating Action Pill */}
      {currentChapterId === 5 && (
        <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-40 pointer-events-auto">
          {!hasCollectedWand && isNearWand && (
            <button
              onClick={() => {
                if (window.__handleWandCollection) {
                  window.__handleWandCollection()
                } else {
                  collectMagicWand()
                }
              }}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 border-2 border-yellow-200 text-slate-900 font-serif font-extrabold text-sm tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.6)] hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer animate-pulse"
            >
              <Sparkles size={18} />
              <span>COLLECT MAGIC WAND [K]</span>
            </button>
          )}

          {hasCollectedWand && !hasCompletedTransformation && !isTransformationActive && (
            transformationState === 'SQUIRREL_POSITIONING' ? (
              <div className="px-5 py-2.5 rounded-xl bg-black/85 border border-amber-500/50 text-amber-200 font-serif font-semibold text-xs tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.35)] flex items-center gap-2">
                <Sparkles size={16} className="text-amber-400 animate-spin" />
                <span>Preparing Transformation...</span>
              </div>
            ) : transformationState === 'TRANSFORMATION_READY' ? (
              <button
                onClick={startTransformation}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 border-2 border-yellow-200 text-slate-900 font-serif font-extrabold text-sm tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.6)] hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer animate-pulse"
              >
                <Sparkles size={18} />
                <span>USE MAGIC WAND [E]</span>
              </button>
            ) : null
          )}

          {hasCompletedTransformation && !hasCompletedLaraDialogue && !isLaraConversationActive && (
            <button
              onClick={startLaraConversation}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 border-2 border-emerald-300 text-white font-serif font-extrabold text-sm tracking-wider shadow-[0_0_25px_rgba(16,185,129,0.6)] hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Sparkles size={18} />
              <span>TALK TO QUEEN LARA [E]</span>
            </button>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. BOTTOM FLOATING NAVIGATION & PERSPECTIVE SELECTOR              */}
      {/* ================================================================= */}
      <footer className="fixed bottom-4 left-0 right-0 px-6 flex flex-wrap justify-between items-end pointer-events-none z-30 gap-4">
        {/* Chapter Quick Switcher */}
        <div className="glass-panel px-4 py-2.5 flex items-center gap-3 pointer-events-auto">
          <button
            onClick={prevChapter}
            disabled={!isDevMode}
            title={isDevMode ? "Previous Chapter (Dev Mode)" : "Backward chapter travel is disabled in story mode"}
            className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-amber-200"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="text-center min-w-[130px]">
            <span className="text-[11px] uppercase tracking-wider text-amber-400 font-serif font-semibold block">
              Chapter {currentChapterId}
            </span>
            <span className="text-xs text-slate-200 truncate max-w-[140px] block font-medium">
              {currentChapter.title.split(':')[1] || currentChapter.title}
            </span>
          </div>

          <button
            onClick={nextChapter}
            disabled={currentChapterId === chapters.length - 1 || !canAdvanceToChapter(currentChapterId + 1)}
            title={canAdvanceToChapter(currentChapterId + 1) ? 'Advance to Next Chapter' : 'Complete all chapter objectives to unlock next chapter'}
            className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-amber-200 transition-opacity"
          >
            {canAdvanceToChapter(currentChapterId + 1) ? (
              <ChevronRight size={18} />
            ) : (
              <Lock size={15} className="text-amber-400/60" />
            )}
          </button>
        </div>

        {/* Underwater Controls HUD Strip (Phase 3D.4) */}
        {currentChapterId === 4 && (movementMode === 'SWIMMING' || movementMode === 'UNDERWATER_WALK') && (
          <div className="hidden lg:flex glass-panel px-4 py-2 border border-sky-400/50 shadow-[0_0_20px_rgba(56,189,248,0.25)] items-center gap-3 text-xs font-mono pointer-events-auto bg-black/85">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span className="text-sky-300 font-bold">{movementMode === 'UNDERWATER_WALK' ? 'SEABED CONTROLS:' : 'SWIM CONTROLS:'}</span>
            <span className="text-slate-300"><span className="text-amber-300 font-bold">WASD</span> — {movementMode === 'UNDERWATER_WALK' ? 'Walk' : 'Swim'}</span>
            <span className="text-slate-500">|</span>
            {movementMode === 'UNDERWATER_WALK' ? (
              <>
                <span className="text-slate-300"><span className="text-amber-300 font-bold">Shift</span> — Run</span>
                <span className="text-slate-500">|</span>
                <span className="text-slate-300"><span className="text-cyan-300 font-bold">Space / E</span> — Swim Up</span>
              </>
            ) : (
              <>
                <span className="text-slate-300"><span className="text-emerald-300 font-bold">Q</span> — Dive Deeper</span>
                <span className="text-slate-500">|</span>
                <span className="text-slate-300"><span className="text-cyan-300 font-bold">E / Space</span> — Swim Up</span>
                <span className="text-slate-500">|</span>
                <span className="text-slate-300"><span className="text-amber-300 font-bold">Shift</span> — Fast Swim</span>
              </>
            )}
          </div>
        )}

        {/* Camera Rig & Perspective Selector */}
        <div className="glass-panel px-4 py-2.5 flex items-center gap-2 pointer-events-auto">
          <Camera size={16} className="text-amber-400" />
          <button
            onClick={cycleCameraMode}
            className="btn-cinematic text-xs py-1.5 px-3"
            title="Click to toggle camera perspective"
          >
            <Compass size={14} />
            <span>{cameraModeLabels[cameraMode]}</span>
          </button>
        </div>
      </footer>
    </>
  )
}
