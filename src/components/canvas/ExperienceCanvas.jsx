import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import CinematicLighting from './CinematicLighting'
import CinematicCameraRig from './CinematicCameraRig'
import TestEnvironment from './TestEnvironment'
import AuditoriumScene from './AuditoriumScene'
import CityScene from './CityScene'
import ForestScene from './ForestScene'
import CoastalAdventureScene from './CoastalAdventureScene'
import WaterfallAdventureScene from './WaterfallAdventureScene'
import HarurKingdomScene from './HarurKingdomScene'
import HarurKingdomArrivalScene from './HarurKingdomArrivalScene'
import SceneErrorBoundary from './SceneErrorBoundary'
import SceneLoadingFallback from './SceneLoadingFallback'
import { useGameState } from '../../state/useGameState'

export default function ExperienceCanvas() {
  const { currentChapterId } = useGameState()

  return (
    <div
      className="canvas-container"
      onPointerDown={() => {
        if (typeof document !== 'undefined' && document.activeElement && document.activeElement.tagName === 'BUTTON') {
          document.activeElement.blur()
        }
      }}
    >
      <Canvas
        shadows={{ type: THREE.PCFSoftShadowMap }}
        camera={{
          position: [0, 4.5, 11],
          fov: 45,
          near: 0.1,
          far: 500
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.22
        }}
        dpr={[1, 2]}
      >
        <color attach="background" args={[currentChapterId === 1 ? '#1a141f' : (currentChapterId === 2 ? '#0c1220' : (currentChapterId === 3 ? '#153226' : (currentChapterId === 4 ? '#0284c7' : (currentChapterId === 5 ? '#0f172a' : (currentChapterId === 6 ? '#13111c' : '#07090e')))))]} />
        <fog attach="fog" args={[currentChapterId === 1 ? '#1a141f' : (currentChapterId === 2 ? '#0c1220' : (currentChapterId === 3 ? '#1e3e32' : (currentChapterId === 4 ? '#0369a1' : (currentChapterId === 5 ? '#1e293b' : (currentChapterId === 6 ? '#13111c' : '#07090e'))))), currentChapterId === 2 ? 35 : (currentChapterId === 3 ? 38 : (currentChapterId === 4 ? 20 : (currentChapterId === 6 ? 45 : 28))), currentChapterId === 2 ? 115 : (currentChapterId === 3 ? 125 : (currentChapterId === 4 ? 140 : (currentChapterId === 6 ? 160 : 95)))]} />

        {/* Authoritative Gameplay Camera Rig is permanently mounted outside scene Suspense */}
        <CinematicCameraRig />

        {/* Scene-level Error Boundary and Loading Fallback */}
        <SceneErrorBoundary>
          <Suspense fallback={<SceneLoadingFallback />}>
            {currentChapterId === 1 ? (
              <AuditoriumScene />
            ) : currentChapterId === 2 ? (
              <CityScene />
            ) : currentChapterId === 3 ? (
              <ForestScene />
            ) : currentChapterId === 4 ? (
              <CoastalAdventureScene />
            ) : currentChapterId === 5 ? (
              <WaterfallAdventureScene />
            ) : currentChapterId === 6 ? (
              <HarurKingdomScene />
            ) : (
              <>
                <CinematicLighting />
                <TestEnvironment />
              </>
            )}
          </Suspense>
        </SceneErrorBoundary>
      </Canvas>
    </div>
  )
}
