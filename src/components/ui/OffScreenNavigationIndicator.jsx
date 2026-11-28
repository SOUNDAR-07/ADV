/**
 * Off-Screen Direction Indicator (Phase 3A.7 Section 3)
 * 
 * Displays a sleek golden directional pointer along the screen perimeter when
 * the active mission destination is outside the camera's view frustum.
 * 
 * Features:
 * - Rotates dynamically to point directly towards the off-screen target.
 * - Displays destination title and distance in meters.
 * - Fades in/out smoothly as target leaves or enters the viewport.
 * - Clickable or passive pointer-events-none styling that never interferes with gameplay.
 */

import React, { useState, useEffect, useRef } from 'react'
import { Navigation, Compass } from 'lucide-react'
import { characterState, useGameState } from '../../state/useGameState'

export default function OffScreenNavigationIndicator() {
  const { isNavigationEnabled, getNavigationTarget } = useGameState()
  const [indicator, setIndicator] = useState({
    visible: false,
    x: 0,
    y: 0,
    angleDeg: 0,
    distanceM: 0,
    targetName: ''
  })
  const animFrameRef = useRef()

  useEffect(() => {
    const updateLoop = () => {
      const navTarget = getNavigationTarget()
      const nav = characterState.navigation

      if (isNavigationEnabled && navTarget && nav && nav.isOffScreen) {
        setIndicator({
          visible: true,
          x: nav.screenX || 0,
          y: nav.screenY || 0,
          angleDeg: nav.angleDeg || 0,
          distanceM: nav.distanceM || 0,
          targetName: nav.targetName || navTarget.name || 'Objective'
        })
      } else {
        setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev))
      }

      animFrameRef.current = requestAnimationFrame(updateLoop)
    }

    animFrameRef.current = requestAnimationFrame(updateLoop)
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [isNavigationEnabled, getNavigationTarget])

  if (!indicator.visible) return null

  return (
    <div
      className="fixed z-40 pointer-events-none select-none transition-transform duration-75 ease-out"
      style={{
        left: `${indicator.x}px`,
        top: `${indicator.y}px`,
        transform: 'translate(-50%, -50%)'
      }}
    >
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/90 border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.6)] backdrop-blur-md animate-pulse">
        {/* Directional Arrow Icon rotated toward off-screen destination */}
        <div
          className="w-5 h-5 rounded-full bg-amber-500 text-black flex items-center justify-center shrink-0 shadow-md"
          style={{
            transform: `rotate(${indicator.angleDeg}deg)`
          }}
        >
          <Navigation size={12} className="fill-black" />
        </div>

        {/* Target Name & Distance */}
        <span className="text-xs font-serif font-bold text-amber-200 tracking-wide whitespace-nowrap">
          {indicator.targetName}
        </span>
        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-extrabold whitespace-nowrap">
          {indicator.distanceM}m
        </span>
      </div>
    </div>
  )
}
