/**
 * SceneErrorBoundary.jsx — React Three Fiber 3D Scene Error Boundary (Phase 3E.2)
 * 
 * Guards the 3D WebGL Canvas against component rendering errors, missing assets,
 * or runtime exceptions within any adventure scene.
 * 
 * Prevents whole-canvas unmounts and permanent black screens:
 * 1. Catches scene-level exceptions cleanly.
 * 2. Maintains WebGL lighting and basic ground plane so the viewport is never pure black.
 * 3. Renders a meaningful diagnostic fallback card with a safe retry button.
 */

import React from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default class SceneErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('[SceneErrorBoundary] Caught 3D Scene Exception:', error, errorInfo)
    try {
      useGameState.setState({
        lastSceneError: error?.message || 'Unknown scene error',
        isSceneErrorActive: true
      })
    } catch {}
  }

  handleRetry = () => {
    try {
      useGameState.setState({ isSceneErrorActive: false, lastSceneError: null })
    } catch {}
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      const chapterId = useGameState.getState().currentChapterId || 5
      const chapterTitle = useGameState.getState().chapters?.[chapterId]?.title || `Chapter ${chapterId}`

      return (
        <group name="SceneErrorFallback">
          {/* 1. Base Lighting so canvas is never pure black */}
          <ambientLight intensity={0.9} color="#e2e8f0" />
          <directionalLight position={[5, 10, 5]} intensity={1.5} color="#ffffff" />

          {/* 2. Safety Ground Surface */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
            <planeGeometry args={[60, 60]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>

          {/* 3. In-World Diagnostic Fallback Card */}
          <Html position={[0, 1.8, 2.0]} center distanceFactor={10}>
            <div className="glass-panel p-6 rounded-2xl border border-rose-500/80 shadow-[0_0_35px_rgba(244,63,94,0.4)] text-center max-w-md w-full bg-black/90 select-none animate-fade-in text-rose-100">
              <div className="w-12 h-12 rounded-full bg-rose-500/20 border border-rose-400/60 text-rose-400 flex items-center justify-center mx-auto mb-3 shadow-[0_0_20px_rgba(244,63,94,0.3)]">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400 mb-1">
                Scene Initialization Interrupted
              </h3>
              <h2 className="text-base font-serif font-bold text-slate-100 mb-2">
                {chapterTitle}
              </h2>
              <p className="text-xs text-rose-200/80 font-mono bg-rose-950/40 p-2.5 rounded-lg border border-rose-500/30 mb-4 text-left overflow-auto max-h-24">
                {this.state.error?.message || 'A runtime error occurred while rendering the scene.'}
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={this.handleRetry}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-serif font-bold text-xs flex items-center gap-2 cursor-pointer transition-all shadow-lg"
                >
                  <RotateCcw size={14} />
                  <span>Retry Loading Scene</span>
                </button>
              </div>
            </div>
          </Html>
        </group>
      )
    }

    return this.props.children
  }
}
