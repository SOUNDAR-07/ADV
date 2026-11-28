import React from 'react'
import ExperienceCanvas from './components/canvas/ExperienceCanvas'
import CinematicHUD from './components/ui/CinematicHUD'
import CinematicLoader from './components/ui/CinematicLoader'
import ControlsModal from './components/ui/ControlsModal'
import MobileVirtualControls from './components/ui/MobileVirtualControls'
import AvatarDebugPanel from './components/ui/AvatarDebugPanel'
import DiagnosticErrorBoundary from './components/ui/DiagnosticErrorBoundary'
import CharacterSelection from './components/customization/CharacterSelection'
import InteractionPrompt from './components/ui/InteractionPrompt'
import InteractionMenu from './components/ui/InteractionMenu'
import DialogueBox from './components/ui/DialogueBox'
import QueenLaraDialogueModal from './components/ui/QueenLaraDialogueModal'
import AdventureMapModal from './components/ui/AdventureMapModal'
import TutorialModal from './components/ui/TutorialModal'
import Chapter2TransitionModal from './components/ui/Chapter2TransitionModal'
import Chapter3TransitionModal from './components/ui/Chapter3TransitionModal'
import CityMemoryModal from './components/ui/CityMemoryModal'
import ForestMemoryModal from './components/ui/ForestMemoryModal'
import SeamlessChapterTransition from './components/cinematics/SeamlessChapterTransition'
import CheckpointBriefingHUD from './components/ui/CheckpointBriefingHUD'
import ScreenHostModal from './components/ui/ScreenHostModal'
import OffScreenNavigationIndicator from './components/ui/OffScreenNavigationIndicator'
import AnimationLab from './components/laboratory/AnimationLab'
import CameraDiagnosticsOverlay from './components/ui/CameraDiagnosticsOverlay'
import { useGameState } from './state/useGameState'

export default function App() {
  const { isCinematicLetterbox, isCustomizing, isLabMode, toggleLabMode, isDevMode } = useGameState()

  return (
    <main className={`relative w-full h-full overflow-hidden ${isCinematicLetterbox ? 'letterbox-active' : ''}`}>
      {/* 21:9 Cinematic Letterbox Bars */}
      <div className="letterbox-bar top" />
      <div className="letterbox-bar bottom" />

      {/* Primary 3D WebGL Canvas */}
      <ExperienceCanvas />

      {/* Interactive HUD Overlay */}
      <CinematicHUD />

      {/* Dynamic Off-Screen Navigation Direction Indicator (Phase 3A.7) */}
      <OffScreenNavigationIndicator />

      {/* Cinematic Character Selection & Costume Customization (Phase 2C) */}
      <CharacterSelection />

      {/* Cinematic Dual Interaction System (Phase 2D) */}
      <InteractionPrompt />
      <InteractionMenu />
      <DialogueBox />

      {/* Chapter 5 Queen Lara Conversation Modal (Phase 3E) */}
      <QueenLaraDialogueModal />

      {/* 11-Chapter Living World Adventure Map Modal (Phase 3A.1) */}
      <AdventureMapModal />

      {/* Interactive Game Tutorial & Confirmation Modal (Phase 3A.6) */}
      <TutorialModal />

      {/* Chapter 2 Exit Transition Modal (Phase 3A.6 Section 8) */}
      <Chapter2TransitionModal />

      {/* Chapter 2 Memory Modal (Phase 3B) */}
      <CityMemoryModal />

      {/* Chapter 3 Forest Memory Modal (Phase 3C) */}
      <ForestMemoryModal />

      {/* Chapter 3 Exit Transition Modal (Phase 3B) */}
      <Chapter3TransitionModal />

      {/* Seamless Golden Passage Chapter Transition (Phase 3B.1) */}
      <SeamlessChapterTransition />

      {/* Checkpoint Briefing & Virtual Host Dialogue HUD (Phase 3B.1) */}
      <CheckpointBriefingHUD />

      {/* 2D/3D Holographic Communication Screen Modal (Phase 3B.1) */}
      <ScreenHostModal />

      {/* Animation & Rig Dev Debugger Panel protected by isolated Error Boundary (Dev Mode only) */}
      {isDevMode && (
        <DiagnosticErrorBoundary>
          <AvatarDebugPanel />
        </DiagnosticErrorBoundary>
      )}

      {/* Real-Time Camera & Locomotion Collision Diagnostics (Dev Mode only) */}
      <CameraDiagnosticsOverlay />

      {/* Isolated Animation Laboratory (Phase 2F) */}
      {isLabMode && <AnimationLab onClose={toggleLabMode} />}

      {/* Controls Help Modal */}
      <ControlsModal />

      {/* Mobile Touch Virtual Controls (hidden during customization) */}
      {!isCustomizing && <MobileVirtualControls />}

      {/* Initial Cinematic Intro / Asset Loader */}
      <CinematicLoader />
    </main>
  )
}
