/**
 * Contextual Interaction Prompt (HUD)
 * 
 * Displays minimal, cinematic prompts when near:
 * 1. The Mysterious Golden Key (Pickup with E / Tap) - Chapter 1 only
 * 2. The Backstage Exit Door (Unlock with E / Tap) - Chapter 1 only
 * 3. The Creator companion (Dialogue & Story) - Chapter 1
 * 4. The Narrative Grey Wolf (Earn Trust with E / Tap) - Chapter 3
 */

import React from 'react'
import { Sparkles, MessageSquare, Key, Lock, Unlock, Heart, Crown } from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'

export default function InteractionPrompt() {
  const {
    interactionPromptVisible,
    interactionState,
    interactionMenuOpen,
    setInteractionMenuOpen,
    keyInteractionPrompt,
    hasGoldenKey,
    isTutorialCompleted,
    pickupGoldenKey,
    doorInteractionPrompt,
    unlockBackstageDoor,
    isOpeningCinematicActive,
    initiateHostInteraction,
    playerPreferences,
    currentChapterId,
    wolfTrustEarned,
    wolfTrustNotification,
    earnWolfTrust,
    completedCheckpoints,
    squirrelGuidanceNotification,
    squirrelGuidanceCompleted,
    hasCompletedTransformation,
    hasCompletedLaraDialogue,
    isLaraConversationActive,
    startLaraConversation,
    hasCollectedWand,
    collectMagicWand,
    wandCollectedNotification
  } = useGameState()

  if (isOpeningCinematicActive) return null

  // 0A. Chapter 3: Wolf Trust Earned Banner
  if (currentChapterId === 3 && wolfTrustNotification) {
    return (
      <div className="fixed top-24 inset-x-0 flex justify-center pointer-events-none z-40 select-none animate-bounce">
        <div className="glass-panel px-6 py-2.5 rounded-full border-2 border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.7)] backdrop-blur-md flex items-center gap-2.5 bg-black/90">
          <Sparkles size={16} className="text-amber-400 animate-spin" />
          <span className="text-sm font-serif font-extrabold text-amber-200 tracking-widest uppercase">
            Wolf Trust Earned!
          </span>
        </div>
      </div>
    )
  }

  // 0B. Chapter 3: Squirrel Companion Unlocked Banner (Phase 3C.3.2)
  if (currentChapterId === 3 && squirrelGuidanceNotification) {
    return (
      <div className="fixed top-24 inset-x-0 flex justify-center pointer-events-none z-40 select-none animate-bounce">
        <div className="glass-panel px-6 py-2.5 rounded-full border-2 border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.7)] backdrop-blur-md flex items-center gap-3 bg-black/90">
          <Sparkles size={16} className="text-amber-400 animate-spin" />
          <div className="flex flex-col text-left">
            <span className="text-xs font-serif font-extrabold text-amber-200 tracking-widest uppercase">
              NEW COMPANION UNLOCKED!
            </span>
            <span className="text-[10px] text-amber-300/80 font-sans">
              The squirrel is now following you as your permanent companion
            </span>
          </div>
        </div>
      </div>
    )
  }

  // 1. Story Objective Prompt: Golden Key (Enabled only in Chapter 1 after tutorial confirmed)
  if (currentChapterId === 1 && keyInteractionPrompt && !hasGoldenKey && isTutorialCompleted) {
    return (
      <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
        <button
          onClick={pickupGoldenKey}
          className="pointer-events-auto glass-panel px-5 py-2.5 rounded-full border border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.4)] backdrop-blur-md flex items-center gap-2.5 group hover:scale-105 active:scale-95 transition-all cursor-pointer bg-black/60"
          title="Pick up Golden Key (or press E on keyboard)"
        >
          <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/60 group-hover:bg-amber-400 group-hover:text-black transition-colors">
            <Key size={13} className="animate-pulse" />
          </div>

          <span className="text-xs font-serif font-bold gold-gradient-text tracking-wide">
            Inspect & Collect Golden Key
          </span>

          <span className="px-2 py-0.5 rounded bg-amber-500/40 text-amber-200 border border-amber-400/60 text-[10px] font-mono font-bold">
            E
          </span>
        </button>
      </div>
    )
  }

  // 2. Story Objective Prompt: Backstage Door (STRICTLY Chapter 1 only!)
  if (currentChapterId === 1 && doorInteractionPrompt) {
    if (doorInteractionPrompt === 'unlock_ready') {
      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <button
            onClick={unlockBackstageDoor}
            className="pointer-events-auto glass-panel px-5 py-2.5 rounded-full border border-emerald-400/80 shadow-[0_0_25px_rgba(16,185,129,0.4)] backdrop-blur-md flex items-center gap-3 group hover:scale-105 active:scale-95 transition-all cursor-pointer bg-black/75"
            title="Unlock & Open Door (or press E on keyboard)"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-400/60 group-hover:bg-emerald-400 group-hover:text-black transition-colors">
              <Unlock size={14} />
            </div>

            <span className="text-xs sm:text-sm font-serif font-bold text-emerald-300 tracking-wide">
              Press [E] to Unlock and Open Door
            </span>

            <span className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-serif font-bold uppercase shadow transition-colors flex items-center gap-1">
              Open Door
            </span>
          </button>
        </div>
      )
    }

    if (doorInteractionPrompt === 'inspect_locked') {
      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <div className="glass-panel px-5 py-2.5 rounded-full border border-rose-500/60 shadow-[0_0_20px_rgba(244,63,94,0.3)] backdrop-blur-md flex items-center gap-2.5 bg-black/80">
            <div className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center border border-rose-400/50">
              <Lock size={12} className="text-rose-400" />
            </div>
            <span className="text-xs sm:text-sm font-serif font-bold text-rose-200 tracking-wide">
              Door Locked — Find the Golden Key.
            </span>
          </div>
        </div>
      )
    }

    if (doorInteractionPrompt === 'open_ready') {
      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <div className="glass-panel px-5 py-2.5 rounded-full border border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.3)] backdrop-blur-md flex items-center gap-2.5 bg-black/80">
            <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-400/50">
              <Sparkles size={12} className="text-emerald-400 animate-pulse" />
            </div>
            <span className="text-xs sm:text-sm font-serif font-bold text-emerald-200 tracking-wide">
              Walk through the door to begin your adventure.
            </span>
          </div>
        </div>
      )
    }
  }

  // 3. Chapter 3: Narrative Wolf Trust Interaction Prompt
  if (currentChapterId === 3 && !wolfTrustEarned && characterState.player?.pos) {
    const pPos = characterState.player.pos

    // If near the squirrel before wolf trust is earned, show warning prompt
    const sqPos = { x: 2.0, z: 52.5 }
    const distToSq = Math.hypot(pPos.x - sqPos.x, pPos.z - sqPos.z)
    if (distToSq <= 4.2) {
      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <div className="glass-panel px-5 py-2.5 rounded-full border border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.4)] backdrop-blur-md flex items-center gap-2.5 bg-black/90">
            <span className="text-xs sm:text-sm font-serif font-bold text-rose-200 tracking-wide">
              Complete the mysterious wolf encounter first.
            </span>
          </div>
        </div>
      )
    }

    // Wolf interaction prompt
    const wolfPos = { x: -7.0, z: 43.0 }
    const distToWolf = Math.hypot(pPos.x - wolfPos.x, pPos.z - wolfPos.z)
    const canInteractWithWolf = Boolean(completedCheckpoints['forest_arrival'])

    if (distToWolf <= 4.2) {
      if (!canInteractWithWolf) {
        return (
          <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
            <div className="glass-panel px-5 py-2.5 rounded-full border border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.4)] backdrop-blur-md flex items-center gap-2.5 bg-black/90">
              <span className="text-xs sm:text-sm font-serif font-bold text-rose-200 tracking-wide">
                Meet the Virtual Host at the arrival clearing first.
              </span>
            </div>
          </div>
        )
      }

      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <button
            onClick={() => {
              if (earnWolfTrust) earnWolfTrust()
            }}
            className="pointer-events-auto glass-panel px-6 py-3 rounded-full border border-amber-400/90 shadow-[0_0_25px_rgba(245,158,11,0.5)] backdrop-blur-md flex items-center gap-3 group hover:scale-105 active:scale-95 transition-all cursor-pointer bg-black/85"
            title="Earn the Wolf's Trust (or press E on keyboard / click wolf)"
          >
            <div className="w-7 h-7 rounded-full bg-amber-500/25 text-amber-300 flex items-center justify-center border border-amber-400/70 group-hover:bg-amber-400 group-hover:text-black transition-colors">
              <Heart size={14} className="animate-pulse" />
            </div>

            <div className="flex flex-col text-left">
              <span className="text-[10px] font-mono uppercase font-bold text-amber-400 tracking-wider">
                Mysterious Wolf
              </span>
              <span className="text-xs sm:text-sm font-serif font-bold text-amber-100 tracking-wide">
                Earn the Wolf's Trust
              </span>
            </div>

            <span className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-serif font-bold uppercase shadow transition-colors flex items-center gap-1">
              Gentle Gesture
            </span>

            <span className="px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-400/40 text-[10px] font-mono font-bold hidden sm:inline">
              E
            </span>
          </button>
        </div>
      )
    }
  }

  // 3B. Chapter 3: Bridge Proximity Warning if Squirrel Guidance Incomplete
  if (currentChapterId === 3 && !squirrelGuidanceCompleted && characterState.player?.pos) {
    const pPos = characterState.player.pos
    if (pPos.z >= 72.0 && pPos.z <= 75.0 && Math.abs(pPos.x - 1.0) <= 3.0) {
      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <div className="glass-panel px-5 py-2.5 rounded-full border border-amber-500/70 shadow-[0_0_20px_rgba(245,158,11,0.3)] backdrop-blur-md flex items-center gap-2.5 bg-black/90">
            <span className="text-xs sm:text-sm font-serif font-bold text-amber-200 tracking-wide">
              Follow the friendly squirrel guide first.
            </span>
          </div>
        </div>
      )
    }
  }

  // 4. Host Interaction Prompt within 5m in Chapter 1 (Suppressed if near Door or Key)
  const isHostNear = currentChapterId === 1 && characterState.player?.pos && characterState.creator?.pos && characterState.player.pos.distanceTo(characterState.creator.pos) <= 5.0

  if (isHostNear && interactionState.status === 'IDLE' && !doorInteractionPrompt && !keyInteractionPrompt) {
    const creatorName = playerPreferences?.creatorName || 'Host'
    return (
      <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
        <button
          onClick={initiateHostInteraction}
          className="pointer-events-auto glass-panel px-5 py-2.5 rounded-full border border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.4)] backdrop-blur-md flex items-center gap-2.5 group hover:scale-105 active:scale-95 transition-all cursor-pointer bg-black/75"
          title={`Talk to ${creatorName} (or click Host in 3D / press E)`}
        >
          <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/60 group-hover:bg-amber-400 group-hover:text-black transition-colors">
            <MessageSquare size={13} className="animate-pulse" />
          </div>

          <span className="text-xs sm:text-sm font-serif font-bold text-amber-200 tracking-wide">
            Click Host to Interact
          </span>

          <span className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-serif font-bold uppercase shadow transition-colors flex items-center gap-1">
            Talk to Host
          </span>

          <span className="px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-400/40 text-[10px] font-mono font-bold hidden sm:inline">
            E
          </span>
        </button>
      </div>
    )
  }

  // 4B. Chapter 5: Magic Wand Collected Banner
  if (currentChapterId === 5 && wandCollectedNotification) {
    return (
      <div className="fixed top-24 inset-x-0 flex justify-center pointer-events-none z-40 select-none animate-bounce">
        <div className="glass-panel px-6 py-2.5 rounded-full border-2 border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.7)] backdrop-blur-md flex items-center gap-2.5 bg-black/90">
          <Sparkles size={16} className="text-amber-400 animate-spin" />
          <span className="text-sm font-serif font-extrabold text-amber-200 tracking-widest uppercase">
            Magic Wand Collected
          </span>
        </div>
      </div>
    )
  }

  // 4C. Chapter 5: Magic Wand Collection Prompt (within ~2.7m of table center)
  if (currentChapterId === 5 && !hasCollectedWand && characterState.player?.pos) {
    const pPos = characterState.player.pos
    const distToWand = Math.hypot(pPos.x - 0.0, pPos.z - 37.5)
    if (distToWand <= 2.7) {
      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <button
            onClick={() => {
              if (window.__handleWandCollection) {
                window.__handleWandCollection()
              } else {
                collectMagicWand()
              }
            }}
            className="pointer-events-auto glass-panel px-6 py-3 rounded-full border-2 border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.6)] backdrop-blur-md flex items-center gap-3 group hover:scale-105 active:scale-95 transition-all cursor-pointer bg-black/85"
            title="Collect Magic Wand (Press K on keyboard or click button)"
          >
            <div className="w-7 h-7 rounded-full bg-amber-500/25 text-amber-300 flex items-center justify-center border border-amber-400/70 group-hover:bg-amber-400 group-hover:text-black transition-colors">
              <Sparkles size={16} className="animate-pulse" />
            </div>

            <div className="flex flex-col text-left">
              <span className="text-[10px] font-mono uppercase font-bold text-amber-400 tracking-wider">
                ENCHANTED WAND
              </span>
              <span className="text-xs sm:text-sm font-serif font-bold text-amber-100 tracking-wide">
                Collect Magic Wand ({distToWand.toFixed(1)}m)
              </span>
            </div>

            <span className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-900 text-xs font-serif font-bold uppercase shadow transition-colors flex items-center gap-1">
              COLLECT WAND
            </span>

            <span className="px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-400/40 text-[10px] font-mono font-bold hidden sm:inline">
              K
            </span>
          </button>
        </div>
      )
    }
  }

  // 5. Chapter 5: Queen Lara Manual Interaction Prompt within 4.5m
  if (currentChapterId === 5 && hasCompletedTransformation && !hasCompletedLaraDialogue && !isLaraConversationActive && characterState.player?.pos && characterState.creator?.pos) {
    const distToLara = characterState.player.pos.distanceTo(characterState.creator.pos)
    if (distToLara <= 4.5) {
      return (
        <div className="fixed bottom-24 inset-x-0 flex justify-center pointer-events-none z-30 select-none animate-fade-in">
          <button
            onClick={() => startLaraConversation()}
            className="pointer-events-auto glass-panel px-6 py-3 rounded-full border border-amber-400/90 shadow-[0_0_25px_rgba(245,158,11,0.5)] backdrop-blur-md flex items-center gap-3 group hover:scale-105 active:scale-95 transition-all cursor-pointer bg-black/85"
            title="Talk to Queen Lara (or press E on keyboard / click Queen Lara)"
          >
            <div className="w-7 h-7 rounded-full bg-amber-500/25 text-amber-300 flex items-center justify-center border border-amber-400/70 group-hover:bg-amber-400 group-hover:text-black transition-colors">
              <Crown size={15} className="animate-pulse" />
            </div>

            <div className="flex flex-col text-left">
              <span className="text-[10px] font-mono uppercase font-bold text-amber-400 tracking-wider">
                QUEEN LARA
              </span>
              <span className="text-xs sm:text-sm font-serif font-bold text-amber-100 tracking-wide">
                Talk to Queen Lara ({distToLara.toFixed(1)}m)
              </span>
            </div>

            <span className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-serif font-bold uppercase shadow transition-colors flex items-center gap-1">
              Talk to Lara
            </span>

            <span className="px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-400/40 text-[10px] font-mono font-bold hidden sm:inline">
              E
            </span>
          </button>
        </div>
      )
    }
  }

  return null
}
