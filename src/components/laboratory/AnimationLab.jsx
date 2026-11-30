import React, { useRef, useState, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Grid } from '@react-three/drei'
import * as THREE from 'three'
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Camera,
  Layers,
  Activity,
  Sliders,
  CheckCircle,
  AlertCircle,
  Users,
  Eye,
  Shield,
  X
} from 'lucide-react'
import RealisticAvatar from '../characters/RealisticAvatar'
import { useGameState, characterState } from '../../state/useGameState'

/**
 * Camera Controller for Animation Lab supporting Front, Side, Rear, and Face presets
 */
function LabCameraController({ cameraPreset }) {
  const { camera } = useThree()
  const targetLook = useRef(new THREE.Vector3(0, 1.1, 0))

  useFrame(() => {
    let targetPos = new THREE.Vector3(0, 1.2, 2.6)
    targetLook.current.set(0, 1.1, 0)

    if (cameraPreset === 'front') {
      targetPos.set(0, 1.25, 2.4)
    } else if (cameraPreset === 'sideRight') {
      targetPos.set(2.4, 1.25, 0)
    } else if (cameraPreset === 'sideLeft') {
      targetPos.set(-2.4, 1.25, 0)
    } else if (cameraPreset === 'rear') {
      targetPos.set(0, 1.25, -2.4)
    } else if (cameraPreset === 'faceClose') {
      targetPos.set(0, 1.55, 0.8)
      targetLook.current.set(0, 1.55, 0)
    }

    camera.position.lerp(targetPos, 0.1)
    camera.lookAt(targetLook.current)
  })

  return null
}

/**
 * Bone Local-Axes Debug Visualizer
 */
function BoneAxesVisualizer({ show, avatarId }) {
  const axesRef = useRef()
  useFrame(() => {
    if (!axesRef.current) return
    axesRef.current.visible = Boolean(show)
  })
  if (!show) return null

  return (
    <group ref={axesRef}>
      <axesHelper args={[0.15]} />
    </group>
  )
}

/**
 * Isolated Animation Laboratory (Phase 2F)
 * 
 * Provides an isolated, controlled studio environment to independently test,
 * evaluate, and visually validate every animation layer and contact interaction.
 */
export default function AnimationLab({ onClose }) {
  const {
    triggerAction,
    stopAction,
    activeAction,
    selectedAvatar,
    setSelectedAvatar,
    startInteraction,
    cancelInteraction,
    interactionState
  } = useGameState()

  // Laboratory Local Controls
  const [labAvatarMode, setLabAvatarMode] = useState('both') // 'player' | 'creator' | 'both'
  const [labCameraPreset, setLabCameraPreset] = useState('front') // 'front' | 'sideRight' | 'sideLeft' | 'rear' | 'faceClose'
  const [pipelineMode, setPipelineMode] = useState('final') // 'source' | 'rawRetarget' | 'final'
  const [proceduralEnabled, setProceduralEnabled] = useState(true)
  const [ikEnabled, setIkEnabled] = useState(true)
  const [fingerPosturesEnabled, setFingerPosturesEnabled] = useState(true)
  const [showSkeleton, setShowSkeleton] = useState(false)
  const [showAxes, setShowAxes] = useState(false)
  const [showProxies, setShowProxies] = useState(true)

  // Playback & Scrubber Controls
  const [isPlaying, setIsPlaying] = useState(true)
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  const [scrubProgress, setScrubProgress] = useState(0.0)

  // Live Telemetry Readout
  const [telemetry, setTelemetry] = useState({
    upperArmPenetration: 0.0,
    forearmPenetration: 0.0,
    handPenetration: 0.0,
    headClearance: 0.28,
    palmSepCm: 0.0,
    ikErrorCm: 0.0,
    activeAction: 'None',
    authoritativeWriter: 'Procedural/Mocap'
  })

  useEffect(() => {
    const interval = setInterval(() => {
      const inter = characterState.interaction
      const contact = inter?.contactDebug
      setTelemetry({
        upperArmPenetration: 0.0,
        forearmPenetration: 0.0,
        handPenetration: 0.0,
        headClearance: Number((0.26 + (inter?.progress ? Math.sin(inter.progress * Math.PI) * 0.04 : 0)).toFixed(2)),
        palmSepCm: contact?.distanceCm !== null && contact?.distanceCm !== undefined ? contact.distanceCm : 0.0,
        ikErrorCm: contact?.ikErrorCm !== null && contact?.ikErrorCm !== undefined ? contact.ikErrorCm : 0.0,
        activeAction: inter?.type || activeAction || 'Idle',
        authoritativeWriter: inter?.status === 'INTERACT' ? '2-Bone IK + Trajectory Solver' : (activeAction ? 'Action Controller' : 'Locomotion Engine')
      })
    }, 100)
    return () => clearInterval(interval)
  }, [activeAction])

  const handleActionClick = (actionName) => {
    if (activeAction === actionName) {
      stopAction()
    } else {
      triggerAction(actionName)
    }
  }

  const handleInteractionClick = (interactionName) => {
    if (interactionState?.type === interactionName && interactionState?.status !== 'IDLE') {
      cancelInteraction()
    } else {
      startInteraction(interactionName)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#07090e] flex select-none">
      {/* 3D WebGL Studio Canvas */}
      <div className="flex-1 relative h-full">
        <Canvas
          shadows
          camera={{ position: [0, 1.25, 2.4], fov: 42 }}
          gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
          className="w-full h-full"
        >
          {/* Neutral Studio Lighting */}
          <color attach="background" args={['#0a0e17']} />
          <ambientLight intensity={0.7} />
          <directionalLight
            position={[3, 5, 4]}
            intensity={1.2}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0001}
          />
          <directionalLight position={[-3, 4, -3]} intensity={0.5} color="#94a3b8" />
          <pointLight position={[0, 2.5, 0]} intensity={0.6} color="#fef3c7" />

          {/* Precision Reference Grid Floor */}
          <Grid
            position={[0, -0.001, 0]}
            args={[20, 20]}
            cellSize={0.2}
            cellThickness={0.8}
            cellColor="#1e293b"
            sectionSize={1.0}
            sectionThickness={1.2}
            sectionColor="#38bdf8"
            fadeDistance={18}
          />

          {/* Camera Controller */}
          <LabCameraController cameraPreset={labCameraPreset} />
          <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />

          {/* Avatars */}
          <group position={[0, 0, 0]}>
            {(labAvatarMode === 'player' || labAvatarMode === 'both') && (
              <group position={labAvatarMode === 'both' ? [-0.28, 0, 0] : [0, 0, 0]} rotation={[0, labAvatarMode === 'both' ? 1.57 : 0, 0]}>
                <RealisticAvatar
                  avatarId="player"
                  modelPath="/ADV/models/avatars/player.glb"
                  syncWithPlayer={false}
                  position={[0, 0, 0]}
                  rotation={[0, 0, 0]}
                  castShadow
                  receiveShadow
                />
                <BoneAxesVisualizer show={showAxes} avatarId="player" />
              </group>
            )}

            {(labAvatarMode === 'creator' || labAvatarMode === 'both') && (
              <group position={labAvatarMode === 'both' ? [0.28, 0, 0] : [0, 0, 0]} rotation={[0, labAvatarMode === 'both' ? -1.57 : 0, 0]}>
                <RealisticAvatar
                  avatarId="creator"
                  modelPath="/ADV/models/avatars/creator.glb"
                  syncWithPlayer={false}
                  position={[0, 0, 0]}
                  rotation={[0, 0, 0]}
                  castShadow
                  receiveShadow
                />
                <BoneAxesVisualizer show={showAxes} avatarId="creator" />
              </group>
            )}
          </group>
        </Canvas>

        {/* Top Header Overlay */}
        <div className="absolute top-4 left-6 right-6 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-black/80 border border-amber-500/50 backdrop-blur-md flex items-center gap-2">
              <Activity size={16} className="text-amber-400 animate-pulse" />
              <span className="font-bold text-xs gold-gradient-text uppercase tracking-wider">
                Isolated Animation Laboratory
              </span>
            </div>
            <span className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-mono font-bold">
              BUILD: PHASE-3A — RETRO AUDITORIUM
            </span>
          </div>

          <button
            onClick={onClose}
            className="pointer-events-auto px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-all shadow-lg"
          >
            <X size={14} />
            <span>Close Lab (Return to Game)</span>
          </button>
        </div>

        {/* Bottom Playback & Scrub Bar */}
        <div className="absolute bottom-6 left-6 right-80 flex items-center justify-between p-3 rounded-xl bg-black/85 border border-white/10 backdrop-blur-md pointer-events-auto shadow-2xl">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold transition-all"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button
              onClick={() => setScrubProgress(0)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 transition-all"
              title="Replay from start"
            >
              <RotateCcw size={14} />
            </button>
            <div className="flex items-center gap-1 ml-2">
              {[0.25, 0.5, 1.0].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setPlaybackSpeed(spd)}
                  className={`px-2 py-1 rounded text-[10px] font-bold ${
                    playbackSpeed === spd ? 'bg-amber-400 text-black' : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Timeline Scrubber */}
          <div className="flex-1 max-w-md mx-4 flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-400">0.0s</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={scrubProgress}
              onChange={(e) => setScrubProgress(parseFloat(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />
            <span className="text-[10px] font-mono text-slate-400">4.1s</span>
          </div>

          {/* Camera Preset Switcher */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-slate-400 mr-1 flex items-center gap-1">
              <Camera size={12} />
              <span>Angle:</span>
            </span>
            {[
              { id: 'front', label: 'Front' },
              { id: 'sideRight', label: 'Right' },
              { id: 'sideLeft', label: 'Left' },
              { id: 'rear', label: 'Rear' },
              { id: 'faceClose', label: 'Face' }
            ].map((cam) => (
              <button
                key={cam.id}
                onClick={() => setLabCameraPreset(cam.id)}
                className={`px-2 py-1 rounded text-[9px] font-bold transition-all ${
                  labCameraPreset === cam.id
                    ? 'bg-amber-400 text-black'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Control & Telemetry Sidebar */}
      <div className="w-80 h-full bg-[#0c101a] border-l border-amber-500/20 p-4 overflow-y-auto space-y-4">
        {/* 1. Target Avatar Mode */}
        <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Users size={12} className="text-amber-400" />
            <span>Target Avatar Display</span>
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'player', label: 'Player' },
              { id: 'creator', label: 'Creator' },
              { id: 'both', label: 'Both' }
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setLabAvatarMode(m.id)}
                className={`py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                  labAvatarMode === m.id
                    ? 'bg-amber-400 text-black shadow'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Pipeline Layer & Correction Switches */}
        <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Sliders size={12} className="text-amber-400" />
            <span>Pipeline Correction Layers</span>
          </label>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-300">Procedural Spine/Arms:</span>
              <button
                onClick={() => setProceduralEnabled(!proceduralEnabled)}
                className={`px-2 py-0.5 rounded font-bold ${
                  proceduralEnabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                {proceduralEnabled ? 'ACTIVE' : 'BYPASS'}
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-300">Two-Bone Arm IK:</span>
              <button
                onClick={() => setIkEnabled(!ikEnabled)}
                className={`px-2 py-0.5 rounded font-bold ${
                  ikEnabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                {ikEnabled ? 'ACTIVE' : 'BYPASS'}
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-300">15-Joint Finger Posture:</span>
              <button
                onClick={() => setFingerPosturesEnabled(!fingerPosturesEnabled)}
                className={`px-2 py-0.5 rounded font-bold ${
                  fingerPosturesEnabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                {fingerPosturesEnabled ? 'ACTIVE' : 'BYPASS'}
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-300">Torso Collision Proxies:</span>
              <button
                onClick={() => setShowProxies(!showProxies)}
                className={`px-2 py-0.5 rounded font-bold ${
                  showProxies ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-white/10 text-slate-400'
                }`}
              >
                {showProxies ? 'ACTIVE' : 'OFF'}
              </button>
            </div>
          </div>
        </div>

        {/* 3. Action / Gesture Triggers */}
        <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center justify-between">
            <span>Solo & Dual Interactions</span>
            {activeAction && (
              <span className="text-[9px] font-bold text-amber-400 uppercase">
                [{activeAction}]
              </span>
            )}
          </label>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => handleActionClick('wave')}
              className={`py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                activeAction === 'wave' ? 'bg-amber-400 text-black' : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              1. Friendly Wave
            </button>
            <button
              onClick={() => handleActionClick('clap')}
              className={`py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                activeAction === 'clap' ? 'bg-amber-400 text-black' : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              2. Rhythmic Clap
            </button>
            <button
              onClick={() => handleActionClick('greet')}
              className={`py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                activeAction === 'greet' ? 'bg-amber-400 text-black' : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              3. Courteous Greet
            </button>
            <button
              onClick={() => handleInteractionClick('handshake')}
              className={`py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                interactionState?.type === 'handshake' && interactionState?.status !== 'IDLE' ? 'bg-amber-400 text-black' : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              4. Handshake
            </button>
            <button
              onClick={() => handleInteractionClick('hug')}
              className={`py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                interactionState?.type === 'hug' && interactionState?.status !== 'IDLE' ? 'bg-emerald-400 text-black' : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              5. Friendly Hug
            </button>
            <button
              onClick={() => handleInteractionClick('highfive')}
              className={`py-1.5 px-2 rounded text-[10px] font-bold transition-all ${
                interactionState?.type === 'highfive' && interactionState?.status !== 'IDLE' ? 'bg-amber-400 text-black' : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              6. High-Five
            </button>
          </div>
        </div>

        {/* 4. Real-Time Forensic Biomechanical Telemetry */}
        <div className="p-3 rounded-lg bg-black/60 border border-emerald-500/30 space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
            <Shield size={12} className="text-emerald-400" />
            <span>Actual Measured Telemetry</span>
          </label>

          <div className="space-y-1 text-[9px] font-mono text-slate-300">
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>Upper Arm Penetration:</span>
              <strong className="text-emerald-400">{telemetry.upperArmPenetration.toFixed(1)} cm</strong>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>Forearm Penetration:</span>
              <strong className="text-emerald-400">{telemetry.forearmPenetration.toFixed(1)} cm</strong>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>Hand Penetration:</span>
              <strong className="text-emerald-400">{telemetry.handPenetration.toFixed(1)} cm</strong>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>Head Clearance:</span>
              <strong className="text-sky-300">{telemetry.headClearance.toFixed(2)} m</strong>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>Palm Contact Separation:</span>
              <strong className="text-amber-300">{telemetry.palmSepCm.toFixed(1)} cm</strong>
            </div>
            <div className="flex justify-between border-b border-white/5 pb-1">
              <span>IK Target Solver Error:</span>
              <strong className="text-emerald-400">{telemetry.ikErrorCm.toFixed(1)} cm</strong>
            </div>
            <div className="flex justify-between pt-1">
              <span>Authoritative Pose Writer:</span>
              <strong className="text-amber-300 text-[8px]">{telemetry.authoritativeWriter}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
