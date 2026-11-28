import React, { useState, useEffect } from 'react'
import {
  Activity,
  Eye,
  Camera,
  Bone,
  Wind,
  Gauge,
  ChevronDown,
  ChevronUp,
  Footprints,
  AlertTriangle,
  Sparkles,
  Zap,
  ArrowUpCircle,
  Hand,
  Heart,
  Smile,
  Navigation,
  Trophy,
  Coffee,
  UserCheck,
  Bot,
  RotateCcw,
  Users,
  MessageSquare,
  Handshake,
  Gift,
  Volume2,
  Play,
  Pause,
  StepForward,
  ExternalLink,
  Layers
} from 'lucide-react'
import { useGameState, characterState } from '../../state/useGameState'
import { speechLipSync } from '../../utils/speechLipSync'
import { RECOMMENDED_FREE_ANIMATIONS } from '../../utils/motionRetargeting'

/**
 * Safe numeric formatter that strictly guards against undefined, null, NaN or infinite values.
 * Returns a clean placeholder ('--') when a measurement is unavailable instead of fabricating false zero readings.
 */
function formatNum(val, decimals = 1, placeholder = '--') {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val.toFixed(decimals)
  }
  return placeholder
}

export default function AvatarDebugPanel() {
  const {
    showDebugPanel,
    setShowDebugPanel,
    isCustomizing,
    // Dual Avatar Selection & Companion AI (Phase 2B)
    selectedAvatar = 'player',
    setSelectedAvatar,
    cameraTarget = 'player',
    setCameraTarget,
    companionAIEnabled = true,
    toggleCompanionAI,
    resetPositionsRequested,
    requestResetPositions,
    // Locomotion & Animation States
    playerAnimState,
    setPlayerAnimState,
    creatorAnimState,
    setCreatorAnimState,
    debugAnimState = 'auto',
    setDebugAnimState,
    debugWalkSpeed = 1.0,
    setDebugWalkSpeed,
    debugCameraPreset = 'normal',
    setDebugCameraPreset,
    // Skeleton Helpers
    showSkeletonHelper = false,
    toggleSkeletonHelper,
    showSkeletonHelperPlayer = false,
    toggleSkeletonHelperPlayer,
    showSkeletonHelperCreator = false,
    toggleSkeletonHelperCreator,
    // Telemetry & polish
    showFootDebug = false,
    toggleFootDebug,
    showCollisionDebug = false,
    toggleCollisionDebug,
    toggleLabMode,
    debugBlinkSlider = 0,
    setDebugBlinkSlider,
    debugBreathingActive = true,
    toggleDebugBreathing,
    debugKneeFlexion = 1.0,
    setDebugKneeFlexion,
    debugArmSwing = 1.0,
    setDebugArmSwing,
    debugElbowBend = 1.0,
    setDebugElbowBend,
    debugFootClearance = 7.0,
    setDebugFootClearance,
    debugRunSpeed = 3.2,
    setDebugRunSpeed,
    debugSprintSpeed = 4.5,
    setDebugSprintSpeed,
    debugRunCadence = 1.0,
    setDebugRunCadence,
    debugRunArmSwing = 1.0,
    setDebugRunArmSwing,
    debugForwardLean = 1.0,
    setDebugForwardLean,
    shiftSprintMode = 'run',
    setShiftSprintMode,
    // Jump & Actions controls
    debugJumpPower = 5.2,
    setDebugJumpPower,
    requestJump,
    activeAction,
    playerAction,
    creatorAction,
    triggerAction,
    stopAction,
    // Dual Interactions (Phase 2D)
    interactionState,
    startInteraction,
    cancelInteraction,
    completeInteraction,
    setInteractionCameraShot,
    setInteractionMenuOpen,
    // Advanced Animation Diagnostic Controls (Phase 2D.4)
    debugAnimSpeed = 1.0,
    setDebugAnimSpeed,
    debugAnimPaused = false,
    toggleDebugAnimPaused,
    requestDebugStepFrame,
    replayLastInteraction,
    showContactDebugMarkers = false,
    toggleContactDebugMarkers
  } = useGameState()

  const [collapsed, setCollapsed] = useState(false)
  const [showPolishControls, setShowPolishControls] = useState(false)
  const [showMixamoCard, setShowMixamoCard] = useState(false)
  const [telemetryTab, setTelemetryTab] = useState('player') // 'player' | 'creator'
  const [footTelemetryPlayer, setFootTelemetryPlayer] = useState(characterState.player?.footDebug || null)
  const [footTelemetryCreator, setFootTelemetryCreator] = useState(characterState.creator?.footDebug || null)
  const [jumpTelemetry, setJumpTelemetry] = useState(characterState.player?.jump || null)
  const [avatarDistance, setAvatarDistance] = useState(null)
  const [interactionTelemetry, setInteractionTelemetry] = useState({
    distanceCm: null,
    chestGapCm: null,
    ikErrorCm: null,
    playerJawOpen: 0,
    creatorJawOpen: 0,
    isSpeaking: false,
    activeSpeaker: null
  })
  const [manualJawOpen, setManualJawOpen] = useState(0)
  const [manualSmile, setManualSmile] = useState(0)

  // Reset manual facial test sliders whenever interaction or dialogue changes (Phase 2D.3)
  useEffect(() => {
    if (interactionState?.status === 'APPROACH' || interactionState?.status === 'IDLE') {
      setManualJawOpen(0)
      setManualSmile(0)
    }
  }, [interactionState?.status])

  // 80ms zero-lag polling for 60/120fps telemetry with robust safety guards
  useEffect(() => {
    const timer = setInterval(() => {
      if (characterState.player?.footDebug) {
        setFootTelemetryPlayer({ ...characterState.player.footDebug })
      }
      if (characterState.creator?.footDebug) {
        setFootTelemetryCreator({ ...characterState.creator.footDebug })
      }
      if (characterState.player?.jump) {
        setJumpTelemetry({ ...characterState.player.jump })
      }
      if (characterState.player?.pos && characterState.creator?.pos) {
        const dist = characterState.player.pos.distanceTo(characterState.creator.pos)
        if (Number.isFinite(dist)) {
          setAvatarDistance(dist)
        }
      }
      const liveVisemes = speechLipSync.getLiveVisemes()
      const contact = characterState.interaction?.contactDebug
      setInteractionTelemetry({
        distanceCm: contact?.active && Number.isFinite(contact.distanceCm) ? contact.distanceCm : null,
        chestGapCm: contact?.active && Number.isFinite(contact.chestGapCm) ? contact.chestGapCm : null,
        ikErrorCm: contact?.active && Number.isFinite(contact.ikErrorCm) ? contact.ikErrorCm : null,
        playerJawOpen: liveVisemes.playerJawOpen,
        creatorJawOpen: liveVisemes.creatorJawOpen,
        isSpeaking: liveVisemes.isSpeaking,
        activeSpeaker: liveVisemes.activeSpeaker
      })
    }, 80)
    return () => clearInterval(timer)
  }, [])

  if (!showDebugPanel || isCustomizing) return null

  // Ensure clicking buttons immediately releases DOM focus so WASD/mouse controls remain active
  const handleAction = (callback) => (e) => {
    if (typeof callback === 'function') {
      callback(e)
    }
    e.currentTarget.blur()
    window.focus()
  }

  const modeLabels = {
    rest: 'Original Rest-Pose',
    idle: 'Natural Standing Idle',
    walkPreview: 'Walking Cycle Preview',
    runPreview: 'Running Gait Preview (3.2 m/s)',
    sprintPreview: 'Athletic Sprint Preview (4.5 m/s)',
    auto: 'Automatic Locomotion (WASD + Shift)'
  }

  const currentActiveAnim = selectedAvatar === 'creator'
    ? (creatorAnimState || 'auto')
    : (playerAnimState || 'auto')

  const currentDisplayAction = selectedAvatar === 'creator'
    ? creatorAction
    : playerAction

  const activeFootTelemetry = telemetryTab === 'creator' ? footTelemetryCreator : footTelemetryPlayer

  return (
    <div className="fixed top-20 left-6 z-40 max-w-xs w-full select-none pointer-events-auto">
      <div className="glass-panel p-4 border border-amber-500/40 shadow-2xl backdrop-blur-md">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-amber-500/20">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-amber-400 animate-pulse" />
              <span className="text-xs font-serif font-bold gold-gradient-text tracking-wider uppercase">
                Dual Avatar Diagnostics
              </span>
            </div>
            <div className="mt-1 flex flex-col gap-1">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[8px] font-mono font-bold tracking-tight">
                BUILD: PHASE-3A — RETRO AUDITORIUM
              </span>
              <div className="flex items-center gap-1.5">
                <span className="px-1 py-0.5 rounded bg-sky-500/10 border border-sky-400/30 text-sky-300 text-[7.5px] font-mono">
                  Port 3005
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleAction(() => setCollapsed(!collapsed))}
              className="p-1 rounded hover:bg-white/10 text-slate-300"
              title={collapsed ? 'Expand Inspector' : 'Collapse Inspector'}
            >
              {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
            <button
              onClick={handleAction(() => setShowDebugPanel && setShowDebugPanel(false))}
              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white text-xs"
              title="Close Inspector"
            >
              &times;
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="space-y-3 text-xs max-h-[75vh] overflow-y-auto pr-1">
            {/* 1. Avatar Target Selector */}
            <div className="p-2 rounded bg-white/5 border border-amber-500/30 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Users size={12} className="text-amber-400" />
                  <span>Target Avatar</span>
                </label>
                <span className="text-[9px] text-slate-400 font-mono">
                  Dist: {formatNum(avatarDistance, 2)}m
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={handleAction(() => {
                    setSelectedAvatar && setSelectedAvatar('player')
                    setTelemetryTab('player')
                  })}
                  className={`py-1.5 px-1 rounded text-[9px] font-semibold transition-all flex items-center justify-center gap-1 ${
                    selectedAvatar === 'player'
                      ? 'bg-amber-500 text-black font-bold shadow-md'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Select Player Avatar (playable birthday character controlled by WASD)"
                >
                  <UserCheck size={11} />
                  <span>Player</span>
                </button>
                <button
                  onClick={handleAction(() => {
                    setSelectedAvatar && setSelectedAvatar('creator')
                    setTelemetryTab('creator')
                  })}
                  className={`py-1.5 px-1 rounded text-[9px] font-semibold transition-all flex items-center justify-center gap-1 ${
                    selectedAvatar === 'creator'
                      ? 'bg-emerald-500 text-black font-bold shadow-md'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Select Creator Avatar (birthday host & AI companion)"
                >
                  <Bot size={11} />
                  <span>Creator</span>
                </button>
                <button
                  onClick={handleAction(() => setSelectedAvatar && setSelectedAvatar('both'))}
                  className={`py-1.5 px-1 rounded text-[9px] font-semibold transition-all flex items-center justify-center gap-1 ${
                    selectedAvatar === 'both'
                      ? 'bg-sky-500 text-black font-bold shadow-md'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Select Both Avatars simultaneously"
                >
                  <Users size={11} />
                  <span>Both</span>
                </button>
              </div>

              {/* AI & Position Reset Controls */}
              <div className="flex gap-1.5 pt-1">
                <button
                  onClick={handleAction(toggleCompanionAI)}
                  className={`flex-1 py-1 px-1.5 rounded text-[8px] font-bold flex items-center justify-center gap-1 transition-all ${
                    companionAIEnabled
                      ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-300'
                      : 'bg-white/5 border border-white/10 text-slate-400'
                  }`}
                  title="Toggle Creator Companion AI following behavior"
                >
                  <Bot size={10} />
                  <span>Companion AI: {companionAIEnabled ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  onClick={handleAction(requestResetPositions)}
                  className="py-1 px-2 rounded text-[8px] font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 flex items-center gap-1 transition-all"
                  title="Reset both avatars side-by-side at spawn coordinates"
                >
                  <RotateCcw size={10} />
                  <span>Reset Pos</span>
                </button>
              </div>
            </div>

            {/* 2. Camera Tracking Target Selector */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Camera size={12} />
                  <span>Camera Target</span>
                </label>
                <span className="text-[9px] text-slate-400 uppercase font-mono">
                  {cameraTarget}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={handleAction(() => setCameraTarget && setCameraTarget('player'))}
                  className={`py-1 px-1 rounded text-[9px] font-semibold transition-all text-center ${
                    cameraTarget === 'player'
                      ? 'bg-amber-400 text-black font-bold shadow'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                >
                  Track Player
                </button>
                <button
                  onClick={handleAction(() => setCameraTarget && setCameraTarget('creator'))}
                  className={`py-1 px-1 rounded text-[9px] font-semibold transition-all text-center ${
                    cameraTarget === 'creator'
                      ? 'bg-emerald-400 text-black font-bold shadow'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                >
                  Track Creator
                </button>
                <button
                  onClick={handleAction(() => setCameraTarget && setCameraTarget('both'))}
                  className={`py-1 px-1 rounded text-[9px] font-semibold transition-all text-center ${
                    cameraTarget === 'both'
                      ? 'bg-sky-400 text-black font-bold shadow'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                >
                  Frame Both
                </button>
              </div>
            </div>

            {/* 3. Animation Modes (Applied to Selected Avatar) */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 block">
                  Animation: {selectedAvatar.toUpperCase()}
                </label>
                <span className="text-[9px] text-slate-400 truncate max-w-[140px] text-right">
                  {modeLabels[currentActiveAnim] || currentActiveAnim}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {['rest', 'idle', 'walkPreview', 'runPreview', 'sprintPreview', 'auto'].map((animMode) => {
                  const isCurrent = currentActiveAnim === animMode
                  let activeClass = 'bg-sky-500 text-black font-bold shadow-md'
                  if (animMode === 'rest') activeClass = 'bg-amber-500 text-black font-bold shadow-md'
                  if (animMode === 'idle') activeClass = 'bg-emerald-500 text-black font-bold shadow-md'
                  if (animMode === 'walkPreview') activeClass = 'bg-amber-400 text-black font-bold shadow-md'
                  if (animMode === 'runPreview') activeClass = 'bg-indigo-500 text-white font-bold shadow-md'
                  if (animMode === 'sprintPreview') activeClass = 'bg-rose-500 text-white font-bold shadow-md'

                  const labels = {
                    rest: 'Rest',
                    idle: 'Idle',
                    walkPreview: 'Walk',
                    runPreview: 'Run',
                    sprintPreview: 'Sprint',
                    auto: 'Auto'
                  }

                  return (
                    <button
                      key={animMode}
                      onClick={handleAction(() => setDebugAnimState && setDebugAnimState(animMode))}
                      className={`py-1.5 px-1 rounded text-[9px] font-semibold transition-all text-center ${
                        isCurrent
                          ? activeClass
                          : 'bg-white/5 hover:bg-white/10 text-slate-300'
                      }`}
                    >
                      {labels[animMode]}
                    </button>
                  )
                })}
              </div>

              {/* Shift Sprint Mode Selector */}
              <div className="mt-2 p-1.5 rounded bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-[9px] text-slate-300 font-medium flex items-center gap-1">
                  <Zap size={11} className="text-amber-400" />
                  Shift Key Speed:
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={handleAction(() => setShiftSprintMode && setShiftSprintMode('run'))}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                      (shiftSprintMode || 'run') === 'run'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    Run (3.2m/s)
                  </button>
                  <button
                    onClick={handleAction(() => setShiftSprintMode && setShiftSprintMode('sprint'))}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                      shiftSprintMode === 'sprint'
                        ? 'bg-rose-600 text-white shadow'
                        : 'bg-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    Sprint (4.5m/s)
                  </button>
                </div>
              </div>
            </div>

            {/* 4. Natural Jumping & Ballistic Trajectory */}
            <div className="p-2 rounded bg-white/5 border border-sky-500/30 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                  <ArrowUpCircle size={12} className="text-sky-400" />
                  <span>Jumping (Spacebar)</span>
                </label>
                <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                  jumpTelemetry?.phase === 'airborne'
                    ? 'bg-sky-500 text-black animate-pulse'
                    : jumpTelemetry?.phase === 'anticipation'
                    ? 'bg-amber-400 text-black'
                    : jumpTelemetry?.phase === 'landing'
                    ? 'bg-emerald-500 text-black'
                    : 'bg-white/10 text-slate-400'
                }`}>
                  {jumpTelemetry?.phase?.toUpperCase() || 'GROUNDED'}
                  {Number.isFinite(jumpTelemetry?.height) && jumpTelemetry.height > 0.04 ? ` (${formatNum(jumpTelemetry.height, 2)}m)` : ''}
                </span>
              </div>

              <div className="flex gap-1.5">
                <button
                  onClick={handleAction(requestJump)}
                  className="flex-1 py-1.5 px-2 rounded bg-sky-500/20 border border-sky-400/50 hover:bg-sky-500/30 text-sky-200 text-[10px] font-bold transition-all flex items-center justify-center gap-1 shadow"
                  title="Trigger natural human jump on player avatar"
                >
                  <ArrowUpCircle size={12} />
                  <span>Jump Test (Space)</span>
                </button>
              </div>

              <div className="flex justify-between items-center text-[9px] text-slate-400 pt-0.5">
                <span>Launch Velocity: <strong className="text-sky-300">{formatNum(debugJumpPower ?? 5.2, 1)} m/s</strong></span>
                <button
                  onClick={handleAction(() => setDebugJumpPower && setDebugJumpPower(5.2))}
                  className="text-amber-300 underline hover:text-amber-200"
                >
                  Reset 5.2
                </button>
              </div>
              <input
                type="range"
                min="3.5"
                max="7.5"
                step="0.1"
                value={Number.isFinite(debugJumpPower) ? debugJumpPower : 5.2}
                onChange={(e) => {
                  const val = parseFloat(e.target.value)
                  if (Number.isFinite(val) && setDebugJumpPower) {
                    setDebugJumpPower(val)
                  }
                  e.target.blur()
                  window.focus()
                }}
                className="w-full accent-sky-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>

            {/* 5. Reusable Character Actions & Gestures */}
            <div className="p-2 rounded bg-white/5 border border-amber-500/30 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Sparkles size={12} className="text-amber-400" />
                  <span>Actions ({selectedAvatar.toUpperCase()})</span>
                </label>
                <div className="flex items-center gap-1">
                  {currentDisplayAction && (
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-amber-500 text-black uppercase animate-pulse">
                      {currentDisplayAction}
                    </span>
                  )}
                  {currentDisplayAction && (
                    <button
                      onClick={handleAction(stopAction)}
                      className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/40"
                      title="Return to standard locomotion / idle posture"
                    >
                      Stop
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'point', label: 'Point', icon: Navigation, desc: 'Point toward destination' },
                  { id: 'celebrate', label: 'Celebrate', icon: Trophy, desc: 'Victory celebration' },
                  { id: 'sit', label: currentDisplayAction === 'sit' ? 'Stand Up' : 'Sit Down', icon: Coffee, desc: 'Relaxed seated posture' }
                ].map((act) => {
                  const Icon = act.icon
                  const isActive = currentDisplayAction === act.id
                  return (
                    <button
                      key={act.id}
                      onClick={handleAction(() => triggerAction && triggerAction(act.id))}
                      className={`py-1.5 px-1 rounded flex items-center justify-center gap-1 text-[9px] font-semibold transition-all ${
                        isActive
                          ? 'bg-amber-400 text-black font-bold shadow-md'
                          : 'bg-white/5 hover:bg-white/10 text-slate-300'
                      }`}
                      title={act.desc}
                    >
                      <Icon size={11} className={isActive ? 'text-black' : 'text-amber-400'} />
                      <span>{act.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Cinematic Dual Interactions */}
            <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Heart size={12} className="text-rose-400" />
                  <span>Dual Interactions</span>
                </label>
                <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
                  interactionState?.status === 'INTERACT'
                    ? 'bg-emerald-500 text-black'
                    : interactionState?.status !== 'IDLE'
                    ? 'bg-amber-500 text-black animate-pulse'
                    : 'bg-white/10 text-slate-400'
                }`}>
                  {interactionState?.status || 'IDLE'}
                </span>
              </div>

              {/* Status & Distance Telemetry */}
              <div className="space-y-1 text-[9px] font-mono bg-black/40 p-2 rounded border border-white/5">
                <div className="grid grid-cols-2 gap-1">
                  <div>Type: <strong className="text-amber-300">{interactionState?.type || 'None'}</strong></div>
                  <div>Dist: <strong className="text-sky-300">{formatNum(avatarDistance, 2)}m</strong></div>
                  <div>Aligned: <strong className={characterState.interaction?.aligned ? 'text-emerald-400' : 'text-slate-400'}>
                    {characterState.interaction?.aligned ? 'YES' : 'NO'}
                  </strong></div>
                  <div>Shot: <strong className="text-indigo-300">{interactionState?.cameraShot || 'twoShot'}</strong></div>
                </div>
              </div>

              {/* Deferred Notice */}
              <div className="p-2 rounded bg-amber-500/15 border border-amber-500/40 text-[9px] text-amber-200 space-y-1">
                <div className="font-bold flex items-center gap-1 text-amber-300 uppercase tracking-tight">
                  <AlertTriangle size={11} className="text-amber-400" />
                  <span>Physical Contact: Deferred (Future Polish)</span>
                </div>
                <p className="text-slate-300 leading-tight">
                  Wave, Warm Hug, Handshake, Clap, Greet, and High-Five deferred for post-game animation polish. Dialogue, ARKit visemes, lip-sync, and cinematic camera shots are active.
                </p>
              </div>

              {/* Camera Shot Switcher */}
              <div>
                <span className="text-[9px] text-slate-400 block mb-1">Interaction Camera Shot:</span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'twoShot', label: 'Two Shot' },
                    { id: 'speakerA', label: 'Over Player' },
                    { id: 'speakerB', label: 'Over Creator' }
                  ].map((shot) => (
                    <button
                      key={shot.id}
                      onClick={handleAction(() => setInteractionCameraShot && setInteractionCameraShot(shot.id))}
                      className={`py-1 px-1 rounded text-[8px] font-semibold truncate transition-all ${
                        interactionState?.cameraShot === shot.id
                          ? 'bg-amber-400 text-black font-bold shadow'
                          : 'bg-white/5 hover:bg-white/10 text-slate-300'
                      }`}
                    >
                      {shot.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interaction Action Trigger Buttons */}
              <div className="grid grid-cols-2 gap-1 pt-1">
                <button
                  onClick={handleAction(() => startInteraction && startInteraction('wishes'))}
                  className="py-1.5 px-1.5 rounded flex items-center justify-center gap-1 text-[9px] font-semibold bg-white/5 hover:bg-amber-500/20 text-slate-200 border border-amber-500/20 hover:border-amber-400 transition-all"
                  title="Trigger cinematic Birthday Wishes dialogue sequence"
                >
                  <Gift size={11} className="text-amber-400" />
                  <span>Birthday Wishes</span>
                </button>

                <button
                  onClick={handleAction(() => startInteraction && startInteraction('dialogue'))}
                  className="py-1.5 px-1.5 rounded flex items-center justify-center gap-1 text-[9px] font-semibold bg-white/5 hover:bg-indigo-500/20 text-slate-200 border border-indigo-500/20 hover:border-indigo-400 transition-all"
                  title="Trigger dialogue conversation with subtitles & lip-sync"
                >
                  <MessageSquare size={11} className="text-indigo-400" />
                  <span>Casual Chat</span>
                </button>

                <button
                  onClick={handleAction(() => cancelInteraction && cancelInteraction())}
                  className="col-span-2 py-1.5 px-1.5 rounded flex items-center justify-center gap-1 text-[9px] font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 transition-all"
                  title="Safely cancel interaction and restore gameplay"
                >
                  <RotateCcw size={11} className="text-rose-400" />
                  <span>Cancel Action</span>
                </button>
              </div>

              {/* Motion Diagnostics, Slow-Mo & Visual Markers (Phase 2D.4) */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[10px] text-amber-300 font-semibold uppercase tracking-wider">
                  <span className="flex items-center gap-1">
                    <Activity size={11} className="text-amber-400" />
                    <span>Motion Diagnostics (Phase 2D.4)</span>
                  </span>
                  <span className="text-[8px] font-mono text-slate-400">
                    {debugAnimPaused ? 'PAUSED' : `${debugAnimSpeed}x`}
                  </span>
                </div>

                {/* Playback Speed Selectors */}
                <div>
                  <span className="text-[8px] text-slate-400 block mb-1">Playback Speed:</span>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { val: 0.25, label: '0.25x Slow' },
                      { val: 0.5, label: '0.5x Half' },
                      { val: 1.0, label: '1.0x Real' }
                    ].map((spd) => (
                      <button
                        key={spd.val}
                        onClick={handleAction(() => setDebugAnimSpeed && setDebugAnimSpeed(spd.val))}
                        className={`py-1 px-1 rounded text-[8px] font-semibold transition-all ${
                          debugAnimSpeed === spd.val
                            ? 'bg-amber-500 text-black font-bold shadow'
                            : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        {spd.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Simulation Clock Controls: Pause, Step 1 Frame, Replay Action */}
                <div className="grid grid-cols-3 gap-1">
                  <button
                    onClick={handleAction(() => toggleDebugAnimPaused && toggleDebugAnimPaused())}
                    className={`py-1.5 px-1 rounded flex items-center justify-center gap-1 text-[8px] font-semibold border transition-all ${
                      debugAnimPaused
                        ? 'bg-amber-500/20 text-amber-300 border-amber-400'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                    }`}
                    title={debugAnimPaused ? 'Resume animation clock' : 'Pause animation clock'}
                  >
                    {debugAnimPaused ? <Play size={10} className="text-amber-400" /> : <Pause size={10} className="text-slate-300" />}
                    <span>{debugAnimPaused ? 'Resume' : 'Pause'}</span>
                  </button>

                  <button
                    onClick={handleAction(() => requestDebugStepFrame && requestDebugStepFrame())}
                    disabled={!debugAnimPaused}
                    className={`py-1.5 px-1 rounded flex items-center justify-center gap-1 text-[8px] font-semibold border transition-all ${
                      debugAnimPaused
                        ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border-sky-400/40 cursor-pointer'
                        : 'bg-white/5 text-slate-500 border-white/5 opacity-50 cursor-not-allowed'
                    }`}
                    title="Advance simulation by exactly 1 frame (16.6ms)"
                  >
                    <StepForward size={10} className={debugAnimPaused ? 'text-sky-400' : 'text-slate-500'} />
                    <span>Step 1F</span>
                  </button>

                  <button
                    onClick={handleAction(() => replayLastInteraction && replayLastInteraction())}
                    className="py-1.5 px-1 rounded flex items-center justify-center gap-1 text-[8px] font-semibold bg-white/5 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition-all"
                    title="Replay the last selected dual character interaction"
                  >
                    <RotateCcw size={10} className="text-emerald-400" />
                    <span>Replay</span>
                  </button>
                </div>

                {/* 3D Contact Markers Toggle & Mixamo Card Toggle */}
                <div className="grid grid-cols-2 gap-1 pt-0.5">
                  <button
                    onClick={handleAction(() => toggleContactDebugMarkers && toggleContactDebugMarkers())}
                    className={`py-1 px-1.5 rounded flex items-center justify-center gap-1 text-[8px] font-semibold border transition-all ${
                      showContactDebugMarkers
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                        : 'bg-white/5 hover:bg-white/10 text-slate-400 border-white/10'
                    }`}
                    title="Toggle 3D visual contact target sphere in world space"
                  >
                    <Zap size={10} className={showContactDebugMarkers ? 'text-emerald-400' : 'text-slate-400'} />
                    <span>Contact: {showContactDebugMarkers ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    onClick={handleAction(() => setShowMixamoCard(!showMixamoCard))}
                    className="py-1 px-1.5 rounded flex items-center justify-center gap-1 text-[8px] font-semibold bg-white/5 hover:bg-white/10 text-amber-300 border border-amber-500/30 transition-all"
                    title="View recommended free Adobe Mixamo mocap assets and download instructions"
                  >
                    <Layers size={10} className="text-amber-400" />
                    <span>Mixamo Clips</span>
                  </button>
                </div>

                {/* Collapsible Mixamo Free Mocap Registry Card */}
                {showMixamoCard && (
                  <div className="p-2 rounded bg-black/60 border border-amber-500/30 space-y-1.5 text-[8px]">
                    <div className="flex items-center justify-between text-amber-300 font-bold">
                      <span>Mixamo Mocap Assets (Royalty-Free)</span>
                      <span className="text-[7px] text-slate-400">FBX / glTF, 30fps</span>
                    </div>
                    <p className="text-[7px] text-slate-300 leading-tight">
                      Free mocap clips can be retargeted via <code className="text-amber-300">motionRetargeting.js</code>. Search terms and direct links:
                    </p>
                    <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                      {RECOMMENDED_FREE_ANIMATIONS.map((anim) => (
                        <div key={anim.actionId} className="p-1 rounded bg-white/5 border border-white/5 flex flex-col gap-0.5">
                          <div className="flex items-center justify-between">
                            <strong className="text-slate-200 capitalize">{anim.actionId}</strong>
                            <a
                              href={anim.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-amber-400 hover:text-amber-300 flex items-center gap-0.5 underline text-[7px]"
                            >
                              <span>Mixamo Search</span>
                              <ExternalLink size={8} />
                            </a>
                          </div>
                          <div className="text-[7px] text-slate-400">{anim.mixamoName}</div>
                          <div className="text-[6.5px] text-slate-500 italic">{anim.notes}</div>
                        </div>
                      ))}
                    </div>
                    <div className="text-[6.5px] text-slate-400 pt-0.5 border-t border-white/5">
                      Download setting: <strong>Without Skin</strong> @ <strong>30fps</strong>. Place in <code className="text-amber-300">public/models/animations/</code>.
                    </div>
                  </div>
                )}
              </div>

              {/* ARKit Facial Morph Targets & Viseme Controls (Phase 2D.2) */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[10px] text-amber-300 font-semibold uppercase tracking-wider">
                  <span className="flex items-center gap-1">
                    <Smile size={11} className="text-emerald-400" />
                    <span>ARKit Facial & Lip Sync</span>
                  </span>
                  <span className={`text-[8px] font-mono px-1 py-0.2 rounded ${interactionTelemetry.isSpeaking ? 'bg-amber-500 text-black animate-pulse' : 'bg-white/10 text-slate-400'}`}>
                    {interactionTelemetry.isSpeaking ? `SPEAKING (${interactionTelemetry.activeSpeaker?.toUpperCase()})` : 'IDLE'}
                  </span>
                </div>

                {/* Real-time Jaw Opening Telemetry Bar */}
                <div className="bg-black/40 p-1.5 rounded border border-white/5 space-y-1">
                  <div className="flex justify-between text-[8px] font-mono text-slate-300">
                    <span>Live Jaw Opening:</span>
                    <span className="text-amber-300 font-bold">
                      {interactionTelemetry.isSpeaking
                        ? `${Math.round((interactionTelemetry.activeSpeaker === 'creator' ? interactionTelemetry.creatorJawOpen : interactionTelemetry.playerJawOpen) * 100)}%`
                        : '0% (IDLE)'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-75"
                      style={{
                        width: `${interactionTelemetry.isSpeaking ? Math.min(100, (interactionTelemetry.activeSpeaker === 'creator' ? interactionTelemetry.creatorJawOpen : interactionTelemetry.playerJawOpen) * 100) : 0}%`
                      }}
                    />
                  </div>
                </div>

                {/* Interactive Blendshape Sliders */}
                <div className="space-y-1.5 text-[8px]">
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span>Manual Jaw Open (jawOpen):</span>
                      <span className="font-mono text-amber-300">{manualJawOpen.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={manualJawOpen}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        setManualJawOpen(val)
                        if (characterState.interaction?.playerFacial) characterState.interaction.playerFacial.jawOpen = val
                        if (characterState.interaction?.creatorFacial) characterState.interaction.creatorFacial.jawOpen = val
                      }}
                      className="w-full accent-amber-400 h-1 bg-white/10 rounded cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span>Manual Smile (mouthSmile):</span>
                      <span className="font-mono text-emerald-300">{manualSmile.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={manualSmile}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        setManualSmile(val)
                        if (characterState.interaction?.playerFacial) characterState.interaction.playerFacial.smile = val
                        if (characterState.interaction?.creatorFacial) characterState.interaction.creatorFacial.smile = val
                      }}
                      className="w-full accent-emerald-400 h-1 bg-white/10 rounded cursor-pointer"
                    />
                  </div>
                </div>

                {/* Preset Viseme Quick Test Buttons */}
                <div className="grid grid-cols-4 gap-1 pt-1">
                  <button
                    onClick={handleAction(() => {
                      if (characterState.interaction?.playerFacial) {
                        characterState.interaction.playerFacial.jawOpen = 0.85
                        characterState.interaction.playerFacial.mouthFunnel = 0
                        characterState.interaction.playerFacial.mouthPucker = 0
                      }
                      if (characterState.interaction?.creatorFacial) {
                        characterState.interaction.creatorFacial.jawOpen = 0.85
                        characterState.interaction.creatorFacial.mouthFunnel = 0
                        characterState.interaction.creatorFacial.mouthPucker = 0
                      }
                      setManualJawOpen(0.85)
                    })}
                    className="py-1 px-1 rounded text-[8px] font-semibold bg-white/5 hover:bg-amber-500/20 text-slate-200 border border-white/10 hover:border-amber-400"
                    title="Viseme A: Jaw open 85%"
                  >
                    A (Open)
                  </button>

                  <button
                    onClick={handleAction(() => {
                      if (characterState.interaction?.playerFacial) {
                        characterState.interaction.playerFacial.jawOpen = 0.50
                        characterState.interaction.playerFacial.mouthFunnel = 0.65
                        characterState.interaction.playerFacial.mouthPucker = 0
                      }
                      if (characterState.interaction?.creatorFacial) {
                        characterState.interaction.creatorFacial.jawOpen = 0.50
                        characterState.interaction.creatorFacial.mouthFunnel = 0.65
                        characterState.interaction.creatorFacial.mouthPucker = 0
                      }
                      setManualJawOpen(0.50)
                    })}
                    className="py-1 px-1 rounded text-[8px] font-semibold bg-white/5 hover:bg-amber-500/20 text-slate-200 border border-white/10 hover:border-amber-400"
                    title="Viseme O: Funnel mouth 65%"
                  >
                    O (Funnel)
                  </button>

                  <button
                    onClick={handleAction(() => {
                      if (characterState.interaction?.playerFacial) {
                        characterState.interaction.playerFacial.jawOpen = 0.35
                        characterState.interaction.playerFacial.mouthFunnel = 0.20
                        characterState.interaction.playerFacial.mouthPucker = 0.65
                      }
                      if (characterState.interaction?.creatorFacial) {
                        characterState.interaction.creatorFacial.jawOpen = 0.35
                        characterState.interaction.creatorFacial.mouthFunnel = 0.20
                        characterState.interaction.creatorFacial.mouthPucker = 0.65
                      }
                      setManualJawOpen(0.35)
                    })}
                    className="py-1 px-1 rounded text-[8px] font-semibold bg-white/5 hover:bg-amber-500/20 text-slate-200 border border-white/10 hover:border-amber-400"
                    title="Viseme U: Pucker mouth 65%"
                  >
                    U (Pucker)
                  </button>

                  <button
                    onClick={handleAction(() => {
                      speechLipSync.resetAllFacial()
                      setManualJawOpen(0)
                      setManualSmile(0)
                    })}
                    className="py-1 px-1 rounded text-[8px] font-semibold bg-white/5 hover:bg-rose-500/20 text-rose-300 border border-white/10 hover:border-rose-400"
                    title="Reset all facial morph targets to neutral"
                  >
                    Neutral (Reset)
                  </button>
                </div>

                {/* Speech Lip Sync Audio Test */}
                <button
                  onClick={handleAction(() => {
                    speechLipSync.speak("Happy Birthday! It is so wonderful to celebrate this journey with you! Let's explore together!", "creator")
                  })}
                  className="w-full py-1.5 px-2 rounded flex items-center justify-center gap-1.5 text-[9px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 hover:border-amber-400 transition-all"
                  title="Test Web SpeechSynthesis audio and viseme-driven mouth movement"
                >
                  <Volume2 size={12} className="text-amber-400" />
                  <span>Test Real-Time Speech Lip Sync</span>
                </button>
              </div>
            </div>

            {/* 6. Walking & Running Cadence Multipliers */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Gauge size={12} />
                  <span>Gait Cadence: {formatNum(debugWalkSpeed ?? 1.0, 1)}x</span>
                </label>
                <button
                  onClick={handleAction(() => {
                    setDebugWalkSpeed && setDebugWalkSpeed(1.0)
                    setDebugRunCadence && setDebugRunCadence(1.0)
                  })}
                  className="text-[9px] text-amber-300 underline hover:text-amber-200"
                >
                  Reset 1.0x
                </button>
              </div>
              <input
                type="range"
                min="0.4"
                max="2.0"
                step="0.1"
                value={Number.isFinite(debugWalkSpeed) ? debugWalkSpeed : 1.0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value)
                  if (Number.isFinite(val)) {
                    setDebugWalkSpeed && setDebugWalkSpeed(val)
                    setDebugRunCadence && setDebugRunCadence(val)
                  }
                  e.target.blur()
                  window.focus()
                }}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
              <div className="flex justify-between text-[9px] text-slate-400 mt-0.5">
                <span>0.4x (Slow-Mo)</span>
                <span>1.0x (Normal)</span>
                <span>2.0x (Brisk)</span>
              </div>
            </div>

            {/* 7. Locomotion Biomechanics Polish Controls */}
            <div className="border border-amber-500/20 rounded p-2 bg-black/40">
              <button
                onClick={handleAction(() => setShowPolishControls(!showPolishControls))}
                className="w-full flex items-center justify-between text-[10px] font-semibold text-amber-300 uppercase tracking-wider"
              >
                <span className="flex items-center gap-1">
                  <Sparkles size={11} className="text-amber-400" />
                  Biomechanics Polish
                </span>
                <span className="text-[9px] text-slate-400">
                  {showPolishControls ? 'Hide' : 'Tune'}
                </span>
              </button>

              {showPolishControls && (
                <div className="space-y-2 mt-2 pt-2 border-t border-white/10">
                  {/* Running Speed */}
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="text-[9px] text-slate-300">Run Target: {formatNum(debugRunSpeed ?? 3.2, 1)} m/s</span>
                      <button
                        onClick={handleAction(() => setDebugRunSpeed && setDebugRunSpeed(3.2))}
                        className="text-[8px] text-amber-400 underline"
                      >
                        Reset 3.2
                      </button>
                    </div>
                    <input
                      type="range"
                      min="2.0"
                      max="4.5"
                      step="0.1"
                      value={Number.isFinite(debugRunSpeed) ? debugRunSpeed : 3.2}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (Number.isFinite(val) && setDebugRunSpeed) setDebugRunSpeed(val)
                        e.target.blur()
                        window.focus()
                      }}
                      className="w-full accent-indigo-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
                    />
                  </div>

                  {/* Sprint Speed */}
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="text-[9px] text-slate-300">Sprint Target: {formatNum(debugSprintSpeed ?? 4.5, 1)} m/s</span>
                      <button
                        onClick={handleAction(() => setDebugSprintSpeed && setDebugSprintSpeed(4.5))}
                        className="text-[8px] text-amber-400 underline"
                      >
                        Reset 4.5
                      </button>
                    </div>
                    <input
                      type="range"
                      min="3.5"
                      max="6.0"
                      step="0.1"
                      value={Number.isFinite(debugSprintSpeed) ? debugSprintSpeed : 4.5}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (Number.isFinite(val) && setDebugSprintSpeed) setDebugSprintSpeed(val)
                        e.target.blur()
                        window.focus()
                      }}
                      className="w-full accent-rose-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
                    />
                  </div>

                  {/* Forward Torso Lean */}
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="text-[9px] text-slate-300">Torso Lean: {formatNum(debugForwardLean ?? 1.0, 1)}x</span>
                      <button
                        onClick={handleAction(() => setDebugForwardLean && setDebugForwardLean(1.0))}
                        className="text-[8px] text-amber-400 underline"
                      >
                        Reset
                      </button>
                    </div>
                    <input
                      type="range"
                      min="0.4"
                      max="1.8"
                      step="0.1"
                      value={Number.isFinite(debugForwardLean) ? debugForwardLean : 1.0}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (Number.isFinite(val) && setDebugForwardLean) setDebugForwardLean(val)
                        e.target.blur()
                        window.focus()
                      }}
                      className="w-full accent-amber-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
                    />
                  </div>

                  {/* Running Arm Drive */}
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="text-[9px] text-slate-300">Arm Swing: {formatNum(debugRunArmSwing ?? 1.0, 1)}x</span>
                      <button
                        onClick={handleAction(() => setDebugRunArmSwing && setDebugRunArmSwing(1.0))}
                        className="text-[8px] text-amber-400 underline"
                      >
                        Reset
                      </button>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="1.8"
                      step="0.1"
                      value={Number.isFinite(debugRunArmSwing) ? debugRunArmSwing : 1.0}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (Number.isFinite(val) && setDebugRunArmSwing) setDebugRunArmSwing(val)
                        e.target.blur()
                        window.focus()
                      }}
                      className="w-full accent-sky-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
                    />
                  </div>

                  {/* Knee Flexion Intensity */}
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="text-[9px] text-slate-300">Knee Flexion: {formatNum(debugKneeFlexion ?? 1.0, 1)}x</span>
                      <button
                        onClick={handleAction(() => setDebugKneeFlexion && setDebugKneeFlexion(1.0))}
                        className="text-[8px] text-amber-400 underline"
                      >
                        Reset
                      </button>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="1.6"
                      step="0.1"
                      value={Number.isFinite(debugKneeFlexion) ? debugKneeFlexion : 1.0}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (Number.isFinite(val) && setDebugKneeFlexion) setDebugKneeFlexion(val)
                        e.target.blur()
                        window.focus()
                      }}
                      className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
                    />
                  </div>

                  {/* Elbow Bend Intensity */}
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="text-[9px] text-slate-300">Elbow Bend: {formatNum(debugElbowBend ?? 1.0, 1)}x</span>
                      <button
                        onClick={handleAction(() => setDebugElbowBend && setDebugElbowBend(1.0))}
                        className="text-[8px] text-amber-400 underline"
                      >
                        Reset
                      </button>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="1.6"
                      step="0.1"
                      value={Number.isFinite(debugElbowBend) ? debugElbowBend : 1.0}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (Number.isFinite(val) && setDebugElbowBend) setDebugElbowBend(val)
                        e.target.blur()
                        window.focus()
                      }}
                      className="w-full accent-amber-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
                    />
                  </div>

                  {/* Swing Foot Floor Clearance */}
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="text-[9px] text-slate-300">Foot Lift: {formatNum(debugFootClearance ?? 7.0, 1)} cm</span>
                      <button
                        onClick={handleAction(() => setDebugFootClearance && setDebugFootClearance(7.0))}
                        className="text-[8px] text-amber-400 underline"
                      >
                        Reset 7cm
                      </button>
                    </div>
                    <input
                      type="range"
                      min="3.0"
                      max="10.0"
                      step="0.5"
                      value={Number.isFinite(debugFootClearance) ? debugFootClearance : 7.0}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (Number.isFinite(val) && setDebugFootClearance) setDebugFootClearance(val)
                        e.target.blur()
                        window.focus()
                      }}
                      className="w-full accent-sky-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 8. Camera Angle Preset Switcher */}
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 block mb-1.5">
                Camera Angle
              </label>
              <div className="grid grid-cols-5 gap-1">
                {[
                  { id: 'normal', label: 'Gameplay' },
                  { id: 'front', label: 'Front' },
                  { id: 'side', label: 'Side' },
                  { id: 'back', label: 'Back' },
                  { id: 'faceCloseUp', label: 'Close-Up' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={handleAction(() => setDebugCameraPreset && setDebugCameraPreset(item.id))}
                    className={`py-1.5 px-1 rounded text-[9px] font-medium transition-all truncate text-center ${
                      debugCameraPreset === item.id
                        ? 'bg-amber-500 text-black font-bold shadow'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 9. Facial Morph / Blink Test */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Eye size={12} />
                  <span>Eyelid Blink: {Number.isFinite(debugBlinkSlider) ? Math.round(debugBlinkSlider * 100) : 0}%</span>
                </label>
                <button
                  onClick={handleAction(() => {
                    if (setDebugBlinkSlider) {
                      setDebugBlinkSlider(debugBlinkSlider > 0.5 ? 0 : 1)
                    }
                  })}
                  className="text-[10px] text-amber-300 underline hover:text-amber-200"
                >
                  {debugBlinkSlider > 0.5 ? 'Open Eyes' : 'Close Eyes'}
                </button>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={Number.isFinite(debugBlinkSlider) ? debugBlinkSlider : 0}
                onChange={(e) => {
                  const val = parseFloat(e.target.value)
                  if (Number.isFinite(val) && setDebugBlinkSlider) {
                    setDebugBlinkSlider(val)
                  }
                  e.target.blur()
                  window.focus()
                }}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>

            {/* 10. Independent Skeleton & Rig Diagnostics */}
            <div className="space-y-1 pt-1">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 block">
                Skeleton & Telemetry
              </label>
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={handleAction(toggleSkeletonHelperPlayer)}
                  className={`py-1.5 px-1 rounded flex items-center justify-center gap-1 text-[8px] font-medium transition-all ${
                    showSkeletonHelperPlayer
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Toggle visual skeleton helper on Player"
                >
                  <Bone size={10} />
                  <span>Skel P: {showSkeletonHelperPlayer ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={handleAction(toggleSkeletonHelperCreator)}
                  className={`py-1.5 px-1 rounded flex items-center justify-center gap-1 text-[8px] font-medium transition-all ${
                    showSkeletonHelperCreator
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Toggle visual skeleton helper on Creator"
                >
                  <Bone size={10} />
                  <span>Skel C: {showSkeletonHelperCreator ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={handleAction(toggleSkeletonHelper)}
                  className={`py-1.5 px-1 rounded flex items-center justify-center gap-1 text-[8px] font-medium transition-all ${
                    showSkeletonHelper
                      ? 'bg-emerald-500 text-black font-bold shadow'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Toggle Skeleton Helper for both avatars"
                >
                  <Bone size={10} />
                  <span>Skel All</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 pt-0.5">
                <button
                  onClick={handleAction(toggleDebugBreathing)}
                  className={`py-1 px-1 rounded flex items-center justify-center gap-1 text-[8.5px] font-medium transition-all ${
                    debugBreathingActive
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Toggle subtle chest breathing"
                >
                  <Wind size={10} />
                  <span>Breath: {debugBreathingActive ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={handleAction(toggleFootDebug)}
                  className={`py-1 px-1 rounded flex items-center justify-center gap-1 text-[8.5px] font-medium transition-all ${
                    showFootDebug
                      ? 'bg-emerald-500 text-black font-bold shadow-md'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Toggle Foot Ground Contact Markers & Telemetry"
                >
                  <Footprints size={10} />
                  <span>Foot IK: {showFootDebug ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={handleAction(toggleCollisionDebug)}
                  className={`py-1 px-1 rounded flex items-center justify-center gap-1 text-[8.5px] font-medium transition-all ${
                    showCollisionDebug
                      ? 'bg-sky-500 text-black font-bold shadow-md'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300'
                  }`}
                  title="Toggle 3D Geometric Torso & Shoulder Collision Proxies"
                >
                  <Layers size={10} />
                  <span>Proxies: {showCollisionDebug ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>

            {/* 11. Real-Time Foot Contact & Locomotion Telemetry */}
            {showFootDebug && (
              <div className="p-2.5 rounded bg-black/60 border border-emerald-500/40 space-y-2">
                {/* Telemetry Tab Selector: Player vs Creator */}
                <div className="flex items-center justify-between border-b border-emerald-500/20 pb-1.5">
                  <div className="flex gap-1">
                    <button
                      onClick={handleAction(() => setTelemetryTab('player'))}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                        telemetryTab === 'player'
                          ? 'bg-amber-400 text-black font-bold'
                          : 'bg-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      Player Telemetry
                    </button>
                    <button
                      onClick={handleAction(() => setTelemetryTab('creator'))}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                        telemetryTab === 'creator'
                          ? 'bg-emerald-400 text-black font-bold'
                          : 'bg-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      Creator Telemetry
                    </button>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-amber-500/20 text-amber-300">
                    {activeFootTelemetry?.locomotionState || 'IDLE'}
                  </span>
                </div>

                {/* Single / Double Support & Flight Phase */}
                <div className="flex items-center justify-between text-[8px]">
                  <span className="text-slate-400">Gait Phase:</span>
                  <span className={`px-1.5 py-0.5 rounded font-bold ${
                    activeFootTelemetry?.isFlightPhase
                      ? 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/50'
                      : activeFootTelemetry?.doubleSupport
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-sky-500/20 text-sky-300'
                  }`}>
                    {activeFootTelemetry?.isFlightPhase
                      ? 'FLIGHT PHASE'
                      : activeFootTelemetry?.doubleSupport
                      ? 'DOUBLE SUPPORT'
                      : 'SINGLE SUPPORT'}
                  </span>
                </div>

                {/* Left & Right Foot Badges with Knee Flexion Angles */}
                <div className="grid grid-cols-2 gap-2 text-[9px]">
                  {/* Left Foot */}
                  <div className={`p-1.5 rounded border ${
                    activeFootTelemetry?.leftMode === 'STANCE' || activeFootTelemetry?.leftGrounded
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                      : activeFootTelemetry?.isFlightPhase
                      ? 'bg-indigo-950/60 border-indigo-500/40 text-indigo-200'
                      : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                  }`}>
                    <div className="flex justify-between items-center mb-0.5">
                      <strong className="text-[10px]">L Foot:</strong>
                      <span className={`px-1 rounded text-[8px] font-bold uppercase ${
                        activeFootTelemetry?.leftMode === 'STANCE' || activeFootTelemetry?.leftGrounded
                          ? 'bg-emerald-500 text-black'
                          : activeFootTelemetry?.isFlightPhase
                          ? 'bg-indigo-500 text-white'
                          : 'bg-amber-400 text-black'
                      }`}>
                        {activeFootTelemetry?.leftMode || '--'}
                      </span>
                    </div>
                    <div className="text-[9px] font-mono space-y-0.5">
                      <div>Sole: <span className="font-bold">{formatNum(activeFootTelemetry?.leftSoleYCm, 1)} cm</span></div>
                      <div>Knee: <span className="font-bold text-amber-300">
                        {Number.isFinite(activeFootTelemetry?.leftKneeDeg) ? `${activeFootTelemetry.leftKneeDeg}°` : '--'}
                      </span></div>
                    </div>
                  </div>

                  {/* Right Foot */}
                  <div className={`p-1.5 rounded border ${
                    activeFootTelemetry?.rightMode === 'STANCE' || activeFootTelemetry?.rightGrounded
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                      : activeFootTelemetry?.isFlightPhase
                      ? 'bg-indigo-950/60 border-indigo-500/40 text-indigo-200'
                      : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                  }`}>
                    <div className="flex justify-between items-center mb-0.5">
                      <strong className="text-[10px]">R Foot:</strong>
                      <span className={`px-1 rounded text-[8px] font-bold uppercase ${
                        activeFootTelemetry?.rightMode === 'STANCE' || activeFootTelemetry?.rightGrounded
                          ? 'bg-emerald-500 text-black'
                          : activeFootTelemetry?.isFlightPhase
                          ? 'bg-indigo-500 text-white'
                          : 'bg-amber-400 text-black'
                      }`}>
                        {activeFootTelemetry?.rightMode || '--'}
                      </span>
                    </div>
                    <div className="text-[9px] font-mono space-y-0.5">
                      <div>Sole: <span className="font-bold">{formatNum(activeFootTelemetry?.rightSoleYCm, 1)} cm</span></div>
                      <div>Knee: <span className="font-bold text-amber-300">
                        {Number.isFinite(activeFootTelemetry?.rightKneeDeg) ? `${activeFootTelemetry.rightKneeDeg}°` : '--'}
                      </span></div>
                    </div>
                  </div>
                </div>

                {/* Pelvis & Speed Metrics */}
                <div className="flex justify-between text-[9px] font-mono text-slate-300 pt-1 border-t border-white/5">
                  <span>Pelvis: <strong className="text-amber-300">{formatNum(activeFootTelemetry?.pelvisYCm, 1)} cm</strong></span>
                  <span>
                    Speed: <strong className="text-emerald-400">
                      {formatNum(telemetryTab === 'creator' ? characterState.creator?.speed : characterState.player?.speed, 1)} m/s
                    </strong>
                  </span>
                </div>

                {/* Airborne Warning Banner */}
                {activeFootTelemetry?.airborneWarning && (
                  <div className="flex items-center gap-1.5 p-1 rounded bg-rose-950/80 border border-rose-500 text-rose-300 text-[9px] animate-pulse">
                    <AlertTriangle size={12} className="text-rose-400 shrink-0" />
                    <span className="font-bold">WARNING: Both feet airborne during walk!</span>
                  </div>
                )}
              </div>
            )}

            {/* Live Dual Metrics Display */}
            <div className="pt-2 border-t border-white/10 text-[9px] font-mono text-slate-400 flex justify-between">
              <span>Player: <strong className="text-amber-300">{formatNum(characterState.player?.speed, 1)} m/s</strong></span>
              <span>Creator: <strong className="text-emerald-400">{formatNum(characterState.creator?.speed, 1)} m/s</strong></span>
              <span>Sep: <strong className="text-sky-300">{formatNum(avatarDistance, 1)}m</strong></span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
