/**
 * Real-Time Camera, Locomotion & Chapter 1 Diagnostics Overlay
 * (Phase 3A.5 Section 9 & Phase 3A.6 Section 10)
 * 
 * Rendered conditionally when Dev Mode is active (toggleable via HUD icon).
 * Displays authoritative real-time telemetry:
 * - Camera sphere-cast collision status, hit obstacle & effective clamp
 * - Player world coordinates, velocity & jump phase
 * - State machine step, objective & backstage door status
 * - One-click runner for automated deterministic regression tests
 */

import React, { useState, useEffect } from 'react'
import {
  Camera,
  ShieldAlert,
  Activity,
  Footprints,
  Compass,
  CheckCircle2,
  XCircle,
  Play,
  Key,
  DoorOpen
} from 'lucide-react'
import { characterState, useGameState } from '../../state/useGameState'
import { runAuditoriumRegressionTests } from '../../utils/regressionTests'

export default function CameraDiagnosticsOverlay() {
  const {
    isDevMode,
    introSequenceStep,
    interactionState,
    isTutorialModalOpen,
    isAdventureMapOpen,
    isTutorialCompleted,
    storyObjective,
    hasGoldenKey,
    isBackstageDoorUnlocked
  } = useGameState()

  const [telemetry, setTelemetry] = useState({
    camCol: {
      isColliding: false,
      obstacleName: 'None',
      requestedDistance: 5.0,
      allowedDistance: 5.0,
      effectiveDistance: 5.0
    },
    player: {
      posX: '0.00',
      posY: '0.00',
      posZ: '0.00',
      speed: '0.00',
      isSprinting: false,
      jumpPhase: 'grounded'
    },
    creatorDist: '0.00'
  })

  const [testResults, setTestResults] = useState(null)
  const [isRunningTests, setIsRunningTests] = useState(false)

  // Attach test runner to window for automated headless/console testing
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.runAuditoriumTests = runAuditoriumRegressionTests
    }
  }, [])

  useEffect(() => {
    if (!isDevMode) return

    const interval = setInterval(() => {
      const p = characterState.player
      const c = characterState.creator
      const col = characterState.cameraCollision || {
        isColliding: false,
        obstacleName: 'None',
        requestedDistance: 5.0,
        allowedDistance: 5.0,
        effectiveDistance: 5.0
      }

      const dist = p?.pos && c?.pos ? p.pos.distanceTo(c.pos).toFixed(2) : '0.00'

      setTelemetry({
        camCol: { ...col },
        player: {
          posX: p?.pos?.x?.toFixed(2) || '0.00',
          posY: p?.pos?.y?.toFixed(2) || '0.00',
          posZ: p?.pos?.z?.toFixed(2) || '0.00',
          speed: (p?.speed || 0).toFixed(2),
          isSprinting: p?.isSprinting || false,
          jumpPhase: p?.jump?.phase || 'grounded'
        },
        creatorDist: dist,
        hostCam: characterState.hostCameraTelemetry || { rigMode: 'GAMEPLAY', isHostCameraTransitioning: false, isHostDialogueActive: false }
      })
    }, 100)

    return () => clearInterval(interval)
  }, [isDevMode])

  if (!isDevMode) return null

  const isCol = telemetry.camCol.isColliding

  const handleRunTests = () => {
    setIsRunningTests(true)
    setTimeout(() => {
      const res = runAuditoriumRegressionTests()
      setTestResults(res)
      setIsRunningTests(false)
      console.log('--- AUDITORIUM REGRESSION TESTS RESULTS ---', res)
    }, 150)
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 w-88 glass-panel p-4 rounded-2xl border border-amber-500/40 text-[11px] font-mono shadow-2xl backdrop-blur-md pointer-events-auto select-none animate-fade-in bg-black/90">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-amber-500/30">
        <div className="flex items-center gap-1.5 text-amber-300 font-bold font-serif">
          <Camera size={14} className="text-amber-400" />
          <span>Auditorium Engine Telemetry</span>
        </div>
        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40">
          DEV MODE
        </span>
      </div>

      {/* State Machine & Objective Indicator (Phase 3A.8.2 Diagnostics) */}
      <div className="mb-2 p-2 rounded-xl bg-white/5 border border-white/10 space-y-1">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Sequence Step:</span>
          <span className="text-amber-300 font-bold">{introSequenceStep || 'WALK_TO_STAGE'}</span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Host Interaction:</span>
          <span className="text-amber-300 font-bold">
            {telemetry.creatorDist}m {Number(telemetry.creatorDist) <= 5.0 ? '(IN RANGE)' : '(OUT)'}
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Dialogue Event:</span>
          <span className={`${interactionState.status !== 'IDLE' ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}>
            {interactionState.status} ({interactionState.type || 'none'} {interactionState.dialogueIndex > 0 ? `#${interactionState.dialogueIndex}` : ''})
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Cinematic Camera:</span>
          <span className={`${telemetry.hostCam?.rigMode !== 'GAMEPLAY' ? 'text-amber-400 font-bold' : 'text-slate-300'}`}>
            {telemetry.hostCam?.rigMode || 'GAMEPLAY'}
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Briefing Flow:</span>
          <span className="text-amber-200">
            {isTutorialCompleted ? 'TUTORIAL CONFIRMED' : (isAdventureMapOpen ? 'MAP MODAL' : (isTutorialModalOpen ? 'TUTORIAL MODAL' : 'PENDING'))}
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-slate-400">Door / Key:</span>
          <span className="text-slate-200">
            {hasGoldenKey ? 'Key: YES' : 'Key: NO'} | {isBackstageDoorUnlocked ? 'Door: OPEN' : 'Door: LOCKED'}
          </span>
        </div>
      </div>

      {/* Collision Status */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1">
            <ShieldAlert size={12} className={isCol ? 'text-rose-400 animate-pulse' : 'text-emerald-400'} />
            Camera Obstruction:
          </span>
          <span className={`font-bold px-1.5 py-0.5 rounded ${
            isCol
              ? 'bg-rose-500/20 text-rose-300 border border-rose-400/50'
              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
          }`}>
            {isCol ? 'COLLIDING' : 'CLEAR'}
          </span>
        </div>

        {isCol && (
          <div className="flex items-center justify-between bg-rose-950/40 px-2 py-1 rounded border border-rose-500/30">
            <span className="text-rose-300 text-[10px]">Hit Obstacle:</span>
            <span className="text-amber-300 font-bold text-[10px] truncate max-w-[140px]">
              {telemetry.camCol.obstacleName}
            </span>
          </div>
        )}

        {/* Distance Metrics */}
        <div className="grid grid-cols-3 gap-1 pt-1 text-center">
          <div className="bg-black/30 p-1 rounded border border-white/5">
            <div className="text-[9px] text-slate-400">Desired</div>
            <div className="text-amber-300 font-bold">
              {Number(telemetry.camCol.requestedDistance).toFixed(2)}m
            </div>
          </div>
          <div className="bg-black/30 p-1 rounded border border-white/5">
            <div className="text-[9px] text-slate-400">Allowed</div>
            <div className={`font-bold ${isCol ? 'text-rose-300' : 'text-emerald-300'}`}>
              {Number(telemetry.camCol.allowedDistance).toFixed(2)}m
            </div>
          </div>
          <div className="bg-black/30 p-1 rounded border border-white/5">
            <div className="text-[9px] text-slate-400">Effective</div>
            <div className="text-amber-400 font-bold">
              {Number(telemetry.camCol.effectiveDistance).toFixed(2)}m
            </div>
          </div>
        </div>

        {/* Player Locomotion Kinematics */}
        <div className="pt-2 mt-1 border-t border-white/10 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-1">
              <Footprints size={12} className="text-amber-400" />
              Player Pos:
            </span>
            <span className="text-slate-200 font-bold">
              [{telemetry.player.posX}, {telemetry.player.posY}, {telemetry.player.posZ}]
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-1">
              <Activity size={12} className="text-amber-400" />
              Speed & State:
            </span>
            <span className="text-slate-200">
              <strong className="text-amber-300">{telemetry.player.speed} m/s</strong> ({telemetry.player.jumpPhase})
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-400 text-[10px]">
            <span>Companion Distance:</span>
            <span className="text-amber-200 font-bold">{telemetry.creatorDist}m</span>
          </div>
        </div>

        {/* Deterministic Test Runner Button */}
        <div className="pt-2 mt-1 border-t border-white/10">
          <button
            onClick={handleRunTests}
            disabled={isRunningTests}
            className="w-full py-1.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Play size={12} />
            <span>{isRunningTests ? 'Running Regression Suite...' : 'Run Regression Tests (11/11)'}</span>
          </button>

          {testResults && (
            <div className="mt-2 p-2 rounded-lg bg-black/40 border border-white/10 space-y-1 text-[10px]">
              <div className="flex items-center justify-between font-bold">
                <span>Suite Results:</span>
                <span className={testResults.allPassed ? 'text-emerald-400' : 'text-rose-400'}>
                  {testResults.passedCount} / {testResults.total} PASSED
                </span>
              </div>
              <div className="max-h-24 overflow-y-auto space-y-0.5 custom-scrollbar pr-1">
                {testResults.results.map((r, i) => (
                  <div key={i} className="flex items-start gap-1">
                    {r.passed ? (
                      <CheckCircle2 size={11} className="text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle size={11} className="text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <span className={r.passed ? 'text-slate-300 truncate' : 'text-rose-300 truncate'}>
                      {r.testName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quick Shortcut Hint */}
        <div className="pt-1.5 text-[9.5px] text-slate-400 italic">
          Press <strong className="text-amber-300">[R]</strong> to snap camera behind avatar.
        </div>
      </div>
    </div>
  )
}
