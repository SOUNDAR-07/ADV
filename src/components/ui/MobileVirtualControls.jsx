import React, { useRef } from 'react'
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Zap } from 'lucide-react'
import { useGameState } from '../../state/useGameState'

export default function MobileVirtualControls() {
  const { setMobileMovement, setMobileJump } = useGameState()
  const touchStartRef = useRef({ x: 0, y: 0 })

  const handleTouchStart = (dir) => {
    switch (dir) {
      case 'up': setMobileMovement({ x: 0, y: -1 }); break
      case 'down': setMobileMovement({ x: 0, y: 1 }); break
      case 'left': setMobileMovement({ x: -1, y: 0 }); break
      case 'right': setMobileMovement({ x: 1, y: 0 }); break
      default: break
    }
  }

  const handleTouchEnd = () => {
    setMobileMovement({ x: 0, y: 0 })
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-30 sm:hidden">
      {/* Virtual D-Pad on bottom-left */}
      <div className="absolute bottom-20 left-6 pointer-events-auto">
        <div className="grid grid-cols-3 gap-1 w-28 h-28 p-2 rounded-2xl glass-panel border border-amber-500/30">
          <div />
          <button
            onMouseDown={() => handleTouchStart('up')}
            onMouseUp={handleTouchEnd}
            onTouchStart={() => handleTouchStart('up')}
            onTouchEnd={handleTouchEnd}
            className="flex items-center justify-center rounded-lg bg-white/10 active:bg-amber-500/40 text-amber-200"
          >
            <ArrowUp size={18} />
          </button>
          <div />

          <button
            onMouseDown={() => handleTouchStart('left')}
            onMouseUp={handleTouchEnd}
            onTouchStart={() => handleTouchStart('left')}
            onTouchEnd={handleTouchEnd}
            className="flex items-center justify-center rounded-lg bg-white/10 active:bg-amber-500/40 text-amber-200"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex items-center justify-center text-[9px] uppercase tracking-tighter text-amber-400/60 font-serif">
            Move
          </div>
          <button
            onMouseDown={() => handleTouchStart('right')}
            onMouseUp={handleTouchEnd}
            onTouchStart={() => handleTouchStart('right')}
            onTouchEnd={handleTouchEnd}
            className="flex items-center justify-center rounded-lg bg-white/10 active:bg-amber-500/40 text-amber-200"
          >
            <ArrowRight size={18} />
          </button>

          <div />
          <button
            onMouseDown={() => handleTouchStart('down')}
            onMouseUp={handleTouchEnd}
            onTouchStart={() => handleTouchStart('down')}
            onTouchEnd={handleTouchEnd}
            className="flex items-center justify-center rounded-lg bg-white/10 active:bg-amber-500/40 text-amber-200"
          >
            <ArrowDown size={18} />
          </button>
          <div />
        </div>
      </div>

      {/* Action / Jump Button on bottom-right */}
      <div className="absolute bottom-24 right-6 pointer-events-auto">
        <button
          onMouseDown={() => setMobileJump(true)}
          onMouseUp={() => setMobileJump(false)}
          onTouchStart={() => setMobileJump(true)}
          onTouchEnd={() => setMobileJump(false)}
          className="w-14 h-14 rounded-full glass-panel border border-amber-400/50 flex flex-col items-center justify-center active:bg-amber-500/40 text-amber-200 shadow-lg"
        >
          <Zap size={18} />
          <span className="text-[8px] uppercase tracking-wider font-bold">Act</span>
        </button>
      </div>
    </div>
  )
}
