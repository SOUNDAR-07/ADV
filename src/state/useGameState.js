import { create } from 'zustand'
import * as THREE from 'three'
import { DEFAULT_CUSTOMIZATION } from '../config/wardrobeConfig.js'
import { STORY_CONVERSATIONS } from '../config/dialogueConfig.js'
import { CITY_STORY_CONVERSATIONS } from '../config/cityDialogue.js'
import { HOST_MODES, CHAPTER_CHECKPOINTS, CHAPTER_ARRIVAL_POINTS } from '../config/checkpointsConfig.js'
import { environmentalAudio } from '../utils/environmentalAudio.js'
import { speechLipSync } from '../utils/speechLipSync.js'
import { getHarurGroundHeight } from '../utils/harurCollision.js'

// Centralized Waypoints for Chapter 3 Squirrel Guide (Phase 3C.3)
export const SQUIRREL_GUIDE_WAYPOINTS = [
  new THREE.Vector3(2.0, 0, 52.5),
  new THREE.Vector3(3.2, 0, 57.0),
  new THREE.Vector3(5.2, 0, 61.5), // Beside acorn hollow log memory
  new THREE.Vector3(3.8, 0, 67.0),
  new THREE.Vector3(2.0, 0, 71.0),
  new THREE.Vector3(1.0, 0, 73.8)  // Bridge entrance landing
]

// Intelligent Companion AI State Machine States (Phase 3C.3.3)
export const SQUIRREL_COMPANION_STATES = {
  IDLE: 'IDLE',
  FREE_PLAY: 'FREE_PLAY',
  FOLLOW: 'FOLLOW',
  FAST_CATCH_UP: 'FAST_CATCH_UP',
  OBSTACLE_RECOVERY: 'OBSTACLE_RECOVERY',
  TELEPORT_RECOVERY: 'TELEPORT_RECOVERY'
}

/**
 * Centralized Chapter Completion Gates (Phase 3C.3.1 Section 5)
 * Source-chapter-specific authoritative validation functions.
 */
export function checkChapter1Completion(state) {
  if (!state) return false
  return Boolean(state.isChapter1Complete || (state.isBackstageDoorUnlocked && state.hasGoldenKey && state.isTutorialCompleted))
}

export function checkChapter2Completion(state) {
  if (!state) return false
  if (state.isChapter2Complete) return true
  const cp = state.completedCheckpoints || {}
  const hasArrival = cp['city_arrival'] === true
  const hasMemory = cp['city_memory'] === true
  const hasDeparture = cp['city_departure'] === true || cp['forest_departure'] === true
  return Boolean(hasArrival && hasMemory && hasDeparture)
}

export function checkChapter3Completion(state) {
  if (!state) return false
  if (state.isChapter3Complete) return true
  const cp = state.completedCheckpoints || {}
  const c1 = cp['forest_arrival'] === true
  const c2 = cp['forest_wolf_encounter'] === true
  const c3 = state.wolfTrustEarned === true
  const c4 = cp['forest_wolf_trusted'] === true
  const c5 = state.squirrelEncountered === true
  const c6 = state.squirrelGuidanceCompleted === true && (state.squirrelWaypointsCompleted >= 6)
  const c7 = cp['forest_waterfall'] === true
  const c8 = cp['forest_departure'] === true

  return Boolean(c1 && c2 && c3 && c4 && c5 && c6 && c7 && c8)
}

export function checkChapter4Completion(state) {
  if (!state) return false
  if (state.isChapter4Complete) return true
  const cp = state.completedCheckpoints || {}
  const hasArrival = cp['coastal_arrival'] === true
  const hasBoat = cp['coastal_boat_dock'] === true
  const hasDiving = cp['ocean_diving_point'] === true
  const hasKingdom = cp['underwater_kingdom_scenic'] === true
  // In Chapter 4, once arrival, boat journey, diving, and underwater kingdom scenic are complete,
  // the chapter requirements are fulfilled and the departure portal is ready.
  return Boolean(hasArrival && hasBoat && hasDiving && hasKingdom)
}

export function checkChapter5Completion(state) {
  if (!state) return false
  if (state.isChapter5Complete) return true
  const cp = state.completedCheckpoints || {}
  const hasWand = Boolean(state.hasCollectedWand || cp['waterfall_wand'])
  const hasTransformation = Boolean(state.hasCompletedTransformation || cp['squirrel_transformation'])
  const hasLaraDialogue = Boolean(state.hasCompletedLaraDialogue || cp['lara_dialogue'])
  return Boolean(hasWand && hasTransformation && hasLaraDialogue)
}

export function checkChapterCompletion(chapterId, state) {
  if (!state) return false
  if (chapterId === 1) return checkChapter1Completion(state)
  if (chapterId === 2) return checkChapter2Completion(state)
  if (chapterId === 3) return checkChapter3Completion(state)
  if (chapterId === 4) return checkChapter4Completion(state)
  if (chapterId === 5) return checkChapter5Completion(state)
  return false
}

const CUSTOMIZATION_STORAGE_KEY = 'birthday_adventure_character_customization'

function loadSavedCustomization() {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_CUSTOMIZATION }
  try {
    const raw = localStorage.getItem(CUSTOMIZATION_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName.trim() : 'Player',
        outfitId: parsed.outfitId || 'casual_everyday',
        category: parsed.category || 'casual',
        topColor: parsed.topColor || '#ffffff',
        bottomColor: parsed.bottomColor || '#ffffff',
        shoesColor: parsed.shoesColor || '#ffffff',
        glassesVisible: typeof parsed.glassesVisible === 'boolean' ? parsed.glassesVisible : true,
        glassesColor: parsed.glassesColor || '#18181b'
      }
    }
  } catch (err) {
    console.warn('Failed to load saved character customization:', err)
  }
  return { ...DEFAULT_CUSTOMIZATION }
}

function persistCustomization(data) {
  try {
    localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(data))
  } catch (err) {
    console.warn('Failed to persist character customization:', err)
  }
}

export const CHAPTERS = [
  { id: 0, title: 'Prologue: Test Haven', subtitle: 'Sanctuary of Wonder', location: 'Open Sanctuary' },
  { id: 1, title: 'Chapter I: Retro Auditorium', subtitle: 'The Velvet Curtain Rises', location: 'Grand Vintage Theater' },
  { id: 2, title: 'Chapter II: City Adventure', subtitle: 'Neon Trails & Shadows', location: 'Metropolitan Alleyways' },
  { id: 3, title: 'Chapter III: Enchanted Forest', subtitle: 'Whispering Canopies & The Wolf Pact', location: 'Emerald Woodlands' },
  { id: 4, title: 'Chapter IV: Ocean & Underwater Kingdom', subtitle: 'Where the Ocean Calls', location: 'Golden Shore & Abyssal Depths' },
  { id: 5, title: 'Chapter V: Enchanted Waterfall', subtitle: 'The Roaring Cascades & Queen Lara', location: 'Hidden Falls' },
  { id: 6, title: 'Chapter VI: Kingdom of Harur', subtitle: 'The Return of the King', location: 'Kingdom of Harur' },
  { id: 7, title: 'Chapter VII: Crystalline Caverns & Magic', subtitle: 'Crystalline Awakening', location: 'The Celestial Shrine' },
  { id: 8, title: 'Chapter VIII: Starry Heights', subtitle: 'Gazing at the Constellations', location: 'Starlight Ridge' },
  { id: 9, title: 'Chapter IX: Magical Transformation', subtitle: 'Luminescent Wings', location: 'The Celestial Grove' },
  { id: 10, title: 'Chapter X: The Grand Retro Mansion', subtitle: 'A Royal Gathering', location: 'Victorian Grand Ballroom' },
  { id: 11, title: 'Chapter XI: Cake, Fireworks & Finale', subtitle: 'Under a Thousand Shining Stars', location: 'Mansion Terrace Gardens' }
]

// Zero-overhead 60/120fps shared state for physics, camera tracking & companion AI
export const characterState = {
  // Player Avatar (player.glb) - Main playable birthday character
  // Spawns at rear auditorium entrance (Phase 3A.6)
  player: {
    pos: new THREE.Vector3(0, 0.0, 22.2),
    yaw: Math.PI,
    speed: 0,
    isSprinting: false,
    jump: {
      isJumping: false,
      phase: 'grounded', // 'grounded' | 'anticipation' | 'airborne' | 'landing'
      velY: 0,
      height: 0,
      squatDepth: 0
    },
    action: {
      name: null,
      weight: 0
    },
    footDebug: {
      locomotionState: 'IDLE',
      leftMode: 'STANCE',
      leftGrounded: true,
      leftSoleYCm: 0.0,
      leftKneeDeg: 15,
      rightMode: 'STANCE',
      rightGrounded: true,
      rightSoleYCm: 0.0,
      rightKneeDeg: 15,
      pelvisYCm: 100.7,
      doubleSupport: true,
      isFlightPhase: false,
      airborneWarning: false
    }
  },

  // Creator Avatar (creator.glb) - AI Companion & Adventure Guide
  // Waiting on center stage facing the entrance aisle
  creator: {
    pos: new THREE.Vector3(0.6, 0.8, 0.2),
    yaw: 0,
    speed: 0,
    isSprinting: false,
    jump: {
      isJumping: false,
      phase: 'grounded',
      velY: 0,
      height: 0,
      squatDepth: 0
    },
    action: {
      name: null,
      weight: 0
    },
    footDebug: {
      locomotionState: 'IDLE',
      leftMode: 'STANCE',
      leftGrounded: true,
      leftSoleYCm: 0.0,
      leftKneeDeg: 15,
      rightMode: 'STANCE',
      rightGrounded: true,
      rightSoleYCm: 0.0,
      rightKneeDeg: 15,
      pelvisYCm: 94.0,
      doubleSupport: true,
      isFlightPhase: false,
      airborneWarning: false
    }
  },

  // Companion Avatar (queen_lara.glb or squirrel) - Phase 3E/3F
  companion: {
    pos: new THREE.Vector3(1.2, 0.05, 2.0),
    yaw: 0,
    speed: 0
  },

  // Cinematic Dual Interaction State (Phase 2D & 2D.2)
  interaction: {
    status: 'IDLE', // 'IDLE' | 'APPROACH' | 'ALIGN' | 'INTERACT' | 'RELEASE' | 'RECOVER'
    type: null, // 'dialogue' | 'handshake' | 'hug' | 'highfive' | 'wishes' | 'wave' | 'celebrate'
    progress: 0,
    weight: 0,
    targetDistance: 1.0,
    aligned: false,
    playerFacial: { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 },
    creatorFacial: { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 },
    contactDebug: {
      playerHand: new THREE.Vector3(),
      creatorHand: new THREE.Vector3(),
      distanceCm: 0,
      chestGapCm: 0,
      ikErrorCm: 0,
      maxPenetrationCm: 0,
      collisionFree: true,
      sharedTarget: new THREE.Vector3(),
      active: false
    },
    // Real-time geometric collision proxies (Phase 2E.1)
    proxies: {
      player: null,
      creator: null
    }
  },

  // Dynamic Mission Navigation & Off-Screen Telemetry (Phase 3A.7)
  navigation: {
    isOffScreen: false,
    screenX: 0,
    screenY: 0,
    angleDeg: 0,
    distanceM: 0,
    targetName: ''
  },

  // Backward-compatible properties mapping directly to Player
  get avatarAPos() { return this.player.pos },
  get avatarAYaw() { return this.player.yaw },
  set avatarAYaw(v) { this.player.yaw = v },
  get avatarASpeed() { return this.player.speed },
  set avatarASpeed(v) { this.player.speed = v },
  get avatarAIsSprinting() { return this.player.isSprinting },
  set avatarAIsSprinting(v) { this.player.isSprinting = v },
  get avatarAJump() { return this.player.jump },
  get avatarAction() { return this.player.action },
  get footDebug() { return this.player.footDebug },

  // Backward-compatible properties mapping directly to Creator Companion
  get avatarBPos() { return this.creator.pos },
  get avatarBYaw() { return this.creator.yaw },
  set avatarBYaw(v) { this.creator.yaw = v },
  get avatarBSpeed() { return this.creator.speed },
  set avatarBSpeed(v) { this.creator.speed = v },
  get avatarBJump() { return this.creator.jump },
  get avatarBAction() { return this.creator.action }
}

function getInitialChapterId() {
  if (typeof window !== 'undefined' && window.location) {
    try {
      const p = new URLSearchParams(window.location.search)
      if (p.get('chapter')) {
        const ch = parseInt(p.get('chapter'), 10)
        if (ch >= 1 && ch <= 6) return ch
      }
      if (p.get('testChapter6') === 'true' || p.get('testFinale') === 'true' || p.get('testCake') === 'true') {
        return 6
      }
      if (p.get('testChapter5') === 'true' || p.get('testTransformation') === 'true') {
        return 5
      }
      if (p.get('testChapter4') === 'true' || p.get('testOcean') === 'true' || p.get('testBoat') === 'true') {
        return 4
      }
    } catch { }
  }
  return 1
}

function getInitialMovementMode() {
  if (typeof window !== 'undefined' && window.location) {
    try {
      const p = new URLSearchParams(window.location.search)
      if (p.get('boatArrived') === 'true') return 'BOAT_DECK'
      if (p.get('underwater') === 'true') return 'UNDERWATER_WALK'
    } catch { }
  }
  return 'LAND'
}

if (typeof window !== 'undefined' && window.location) {
  try {
    const p = new URLSearchParams(window.location.search)
    if (p.get('boatArrived') === 'true') {
      characterState.boat = {
        pos: new THREE.Vector3(0, 0, 140.0),
        lifecycle: 'ARRIVED',
        speed: 0,
        progress: 100,
        remainingDist: 0,
        isArrived: true
      }
      if (characterState.player?.pos) {
        characterState.player.pos.set(0, 0.42, 141.0)
      }
    }
  } catch { }
}

export const useGameState = create((set, get) => ({
  // Scene & Chapter State
  currentChapterId: getInitialChapterId(),
  chapters: CHAPTERS,
  // Centralized Story Progression & Chapter Completion Gate (Phase 3C.3.1 Section 5)
  isChapterComplete: (chapterId) => {
    const s = get()
    const targetId = chapterId !== undefined ? chapterId : s.currentChapterId
    return checkChapterCompletion(targetId, s)
  },

  canAdvanceToChapter: (targetChapterId) => {
    const s = get()
    if (targetChapterId <= s.currentChapterId) return true
    if (s.isDevMode && s.devUnlockAllChapters) return true

    // Sequential verification: every chapter up to targetChapterId - 1 must be complete
    for (let ch = 1; ch < targetChapterId; ch++) {
      if (!s.isChapterComplete(ch)) {
        return false
      }
    }
    return true
  },

  // Global Single-Use Portal & Forward-Only Story Progression (Phase 3C.3.1)
  consumedPortals: {},
  arrivalEffectActive: false,
  isPortalConsumed: (portalId) => Boolean(get().consumedPortals?.[portalId]),
  consumePortal: (portalId) => set((s) => ({
    consumedPortals: { ...s.consumedPortals, [portalId]: true }
  })),

  setChapter: (id) => {
    const { currentChapterId, chapters, canAdvanceToChapter, isDevMode } = get()
    if (id >= 0 && id < chapters.length) {
      // Forward-only story rule: cannot go backward in normal gameplay!
      if (id < currentChapterId && !isDevMode) {
        console.warn(`[StoryGate] Backward chapter travel is disabled in story mode.`)
        return
      }
      if (id > currentChapterId && !canAdvanceToChapter(id)) {
        console.warn(`[StoryGate] Advance to Chapter ${id} is locked. Complete all required chapter missions first.`)
        return
      }
      set({
        currentChapterId: id,
        doorInteractionPrompt: id === 1 ? get().doorInteractionPrompt : null,
        keyInteractionPrompt: id === 1 ? get().keyInteractionPrompt : false,
        interactionPromptVisible: false
      })
      if (id === 5) {
        characterState.player.pos.set(0, 0.05, 2.0)
        characterState.player.speed = 0
        characterState.player.yaw = 0
        set({
          movementMode: 'LAND',
          isDiving: false,
          hasDivedIntoOcean: false,
          isBoatVoyageActive: false,
          isSquirrelCompanion: get().hasCompletedTransformation ? false : true,
          activeCompanion: get().hasCompletedTransformation ? 'LARA' : 'SQUIRREL',
          portalState: 'LOCKED',
          isTeleporting: false,
          isMovementLocked: false,
          chapterTransitionOverlay: { visible: false, title: '', subtitle: '', isGoldenLight: false, opacity: 0 }
        })
      }
    }
  },
  nextChapter: () => {
    const { currentChapterId, chapters, canAdvanceToChapter } = get()
    const nextId = currentChapterId + 1
    if (nextId < chapters.length && canAdvanceToChapter(nextId)) {
      set({
        currentChapterId: nextId,
        doorInteractionPrompt: nextId === 1 ? get().doorInteractionPrompt : null,
        keyInteractionPrompt: nextId === 1 ? get().keyInteractionPrompt : false,
        interactionPromptVisible: false
      })
    }
  },
  prevChapter: () => {
    const { isDevMode, currentChapterId } = get()
    // Backward chapter travel is strictly disabled during normal story gameplay (Phase 3C.3.1 Section 9)
    if (!isDevMode) {
      console.warn(`[StoryGate] Backward chapter navigation is disabled.`)
      return
    }
    if (currentChapterId > 0) {
      const prevId = currentChapterId - 1
      set({
        currentChapterId: prevId,
        doorInteractionPrompt: prevId === 1 ? get().doorInteractionPrompt : null,
        keyInteractionPrompt: prevId === 1 ? get().keyInteractionPrompt : false,
        interactionPromptVisible: false
      })
    }
  },

  // Presentation State
  isCinematicLetterbox: false,
  toggleCinematicLetterbox: () => set((state) => ({ isCinematicLetterbox: !state.isCinematicLetterbox })),

  cameraMode: 'orbit', // 'orbit' | 'thirdPerson' | 'cinematicRail'
  setCameraMode: (mode) => set({ cameraMode: mode }),

  // Camera Tracking & Target Selection (Phase 2B)
  cameraTarget: 'player', // 'player' | 'creator' | 'both'
  setCameraTarget: (target) => set({ cameraTarget: target }),
  cameraResetTrigger: 0,
  triggerCameraReset: () => set((s) => ({ cameraResetTrigger: s.cameraResetTrigger + 1 })),

  // Companion AI Simulation (Phase 2B)
  companionAIEnabled: true,
  toggleCompanionAI: () => set((state) => ({ companionAIEnabled: !state.companionAIEnabled })),

  // Cinematic Dual Interaction System (Phase 2D)
  interactionPromptVisible: false,
  setInteractionPromptVisible: (visible) => set({ interactionPromptVisible: visible }),

  interactionMenuOpen: false,
  setInteractionMenuOpen: (open) => set({ interactionMenuOpen: open }),

  interactionState: {
    status: 'IDLE', // 'IDLE' | 'APPROACH' | 'ALIGN' | 'INTERACT' | 'RELEASE' | 'RECOVER'
    type: null,
    cameraShot: 'twoShot',
    dialogueList: [],
    dialogueIndex: 0,
    activeSpeaker: null,
    activeText: '',
    activeSpeakerName: '',
    activeExpression: 'neutral',
    contactAlignment: { aligned: false, progress: 0 }
  },

  startInteraction: (type, customScriptKey = null) => {
    // Clear any individual actions so dual interaction has full ownership (Phase 2D.3)
    get().stopAction()
    if (characterState.player?.action) {
      characterState.player.action.name = null
      characterState.player.action.weight = 0
    }
    if (characterState.creator?.action) {
      characterState.creator.action.name = null
      characterState.creator.action.weight = 0
    }

    let dialogueList = []
    let cameraShot = 'twoShot'
    let targetDist = 1.35

    if (customScriptKey && CITY_STORY_CONVERSATIONS[customScriptKey]) {
      dialogueList = CITY_STORY_CONVERSATIONS[customScriptKey].lines
      cameraShot = dialogueList[0]?.cameraShot || 'twoShot'
      targetDist = 1.35
    } else if (customScriptKey && STORY_CONVERSATIONS[customScriptKey]) {
      dialogueList = STORY_CONVERSATIONS[customScriptKey]
      cameraShot = dialogueList[0]?.cameraShot || 'twoShot'
      targetDist = 1.35
    } else if (type === 'talk' || type === 'dialogue') {
      if (get().currentChapterId === 2) {
        dialogueList = CITY_STORY_CONVERSATIONS.city_welcome.lines
      } else {
        dialogueList = STORY_CONVERSATIONS.birthday_welcome
      }
      cameraShot = dialogueList[0]?.cameraShot || 'twoShot'
      targetDist = 1.35
    } else if (type === 'wishes') {
      dialogueList = STORY_CONVERSATIONS.birthday_wishes
      cameraShot = dialogueList[0]?.cameraShot || 'twoShot'
      targetDist = 1.35
    } else if (type === 'celebrate') {
      cameraShot = 'twoShot'
      targetDist = 1.65
    }

    const playerName = get().playerCustomization?.playerName || 'Player'
    const formattedDialogue = dialogueList.map((item) => ({
      ...item,
      text: item.text ? item.text.replace(/\{PLAYER_NAME\}/g, playerName) : '',
      speakerName: item.speaker === 'player' ? playerName : (item.speakerName || 'Creator')
    }))

    const firstItem = formattedDialogue[0] || null
    const speakerName = firstItem ? firstItem.speakerName : ''

    // In Chapter 1 and dialogue-driven interactions, characters are positioned on stage.
    // Transition directly to 'INTERACT' so dialogue appears immediately and locomotion is not permanently frozen in 'APPROACH'.
    const initialStatus = (type === 'wishes' || type === 'chat' || type === 'dialogue' || type === 'talk' || customScriptKey || (get().currentChapterId && get().currentChapterId > 0)) ? 'INTERACT' : 'APPROACH'
    characterState.interaction.status = initialStatus
    characterState.interaction.type = type
    characterState.interaction.progress = 0
    characterState.interaction.weight = 0
    characterState.interaction.targetDistance = targetDist
    characterState.interaction.aligned = (initialStatus === 'INTERACT')
    characterState.interaction.playerFacial = { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 }
    characterState.interaction.creatorFacial = { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 }
    if (characterState.interaction?.contactDebug) {
      characterState.interaction.contactDebug.active = false
      characterState.interaction.contactDebug.distanceCm = null
      characterState.interaction.contactDebug.chestGapCm = null
      characterState.interaction.contactDebug.ikErrorCm = null
    }

    set({
      interactionMenuOpen: false,
      interactionPromptVisible: false,
      lastInteractionType: type,
      interactionState: {
        status: initialStatus,
        type,
        cameraShot,
        dialogueList: formattedDialogue,
        dialogueIndex: 0,
        activeSpeaker: firstItem?.speaker || null,
        activeText: firstItem?.text || '',
        activeSpeakerName: speakerName,
        activeExpression: firstItem?.expression || 'neutral',
        contactAlignment: { aligned: (initialStatus === 'INTERACT'), progress: initialStatus === 'INTERACT' ? 1 : 0 }
      }
    })
  },

  advanceDialogue: () => {
    const { interactionState, playerCustomization } = get()
    const { dialogueList, dialogueIndex } = interactionState
    const nextIndex = dialogueIndex + 1

    if (nextIndex < dialogueList.length) {
      const nextItem = dialogueList[nextIndex]
      const playerName = playerCustomization?.playerName || 'Player'
      const speakerName = nextItem.speaker === 'player' ? playerName : nextItem.speakerName || 'Creator'

      set({
        interactionState: {
          ...interactionState,
          dialogueIndex: nextIndex,
          activeSpeaker: nextItem.speaker,
          activeText: nextItem.text,
          activeSpeakerName: speakerName,
          activeExpression: nextItem.expression || 'neutral',
          cameraShot: nextItem.cameraShot || 'twoShot'
        }
      })
    } else {
      get().completeInteraction()
    }
  },

  skipDialogue: () => {
    get().completeInteraction()
  },

  completeInteraction: () => {
    speechLipSync.stop()
    characterState.interaction.status = 'IDLE'
    characterState.interaction.type = null
    characterState.interaction.cameraShot = 'twoShot'
    set((state) => {
      const isInitialWelcome = !state.hasWelcomed && state.introSequenceStep === 'WELCOME_CONVERSATION'

      let resumeStep = state.introSequenceStep
      let resumeObjective = state.storyObjective

      if (isInitialWelcome) {
        resumeStep = 'GAME_TUTORIAL'
        resumeObjective = 'Review the adventure tutorial on the presentation screen'
      } else if (state.hasWelcomed) {
        if (state.isBackstageDoorUnlocked) {
          resumeStep = 'WALK_THROUGH_DOOR'
          resumeObjective = 'Walk through the door to begin your adventure.'
        } else if (state.hasGoldenKey) {
          resumeStep = 'UNLOCK_ADVENTURE_DOOR'
          resumeObjective = 'Use the Golden Key to unlock the backstage door'
        } else if (state.isTutorialCompleted) {
          resumeStep = 'COLLECT_GOLDEN_KEY'
          resumeObjective = 'Find the mysterious golden key on the velvet pedestal'
        } else {
          resumeStep = 'GAME_TUTORIAL'
          resumeObjective = 'Review the adventure tutorial on the presentation screen'
        }
      }

      return {
        interactionState: {
          ...state.interactionState,
          status: 'IDLE',
          type: null,
          cameraShot: 'twoShot',
          dialogueList: [],
          dialogueIndex: 0,
          activeSpeaker: null,
          activeText: '',
          activeSpeakerName: '',
          activeExpression: 'neutral'
        },
        isOpeningCinematicActive: false,
        isHostCameraTransitioning: false,
        isHostDialogueActive: false,
        introSequenceStep: resumeStep,
        isTutorialModalOpen: isInitialWelcome ? true : false,
        tutorialSection: isInitialWelcome ? 'A' : state.tutorialSection,
        storyObjective: resumeObjective,
        isAdventureMapOpen: false
      }
    })
  },

  cancelInteraction: () => {
    speechLipSync.stop()
    characterState.interaction.status = 'IDLE'
    characterState.interaction.type = null
    characterState.interaction.weight = 0
    characterState.interaction.progress = 0
    characterState.interaction.aligned = false
    characterState.interaction.playerFacial = { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 }
    characterState.interaction.creatorFacial = { smile: 0, happy: 0, surprise: 0, jawOpen: 0, mouthFunnel: 0, mouthPucker: 0, mouthLowerDown: 0 }
    if (characterState.interaction?.contactDebug) {
      characterState.interaction.contactDebug.active = false
      characterState.interaction.contactDebug.distanceCm = null
      characterState.interaction.contactDebug.chestGapCm = null
      characterState.interaction.contactDebug.ikErrorCm = null
    }

    const { hasWelcomed, hasGoldenKey, isBackstageDoorUnlocked, preInteractionStep, introSequenceStep } = get()
    let resumeStep = introSequenceStep
    let resumeObjective = get().storyObjective

    if (hasWelcomed) {
      if (isBackstageDoorUnlocked) {
        resumeStep = 'WALK_THROUGH_DOOR'
        resumeObjective = 'Walk through the door to begin your adventure.'
      } else if (hasGoldenKey) {
        resumeStep = 'UNLOCK_ADVENTURE_DOOR'
        resumeObjective = 'Use the Golden Key to unlock the backstage door'
      } else {
        resumeStep = 'COLLECT_GOLDEN_KEY'
        resumeObjective = 'Find the mysterious golden key on the velvet pedestal'
      }
    }

    set({
      interactionMenuOpen: false,
      isHostCameraTransitioning: false,
      isHostDialogueActive: false,
      introSequenceStep: resumeStep,
      storyObjective: resumeObjective,
      cameraMode: 'thirdPerson',
      interactionState: {
        status: 'IDLE',
        type: null,
        cameraShot: 'twoShot',
        dialogueList: [],
        dialogueIndex: 0,
        activeSpeaker: null,
        activeText: '',
        activeSpeakerName: '',
        activeExpression: 'neutral',
        contactAlignment: { aligned: false, progress: 0 }
      }
    })
  },

  setInteractionCameraShot: (shot) => set((state) => ({
    interactionState: { ...state.interactionState, cameraShot: shot }
  })),

  // Avatar Selection for Debug Inspector (Phase 2B)
  selectedAvatar: 'player', // 'player' | 'creator' | 'both'
  setSelectedAvatar: (id) => set({ selectedAvatar: id }),

  // Independent Skeleton Helpers (Phase 2B)
  showSkeletonHelper: false,
  toggleSkeletonHelper: () => set((state) => ({
    showSkeletonHelper: !state.showSkeletonHelper,
    showSkeletonHelperPlayer: !state.showSkeletonHelper,
    showSkeletonHelperCreator: !state.showSkeletonHelper
  })),
  showSkeletonHelperPlayer: false,
  toggleSkeletonHelperPlayer: () => set((state) => ({ showSkeletonHelperPlayer: !state.showSkeletonHelperPlayer })),
  showSkeletonHelperCreator: false,
  toggleSkeletonHelperCreator: () => set((state) => ({ showSkeletonHelperCreator: !state.showSkeletonHelperCreator })),

  // Independent Locomotion States (Phase 2B)
  playerAnimState: 'auto',
  setPlayerAnimState: (anim) => set({ playerAnimState: anim }),
  creatorAnimState: 'auto',
  setCreatorAnimState: (anim) => set({ creatorAnimState: anim }),

  // Independent Character Actions & Gestures (Phase 2B)
  playerAction: null,
  creatorAction: null,
  triggerPlayerAction: (name) => set((state) => ({
    playerAction: state.playerAction === name ? null : name
  })),
  triggerCreatorAction: (name) => set((state) => ({
    creatorAction: state.creatorAction === name ? null : name
  })),
  activeAction: null, // Unified action for selected avatar
  triggerAction: (name) => {
    const { selectedAvatar, playerAction, creatorAction } = get()
    if (selectedAvatar === 'player') {
      const next = playerAction === name ? null : name
      set({ playerAction: next, activeAction: next })
    } else if (selectedAvatar === 'creator') {
      const next = creatorAction === name ? null : name
      set({ creatorAction: next, activeAction: next })
    } else {
      // Both
      const next = playerAction === name ? null : name
      set({ playerAction: next, creatorAction: next, activeAction: next })
    }
  },
  stopAction: () => set({ playerAction: null, creatorAction: null, activeAction: null }),

  // Reset Avatar Positions (Phase 2B)
  resetPositionsRequested: false,
  requestResetPositions: () => set({ resetPositionsRequested: true }),
  clearResetPositions: () => set({ resetPositionsRequested: false }),

  // Animation & Rig Debug Controls (Development Mode)
  showDebugPanel: true,
  setShowDebugPanel: (show) => set({ showDebugPanel: show }),
  // Mode: 'rest' | 'idle' | 'walkPreview' | 'runPreview' | 'sprintPreview' | 'auto'
  debugAnimState: 'auto',
  setDebugAnimState: (anim) => {
    const { selectedAvatar } = get()
    if (selectedAvatar === 'player') {
      set({ playerAnimState: anim, debugAnimState: anim })
    } else if (selectedAvatar === 'creator') {
      set({ creatorAnimState: anim, debugAnimState: anim })
    } else {
      set({ playerAnimState: anim, creatorAnimState: anim, debugAnimState: anim })
    }
  },
  debugWalkSpeed: 1.0, // Gait cadence multiplier (0.4x to 2.0x)
  setDebugWalkSpeed: (speed) => set({ debugWalkSpeed: Math.max(0.2, Math.min(3.0, speed)) }),
  debugCameraPreset: 'normal', // 'normal' | 'front' | 'faceCloseUp'
  setDebugCameraPreset: (preset) => set({ debugCameraPreset: preset }),
  showFootDebug: false,
  toggleFootDebug: () => set((state) => ({ showFootDebug: !state.showFootDebug })),
  showCollisionDebug: false,
  toggleCollisionDebug: () => set((state) => ({ showCollisionDebug: !state.showCollisionDebug })),
  // Isolated Animation Laboratory (Phase 2F)
  isLabMode: false,
  toggleLabMode: () => set((state) => ({ isLabMode: !state.isLabMode })),
  setLabMode: (val) => set({ isLabMode: val }),
  // Walking Biomechanics Polish Controls (Phase 2A.4)
  debugKneeFlexion: 1.0,
  setDebugKneeFlexion: (val) => set({ debugKneeFlexion: Math.max(0.4, Math.min(2.0, val)) }),
  debugArmSwing: 1.0,
  setDebugArmSwing: (val) => set({ debugArmSwing: Math.max(0.4, Math.min(2.0, val)) }),
  debugElbowBend: 1.0,
  setDebugElbowBend: (val) => set({ debugElbowBend: Math.max(0.4, Math.min(2.0, val)) }),
  debugFootClearance: 7.0,
  setDebugFootClearance: (val) => set({ debugFootClearance: Math.max(2.0, Math.min(12.0, val)) }),

  // Running & Sprinting Controls (Phase 2A.5)
  debugRunSpeed: 3.2, // Configured human running speed (m/s)
  setDebugRunSpeed: (val) => set({ debugRunSpeed: Math.max(2.0, Math.min(6.0, val)) }),
  debugSprintSpeed: 4.5, // Configured athletic sprint speed (m/s)
  setDebugSprintSpeed: (val) => set({ debugSprintSpeed: Math.max(3.5, Math.min(7.0, val)) }),
  debugRunCadence: 1.0, // Running cadence multiplier (0.5x to 2.0x)
  setDebugRunCadence: (val) => set({ debugRunCadence: Math.max(0.5, Math.min(2.0, val)) }),
  debugRunArmSwing: 1.0, // Running arm drive multiplier (0.5x to 2.0x)
  setDebugRunArmSwing: (val) => set({ debugRunArmSwing: Math.max(0.5, Math.min(2.0, val)) }),
  debugForwardLean: 1.0, // Running forward torso lean multiplier (0.5x to 2.0x)
  setDebugForwardLean: (val) => set({ debugForwardLean: Math.max(0.2, Math.min(2.0, val)) }),
  shiftSprintMode: 'run', // 'run' (3.2 m/s) | 'sprint' (4.5 m/s)
  setShiftSprintMode: (mode) => set({ shiftSprintMode: mode }),
  debugBlinkSlider: 0, // 0 to 1 for manual eyelid slider test
  setDebugBlinkSlider: (val) => set({ debugBlinkSlider: val }),
  debugBreathingActive: true,
  toggleDebugBreathing: () => set((state) => ({ debugBreathingActive: !state.debugBreathingActive })),

  // Advanced Animation Diagnostic Controls (Phase 2D.4)
  debugAnimSpeed: 1.0, // 0.25 | 0.5 | 1.0
  setDebugAnimSpeed: (spd) => set({ debugAnimSpeed: spd }),
  debugAnimPaused: false,
  toggleDebugAnimPaused: () => set((state) => ({ debugAnimPaused: !state.debugAnimPaused })),
  debugStepFrameRequested: false,
  requestDebugStepFrame: () => set({ debugStepFrameRequested: true }),
  clearDebugStepFrame: () => set({ debugStepFrameRequested: false }),
  lastInteractionType: 'wishes',
  replayLastInteraction: () => {
    const { lastInteractionType, startInteraction } = get()
    if (startInteraction && lastInteractionType) {
      startInteraction(lastInteractionType)
    }
  },
  showContactDebugMarkers: false,
  toggleContactDebugMarkers: () => set((state) => ({ showContactDebugMarkers: !state.showContactDebugMarkers })),

  // Jumping & Aerial Physics Controls (Phase 2A.6)
  debugJumpPower: 5.2, // Launch velocity in m/s (gives ~0.98m apex height with g=13.8)
  setDebugJumpPower: (val) => set({ debugJumpPower: Math.max(3.0, Math.min(8.0, val)) }),
  triggerJump: false,
  requestJump: () => set({ triggerJump: true }),
  clearJumpRequest: () => set({ triggerJump: false }),

  // Audio State
  isAudioMuted: false,
  volume: 0.7,
  toggleAudio: () => set((state) => ({ isAudioMuted: !state.isAudioMuted })),
  setVolume: (val) => set({ volume: Math.max(0, Math.min(1, val)) }),

  // Character Customization & Wardrobe State (Phase 2C)
  isCustomizing: false,
  customizationCameraView: 'fullBody', // 'fullBody' | 'faceCloseUp' | 'front' | 'side' | 'back'
  setCustomizationCameraView: (view) => set({ customizationCameraView: view }),
  customizationTurntable: false,
  toggleCustomizationTurntable: () => set((state) => ({ customizationTurntable: !state.customizationTurntable })),
  playerCustomization: loadSavedCustomization(),
  setPlayerName: (name) => {
    const current = get().playerCustomization
    const next = { ...current, playerName: name }
    persistCustomization(next)
    set({ playerCustomization: next })
  },
  updateCustomizationField: (field, value) => {
    const current = get().playerCustomization
    const next = { ...current, [field]: value }
    persistCustomization(next)
    set({ playerCustomization: next })
  },
  applyCustomizationPreset: (preset) => {
    const current = get().playerCustomization
    const next = {
      ...current,
      outfitId: preset.id,
      category: preset.category,
      topColor: preset.topColor,
      bottomColor: preset.bottomColor,
      shoesColor: preset.shoesColor,
      glassesVisible: preset.glassesVisible !== undefined ? preset.glassesVisible : current.glassesVisible,
      glassesColor: preset.glassesColor || current.glassesColor
    }
    persistCustomization(next)
    set({ playerCustomization: next })
  },
  resetCustomizationToDefault: () => {
    const next = { ...DEFAULT_CUSTOMIZATION }
    persistCustomization(next)
    set({ playerCustomization: next })
  },
  confirmCustomization: () => {
    const current = get().playerCustomization
    persistCustomization(current)

    const initialCh = getInitialChapterId()
    if (initialCh > 1) {
      set({
        isCustomizing: false,
        hasStarted: true,
        currentChapterId: initialCh,
        isOpeningCinematicActive: false,
        isCinematicLetterbox: false,
        cameraMode: 'thirdPerson'
      })
      return
    }

    // Position avatars for Chapter 1 Opening Sequence (Phase 3A.6 Section 2)
    // Player spawns at rear auditorium entrance (0, 0.0, 22.2) facing -Z (yaw = PI)
    // Creator waits on stage (0.6, 0.8, 0.2) facing +Z (yaw = 0)
    characterState.player.pos.set(0, 0.0, 22.2)
    characterState.player.yaw = Math.PI
    characterState.player.speed = 0
    characterState.creator.pos.set(0.6, 0.8, 0.2)
    characterState.creator.yaw = 0
    characterState.creator.speed = 0

    set({
      isCustomizing: false,
      hasStarted: true,
      currentChapterId: 1,
      introSequenceStep: 'WALK_TO_STAGE',
      isOpeningCinematicActive: false, // Manual third-person walk-in
      isCinematicLetterbox: false,
      cameraMode: 'thirdPerson',
      storyObjective: 'Walk towards the stage to meet your host'
    })

    get().triggerAudienceApplause(6.0)
  },
  cancelCustomization: () => set({ isCustomizing: false, hasStarted: false }),
  openCustomization: () => set({ isCustomizing: true }),

  // Chapter 1: Story Objectives & Inventory (Phase 3A & 3A.6 & 3A.8.1)
  introSequenceStep: 'CUSTOMIZATION', // 'CUSTOMIZATION' | 'AUDITORIUM_ENTRANCE' | 'WALK_TO_STAGE' | 'WAIT_FOR_HOST_INTERACTION' | 'MANUAL_HOST_CLICK' | 'WELCOME_CONVERSATION' | 'GAME_TUTORIAL' | 'PLAYER_CONFIRMATION' | 'COLLECT_GOLDEN_KEY' | 'UNLOCK_ADVENTURE_DOOR' | 'WALK_THROUGH_DOOR' | 'CHAPTER_2_TRANSITION'
  setIntroSequenceStep: (step) => set({ introSequenceStep: step }),
  preInteractionStep: null,
  hasWelcomed: false,
  isTutorialCompleted: false,
  isHostInRange: false,
  setHostInRange: (inRange) => set({ isHostInRange: inRange }),
  isHostCameraTransitioning: false,
  isHostDialogueActive: false,
  hostCameraTransitionTrigger: 0,
  savedGameplayCamera: null,

  // Manual, Repeatable Host Interaction Trigger (Phase 3A.8.1, 3A.8.2 & Phase 3A.8.3 Cinematic Transition)
  initiateHostInteraction: () => {
    const state = get()
    // Prevent multiple overlapping dialogue sessions, active camera transitions, or interaction during modal screens
    if (state.isHostCameraTransitioning || state.isHostDialogueActive || state.interactionState.status !== 'IDLE' || state.isTutorialModalOpen || state.isAdventureMapOpen || state.isChapter2ModalOpen) {
      return
    }

    const p = characterState.player?.pos
    const c = characterState.creator?.pos
    if (p && c) {
      const dist = p.distanceTo(c)
      // Allow interaction within generous 5.5m zone around host station
      if (dist > 5.5) return
    }

    // Save previous active quest step to resume after dialogue completes
    const currentStep = state.introSequenceStep
    let preStep = state.preInteractionStep
    if (state.hasWelcomed && currentStep !== 'WAIT_FOR_HOST_INTERACTION' && currentStep !== 'WELCOME_CONVERSATION' && currentStep !== 'GAME_TUTORIAL' && currentStep !== 'ADVENTURE_MAP') {
      preStep = currentStep
    }

    // Safely stop player locomotion
    characterState.player.speed = 0

    // Naturally rotate both avatars toward each other
    if (p && c) {
      characterState.player.yaw = Math.atan2(c.x - p.x, c.z - p.z)
      characterState.creator.yaw = Math.atan2(p.x - c.x, p.z - c.z)
    }

    // Trigger smooth cinematic camera transition to the reference composition (Screenshot 239)
    // Dialogue line 1 and subtitle interface will launch only after camera reaches the reference shot
    set({
      preInteractionStep: preStep,
      introSequenceStep: 'WELCOME_CONVERSATION',
      storyObjective: 'Listen to the birthday welcome conversation',
      isAdventureMapOpen: false,
      isHostCameraTransitioning: true,
      isHostDialogueActive: true,
      hostCameraTransitionTrigger: Date.now()
    })
  },

  onHostCameraTransitionComplete: () => {
    const state = get()
    set({ isHostCameraTransitioning: false })
    // Camera transition finished: launch appropriate welcome dialogue
    if (state.currentChapterId === 2) {
      state.startInteraction('dialogue', 'city_welcome')
    } else {
      state.startInteraction('dialogue', 'auditorium_welcome')
    }
  },

  // Dynamic Mission Navigation & Waypoint Guidance System (Phase 3A.7)
  isNavigationEnabled: true,
  toggleNavigation: () => set((state) => ({ isNavigationEnabled: !state.isNavigationEnabled })),
  setNavigationEnabled: (enabled) => set({ isNavigationEnabled: enabled }),

  // Active Navigation Target getter
  getNavigationTarget: () => {
    const state = get()
    const step = state.introSequenceStep || 'WALK_TO_STAGE'
    const isCustomizing = state.isCustomizing
    const isInteracting = characterState.interaction?.status && characterState.interaction.status !== 'IDLE'
    const isTutorialModalOpen = state.isTutorialModalOpen
    const isAdventureMapOpen = state.isAdventureMapOpen
    const isChapter2ModalOpen = state.isChapter2ModalOpen

    // Hide during cutscenes, conversation, customization, transition, or active checkpoint briefing
    if (isCustomizing || isInteracting || isTutorialModalOpen || isAdventureMapOpen || isChapter2ModalOpen || state.isChapter3ModalOpen || state.isCityMemoryModalOpen || state.activeCheckpoint || state.chapterTransitionOverlay?.visible || state.isTeleporting || !state.isNavigationEnabled) {
      return null
    }

    // Chapter 2 Checkpoint-Based Navigation System (Phase 3B.1 & Phase 3C.3.1)
    if (state.currentChapterId === 2) {
      if (state.portalState === 'READY' && !state.consumedPortals?.['city_to_forest_portal']) {
        return {
          id: 'portal_mysterious_forest',
          name: 'Mysterious Forest Portal',
          pos: new THREE.Vector3(0.0, 0.1, 91.5),
          instruction: 'Enter the golden light to travel to the Mysterious Forest',
          nearbyInstruction: 'Step into the portal',
          markerOffset: 2.2,
          interactionRadius: 2.0
        }
      }

      if (!state.completedCheckpoints['city_arrival']) {
        return {
          id: 'city_arrival',
          name: 'City Arrival Checkpoint',
          pos: new THREE.Vector3(0.0, 0.05, 3.5),
          instruction: 'Approach the arrival point to meet your virtual guide',
          nearbyInstruction: 'Meet your virtual Host',
          markerOffset: 1.8,
          interactionRadius: 3.2
        }
      }

      if (!state.completedCheckpoints['city_memory']) {
        return {
          id: 'city_memory',
          name: 'Café de la Nuit — Memory Spot',
          pos: new THREE.Vector3(-7.5, 0.15, 26.0),
          instruction: 'Explore the city streets and reach Café de la Nuit',
          nearbyInstruction: 'Explore Café Memory',
          markerOffset: 1.8,
          interactionRadius: 3.2
        }
      }

      if (!state.completedCheckpoints['city_departure'] && !state.completedCheckpoints['forest_departure']) {
        return {
          id: 'city_departure',
          name: 'Forest Outskirts — Portal Gate',
          pos: new THREE.Vector3(0.0, 0.08, 86.0),
          instruction: 'Journey toward the quiet city outskirts',
          nearbyInstruction: 'Reach Portal Gate',
          markerOffset: 2.0,
          interactionRadius: 3.5
        }
      }
    }

    // Chapter 3 Checkpoint-Based Navigation System (Phase 3C.3 Strict Sequential Gates)
    if (state.currentChapterId === 3) {
      // 1. Mission 07 Completed: Portal is READY & Chapter 3 is Complete and not consumed
      if (state.isChapter3Complete && state.portalState === 'READY' && !state.consumedPortals?.['forest_to_coastal_portal']) {
        return {
          id: 'portal_coastal_adventure',
          name: 'Coastal Adventure Portal',
          pos: new THREE.Vector3(0.0, 0.25, 106.0),
          instruction: 'ENTER THE GOLDEN PORTAL',
          nearbyInstruction: 'Step into the portal to Chapter 4',
          markerOffset: 2.2,
          interactionRadius: 2.2
        }
      }

      // 2. Mission 01: Forest Arrival Briefing
      if (!state.completedCheckpoints['forest_arrival']) {
        return {
          id: 'forest_arrival',
          name: 'Magical Arrival Clearing',
          pos: new THREE.Vector3(0.0, 0.08, 4.0),
          instruction: 'Meet your virtual Host at the arrival clearing',
          nearbyInstruction: 'Meet your virtual Host',
          markerOffset: 1.8,
          interactionRadius: 3.5
        }
      }

      // 3. Mission 02: Meet the Mysterious Wolf (Territory checkpoint)
      if (!state.completedCheckpoints['forest_wolf_encounter']) {
        return {
          id: 'forest_wolf_encounter',
          name: 'Wolf Territory',
          pos: new THREE.Vector3(-3.0, 0.22, 38.0),
          instruction: 'Follow the winding dirt trail toward Wolf Territory',
          nearbyInstruction: 'Wolf Encounter Briefing',
          markerOffset: 2.0,
          interactionRadius: 3.8
        }
      }

      // 4. Mission 03: Earn Wolf Trust
      if (!state.wolfTrustEarned) {
        return {
          id: 'wolf_safe_spot',
          name: 'Mysterious Wolf',
          pos: new THREE.Vector3(-5.0, 0.22, 41.0),
          instruction: 'Approach the marked safe spot to earn the wolf\'s trust',
          nearbyInstruction: 'Earn the Wolf\'s Trust',
          markerOffset: 1.8,
          interactionRadius: 3.2
        }
      }

      // Waiting for Host clue briefing confirmation after wolf trust
      if (!state.completedCheckpoints['forest_wolf_trusted']) {
        return {
          id: 'forest_wolf_trusted',
          name: 'Virtual Host Briefing',
          pos: new THREE.Vector3(-6.5, 0.22, 42.5),
          instruction: 'Listen to the Host\'s guidance and acknowledge the next clue',
          nearbyInstruction: 'Acknowledge Next Clue',
          markerOffset: 2.0,
          interactionRadius: 4.5
        }
      }

      // 5. Mission 04: Meet the Friendly Squirrel
      if (!state.squirrelEncountered) {
        return {
          id: 'forest_squirrel_guide',
          name: 'Squirrel Woodland',
          pos: new THREE.Vector3(2.0, 0.25, 52.0),
          instruction: 'Follow the golden arrows to meet your new squirrel guide',
          nearbyInstruction: 'Meet the Squirrel Guide',
          markerOffset: 1.8,
          interactionRadius: 3.5
        }
      }

      // 6. Mission 05: Follow the Squirrel through all 6 waypoints
      if (!state.squirrelGuidanceCompleted || state.squirrelWaypointsCompleted < 6) {
        const wpIdx = Math.min(5, state.squirrelWaypointsCompleted || 0)
        const nextWP = SQUIRREL_GUIDE_WAYPOINTS[wpIdx] || new THREE.Vector3(1.0, 0, 73.8)
        return {
          id: `squirrel_guide_waypoint_${wpIdx}`,
          name: `Squirrel Guide (${wpIdx}/6)`,
          pos: nextWP.clone(),
          instruction: `Follow the squirrel guide across the forest trail (${wpIdx}/6 guide points completed)`,
          nearbyInstruction: 'Follow the Squirrel',
          markerOffset: 1.2,
          interactionRadius: 3.0
        }
      }

      // 7. Mission 06: Waterfall and Bridge Checkpoint
      if (!state.completedCheckpoints['forest_waterfall']) {
        return {
          id: 'forest_waterfall',
          name: 'Stream & Waterfall Clearing',
          pos: new THREE.Vector3(1.0, 0.32, 85.0),
          instruction: 'Cross the wooden footbridge and explore the waterfall',
          nearbyInstruction: 'Reach Waterfall Clearing',
          markerOffset: 2.0,
          interactionRadius: 3.8
        }
      }

      // 8. Mission 07: Forest Departure Briefing
      if (!state.completedCheckpoints['forest_departure']) {
        return {
          id: 'forest_departure',
          name: 'Forest Departure Clearing',
          pos: new THREE.Vector3(0.0, 0.25, 100.0),
          instruction: 'Approach the departure clearing for final briefing',
          nearbyInstruction: 'Final Forest Briefing',
          markerOffset: 2.0,
          interactionRadius: 3.8
        }
      }
    }

    // Chapter 4 Checkpoint-Based Navigation System (Phase 3D & Phase 3D.1)
    if (state.currentChapterId === 4) {
      if (!state.completedCheckpoints['coastal_arrival']) {
        return {
          id: 'coastal_arrival',
          name: 'Golden Shore Arrival',
          pos: new THREE.Vector3(0.0, 0.05, 2.0),
          instruction: 'Explore the golden shore and begin your ocean adventure',
          nearbyInstruction: 'Explore Golden Shore',
          markerOffset: 1.8,
          interactionRadius: 3.5
        }
      }

      if (!state.completedCheckpoints['coastal_boat_dock'] && state.movementMode === 'LAND') {
        return {
          id: 'coastal_boat_dock',
          name: 'Shoreline Pier & Adventure Boat',
          pos: new THREE.Vector3(0.0, 0.42, 31.0),
          instruction: 'Board the adventure boat to begin the ocean voyage',
          nearbyInstruction: 'Board Adventure Boat [E]',
          markerOffset: 2.0,
          interactionRadius: 3.5
        }
      }

      if (state.movementMode === 'BOAT_DECK' || !state.hasDivedIntoOcean || (state.completedCheckpoints['coastal_boat_dock'] && !state.completedCheckpoints['ocean_diving_point'])) {
        const boatArrived = characterState.boat?.isArrived || (characterState.boat?.progress >= 100) || (characterState.boat?.pos?.z >= 136.5)
        return {
          id: 'ocean_diving_point',
          name: boatArrived ? 'Deep Ocean Diving Point Reached' : 'Deep Ocean Diving Point',
          pos: new THREE.Vector3(0.0, 0.40, 140.0),
          instruction: boatArrived
            ? 'Deep Ocean Diving Point Reached — Press [E] or Click to Enter the Ocean'
            : (state.isBoatVoyageActive
              ? 'Ocean Voyage — Cruising toward Deep Diving Point'
              : 'Stand at the bow and dive into the deep ocean [E]'),
          nearbyInstruction: boatArrived ? 'Enter the Ocean [E]' : 'Dive into Ocean [E]',
          markerOffset: 2.2,
          interactionRadius: 6.0
        }
      }

      // Both SWIMMING and UNDERWATER_WALK modes heading toward palace
      if (!state.completedCheckpoints['underwater_kingdom_scenic']) {
        return {
          id: 'underwater_kingdom_scenic',
          name: 'The Lost Underwater Kingdom',
          pos: new THREE.Vector3(0.0, -15.5, 210.0),
          instruction: state.movementMode === 'UNDERWATER_WALK'
            ? 'Walk along the sunken seabed toward the ancient palace plaza'
            : 'Swim deeper into the oceanic canyon toward the ancient kingdom',
          nearbyInstruction: 'Explore Sunken Palace',
          markerOffset: 2.5,
          interactionRadius: 5.5
        }
      }

      // Always return departure portal until teleportation into Chapter 5 completes!
      return {
        id: 'coastal_departure',
        name: 'Waterfall Adventure Portal Gate',
        pos: new THREE.Vector3(0.0, -15.5, 228.0),
        instruction: 'ENTER THE GOLDEN PORTAL',
        nearbyInstruction: 'Step into the Portal to Chapter 5',
        markerOffset: 2.5,
        interactionRadius: 4.5
      }
    }

    // Chapter 5: The Enchanted Waterfall Navigation System (Phase 3E & Phase 3E.4)
    if (state.currentChapterId === 5) {
      const hasEnteredCottage = Boolean(
        state.completedCheckpoints['waterfall_cottage'] ||
        state.hasCollectedWand ||
        state.hasCompletedTransformation
      )

      // 1. Approach and enter the cottage
      if (!hasEnteredCottage) {
        const pZ = characterState.player?.pos?.z || 0
        if (pZ < 31.0) {
          return {
            id: 'waterfall_cottage_approach',
            name: 'Mysterious Wooden Cottage',
            pos: new THREE.Vector3(0.0, 0.20, 31.5),
            instruction: 'Follow the riverside trail to the mysterious wooden cottage',
            nearbyInstruction: 'Approach Cottage',
            markerOffset: 2.2,
            interactionRadius: 3.5
          }
        }
        return {
          id: 'waterfall_cottage',
          name: 'Mysterious Wooden Cottage',
          pos: new THREE.Vector3(0.0, 0.25, 33.5),
          instruction: 'Enter the mysterious wooden cottage',
          nearbyInstruction: 'Enter Cottage',
          markerOffset: 2.2,
          interactionRadius: 3.5
        }
      }

      // 2. Collect magic wand
      if (!state.hasCollectedWand && !state.hasCompletedTransformation) {
        return {
          id: 'waterfall_wand',
          name: 'Enchanted Magic Wand',
          pos: new THREE.Vector3(0.0, 0.98, 37.5),
          instruction: 'Approach the table and collect the glowing magic wand',
          nearbyInstruction: 'Collect Magic Wand [K]',
          markerOffset: 1.6,
          interactionRadius: 2.7
        }
      }

      // 3. Exit through rear door to outdoor transformation point (Phase 3E.4.5)
      if (state.hasCollectedWand && !state.completedCheckpoints['outdoor_transformation'] && !state.hasCompletedTransformation) {
        return {
          id: 'outdoor_transformation',
          name: 'Magical Transformation Point',
          pos: new THREE.Vector3(0.0, 0.38, 47.0),
          instruction: 'Exit through the rear door to the outdoor transformation point',
          nearbyInstruction: 'Reach Transformation Point',
          markerOffset: 2.0,
          interactionRadius: 2.0
        }
      }

      // 4. Transform companion (at outdoor point, floor arrows suppressed during positioning and transformation)
      if (!state.hasCompletedTransformation) {
        return null
      }

      // 5. Talk to Queen Lara
      if (!state.hasCompletedLaraDialogue) {
        const laraPos = characterState.creator?.pos || new THREE.Vector3(0.0, 0.43, 49.0)
        return {
          id: 'lara_dialogue',
          name: 'Queen Lara',
          pos: new THREE.Vector3(laraPos.x, laraPos.y || 0.43, laraPos.z),
          instruction: 'Talk to Queen Lara to uncover your royal past',
          nearbyInstruction: 'Talk to Queen Lara [E]',
          markerOffset: 2.2,
          interactionRadius: 4.5
        }
      }

      // 6. Mountain trail to waterfall
      if (!state.completedCheckpoints['mountain_trail_1']) {
        return {
          id: 'mountain_trail_1',
          name: 'Mountain Trail',
          pos: new THREE.Vector3(0.8, 0.45, 50.0),
          instruction: 'Follow Queen Lara along the mountain trail',
          nearbyInstruction: 'Ascend Mountain Trail',
          markerOffset: 2.0,
          interactionRadius: 3.5
        }
      }

      // 7. Reach the waterfall
      if (!state.completedCheckpoints['waterfall_approach']) {
        return {
          id: 'waterfall_approach',
          name: 'Enchanted Waterfall',
          pos: new THREE.Vector3(0.0, 0.90, 67.5),
          instruction: 'Follow the mountain trail to the enchanted waterfall',
          nearbyInstruction: 'Approach Waterfall',
          markerOffset: 2.5,
          interactionRadius: 4.0
        }
      }

      // 8. Enter the hidden cavern behind the waterfall
      if (!state.completedCheckpoints['waterfall_secret_cave']) {
        return {
          id: 'waterfall_secret_cave',
          name: 'Secret Waterfall Cavern',
          pos: new THREE.Vector3(0.0, 0.96, 72.0),
          instruction: 'Pass through the waterfall curtain into the hidden cavern',
          nearbyInstruction: 'Enter Waterfall Cavern',
          markerOffset: 2.5,
          interactionRadius: 4.0
        }
      }

      // 9. Enter the departure portal to Harur Kingdom
      if (!state.consumedPortals?.['portal_harur_kingdom']) {
        return {
          id: 'portal_harur_kingdom',
          name: 'Portal to The Kingdom of Harur',
          pos: new THREE.Vector3(0.0, 1.0, 80.0),
          instruction: 'Step into the magical golden portal to return to the Kingdom of Harur',
          nearbyInstruction: 'Return to Harur Kingdom',
          markerOffset: 2.2,
          interactionRadius: 2.5
        }
      }
    }

    // Chapter 6: The Kingdom of Harur Navigation System (Phase 3F.1 Simplified Finale)
    if (state.currentChapterId === 6) {
      // Hide during reveal cinematic or when adventure is complete
      if (state.isHarurCinematicActive || state.isBirthdayRevealActive || state.harurMissionStep === 'CINEMATIC_BIRTHDAY_REVEAL' || state.harurMissionStep === 'ADVENTURE_COMPLETE' || state.isEndingScreenVisible) {
        return null
      }

      // Single authoritative destination: The Host along the royal red carpet
      if (!state.completedCheckpoints['harur_celebration_point']) {
        return {
          id: 'harur_celebration_point',
          name: 'The Host',
          pos: new THREE.Vector3(0.0, 0.65, 68.0),
          instruction: 'Meet the Host with Queen Lara',
          nearbyInstruction: 'Meet the Host',
          markerOffset: 2.2,
          interactionRadius: 2.5
        }
      }

      return null
    }

    if (step === 'AUDITORIUM_ENTRANCE' || step === 'WALK_TO_STAGE') {
      const p = characterState.player?.pos
      // If player is still in the central seating aisle approaching the stairs (Z > 5.2m)
      if (p && p.z > 5.2) {
        return {
          id: 'stairs',
          name: 'Stage Stairs',
          pos: new THREE.Vector3(0.0, 0.0, 5.2),
          instruction: 'Follow the central aisle towards the stage stairs',
          nearbyInstruction: 'Climb the stairs onto the stage',
          markerOffset: 1.8,
          interactionRadius: 2.0
        }
      }
      return {
        id: 'host',
        name: 'Meet Your Host',
        pos: new THREE.Vector3(0.6, 0.8, 0.2),
        instruction: 'Approach the Creator on stage to interact',
        nearbyInstruction: 'Click Host to Interact',
        markerOffset: 2.1,
        interactionRadius: 2.2
      }
    }

    if (step === 'WAIT_FOR_HOST_INTERACTION' || step === 'MANUAL_HOST_CLICK') {
      return {
        id: 'host',
        name: 'Talk to Host',
        pos: new THREE.Vector3(0.6, 0.8, 0.2),
        instruction: 'Click the Host on stage to begin your greeting',
        nearbyInstruction: 'Click Host or Press [E]',
        markerOffset: 2.1,
        interactionRadius: 5.0
      }
    }

    if (step === 'COLLECT_GOLDEN_KEY') {
      return {
        id: 'pedestal',
        name: 'Collect Golden Key',
        pos: new THREE.Vector3(5.2, 0.8, 2.0),
        instruction: 'Find the mysterious golden key on the velvet pedestal',
        nearbyInstruction: 'Press [E] to Collect Golden Key',
        markerOffset: 1.6,
        interactionRadius: 1.8
      }
    }

    if (step === 'UNLOCK_ADVENTURE_DOOR') {
      return {
        id: 'backstage_door',
        name: 'Unlock Adventure Door',
        pos: new THREE.Vector3(-10.8, 0.8, -3.5),
        instruction: 'Use the Golden Key to unlock the backstage door',
        nearbyInstruction: 'Press [E] to Unlock and Open Door',
        markerOffset: 2.2,
        interactionRadius: 2.0
      }
    }

    if (step === 'WALK_THROUGH_DOOR') {
      return {
        id: 'passage_exit',
        name: 'Enter the Passage',
        pos: new THREE.Vector3(-12.8, 0.8, -3.5),
        instruction: 'Walk through the door to begin your adventure.',
        nearbyInstruction: 'Walk through into Chapter 2',
        markerOffset: 2.0,
        interactionRadius: 1.6
      }
    }

    return null
  },

  // Interactive Stage Tutorial State (Phase 3A.6 Section 5 & 6)
  isTutorialModalOpen: false,
  tutorialSection: 'A', // 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'CONFIRM'
  openTutorialModal: () => set({ isTutorialModalOpen: true, introSequenceStep: 'GAME_TUTORIAL' }),
  closeTutorialModal: () => {
    const { hasGoldenKey, isBackstageDoorUnlocked, preInteractionStep } = get()
    let resumeStep = 'COLLECT_GOLDEN_KEY'
    let resumeObjective = 'Find the mysterious golden key on the velvet pedestal'
    if (isBackstageDoorUnlocked) {
      resumeStep = 'WALK_THROUGH_DOOR'
      resumeObjective = 'Walk through the door to begin your adventure.'
    } else if (hasGoldenKey) {
      resumeStep = 'UNLOCK_ADVENTURE_DOOR'
      resumeObjective = 'Use the Golden Key to unlock the backstage door'
    } else if (preInteractionStep) {
      resumeStep = preInteractionStep
    }
    set({
      isTutorialModalOpen: false,
      introSequenceStep: resumeStep,
      storyObjective: resumeObjective
    })
  },
  setTutorialSection: (sec) => set({ tutorialSection: sec }),

  confirmTutorial: () => {
    try {
      environmentalAudio.playKeyPickup()
    } catch { }

    const { hasGoldenKey, isBackstageDoorUnlocked, preInteractionStep } = get()
    let resumeStep = 'COLLECT_GOLDEN_KEY'
    let resumeObjective = 'Find the mysterious golden key on the velvet pedestal'

    if (isBackstageDoorUnlocked) {
      resumeStep = 'WALK_THROUGH_DOOR'
      resumeObjective = 'Walk through the door to begin your adventure.'
    } else if (hasGoldenKey) {
      resumeStep = 'UNLOCK_ADVENTURE_DOOR'
      resumeObjective = 'Use the Golden Key to unlock the backstage door'
    } else if (preInteractionStep && preInteractionStep !== 'WAIT_FOR_HOST_INTERACTION' && preInteractionStep !== 'WELCOME_CONVERSATION' && preInteractionStep !== 'GAME_TUTORIAL' && preInteractionStep !== 'ADVENTURE_MAP') {
      resumeStep = preInteractionStep
    }

    set({
      hasWelcomed: true,
      isTutorialCompleted: true,
      isTutorialModalOpen: false,
      isAdventureMapOpen: false,
      introSequenceStep: resumeStep,
      storyObjective: resumeObjective,
      cameraMode: 'thirdPerson'
    })
  },

  explainAgain: () => {
    set({
      tutorialSection: 'A',
      isTutorialModalOpen: true,
      isAdventureMapOpen: false,
      introSequenceStep: 'GAME_TUTORIAL',
      storyObjective: 'Review the adventure tutorial on the presentation screen'
    })
  },

  // Reusable Host Presentation Modes (Phase 3B.1 Section 5 & 7, Phase 3C.3.2 Hidden Host in intermediate chapters)
  currentHostMode: HOST_MODES.HIDDEN_HOST, // 'HOLOGRAM_HOST' | 'SCREEN_HOST' | 'PHYSICAL_HOST' | 'HIDDEN_HOST'
  setHostMode: (mode) => set({ currentHostMode: mode }),
  toggleHostPresentationMode: () => set((s) => ({
    currentHostMode: s.currentHostMode === HOST_MODES.HOLOGRAM_HOST ? HOST_MODES.SCREEN_HOST : HOST_MODES.HOLOGRAM_HOST
  })),

  // Checkpoint Guidance System (Phase 3B.1 Section 8 & 9)
  completedCheckpoints: {},
  activeCheckpoint: null,
  completeCheckpoint: (id) => set(s => ({ completedCheckpoints: { ...s.completedCheckpoints, [id]: true } })),
  isMovementLocked: false,
  setMovementLocked: (locked) => set({ isMovementLocked: locked }),

  reachCheckpoint: (checkpointId) => {
    const cp = CHAPTER_CHECKPOINTS[checkpointId]
    if (!cp) return
    const s = get()
    const { completedCheckpoints } = s
    // One-time automatic trigger
    if (completedCheckpoints[checkpointId]) return

    // Chapter 2 & Chapter 3 Strict Sequential Mission Gates (Phase 3C.3.1)
    if (checkpointId === 'city_memory' && !completedCheckpoints['city_arrival']) {
      return
    }
    if (checkpointId === 'city_departure' && !completedCheckpoints['city_memory']) {
      return
    }
    if (checkpointId === 'forest_wolf_encounter' && !completedCheckpoints['forest_arrival']) {
      return
    }
    if (checkpointId === 'forest_wolf_trusted' && !s.wolfTrustEarned) {
      return
    }
    if (checkpointId === 'forest_squirrel_guide' && (!s.wolfTrustEarned || !completedCheckpoints['forest_wolf_trusted'])) {
      return
    }
    if (checkpointId === 'forest_waterfall' && (!s.squirrelGuidanceCompleted || s.squirrelWaypointsCompleted < 6)) {
      return
    }
    if (checkpointId === 'forest_departure' && !completedCheckpoints['forest_waterfall']) {
      return
    }

    try {
      environmentalAudio.playSpeechChime('creator')
    } catch { }

    set({
      activeCheckpoint: cp,
      isMovementLocked: true,
      storyObjective: cp.dialogue
    })
  },

  confirmCheckpoint: () => {
    const { activeCheckpoint, completedCheckpoints } = get()
    if (!activeCheckpoint) return

    const newCompleted = { ...completedCheckpoints, [activeCheckpoint.id]: true }
    const isDep = activeCheckpoint.isDeparture

    if (isDep) {
      if (activeCheckpoint.id === 'city_departure' || (activeCheckpoint.chapterId === 2 && isDep)) {
        const updatedState = { ...get(), completedCheckpoints: newCompleted }
        const isC2Complete = checkChapter2Completion(updatedState)
        set({
          completedCheckpoints: newCompleted,
          activeCheckpoint: null,
          isMovementLocked: false,
          isChapter2Complete: isC2Complete,
          portalState: isC2Complete ? 'READY' : 'LOCKED',
          storyObjective: isC2Complete ? 'Enter the golden light to travel to the Mysterious Forest' : activeCheckpoint.nextObjective,
          navigationTarget: isC2Complete ? 'portal_mysterious_forest' : activeCheckpoint.nextNavigationTarget
        })
      } else if (activeCheckpoint.id === 'forest_departure' || (activeCheckpoint.chapterId === 3 && isDep)) {
        const updatedState = { ...get(), completedCheckpoints: newCompleted }
        const isC3Complete = checkChapter3Completion(updatedState)
        set({
          completedCheckpoints: newCompleted,
          activeCheckpoint: null,
          isMovementLocked: false,
          isChapter3Complete: isC3Complete,
          portalState: isC3Complete ? 'READY' : 'LOCKED',
          storyObjective: isC3Complete ? 'ENTER THE GOLDEN PORTAL' : activeCheckpoint.nextObjective,
          navigationTarget: isC3Complete ? 'portal_coastal_adventure' : activeCheckpoint.nextNavigationTarget
        })
      } else if (activeCheckpoint.id === 'coastal_departure' || (activeCheckpoint.chapterId === 4 && isDep)) {
        const updatedState = { ...get(), completedCheckpoints: newCompleted }
        const isC4Complete = checkChapter4Completion(updatedState)
        set({
          completedCheckpoints: newCompleted,
          activeCheckpoint: null,
          isMovementLocked: false,
          isChapter4Complete: isC4Complete,
          portalState: isC4Complete ? 'READY' : 'LOCKED',
          storyObjective: isC4Complete ? 'ENTER THE GOLDEN PORTAL' : activeCheckpoint.nextObjective,
          navigationTarget: isC4Complete ? 'portal_waterfall_adventure' : activeCheckpoint.nextNavigationTarget
        })
      } else {
        set({
          completedCheckpoints: newCompleted,
          activeCheckpoint: null,
          isMovementLocked: false,
          portalState: 'READY',
          storyObjective: activeCheckpoint.nextObjective || 'Enter the portal'
        })
      }
    } else {
      let nextObj = activeCheckpoint.nextObjective || 'Explore the world'
      let nextNav = activeCheckpoint.nextNavigationTarget || null
      let newPortalState = get().portalState
      let newChapter4Complete = get().isChapter4Complete

      if (activeCheckpoint.id === 'forest_arrival') {
        nextObj = 'Explore the woodland trail and meet the mysterious wolf'
      } else if (activeCheckpoint.id === 'forest_wolf_trusted') {
        nextObj = 'Meet the friendly squirrel guide in Squirrel Woodland'
      } else if (activeCheckpoint.id === 'forest_squirrel_guide') {
        nextObj = 'Follow the squirrel guide across the forest trail (0/6 guide points completed)'
      } else if (activeCheckpoint.id === 'forest_waterfall') {
        nextObj = 'Approach the forest departure clearing with your squirrel companion'
      } else if (activeCheckpoint.id === 'underwater_kingdom_scenic') {
        nextObj = 'ENTER THE GOLDEN PORTAL'
        nextNav = 'coastal_departure'
        const updatedState = { ...get(), completedCheckpoints: newCompleted }
        if (checkChapter4Completion(updatedState)) {
          newPortalState = 'READY'
          newChapter4Complete = true
        }
      }

      set({
        completedCheckpoints: newCompleted,
        activeCheckpoint: null,
        isMovementLocked: false,
        portalState: newPortalState,
        isChapter4Complete: newChapter4Complete,
        storyObjective: nextObj,
        navigationTarget: nextNav
      })
    }
  },

  replayCheckpointInstructions: (checkpointId) => {
    const cp = CHAPTER_CHECKPOINTS[checkpointId]
    if (!cp) return
    try {
      environmentalAudio.playSpeechChime('creator')
    } catch { }
    set({
      activeCheckpoint: cp,
      isMovementLocked: true
    })
  },

  // Teleportation Portal System (Phase 3B.1, Phase 3C.3, Phase 3C.3.1 Single-Use Portals)
  portalState: 'LOCKED', // 'LOCKED' | 'ACTIVATING' | 'READY' | 'TELEPORTING' | 'COMPLETED'
  isTeleporting: false,
  enterTeleportationPortal: ({ destinationChapterId, destinationName, arrivalKey, sourcePortalId }) => {
    const state = get()
    if (state.isTeleporting) return

    const sourceChapter = state.currentChapterId
    const targetId = destinationChapterId || (sourceChapter + 1)
    if (targetId > sourceChapter && !state.canAdvanceToChapter(targetId)) {
      console.warn(`[StoryGate] Teleportation to Chapter ${targetId} blocked: chapter ${sourceChapter} incomplete.`)
      return
    }

    const pId = sourcePortalId || (sourceChapter === 2 ? 'city_to_forest_portal' : (sourceChapter === 3 ? 'forest_to_coastal_portal' : (sourceChapter === 4 ? 'coastal_to_waterfall_portal' : `portal_ch_${sourceChapter}`)))

    try {
      environmentalAudio.playChapterCompletion()
    } catch { }

    const transTitle = destinationName
      ? `CHAPTER ${targetId === 6 ? 'VI' : (targetId === 5 ? 'V' : (targetId === 4 ? 'IV' : (targetId === 3 ? 'III' : targetId)))} — ${destinationName.toUpperCase()}`
      : `CHAPTER ${targetId}`

    set({
      portalState: 'TELEPORTING',
      isTeleporting: true,
      isMovementLocked: true,
      chapterTransitionOverlay: {
        visible: true,
        title: transTitle,
        subtitle: targetId === 6
          ? 'The Royal Homeland & Grand Celebration'
          : (targetId === 5
            ? 'The Roaring Cascades & Queen Lara Transformation'
            : (targetId === 4 ? 'Setting Sail to Horizons & Coastal Wonder' : (targetId === 3 ? 'Whispering Canopies & Ancient Paths' : 'Neon Trails & Shadows'))),
        loadingMessage: targetId === 6 ? 'Entering The Kingdom of Harur...' : (targetId === 5 ? 'Entering The Enchanted Waterfall...' : 'Entering New Realm...'),
        isGoldenLight: true,
        opacity: 1
      }
    })

    // Cinematic teleportation fade
    setTimeout(() => {
      try {
        environmentalAudio.stopRainAmbience?.()
        environmentalAudio.stopForestAmbience?.()
      } catch { }

      const arrival = CHAPTER_ARRIVAL_POINTS[arrivalKey] || {
        playerSpawn: new THREE.Vector3(0, 0.05, 2.0),
        initialObjective: targetId === 3 ? 'Explore the woodland trail' : 'Explore your surroundings'
      }

      characterState.player.pos.copy(arrival.playerSpawn)
      characterState.player.speed = 0
      characterState.player.yaw = arrival.playerYaw || 0

      // Consumed source portal permanently recorded (Section 7)
      const updatedConsumed = { ...(get().consumedPortals || {}), [pId]: true }

      set({
        currentChapterId: targetId,
        consumedPortals: updatedConsumed,
        portalState: 'LOCKED', // Destination departure portal begins LOCKED
        isTeleporting: false,
        isMovementLocked: false,
        movementMode: 'LAND',
        isDiving: false,
        hasDivedIntoOcean: false,
        isBoatVoyageActive: false,
        isSquirrelCompanion: state.hasCompletedTransformation ? false : (targetId >= 4 ? true : state.isSquirrelCompanion),
        activeCompanion: state.hasCompletedTransformation ? 'LARA' : (targetId >= 4 ? 'SQUIRREL' : (state.activeCompanion || 'NONE')),
        isChapter1Complete: targetId > 1 ? true : state.isChapter1Complete,
        isChapter2Complete: targetId > 2 ? true : state.isChapter2Complete,
        isChapter3Complete: targetId > 3 ? true : state.isChapter3Complete,
        isChapter4Complete: targetId > 4 ? true : state.isChapter4Complete,
        isChapter5Complete: targetId > 5 ? true : state.isChapter5Complete,
        cameraMode: 'thirdPerson', // Restore authoritative thirdPerson follow mode (Section 16)
        isCinematicLetterbox: false,
        cameraResetTrigger: Date.now(), // Snap camera behind player
        storyObjective: arrival.initialObjective || 'Explore your new surroundings',
        doorInteractionPrompt: null,
        keyInteractionPrompt: false,
        interactionPromptVisible: false,
        introSequenceStep: 'CHAPTER_ACTIVE',
        arrivalEffectActive: true // Section 8: Trigger arrival effect
      })

      // Destination arrival effect automatically disappears after 2.5s (Section 8)
      setTimeout(() => {
        set({ arrivalEffectActive: false })
      }, 2500)

      setTimeout(() => {
        set({
          chapterTransitionOverlay: { visible: false, title: '', subtitle: '', isGoldenLight: false, opacity: 0 }
        })
      }, 1000)
    }, 1800)
  },

  // Seamless Chapter Transitions (Phase 3B.1 Section 4)
  chapterTransitionOverlay: { visible: false, title: '', subtitle: '', isGoldenLight: false, opacity: 0 },
  startSeamlessChapterTransition: (fromChapter, toChapter) => {
    const state = get()
    if (state.chapterTransitionOverlay?.visible) return

    try {
      environmentalAudio.playDoorOpen()
      environmentalAudio.stopMusic()
    } catch { }

    set({
      isMovementLocked: true,
      chapterTransitionOverlay: {
        visible: true,
        title: 'CHAPTER II — CITY ESCAPE',
        subtitle: 'Beyond the Velvet Curtain',
        isGoldenLight: true,
        opacity: 1
      }
    })

    setTimeout(() => {
      characterState.player.pos.set(0, 0.05, 2.0)
      characterState.player.speed = 0
      characterState.player.yaw = 0
      characterState.interaction.status = 'IDLE'
      characterState.interaction.type = null

      try {
        environmentalAudio.playCityRainAmbience()
      } catch { }

      set({
        currentChapterId: toChapter || 2,
        isChapter1Complete: true,
        isMovementLocked: false,
        currentHostMode: HOST_MODES.HOLOGRAM_HOST,
        storyObjective: 'Meet your virtual guide at the city arrival checkpoint',
        doorInteractionPrompt: null,
        keyInteractionPrompt: false,
        interactionPromptVisible: false,
        introSequenceStep: 'CHAPTER_ACTIVE'
      })

      // Trigger Checkpoint 1 automatically
      setTimeout(() => {
        get().reachCheckpoint('city_arrival')
      }, 500)

      setTimeout(() => {
        set({
          chapterTransitionOverlay: { visible: false, title: '', subtitle: '', isGoldenLight: false, opacity: 0 }
        })
      }, 1000)
    }, 1400)
  },

  // Chapter 2 Transition Modal State (Legacy Modal Kept for Backward Compatibility)
  isChapter2ModalOpen: false,
  triggerChapter2Transition: () => {
    get().startSeamlessChapterTransition(1, 2)
  },
  closeChapter2Modal: () => set({ isChapter2ModalOpen: false }),

  transitionToChapter2: () => {
    get().startSeamlessChapterTransition(1, 2)
  },

  // Chapter 3 Transition Modal State (Phase 3B)
  isChapter3ModalOpen: false,
  triggerChapter3Transition: () => {
    get().enterTeleportationPortal({
      destinationChapterId: 3,
      destinationName: 'The Mysterious Forest',
      arrivalKey: 'forest_trail_arrival'
    })
  },
  closeChapter3Modal: () => set({ isChapter3ModalOpen: false }),

  // Chapter 2 City Missions & Memory State
  cityMissionStep: 'EXPLORE_CITY',
  setCityMissionStep: (step) => set({ cityMissionStep: step }),
  hasDiscoveredCityMemory: false,
  isCityMemoryModalOpen: false,
  openCityMemoryModal: () => {
    try {
      environmentalAudio.playMemoryChime()
    } catch { }
    set({ isCityMemoryModalOpen: true, hasDiscoveredCityMemory: true })
  },
  closeCityMemoryModal: () => set({ isCityMemoryModalOpen: false }),
  isChapter2Complete: false,

  // Chapter 3 Forest State (Phase 3C & Phase 3C.3 Strict Sequential Progression)
  isChapter3Complete: false,
  wolfTrustEarned: false,
  wolfTrustNotification: false,
  isSquirrelCompanion: false,
  squirrelEncountered: false,
  squirrelGuidanceActive: false,
  squirrelWaypointsCompleted: 0,
  squirrelGuidanceCompleted: false,
  squirrelGuidanceNotification: false,

  // Chapter 4 Coastal & Underwater State (Phase 3D & Phase 3D.1)
  isChapter4Complete: false,
  movementMode: getInitialMovementMode(), // 'LAND' | 'BOAT_DECK' | 'DIVING_TRANSITION' | 'SWIMMING' | 'TELEPORTING'
  setMovementMode: (mode) => set({ movementMode: mode }),
  isBoatVoyageActive: false,
  setBoatVoyageActive: (active) => set({ isBoatVoyageActive: active }),
  boatPositionZ: 31.0,
  setBoatPositionZ: (z) => set({ boatPositionZ: z }),
  boatProgress: 0,
  setBoatProgress: (prog) => set({ boatProgress: prog }),
  boatLifecycle: 'DOCKED', // 'DOCKED' | 'BOARDING' | 'DEPARTING' | 'CRUISING' | 'APPROACHING_DESTINATION' | 'ARRIVED' | 'DIVING_READY'
  setBoatLifecycle: (lc) => set({ boatLifecycle: lc }),
  isDiving: false,
  hasDivedIntoOcean: false,
  setDiving: (val) => set({ isDiving: val, hasDivedIntoOcean: val ? true : get().hasDivedIntoOcean }),
  completeChapter4: () => {
    const s = get()
    const isComplete = checkChapter4Completion(s)
    if (isComplete) {
      set({
        isChapter4Complete: true,
        portalState: 'READY',
        storyObjective: 'ENTER THE GOLDEN PORTAL'
      })
    }
  },

  // Chapter 5: The Enchanted Waterfall & Queen Lara State (Phase 3E)
  isChapter5Complete: false,
  activeCompanion: 'SQUIRREL', // 'SQUIRREL' | 'LARA' | 'NONE'
  hasCollectedWand: false,
  isWandEquipped: false,
  isSquirrelPreparedForTransform: false,
  isTransformationActive: false,
  hasCompletedTransformation: false,
  hasCompletedLaraDialogue: false,
  isLaraConversationActive: false,
  laraCameraReady: false,
  laraDialogueIndex: 0,
  transformationNotification: false,
  wandCollectedNotification: false,
  dismissWandCollectedNotification: () => set({ wandCollectedNotification: false }),
  transformationState: 'WAND_AVAILABLE',
  setTransformationState: (state) => set({ transformationState: state }),
  collectMagicWand: () => {
    const s = get()
    if (s.hasCollectedWand) return
    set({
      hasCollectedWand: true,
      isWandEquipped: true,
      wandCollectedNotification: true,
      isSquirrelPreparedForTransform: false,
      transformationState: 'WAND_COLLECTED',
      completedCheckpoints: { ...s.completedCheckpoints, waterfall_wand: true },
      storyObjective: 'Exit through the rear door to the outdoor transformation point.'
    })
  },
  startTransformation: () => {
    const s = get()
    if (!s.hasCollectedWand || s.hasCompletedTransformation || s.isTransformationActive) return
    set({
      transformationState: 'TRANSFORMING',
      isTransformationActive: true,
      isMovementLocked: true
    })
  },
  completeTransformation: () => {
    const s = get()
    if (s.hasCompletedTransformation) return
    set({
      transformationState: 'TRANSFORMATION_COMPLETE',
      isTransformationActive: false,
      isMovementLocked: false,
      hasCompletedTransformation: true,
      activeCompanion: 'LARA',
      isSquirrelCompanion: false,
      isWandEquipped: false,
      isWandUsed: true,
      transformationNotification: true,
      completedCheckpoints: {
        ...s.completedCheckpoints,
        waterfall_cottage: true,
        waterfall_wand: true,
        outdoor_transformation: true,
        squirrel_transformation: true
      },
      storyObjective: 'Talk to Queen Lara.'
    })
  },
  dismissTransformationNotification: () => set({ transformationNotification: false }),
  startLaraConversation: () => {
    const s = get()
    if (!s.hasCompletedTransformation) return
    set({
      isLaraConversationActive: true,
      laraCameraReady: false,
      laraDialogueIndex: 0,
      isMovementLocked: true
    })
  },
  nextLaraDialogue: () => {
    const s = get()
    set({ laraDialogueIndex: Math.min(s.laraDialogueIndex + 1, 6) })
  },
  completeLaraConversation: () => {
    const s = get()
    set({
      isLaraConversationActive: false,
      laraCameraReady: false,
      isMovementLocked: false,
      hasCompletedLaraDialogue: true,
      portalState: 'READY',
      completedCheckpoints: {
        ...s.completedCheckpoints,
        lara_dialogue: true,
        waterfall_cottage_exit: true
      },
      storyObjective: 'Follow Queen Lara to the mountain trail and waterfall cave.'
    })
  },

  // Chapter 6: Kingdom of Harur & Grand Finale State (Phase 3F.1 Simplified Finale)
  harurMissionStep: 'WALK_WITH_QUEEN_LARA',
  setHarurMissionStep: (step) => set({ harurMissionStep: step }),
  isBirthdayRevealActive: false,
  hasCompletedBirthdayReveal: false,

  triggerHarurBirthdayReveal: () => {
    const s = get()
    if (s.isBirthdayRevealActive || s.hasCompletedBirthdayReveal) return
    set({
      isBirthdayRevealActive: true,
      hasCompletedBirthdayReveal: true,
      isMovementLocked: true,
      harurMissionStep: 'CINEMATIC_BIRTHDAY_REVEAL',
      completedCheckpoints: {
        ...s.completedCheckpoints,
        harur_celebration_point: true
      },
      storyObjective: 'HAPPY BIRTHDAY, KING OF HARUR! YOUR ADVENTURE IS COMPLETE!'
    })
  },
  completeHarurBirthdayReveal: () => {
    set({
      harurMissionStep: 'ADVENTURE_COMPLETE'
    })
  },

  isHostConversationActive: false,
  hostDialogueIndex: 0,
  hasCompletedHostReunion: true,
  isCakeCut: false,
  isLaraWishActive: false,
  laraWishIndex: 0,
  hasCompletedLaraWish: false,
  isHostWishActive: false,
  hostWishIndex: 0,
  hasCompletedHostWish: false,
  isFireworksActive: false,
  isEndingScreenVisible: false,
  isHarurCinematicActive: false,

  startHostReunionConversation: () => {
    set({
      isHostConversationActive: true,
      hostDialogueIndex: 0,
      isMovementLocked: true,
      harurMissionStep: 'REACH_HOST'
    })
  },
  completeHostReunionConversation: () => {
    const s = get()
    set({
      isHostConversationActive: false,
      isMovementLocked: false,
      hasCompletedHostReunion: true,
      harurMissionStep: 'HOST_WELCOME_COMPLETE',
      completedCheckpoints: { ...s.completedCheckpoints, harur_host_reunion: true },
      storyObjective: 'Enter the Grand Birthday Celebration Hall with Queen Lara and Host.'
    })
  },
  cutBirthdayCake: () => {
    const s = get()
    if (s.isCakeCut) return
    set({
      isCakeCut: true,
      isMovementLocked: true,
      harurMissionStep: 'CUT_BIRTHDAY_CAKE',
      completedCheckpoints: { ...s.completedCheckpoints, harur_cake_cut: true },
      storyObjective: 'Celebrate your birthday with Queen Lara and the Host!'
    })
  },
  startLaraBirthdayWish: () => {
    set({
      isLaraWishActive: true,
      laraWishIndex: 0,
      isMovementLocked: true,
      harurMissionStep: 'LARA_BIRTHDAY_WISH'
    })
  },
  completeLaraBirthdayWish: () => {
    set({
      isLaraWishActive: false,
      hasCompletedLaraWish: true
    })
  },
  startHostBirthdayWish: () => {
    set({
      isHostWishActive: true,
      hostWishIndex: 0,
      isMovementLocked: true,
      harurMissionStep: 'HOST_BIRTHDAY_WISH'
    })
  },
  completeHostBirthdayWish: () => {
    set({
      isHostWishActive: false,
      hasCompletedHostWish: true
    })
  },
  startFireworksFinale: () => {
    set({
      isFireworksActive: true,
      isMovementLocked: true,
      harurMissionStep: 'GRAND_FIREWORKS',
      storyObjective: 'HAPPY BIRTHDAY, KING OF HARUR! YOUR ADVENTURE IS COMPLETE!'
    })
  },
  showEndingScreen: () => {
    set({
      isEndingScreenVisible: true,
      harurMissionStep: 'ADVENTURE_COMPLETE'
    })
  },
  exploreHarurKingdom: () => {
    set({
      isEndingScreenVisible: false,
      isMovementLocked: false,
      isFireworksActive: false,
      storyObjective: 'Explore the Kingdom of Harur freely with Queen Lara.'
    })
  },
  replayBirthdayCelebration: () => {
    set({
      isEndingScreenVisible: false,
      isFireworksActive: false,
      isCakeCut: false,
      isLaraWishActive: false,
      hasCompletedLaraWish: false,
      isHostWishActive: false,
      hasCompletedHostWish: false,
      isMovementLocked: false,
      harurMissionStep: 'REACH_CAKE_TABLE',
      storyObjective: 'Approach the birthday celebration table with Queen Lara and the Host.'
    })
  },

  earnWolfTrust: () => {
    const { wolfTrustEarned, completedCheckpoints } = get()
    if (wolfTrustEarned) return

    try {
      environmentalAudio.playWolfHowl?.()
      environmentalAudio.playMemoryChime?.()
    } catch { }

    const newCompleted = {
      ...completedCheckpoints,
      'forest_wolf_encounter': true,
      'wolf_safe_spot': true
    }

    set({
      wolfTrustEarned: true,
      wolfTrustNotification: true,
      completedCheckpoints: newCompleted,
      isMovementLocked: true,
      storyObjective: 'WOLF TRUST EARNED!'
    })

    // Materialize Virtual Host with next mission clue
    setTimeout(() => {
      const cp = CHAPTER_CHECKPOINTS['forest_wolf_trusted']
      if (cp) {
        set({
          activeCheckpoint: cp,
          isMovementLocked: true,
          wolfTrustNotification: false,
          storyObjective: cp.dialogue
        })
      }
    }, 1800)
  },

  startSquirrelGuidance: () => {
    const s = get()
    if (!s.wolfTrustEarned || !s.completedCheckpoints['forest_wolf_trusted']) return
    if (s.squirrelGuidanceActive || s.squirrelGuidanceCompleted) return

    set({
      squirrelEncountered: true,
      squirrelGuidanceActive: true,
      squirrelWaypointsCompleted: 0,
      storyObjective: 'Follow the squirrel guide across the forest trail (0/6 guide points completed)'
    })
  },

  updateSquirrelWaypoint: (wpIdx) => {
    const s = get()
    if (!s.squirrelGuidanceActive) return
    const completedCount = Math.max(s.squirrelWaypointsCompleted || 0, wpIdx)
    set({
      squirrelWaypointsCompleted: completedCount,
      storyObjective: `Follow the squirrel guide across the forest trail (${completedCount}/6 guide points completed)`
    })
  },

  completeSquirrelGuidance: () => {
    const s = get()
    if (s.squirrelGuidanceCompleted) return

    try {
      environmentalAudio.playMemoryChime?.()
    } catch { }

    set({
      isSquirrelCompanion: true,
      squirrelGuidanceActive: false,
      squirrelWaypointsCompleted: 6,
      squirrelGuidanceCompleted: true,
      squirrelGuidanceNotification: true,
      completedCheckpoints: {
        ...s.completedCheckpoints,
        'forest_squirrel_guide': true
      },
      storyObjective: 'Explore the beautiful waterfall and cross the wooden bridge with your new companion.'
    })

    setTimeout(() => {
      set({ squirrelGuidanceNotification: false })
    }, 3500)
  },

  completeChapter3: () => {
    const s = get()
    const isComplete = checkChapter3Completion(s)
    if (isComplete) {
      set({
        isChapter3Complete: true,
        portalState: 'READY',
        storyObjective: 'ENTER THE GOLDEN PORTAL'
      })
    }
  },
  forestMemoriesDiscovered: {},
  isForestMemoryModalOpen: false,
  activeForestMemory: null,
  openForestMemoryModal: (memory) => {
    try {
      environmentalAudio.playMemoryChime()
    } catch { }
    set((s) => ({
      isForestMemoryModalOpen: true,
      activeForestMemory: memory,
      forestMemoriesDiscovered: { ...s.forestMemoriesDiscovered, [memory.id]: true }
    }))
  },
  closeForestMemoryModal: () => set({ isForestMemoryModalOpen: false, activeForestMemory: null }),

  storyObjective: 'Find the mysterious golden key',
  setStoryObjective: (obj) => set({ storyObjective: obj }),
  inventory: [],
  hasGoldenKey: false,
  isBackstageDoorUnlocked: false,
  isBackstageDoorOpen: false,
  keyInteractionPrompt: false,
  doorInteractionPrompt: null, // null | 'inspect_locked' | 'unlock_ready' | 'open_ready'
  keyDiscoveryNotification: null,
  chapterCompletionNotification: null,
  isOpeningCinematicActive: false,
  isChapter1Complete: false,

  pickupGoldenKey: () => {
    const { hasGoldenKey, isTutorialCompleted } = get()
    if (hasGoldenKey || !isTutorialCompleted) return
    environmentalAudio.playKeyPickup()
    set({
      hasGoldenKey: true,
      inventory: ['golden_key'],
      introSequenceStep: 'UNLOCK_ADVENTURE_DOOR',
      storyObjective: 'Unlock the backstage exit door',
      keyInteractionPrompt: false,
      keyDiscoveryNotification: {
        title: 'Mysterious Golden Key Discovered',
        message: 'An antique brass key engraved with an insignia: "The backstage passage awaits the curious soul."'
      }
    })
  },

  unlockBackstageDoor: () => {
    const { hasGoldenKey, isBackstageDoorUnlocked } = get()
    if (!hasGoldenKey || isBackstageDoorUnlocked) return

    environmentalAudio.playDoorUnlock()
    setTimeout(() => environmentalAudio.playDoorOpen(), 380)

    set({
      isBackstageDoorUnlocked: true,
      isBackstageDoorOpen: true,
      introSequenceStep: 'WALK_THROUGH_DOOR',
      storyObjective: 'Walk through the door to begin your adventure.',
      doorInteractionPrompt: null,
      chapterCompletionNotification: {
        title: 'Backstage Door Unlocked',
        message: 'The heavy wooden door swings open, revealing an illuminated corridor. Walk through the door to begin your adventure.'
      }
    })
  },

  // Adventure Map Modal State (Phase 3A.1 & Phase 3A.8.2)
  isAdventureMapOpen: false,
  openAdventureMap: () => set({ isAdventureMapOpen: true }),
  openAdventureMapFromTutorial: () => {
    try {
      environmentalAudio.playKeyPickup()
    } catch { }
    set({
      isTutorialModalOpen: false,
      isAdventureMapOpen: true,
      introSequenceStep: 'ADVENTURE_MAP',
      storyObjective: 'Review your 11-Chapter Adventure Map and confirm readiness'
    })
  },
  closeAdventureMap: () => {
    try {
      environmentalAudio.playKeyPickup()
    } catch { }
    characterState.interaction.status = 'IDLE'
    characterState.interaction.type = null
    characterState.interaction.progress = 0
    characterState.interaction.weight = 0
    characterState.interaction.aligned = false
    const { isTutorialCompleted } = get()
    set({
      isAdventureMapOpen: false,
      isOpeningCinematicActive: false,
      isCinematicLetterbox: false,
      cameraMode: 'thirdPerson',
      introSequenceStep: isTutorialCompleted ? get().introSequenceStep : 'COLLECT_GOLDEN_KEY'
    })
  },

  // Audience Living Behavior State (Phase 3A.1)
  isAudienceClapping: false,
  triggerAudienceApplause: (durationSec = 6) => {
    set({ isAudienceClapping: true })
    try {
      environmentalAudio.playAudienceApplause(durationSec)
    } catch { }
    setTimeout(() => {
      set({ isAudienceClapping: false })
    }, durationSec * 1000)
  },

  skipOpeningCinematic: () => {
    try {
      environmentalAudio.stopMusic()
    } catch { }
    get().completeInteraction()
    characterState.player.pos.set(0, 0.8, 1.2)
    characterState.player.speed = 0
    characterState.player.yaw = 0
    characterState.creator.pos.set(0.6, 0.8, 0.2)
    characterState.creator.speed = 0
    characterState.creator.yaw = 0
    characterState.interaction.status = 'IDLE'
    characterState.interaction.type = null
    set({
      isOpeningCinematicActive: false,
      isCinematicLetterbox: false,
      isTutorialModalOpen: true,
      tutorialSection: 'A',
      introSequenceStep: 'GAME_TUTORIAL',
      cameraMode: 'thirdPerson',
      storyObjective: 'Review the adventure tutorial on the presentation screen'
    })
  },

  dismissKeyDiscovery: () => set({ keyDiscoveryNotification: null }),
  dismissChapterCompletion: () => set({ chapterCompletionNotification: null }),

  isDevMode: false,
  toggleDevMode: () => set((s) => ({ isDevMode: !s.isDevMode })),

  // Loading State
  hasStarted: false,
  loadingProgress: 100,
  startExperience: () => set({ hasStarted: true, isCustomizing: true }),
  setLoadingProgress: (progress) => set({ loadingProgress: progress }),

  // Controls UI State
  showControlsModal: false,
  setShowControlsModal: (show) => set({ showControlsModal: show }),

  // Mobile virtual joystick & button inputs
  mobileMovement: { x: 0, y: 0 },
  setMobileMovement: (movement) => set({ mobileMovement: movement }),
  mobileJump: false,
  setMobileJump: (jumping) => set({ mobileJump: jumping })
}))

/**
 * Sanitizes and restores Chapter 5 state from existing saves (Phase 3E.4).
 * Recovers transformation and dialogue progression without replaying.
 */
export function sanitizeChapter5SaveState(rawState) {
  const isTransformed = Boolean(rawState?.hasCompletedTransformation)
  const isDialogueDone = Boolean(rawState?.hasCompletedLaraDialogue)
  const checkpoints = { ...(rawState?.completedCheckpoints || {}) }

  if (isTransformed) {
    checkpoints.waterfall_cottage = true
    checkpoints.waterfall_wand = true
    checkpoints.outdoor_transformation = true
    checkpoints.squirrel_transformation = true
  }
  if (isDialogueDone) {
    checkpoints.lara_dialogue = true
    checkpoints.waterfall_cottage_exit = true
  }

  let objective = rawState?.storyObjective || 'Follow the riverside trail to the mysterious wooden cottage'
  if (isTransformed && !isDialogueDone) {
    objective = 'Talk to Queen Lara.'
  } else if (isDialogueDone) {
    if (checkpoints.waterfall_secret_cave) {
      objective = 'Step into the magical golden portal to return to the Kingdom of Harur.'
    } else if (checkpoints.waterfall_approach) {
      objective = 'Pass through the waterfall curtain into the hidden cavern.'
    } else {
      objective = 'Follow Queen Lara to the mountain trail and waterfall cave.'
    }
  } else if (rawState?.hasCollectedWand) {
    if (checkpoints.outdoor_transformation) {
      objective = 'Use the enchanted wand on your companion.'
    } else {
      objective = 'Exit through the rear door to the outdoor transformation point.'
    }
  }

  return {
    ...rawState,
    currentChapterId: 5,
    movementMode: 'LAND',
    isDiving: false,
    hasDivedIntoOcean: false,
    isBoatVoyageActive: false,
    transformationState: isTransformed
      ? 'TRANSFORMATION_COMPLETE'
      : (rawState?.hasCollectedWand
        ? (checkpoints.outdoor_transformation ? 'TRANSFORMATION_READY' : 'WAND_COLLECTED')
        : 'WAND_AVAILABLE'),
    isWandEquipped: false,
    isWandUsed: isTransformed ? true : Boolean(rawState?.isWandUsed),
    activeCompanion: isTransformed ? 'LARA' : 'SQUIRREL',
    isSquirrelCompanion: !isTransformed,
    hasCompletedTransformation: isTransformed,
    hasCompletedLaraDialogue: isDialogueDone,
    completedCheckpoints: checkpoints,
    storyObjective: objective
  }
}

/**
 * Sanitizes and restores Chapter 6 state from existing saves (Phase 3F.1 Simplified Finale).
 * Safely migrates existing saves to the streamlined royal arrival & birthday reveal sequence.
 */
export function sanitizeChapter6SaveState(rawState) {
  const checkpoints = { ...(rawState?.completedCheckpoints || {}) }
  checkpoints.harur_arrival = true

  const isComplete = rawState?.harurMissionStep === 'ADVENTURE_COMPLETE' ||
    rawState?.harurMissionStep === 'CINEMATIC_BIRTHDAY_REVEAL' ||
    Boolean(rawState?.isCakeCut) ||
    Boolean(rawState?.hasCompletedHostWish) ||
    Boolean(rawState?.hasCompletedBirthdayReveal)

  let missionStep = 'WALK_WITH_QUEEN_LARA'
  let objective = 'Meet the Host with Queen Lara'

  if (isComplete) {
    missionStep = 'ADVENTURE_COMPLETE'
    checkpoints.harur_celebration_point = true
    objective = 'HAPPY BIRTHDAY, KING OF HARUR! YOUR ADVENTURE IS COMPLETE!'
  }

  // Ensure Player and companion coordinates are safely validated in Chapter 6 bounds
  let safePlayerPos = new THREE.Vector3(0.0, 0.05, 2.0)
  if (rawState?.characterState?.player?.pos) {
    const rawP = rawState.characterState.player.pos
    if (typeof rawP.x === 'number' && typeof rawP.z === 'number' && !isNaN(rawP.x) && !isNaN(rawP.z)) {
      if (rawP.z >= -2.0 && rawP.z <= 74.0 && Math.abs(rawP.x) <= 12.0) {
        safePlayerPos.set(rawP.x, getHarurGroundHeight(rawP.x, rawP.z), rawP.z)
      }
    }
  }

  if (isComplete) {
    safePlayerPos.set(0.0, 0.65, 68.5)
  }

  if (characterState.player) {
    characterState.player.pos.copy(safePlayerPos)
    characterState.player.speed = 0
    characterState.player.yaw = isComplete ? Math.PI : 0
  }

  if (characterState.creator) {
    characterState.creator.pos.set(-1.5, 0.65, 69.0)
    characterState.creator.yaw = Math.PI
    characterState.creator.speed = 0
  }

  if (characterState.companion) {
    characterState.companion.pos.set(safePlayerPos.x + 1.2, safePlayerPos.y, safePlayerPos.z)
    characterState.companion.yaw = isComplete ? Math.PI : 0
    characterState.companion.speed = 0
  }

  return {
    ...rawState,
    currentChapterId: 6,
    movementMode: 'LAND',
    isDiving: false,
    hasDivedIntoOcean: false,
    isBoatVoyageActive: false,
    activeCompanion: 'LARA',
    isSquirrelCompanion: false,
    hasCompletedTransformation: true,
    hasCompletedLaraDialogue: true,
    harurMissionStep: missionStep,
    isBirthdayRevealActive: isComplete,
    hasCompletedBirthdayReveal: isComplete,
    isCakeCut: isComplete,
    hasCompletedHostReunion: true,
    completedCheckpoints: checkpoints,
    storyObjective: objective,
    cameraMode: 'thirdPerson',
    isHarurCinematicActive: false,
    isTeleporting: false,
    chapterTransitionOverlay: { visible: false, title: '', subtitle: '', isGoldenLight: false, opacity: 0 }
  }
}

