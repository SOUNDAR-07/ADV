import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { characterState, useGameState } from '../../state/useGameState'
import { solveHandFingerPosture } from '../../utils/armIK'
import { speechLipSync } from '../../utils/speechLipSync'
import { interactionAudio } from '../../utils/interactionAudio'
import { createAvatarAnimationController, loadMocapClip } from '../../utils/motionRetargeting'

// Preload both creator and player GLTF models
useGLTF.preload('/ADV/models/avatars/creator.glb')
useGLTF.preload('/ADV/models/avatars/player.glb')

/**
 * Mathematically verified target local quaternions for natural relaxed human Idle pose.
 * Derived from creator.glb's exact skeleton hierarchy and joint coordinate frames.
 */
const IDLE_POSE_QUATS = {
  LeftArm: new THREE.Quaternion(0.6308419, -0.0834043, -0.0249423, 0.7710124).normalize(),
  RightArm: new THREE.Quaternion(0.6308423, 0.0834046, 0.0249417, 0.7710121).normalize(),
  LeftForeArm: new THREE.Quaternion(-0.0361240, 0.0424598, -0.0020201, 0.9984429).normalize(),
  RightForeArm: new THREE.Quaternion(-0.0349890, -0.0424413, 0.0019365, 0.9984842).normalize()
}
const IDLE_QUATS = IDLE_POSE_QUATS

// Skeletal & Biomechanical IK Constants for creator.glb
const L1 = 0.4229 // Thigh length (LeftUpLeg to LeftLeg)
const L2 = 0.4299 // Shin length (LeftLeg to LeftFoot)
const ANKLE_HEIGHT_REST = 0.0822 // Ankle joint height above shoe sole (Y = 0.000m)

// Reference rest angles for leg chain
const REST_THIGH_PITCH = 0.01428 // radians
const REST_KNEE_BEND = -0.17454 // radians (-10.0 deg)

// Finger bone names for relaxed hand posture
const FINGER_BONES_CURL_X = [
  'Index1', 'Index2', 'Index3',
  'Middle1', 'Middle2', 'Middle3',
  'Ring1', 'Ring2', 'Ring3',
  'Pinky1', 'Pinky2', 'Pinky3'
]

// Reusable scratch objects (zero allocation per frame)
const _qDelta = new THREE.Quaternion()
const _vAxisX = new THREE.Vector3(1, 0, 0)
const _vAxisY = new THREE.Vector3(0, 1, 0)
const _vAxisZ = new THREE.Vector3(0, 0, 1)
const _euler = new THREE.Euler(0, 0, 0, 'YXZ')

// Scratch quaternions for action kinematics & slerp blending (Phase 2A.6)
const _qBaseArmL = new THREE.Quaternion()
const _qBaseArmR = new THREE.Quaternion()
const _qTargetArmL = new THREE.Quaternion()
const _qTargetArmR = new THREE.Quaternion()
const _qActionArmL = new THREE.Quaternion()
const _qActionArmR = new THREE.Quaternion()
const _qBaseForeL = new THREE.Quaternion()
const _qBaseForeR = new THREE.Quaternion()
const _qTargetForeL = new THREE.Quaternion()
const _qTargetForeR = new THREE.Quaternion()
const _qActionForeL = new THREE.Quaternion()
const _qActionForeR = new THREE.Quaternion()
const _qActionHandL = new THREE.Quaternion()
const _qActionHandR = new THREE.Quaternion()

const _vHipLeft = new THREE.Vector3()
const _vHipRight = new THREE.Vector3()
const _vTargetLeft = new THREE.Vector3()
const _vTargetRight = new THREE.Vector3()
const _vFootL = new THREE.Vector3()
const _vFootR = new THREE.Vector3()
const _vHips = new THREE.Vector3()

/**
 * Analytical Two-Bone Leg IK Solver in character-local sagittal plane
 * Solves thigh and knee rotations to precisely reach target ankle position,
 * using model-calibrated bone lengths (boneL1, boneL2) to guarantee natural knee flexion.
 */
function solveTwoBoneIK(hipPos, targetAnklePos, kneeMultiplier = 1.0, boneL1 = L1, boneL2 = L2) {
  const dy = targetAnklePos.y - hipPos.y
  const dz = targetAnklePos.z - hipPos.z
  const dist = Math.hypot(dy, dz)
  const D = Math.min(boneL1 + boneL2 - 0.001, Math.max(0.1, dist))

  const baseAngle = Math.atan2(dz, -dy)
  const cosKnee = (boneL1 * boneL1 + boneL2 * boneL2 - D * D) / (2 * boneL1 * boneL2)
  const kneeInterior = Math.acos(Math.max(-1, Math.min(1, cosKnee)))
  const kneeBend = -(Math.PI - kneeInterior)

  const cosHipOffset = (boneL1 * boneL1 + D * D - boneL2 * boneL2) / (2 * boneL1 * D)
  const hipOffset = Math.acos(Math.max(-1, Math.min(1, cosHipOffset)))
  const thighPitch = baseAngle + hipOffset

  const deltaThigh = thighPitch - REST_THIGH_PITCH
  const deltaKnee = (kneeBend - REST_KNEE_BEND) * kneeMultiplier

  // Real knee flexion angle from straight leg (in degrees)
  const kneeFlexionDeg = (Math.PI - kneeInterior) * (180 / Math.PI)

  return { deltaThigh, deltaKnee, kneeFlexionDeg }
}

/**
 * Continuous Biomechanical Gait Target Generator
 * Dynamically computes foot target positions across walking, running, and sprinting,
 * referencing the model's exact calibrated ankle joint height above shoe sole (ankleH).
 */
function getContinuousFootTarget(cyclePhase, strideHalf, swingLift, stanceRatio, runBlendFactor, ankleH = ANKLE_HEIGHT_REST) {
  const pNorm = (cyclePhase % (Math.PI * 2)) / (Math.PI * 2)
  let isStance = false
  let targetZ = 0
  let targetY = ankleH
  let anklePitch = 0

  if (pNorm <= stanceRatio) {
    // STANCE PHASE: Supporting foot locked to ground plane (Sole Y = 0.00m)
    isStance = true
    const sProgress = pNorm / stanceRatio

    targetY = ankleH
    targetZ = strideHalf * (1.0 - 2.0 * sProgress)

    // Dynamic ankle pitch: forefoot/midfoot strike in running vs heel strike in walking
    if (sProgress < 0.20) {
      // Landing absorption
      const landPitch = THREE.MathUtils.lerp(0.14, 0.06, runBlendFactor)
      anklePitch = (1.0 - sProgress / 0.20) * landPitch
    } else if (sProgress > 0.60) {
      // Powerful plantarflexion push-off
      const pushPitch = THREE.MathUtils.lerp(0.24, 0.38, runBlendFactor)
      anklePitch = -((sProgress - 0.60) / 0.40) * pushPitch
    } else {
      anklePitch = 0
    }
  } else {
    // SWING PHASE: Elevated foot recovery
    isStance = false
    const swProgress = (pNorm - stanceRatio) / (1.0 - stanceRatio)

    // Asymmetric trajectory: higher heel kick behind during running/sprinting
    const curveExp = THREE.MathUtils.lerp(0.85, 0.72, runBlendFactor)
    const swingArc = Math.sin(Math.pow(swProgress, curveExp) * Math.PI)
    targetY = ankleH + swingArc * swingLift

    // Smooth forward progression
    const t = swProgress * swProgress * (3.0 - 2.0 * swProgress)
    targetZ = -strideHalf + t * (2.0 * strideHalf)

    // Late swing pre-landing preparation
    if (swProgress > 0.70) {
      const prepPitch = THREE.MathUtils.lerp(0.14, 0.08, runBlendFactor)
      anklePitch = ((swProgress - 0.70) / 0.30) * prepPitch
    } else {
      anklePitch = 0
    }
  }

  return { isStance, targetY, targetZ, anklePitch }
}

/**
 * RealisticAvatar
 * 
 * Photorealistic MetaPerson avatar component with:
 * - Natural Walking (1.4 m/s), Running (3.2 m/s), and Sprinting (4.5 m/s) Locomotion System.
 * - Smooth frame-rate independent state transitions across Idle, Walk, Run, Sprint.
 * - Analytical Two-Bone Leg IK with ground locking during stance and intentional flight phases during run/sprint.
 * - Athletic running arm swing with natural forward-bent elbows (75-90°), relaxed wrists, and curved fingers.
 * - Dynamic forward torso lean (6-13°) and shoulder-pelvis counter-rotation.
 * - High-frequency live telemetry (Flight phase, Locomotion state, Ground contact, Knee flexion).
 */
export default function RealisticAvatar({
  avatarId = 'player', // 'player' | 'creator'
  modelPath = '/ADV/models/avatars/player.glb',
  syncWithPlayer = true,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  speed = 0,
  scale = 1.0,
  castShadow = true,
  receiveShadow = true
}) {
  const rootGroupRef = useRef()
  const avatarSceneRef = useRef()
  const leftMarkerRef = useRef()
  const rightMarkerRef = useRef()
  const leftRingMatRef = useRef()
  const rightRingMatRef = useRef()
  const leftSphereMatRef = useRef()
  const rightSphereMatRef = useRef()

  const { scene: threeScene } = useThree()

  // Game state controls
  const {
    debugAnimState,
    debugWalkSpeed,
    showSkeletonHelper,
    showSkeletonHelperPlayer,
    showSkeletonHelperCreator,
    showFootDebug,
    debugBlinkSlider,
    debugBreathingActive,
    debugKneeFlexion,
    debugArmSwing,
    debugElbowBend,
    debugFootClearance,
    debugRunSpeed,
    debugSprintSpeed,
    debugRunCadence,
    debugRunArmSwing,
    debugForwardLean,
    playerAnimState,
    creatorAnimState,
    playerAction,
    creatorAction,
    activeAction,
    selectedAvatar,
    triggerAction,
    stopAction,
    playerCustomization,
    isCustomizing
  } = useGameState()

  // Load avatar GLTF
  const avatarGLTF = useGLTF(modelPath)

  // Clone unique scene hierarchy per avatar instance
  const avatarClone = useMemo(() => {
    const cloned = SkeletonUtils.clone(avatarGLTF.scene)
    cloned.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = castShadow
        child.receiveShadow = receiveShadow
        child.frustumCulled = false

        if (child.material) {
          // Clone material uniquely per mesh instance so changes to Player never affect Creator
          child.material = child.material.clone()

          if (child.name.includes('Cornea') || child.material.name?.includes('Cornea')) {
            child.material.transparent = true
            child.material.depthWrite = false
            child.material.roughness = 0.02
            child.material.metalness = 0.05
          }
          if (child.name.includes('Eyeball') || child.material.name?.includes('Eyeball')) {
            child.material.roughness = 0.08
            child.material.metalness = 0.0
          }
          if (child.name.includes('glasses') || child.material.name?.includes('glasses')) {
            child.material.transparent = true
            child.material.opacity = 0.85
            child.material.roughness = 0.08
            child.material.metalness = 0.6
          }
        }
      }
    })
    return cloned
  }, [avatarGLTF.scene, castShadow, receiveShadow])

  // Cache bone references, rest transforms, morph target meshes and dynamic skeletal calibration
  const { bones, restTransforms, morphMeshes, calibration } = useMemo(() => {
    const bMap = {}
    const rMap = {}
    const mMeshes = []

    avatarClone.traverse((obj) => {
      if (obj.isBone) {
        bMap[obj.name] = obj
        rMap[obj.name] = {
          position: obj.position.clone(),
          quaternion: obj.quaternion.clone(),
          scale: obj.scale.clone()
        }
      }
      if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
        mMeshes.push({
          name: obj.name,
          dict: obj.morphTargetDictionary,
          influences: obj.morphTargetInfluences
        })
      }
    })

    // Biomechanical calibration derived directly from this instance's actual skeleton
    const isPlayerModel = modelPath.includes('player') || avatarId === 'player'
    const L1 = bMap.LeftLeg ? bMap.LeftLeg.position.length() : (isPlayerModel ? 0.45130 : 0.42295)
    const L2 = bMap.LeftFoot ? bMap.LeftFoot.position.length() : (isPlayerModel ? 0.45871 : 0.42989)
    const ankleHeightRest = isPlayerModel ? 0.09143 : 0.08220
    const hipsRestY = rMap.Hips ? rMap.Hips.position.y : (isPlayerModel ? 1.00691 : 0.94016)
    const hipSpacingX = bMap.LeftUpLeg ? Math.abs(bMap.LeftUpLeg.position.x) : (isPlayerModel ? 0.07713 : 0.07229)
    const stanceFootX = isPlayerModel ? 0.13945 : 0.13069
    const scaleFactor = L1 / 0.42295 // ~1.0 for creator, ~1.067 for player

    return {
      bones: bMap,
      restTransforms: rMap,
      morphMeshes: mMeshes,
      calibration: {
        L1,
        L2,
        hipsRestY,
        ankleHeightRest,
        hipSpacingX,
        stanceFootX,
        scaleFactor,
        isPlayerModel
      }
    }
  }, [avatarClone, modelPath, avatarId])

  // Apply Player Character Customization (Phase 2C)
  useEffect(() => {
    if (avatarId !== 'player' || !playerCustomization || !avatarClone) return

    avatarClone.traverse((child) => {
      if (child.isMesh) {
        const matName = (child.material?.name || '').toLowerCase()
        const meshName = (child.name || '').toLowerCase()

        // Outfit Top / Shirt
        if (meshName.includes('outfit_top') || matName.includes('outfit_top')) {
          if (child.material && playerCustomization.topColor) {
            child.material.color.set(playerCustomization.topColor)
          }
        }
        // Outfit Bottoms / Pants
        if (meshName.includes('outfit_bottom') || matName.includes('outfit_bottom')) {
          if (child.material && playerCustomization.bottomColor) {
            child.material.color.set(playerCustomization.bottomColor)
          }
        }
        // Outfit Shoes
        if (meshName.includes('outfit_shoes') || matName.includes('outfit_shoes')) {
          if (child.material && playerCustomization.shoesColor) {
            child.material.color.set(playerCustomization.shoesColor)
          }
        }
        // Glasses Mesh & Material
        if (meshName.includes('glasses') || matName.includes('glasses')) {
          child.visible = playerCustomization.glassesVisible !== false
          if (child.material && playerCustomization.glassesColor) {
            child.material.color.set(playerCustomization.glassesColor)
          }
        }
      }
    })
  }, [avatarClone, avatarId, playerCustomization])

  // Purely visual SkeletonHelper safely mounted directly to Three scene root
  const isHelperActive = showSkeletonHelper || (avatarId === 'player' ? showSkeletonHelperPlayer : showSkeletonHelperCreator)

  useEffect(() => {
    if (!isHelperActive || !avatarClone || !threeScene) return
    let helper = null
    try {
      helper = new THREE.SkeletonHelper(avatarClone)
      helper.material.linewidth = 2
      helper.material.depthTest = false
      helper.renderOrder = 999
      threeScene.add(helper)
    } catch (err) {
      console.warn('SkeletonHelper creation error:', err)
    }

    return () => {
      if (helper && threeScene) {
        try {
          threeScene.remove(helper)
          helper.dispose?.()
        } catch (e) {}
      }
    }
  }, [isHelperActive, avatarClone, threeScene])

  // Dedicated Three.js AnimationMixer & Action Controller
  const animControllerRef = useRef(null)

  useEffect(() => {
    if (!avatarClone) return
    const controller = createAvatarAnimationController(avatarClone, avatarId)
    animControllerRef.current = controller

    return () => {
      controller.dispose()
      animControllerRef.current = null
    }
  }, [avatarClone, avatarId])

  // Persistent animation, locomotion & blinking state
  const animState = useRef({
    idleBlend: debugAnimState === 'rest' ? 0.0 : 1.0,
    walkBlend: (debugAnimState === 'walkPreview') ? 1.0 : 0.0,
    runBlend: (debugAnimState === 'runPreview') ? 1.0 : 0.0,
    sprintBlend: (debugAnimState === 'sprintPreview') ? 1.0 : 0.0,
    gaitPhase: 0.0,
    smoothSpeed: 0.0,
    blinkTimer: 2.2 + (avatarId === 'creator' ? 0.7 : 0.0), // desynchronize initial blinks
    isBlinking: false,
    blinkProgress: 0.0,
    // Jump & Aerial smoothers (Phase 2A.6)
    jumpSquatSmooth: 0.0,
    airborneSmooth: 0.0,
    // Actions & Gestures state (Phase 2A.6)
    actionName: null,
    actionCrossfadeTarget: null,
    actionWeight: 0.0,
    // Underwater Swimming & 3D Pitch Smoothers (Phase 3D.3)
    swimBlend: 0.0,
    swimPitchSmooth: 0.0,
    swimStrokePhase: 0.0
  })

  // Frame update loop
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const time = state.clock.getElapsedTime()
    const s = animState.current
    const isCreator = avatarId === 'creator'
    const charStateRef = isCreator ? characterState.creator : characterState.player

    // Underwater Swimming Mode & 3D Pitch Inclination (Phase 3D.3)
    const isSwimmingMode = !isCreator && (charStateRef.movementMode === 'SWIMMING')
    const targetSwimBlend = isSwimmingMode ? 1.0 : 0.0
    s.swimBlend = THREE.MathUtils.lerp(s.swimBlend, targetSwimBlend, 8.0 * dt)
    const swimB = s.swimBlend

    // Body pitch inclination: natural forward prone tilt when swimming, plus ascent/descent pitch
    let targetSwimPitch = 0
    if (swimB > 0.01) {
      const vSpeed = charStateRef.verticalSpeed || 0
      const activeSwimSpeed = charStateRef.speed || 0

      if (activeSwimSpeed > 0.15) {
        // Prone swimming forward angle ~ -1.1 rad (~ -63 deg forward prone)
        // Ascending (vSpeed > 0): tilts body upward towards surface (-0.45 rad)
        // Descending (vSpeed < 0): tilts body downward towards ocean floor (-1.45 rad)
        const vertRatio = Math.max(-1, Math.min(1, vSpeed / Math.max(1.0, activeSwimSpeed)))
        targetSwimPitch = -1.1 + vertRatio * 0.40
      } else if (Math.abs(vSpeed) > 0.1) {
        // Pure vertical swim without forward speed
        targetSwimPitch = vSpeed > 0 ? -0.35 : -0.75
      } else {
        // Idle treading water: upright body
        targetSwimPitch = 0
      }
    }
    s.swimPitchSmooth = THREE.MathUtils.lerp(s.swimPitchSmooth, targetSwimPitch * swimB, 6.0 * dt)

    // 1. Sync root position and heading (including vertical jump height & swim pitch)
    let curSpeed = speed
    if (syncWithPlayer) {
      if (rootGroupRef.current) {
        rootGroupRef.current.position.set(
          charStateRef.pos.x,
          charStateRef.pos.y,
          charStateRef.pos.z
        )
        rootGroupRef.current.rotation.y = charStateRef.yaw
        rootGroupRef.current.rotation.x = s.swimPitchSmooth
      }
      curSpeed = charStateRef.speed
    }

    // Process Jump and Aerial State
    const jumpData = charStateRef.jump || { phase: 'grounded', velY: 0, height: 0, squatDepth: 0 }
    const isAirborne = jumpData.phase === 'airborne'
    const jumpSquat = jumpData.squatDepth || 0.0
    s.jumpSquatSmooth = THREE.MathUtils.lerp(s.jumpSquatSmooth, jumpSquat, 18.0 * dt)
    s.airborneSmooth = THREE.MathUtils.lerp(s.airborneSmooth, isAirborne ? 1.0 : 0.0, 14.0 * dt)

    // Process Character Actions & Gestures Routing & Crossfading
    const interaction = characterState.interaction
    const isInteracting = interaction && interaction.status !== 'IDLE'

    let targetAction = isCreator ? creatorAction : playerAction
    if (isInteracting) {
      targetAction = interaction.type
    } else if (!targetAction && (selectedAvatar === 'both' || selectedAvatar === avatarId)) {
      targetAction = activeAction
    }

    if (targetAction !== s.actionCrossfadeTarget) {
      s.actionCrossfadeTarget = targetAction
    }
    if (s.actionCrossfadeTarget) {
      s.actionName = s.actionCrossfadeTarget
      const targetW = isInteracting ? interaction.weight : 1.0
      s.actionWeight = THREE.MathUtils.lerp(s.actionWeight, targetW, 8.0 * dt)
    } else {
      s.actionWeight = THREE.MathUtils.lerp(s.actionWeight, 0.0, 7.5 * dt)
      if (s.actionWeight < 0.005) s.actionName = null
    }
    const actW = s.actionWeight
    const curAction = s.actionName

    if (charStateRef.action) {
      charStateRef.action.name = curAction
      charStateRef.action.weight = actW
    }

    // Advance Mocap Animation Controller (Phase 2E)
    const animController = animControllerRef.current
    if (animController) {
      animController.update(dt)
    }

    s.smoothSpeed = THREE.MathUtils.lerp(s.smoothSpeed, curSpeed, 10.0 * dt)
    const activeSpeed = s.smoothSpeed

    // 2. Continuous Locomotion State Blending
    const isInteractingLoco = interaction && interaction.status !== 'IDLE'
    const currentAnimMode = (isCustomizing && !isCreator) || isInteractingLoco
      ? 'idle'
      : (isCreator
          ? (creatorAnimState || debugAnimState)
          : (playerAnimState || debugAnimState))

    const targetIdleBlend = currentAnimMode === 'rest' ? 0.0 : 1.0
    s.idleBlend = THREE.MathUtils.lerp(s.idleBlend, targetIdleBlend, 8.0 * dt)
    const idleB = s.idleBlend

    let targetWalk = 0.0
    let targetRun = 0.0
    let targetSprint = 0.0

    if (currentAnimMode === 'walkPreview') {
      targetWalk = 1.0
    } else if (currentAnimMode === 'runPreview') {
      targetRun = 1.0
    } else if (currentAnimMode === 'sprintPreview') {
      targetSprint = 1.0
    } else if (currentAnimMode === 'auto') {
      if (activeSpeed < 0.08) {
        // IDLE
        targetWalk = 0
        targetRun = 0
        targetSprint = 0
      } else if (activeSpeed <= 2.2) {
        // WALK (0.08 to 2.2 m/s)
        targetWalk = Math.min(1.0, activeSpeed / 1.4)
        targetRun = 0
        targetSprint = 0
      } else if (activeSpeed <= 3.8) {
        // WALK TO RUN BLEND (2.2 to 3.8 m/s)
        const t = (activeSpeed - 2.2) / 1.6
        targetWalk = Math.max(0, 1.0 - t)
        targetRun = Math.min(1.0, t)
        targetSprint = 0
      } else {
        // RUN TO SPRINT BLEND (3.8 to 5.0 m/s)
        const t = Math.min(1.0, (activeSpeed - 3.8) / 0.8)
        targetWalk = 0
        targetRun = Math.max(0, 1.0 - t)
        targetSprint = t
      }
    }

    s.walkBlend = THREE.MathUtils.lerp(s.walkBlend, targetWalk, 7.5 * dt)
    s.runBlend = THREE.MathUtils.lerp(s.runBlend, targetRun, 7.5 * dt)
    s.sprintBlend = THREE.MathUtils.lerp(s.sprintBlend, targetSprint, 7.5 * dt)

    const totalLoco = s.walkBlend + s.runBlend + s.sprintBlend
    const locoW = Math.min(1.0, totalLoco) * idleB * (1.0 - swimB)

    let normWalk = 1.0
    let normRun = 0.0
    let normSprint = 0.0
    if (totalLoco > 0.001) {
      normWalk = s.walkBlend / totalLoco
      normRun = s.runBlend / totalLoco
      normSprint = s.sprintBlend / totalLoco
    }

    const runBlendFactor = normRun + normSprint // 0 = walk, 1 = run/sprint

    // 3. Continuous Gait Parameters Interpolation (Proportionally scaled to avatar limb length)
    const scaleFactor = calibration.scaleFactor || 1.0
    const strideHalf = (0.22 * normWalk + 0.36 * normRun + 0.44 * normSprint) * scaleFactor
    const walkLift = (debugFootClearance || 7.0) * 0.01 * scaleFactor
    const swingLift = (walkLift * normWalk + 0.12 * normRun + 0.15 * normSprint) * scaleFactor
    const stanceRatio = (0.60 * normWalk + 0.40 * normRun + 0.35 * normSprint)

    // Advance gait phase (cadence synchronized with ground displacement)
    const cadenceMultiplier = (debugRunCadence || 1.0)
    let cadence = 0
    if (currentAnimMode === 'walkPreview') {
      cadence = 6.5 * (debugWalkSpeed || 1.0)
    } else if (currentAnimMode === 'runPreview') {
      cadence = 8.8 * cadenceMultiplier
    } else if (currentAnimMode === 'sprintPreview') {
      cadence = 10.6 * cadenceMultiplier
    } else if (locoW > 0.005) {
      const fullStride = strideHalf * 4.0
      cadence = Math.max(1.4, (activeSpeed / fullStride) * Math.PI * 2 * cadenceMultiplier)
    }

    s.gaitPhase = (s.gaitPhase + dt * cadence) % (Math.PI * 2)
    const p = s.gaitPhase

    // -------------------------------------------------------------
    // 4. SKELETAL RIG ANIMATION & TWO-BONE LEG IK
    // -------------------------------------------------------------

    let leftTarget = { isStance: true, targetY: calibration.ankleHeightRest, targetZ: 0, anklePitch: 0 }
    let rightTarget = { isStance: true, targetY: calibration.ankleHeightRest, targetZ: 0, anklePitch: 0 }
    let leftIK = { deltaThigh: 0, deltaKnee: 0, kneeFlexionDeg: 10 }
    let rightIK = { deltaThigh: 0, deltaKnee: 0, kneeFlexionDeg: 10 }

    if (idleB < 0.001) {
      // PURE REST POSE: Restore native rest transforms
      Object.keys(restTransforms).forEach((bName) => {
        const bone = bones[bName]
        const rest = restTransforms[bName]
        if (bone && rest) {
          bone.position.copy(rest.position)
          bone.quaternion.copy(rest.quaternion)
          bone.scale.copy(rest.scale)
        }
      })
    } else {
      // HIPS: Dynamic Pelvis Dip, Torso Lean, Jump Squat & Locomotion Sway
      if (bones.Hips && restTransforms.Hips) {
        // Forward torso lean during running & sprinting
        const forwardLean = (0.0 * normWalk + 0.14 * normRun + 0.22 * normSprint) * (debugForwardLean || 1.0) * locoW

        // Pelvis vertical bounce: deeper bounce during running/sprinting push-off
        const dipAmp = (0.028 * normWalk + 0.038 * normRun + 0.046 * normSprint) * locoW * scaleFactor
        const pelvisDip = -((Math.cos(2 * p) + 1.0) / 2.0) * dipAmp

        // Lateral sway
        const swayAmp = (0.012 * normWalk + 0.015 * normRun + 0.018 * normSprint) * locoW * scaleFactor
        const swayX = Math.sin(p) * swayAmp

        // Jump squat pre-compression and landing absorption
        const squatDip = -s.jumpSquatSmooth * 0.14 * scaleFactor
        // Sitting pelvis drop (drops hips from rest height down to sitting height)
        const sitDip = (curAction === 'sit') ? -0.46 * actW * scaleFactor : 0
        const totalPelvisDip = pelvisDip + squatDip + sitDip

        bones.Hips.position.set(
          restTransforms.Hips.position.x + swayX,
          restTransforms.Hips.position.y + totalPelvisDip,
          restTransforms.Hips.position.z
        )

        // Pelvis yaw & roll
        const yawAmp = (0.035 * normWalk + 0.065 * normRun + 0.085 * normSprint) * locoW
        const rollAmp = (0.018 * normWalk + 0.028 * normRun + 0.035 * normSprint) * locoW
        const pelvisYaw = -Math.sin(p) * yawAmp
        const pelvisRoll = Math.cos(p) * rollAmp

        // Pelvis pitch: forward lean + jump squat pre-spring pitch + airborne pitch
        const squatPitch = s.jumpSquatSmooth * 0.22
        const airPitch = s.airborneSmooth * 0.08
        const totalPelvisPitch = forwardLean + squatPitch + airPitch

        _euler.set(totalPelvisPitch, pelvisYaw, pelvisRoll, 'YXZ')
        _qDelta.setFromEuler(_euler)
        bones.Hips.quaternion.copy(restTransforms.Hips.quaternion).multiply(_qDelta)
      }

      // SPINE: Counter-rotation for gaze stabilization, breathing & character actions
      const breath = debugBreathingActive
        ? Math.sin(time * 2.2) * 0.012 * (1.0 - locoW * 0.4)
        : 0

      let actionSpinePitch = 0
      let actionSpineYaw = 0
      if (curAction === 'celebrate') {
        actionSpinePitch = -0.10 * actW // celebratory arch backward
      } else if (curAction === 'sit') {
        actionSpinePitch = 0.04 * actW
      }

      if (bones.Spine && restTransforms.Spine) {
        const spineYaw = Math.sin(p) * (0.025 * normWalk + 0.045 * normRun + 0.060 * normSprint) * locoW + actionSpineYaw
        const spineRoll = -Math.cos(p) * (0.012 * normWalk + 0.018 * normRun + 0.022 * normSprint) * locoW
        _euler.set(breath + actionSpinePitch, spineYaw, spineRoll, 'YXZ')
        _qDelta.setFromEuler(_euler)
        bones.Spine.quaternion.copy(restTransforms.Spine.quaternion).multiply(_qDelta)
      }

      if (bones.Spine1 && restTransforms.Spine1) {
        const spine1Yaw = Math.sin(p) * (0.018 * normWalk + 0.035 * normRun + 0.045 * normSprint) * locoW + actionSpineYaw * 0.5
        _euler.set(breath * 0.5 + actionSpinePitch * 0.5, spine1Yaw, 0, 'YXZ')
        _qDelta.setFromEuler(_euler)
        bones.Spine1.quaternion.copy(restTransforms.Spine1.quaternion).multiply(_qDelta)
      }

      if (bones.Spine2 && restTransforms.Spine2) {
        const spine2Yaw = Math.sin(p) * (0.012 * normWalk + 0.025 * normRun + 0.032 * normSprint) * locoW
        _euler.set(0, spine2Yaw, 0, 'YXZ')
        _qDelta.setFromEuler(_euler)
        bones.Spine2.quaternion.copy(restTransforms.Spine2.quaternion).multiply(_qDelta)
      }

      // HEAD: Stable gaze stabilization compensating for running bounce, jump landing & gestures
      if (bones.Head && restTransforms.Head) {
        const headSway = Math.sin(time * 0.9) * 0.008 * (1.0 - locoW * 0.4)
        const headStabilizeYaw = -Math.sin(p) * (0.012 * normWalk + 0.020 * normRun + 0.025 * normSprint) * locoW
        const headPitchComp = -(0.0 * normWalk + 0.08 * normRun + 0.12 * normSprint) * locoW

        let actionHeadPitch = 0
        let actionHeadYaw = 0
        let actionHeadRoll = 0
        if (curAction === 'celebrate') {
          actionHeadPitch = -0.22 * actW // look up with joy
        } else if (curAction === 'point') {
          actionHeadYaw = -0.07 * actW
        } else if (curAction === 'talk' || curAction === 'dialogue' || curAction === 'wishes') {
          const isSpk = (isCreator && interaction?.activeSpeaker === 'creator') ||
                        (!isCreator && interaction?.activeSpeaker === 'player')
          if (isSpk) {
            actionHeadPitch = Math.sin(time * 3.5) * 0.06 * actW // natural conversational head nod
          } else {
            actionHeadRoll = 0.06 * actW // attentive listening tilt
          }
        }

        // Look down towards ground landing if falling
        const airHeadPitch = isAirborne && jumpData.velY < 0 ? 0.14 * s.airborneSmooth : 0

        _euler.set(
          headPitchComp + Math.sin(time * 1.3) * 0.005 + actionHeadPitch + airHeadPitch,
          headSway + headStabilizeYaw + actionHeadYaw,
          actionHeadRoll,
          'YXZ'
        )
        _qDelta.setFromEuler(_euler)
        bones.Head.quaternion.copy(restTransforms.Head.quaternion).multiply(_qDelta)
      }

      // LEGS: TWO-BONE IK WITH GROUND LOCKING, JUMP SQUAT/AIRBORNE TUCK & SITTING
      const isSittingAction = curAction === 'sit' && actW > 0.001
      const isJumpActive = s.jumpSquatSmooth > 0.001 || s.airborneSmooth > 0.001

      if (locoW < 0.001 && !isSittingAction && !isJumpActive) {
        // Pure Standing Idle: Legs hold exact approved rest transforms (grounded at Y = 0.00m)
        const legBones = [
          'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
          'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'
        ]
        legBones.forEach((name) => {
          const bone = bones[name]
          const rest = restTransforms[name]
          if (bone && rest) {
            bone.position.copy(rest.position)
            bone.quaternion.copy(rest.quaternion)
          }
        })
      } else {
        if (locoW > 0.001) {
          leftTarget = getContinuousFootTarget(p, strideHalf, swingLift, stanceRatio, runBlendFactor, calibration.ankleHeightRest)
          rightTarget = getContinuousFootTarget(p + Math.PI, strideHalf, swingLift, stanceRatio, runBlendFactor, calibration.ankleHeightRest)

          // Evaluate hip positions in character-local coordinate frame
          const currentHipY = bones.Hips.position.y - 0.01071 * scaleFactor
          _vHipLeft.set(calibration.hipSpacingX, currentHipY, 0.01281 * scaleFactor)
          _vTargetLeft.set(calibration.stanceFootX, leftTarget.targetY, leftTarget.targetZ)

          _vHipRight.set(-calibration.hipSpacingX, currentHipY, 0.01281 * scaleFactor)
          _vTargetRight.set(-calibration.stanceFootX, rightTarget.targetY, rightTarget.targetZ)

          const kneeMult = debugKneeFlexion || 1.0
          leftIK = solveTwoBoneIK(_vHipLeft, _vTargetLeft, kneeMult, calibration.L1, calibration.L2)
          rightIK = solveTwoBoneIK(_vHipRight, _vTargetRight, kneeMult, calibration.L1, calibration.L2)
        }

        // Jump squat pre-compression & landing absorption
        const deltaThighSquat = s.jumpSquatSmooth * 0.42
        const deltaKneeSquat = -s.jumpSquatSmooth * 0.65
        const deltaAnkleSquat = -s.jumpSquatSmooth * 0.25

        // Airborne athletic leg tuck during flight
        const deltaThighAir = s.airborneSmooth * 0.48
        const deltaKneeAir = -s.airborneSmooth * 0.72
        const deltaAnkleAir = s.airborneSmooth * 0.30

        // Combine base IK with jump kinetics
        let finalLeftThigh = (locoW > 0.001 ? leftIK.deltaThigh * locoW : 0) + deltaThighSquat + deltaThighAir
        let finalLeftKnee = (locoW > 0.001 ? leftIK.deltaKnee * locoW : 0) + deltaKneeSquat + deltaKneeAir
        let finalLeftAnkle = (locoW > 0.001 ? leftTarget.anklePitch * locoW : 0) + deltaAnkleSquat + deltaAnkleAir

        let finalRightThigh = (locoW > 0.001 ? rightIK.deltaThigh * locoW : 0) + deltaThighSquat + deltaThighAir
        let finalRightKnee = (locoW > 0.001 ? rightIK.deltaKnee * locoW : 0) + deltaKneeSquat + deltaKneeAir
        let finalRightAnkle = (locoW > 0.001 ? rightTarget.anklePitch * locoW : 0) + deltaAnkleSquat + deltaAnkleAir

        // Procedural Underwater Swimming Leg Kinematics (Phase 3D.3)
        if (swimB > 0.001) {
          const activeSwim = curSpeed > 0.15 || Math.abs(charStateRef.verticalSpeed || 0) > 0.1
          if (activeSwim) {
            // Active flutter kick scaled with swimming speed
            const kickRate = curSpeed > 4.5 ? 9.0 : 6.5
            s.swimStrokePhase = (s.swimStrokePhase + dt * kickRate) % (Math.PI * 2)
            const kp = s.swimStrokePhase
            const kickAmp = 0.28

            const swimLeftThigh = Math.sin(kp) * kickAmp
            const swimRightThigh = -Math.sin(kp) * kickAmp
            const swimLeftKnee = -0.15 - Math.max(0, Math.sin(kp)) * 0.32
            const swimRightKnee = -0.15 - Math.max(0, -Math.sin(kp)) * 0.32
            const swimLeftAnkle = Math.sin(kp) * 0.22
            const swimRightAnkle = -Math.sin(kp) * 0.22

            finalLeftThigh = THREE.MathUtils.lerp(finalLeftThigh, swimLeftThigh, swimB)
            finalRightThigh = THREE.MathUtils.lerp(finalRightThigh, swimRightThigh, swimB)
            finalLeftKnee = THREE.MathUtils.lerp(finalLeftKnee, swimLeftKnee, swimB)
            finalRightKnee = THREE.MathUtils.lerp(finalRightKnee, swimRightKnee, swimB)
            finalLeftAnkle = THREE.MathUtils.lerp(finalLeftAnkle, swimLeftAnkle, swimB)
            finalRightAnkle = THREE.MathUtils.lerp(finalRightAnkle, swimRightAnkle, swimB)
          } else {
            // Idle treading water leg flutter
            const treadP = time * 2.4
            const treadLeftThigh = Math.sin(treadP) * 0.14
            const treadRightThigh = -Math.sin(treadP) * 0.14
            const treadLeftKnee = -0.22 + Math.sin(treadP) * 0.12
            const treadRightKnee = -0.22 - Math.sin(treadP) * 0.12

            finalLeftThigh = THREE.MathUtils.lerp(finalLeftThigh, treadLeftThigh, swimB)
            finalRightThigh = THREE.MathUtils.lerp(finalRightThigh, treadRightThigh, swimB)
            finalLeftKnee = THREE.MathUtils.lerp(finalLeftKnee, treadLeftKnee, swimB)
            finalRightKnee = THREE.MathUtils.lerp(finalRightKnee, treadRightKnee, swimB)
          }
        }

        // Smooth transition into sitting pose: thighs forward 90°, knees flexed 90°, feet flat
        if (isSittingAction) {
          finalLeftThigh = THREE.MathUtils.lerp(finalLeftThigh, 1.57, actW)
          finalLeftKnee = THREE.MathUtils.lerp(finalLeftKnee, -1.57, actW)
          finalLeftAnkle = THREE.MathUtils.lerp(finalLeftAnkle, 1.57, actW)

          finalRightThigh = THREE.MathUtils.lerp(finalRightThigh, 1.57, actW)
          finalRightKnee = THREE.MathUtils.lerp(finalRightKnee, -1.57, actW)
          finalRightAnkle = THREE.MathUtils.lerp(finalRightAnkle, 1.57, actW)
        }

        // Apply Left Leg
        if (bones.LeftUpLeg) {
          _qDelta.setFromAxisAngle(_vAxisX, finalLeftThigh)
          bones.LeftUpLeg.quaternion.copy(restTransforms.LeftUpLeg.quaternion).multiply(_qDelta)
        }
        if (bones.LeftLeg) {
          _qDelta.setFromAxisAngle(_vAxisX, finalLeftKnee)
          bones.LeftLeg.quaternion.copy(restTransforms.LeftLeg.quaternion).multiply(_qDelta)
        }
        if (bones.LeftFoot) {
          _qDelta.setFromAxisAngle(_vAxisX, finalLeftAnkle)
          bones.LeftFoot.quaternion.copy(restTransforms.LeftFoot.quaternion).multiply(_qDelta)
        }

        // Apply Right Leg
        if (bones.RightUpLeg) {
          _qDelta.setFromAxisAngle(_vAxisX, finalRightThigh)
          bones.RightUpLeg.quaternion.copy(restTransforms.RightUpLeg.quaternion).multiply(_qDelta)
        }
        if (bones.RightLeg) {
          _qDelta.setFromAxisAngle(_vAxisX, finalRightKnee)
          bones.RightLeg.quaternion.copy(restTransforms.RightLeg.quaternion).multiply(_qDelta)
        }
        if (bones.RightFoot) {
          _qDelta.setFromAxisAngle(_vAxisX, finalRightAnkle)
          bones.RightFoot.quaternion.copy(restTransforms.RightFoot.quaternion).multiply(_qDelta)
        }
      }

      // ARMS & HANDS: Athletic Running Arm Kinematics, Jump Dynamics & Character Actions
      // Coordinated with opposite legs: Left Leg forward -> Right Arm forward, Left Arm backward
      const walkArmAmp = 0.20 * (debugArmSwing || 1.0)
      const runArmAmp = 0.44 * (debugRunArmSwing || 1.0)
      const sprintArmAmp = 0.58 * (debugRunArmSwing || 1.0)
      const armSwingScale = (walkArmAmp * normWalk + runArmAmp * normRun + sprintArmAmp * normSprint)
      let leftArmZ = -Math.cos(p) * armSwingScale * locoW
      let rightArmZ = -Math.cos(p) * armSwingScale * locoW

      // Jump Arm Mechanics:
      // Anticipation: both arms sweep backward (-Z)
      // Airborne ascent: arms drive forward and upward (+Z)
      // Airborne descent: arms stabilize outward
      const squatArmSweep = s.jumpSquatSmooth * 0.65
      leftArmZ += squatArmSweep
      rightArmZ += -squatArmSweep

      if (isAirborne) {
        if (jumpData.velY > 0) {
          const drive = 0.55 * s.airborneSmooth
          leftArmZ -= drive
          rightArmZ -= drive
        } else {
          const descent = 0.25 * s.airborneSmooth
          leftArmZ += descent
          rightArmZ += -descent
        }
      }

      const elbowBase = (0.08 * normWalk + 1.38 * normRun + 1.55 * normSprint) * (debugElbowBend || 1.0)
      const elbowDynScale = (0.16 * normWalk + 0.22 * normRun + 0.26 * normSprint) * (debugElbowBend || 1.0)
      let leftElbowZ = (elbowBase + Math.max(0, leftArmZ) * elbowDynScale) * locoW
      let rightElbowZ = -(elbowBase + Math.max(0, -rightArmZ) * elbowDynScale) * locoW

      if (s.jumpSquatSmooth > 0.01) {
        leftElbowZ += s.jumpSquatSmooth * 0.35
        rightElbowZ -= s.jumpSquatSmooth * 0.35
      }
      if (s.airborneSmooth > 0.01) {
        leftElbowZ += s.airborneSmooth * 0.55
        rightElbowZ -= s.airborneSmooth * 0.55
      }

      // Base arm quaternions
      _qDelta.setFromAxisAngle(_vAxisZ, leftArmZ)
      _qBaseArmL.copy(IDLE_POSE_QUATS.LeftArm).multiply(_qDelta)

      _qDelta.setFromAxisAngle(_vAxisZ, rightArmZ)
      _qBaseArmR.copy(IDLE_POSE_QUATS.RightArm).multiply(_qDelta)

      _qDelta.setFromAxisAngle(_vAxisZ, leftElbowZ)
      _qBaseForeL.copy(IDLE_POSE_QUATS.LeftForeArm).multiply(_qDelta)

      _qDelta.setFromAxisAngle(_vAxisZ, rightElbowZ)
      _qBaseForeR.copy(IDLE_POSE_QUATS.RightForeArm).multiply(_qDelta)

      // Procedural Underwater Swimming Arm Kinematics (Phase 3D.3)
      if (swimB > 0.001) {
        const activeSwim = curSpeed > 0.15 || Math.abs(charStateRef.verticalSpeed || 0) > 0.1
        if (activeSwim) {
          // Streamlined swimming arm stroke
          const strokeRate = curSpeed > 4.5 ? 4.5 : 3.0
          const sp = (time * strokeRate) % (Math.PI * 2)
          const armSweep = Math.sin(sp) * 0.45
          const elbowBend = 0.55 + Math.cos(sp) * 0.25

          _qDelta.setFromAxisAngle(_vAxisZ, -armSweep)
          const _qSwimArmL = IDLE_POSE_QUATS.LeftArm.clone().multiply(_qDelta)
          _qDelta.setFromAxisAngle(_vAxisZ, armSweep)
          const _qSwimArmR = IDLE_POSE_QUATS.RightArm.clone().multiply(_qDelta)

          _qDelta.setFromAxisAngle(_vAxisZ, elbowBend)
          const _qSwimForeL = IDLE_POSE_QUATS.LeftForeArm.clone().multiply(_qDelta)
          _qDelta.setFromAxisAngle(_vAxisZ, -elbowBend)
          const _qSwimForeR = IDLE_POSE_QUATS.RightForeArm.clone().multiply(_qDelta)

          _qBaseArmL.slerp(_qSwimArmL, swimB)
          _qBaseArmR.slerp(_qSwimArmR, swimB)
          _qBaseForeL.slerp(_qSwimForeL, swimB)
          _qBaseForeR.slerp(_qSwimForeR, swimB)
        } else {
          // Idle treading water: arms extended gently outwards for buoyancy
          const treadArm = Math.sin(time * 2.2) * 0.18
          _qDelta.setFromAxisAngle(_vAxisZ, 0.35 + treadArm)
          const _qTreadArmL = IDLE_POSE_QUATS.LeftArm.clone().multiply(_qDelta)
          _qDelta.setFromAxisAngle(_vAxisZ, -(0.35 + treadArm))
          const _qTreadArmR = IDLE_POSE_QUATS.RightArm.clone().multiply(_qDelta)

          _qBaseArmL.slerp(_qTreadArmL, swimB)
          _qBaseArmR.slerp(_qTreadArmR, swimB)
        }
      }

      // Character Actions Upper-Body Overrides (Phase 2 Final - Stabilized)
      let overrideLeftArm = false
      let overrideRightArm = false
      let overrideLeftFore = false
      let overrideRightFore = false
      let overrideLeftHand = false
      let overrideRightHand = false

      if (actW > 0.001) {
        if (curAction === 'point') {
          // Pointing forward along line of sight
          overrideRightArm = true
          overrideRightFore = true
          _euler.set(0.05, 0.0, -1.25, 'YXZ')
          _qActionArmR.setFromEuler(_euler)
          _euler.set(0, 0, -0.05, 'YXZ')
          _qActionForeR.setFromEuler(_euler)
          solveHandFingerPosture(bones, restTransforms, 'Right', 'point', actW)
        } else if (curAction === 'celebrate') {
          // Joyous celebratory victory gesture with both arms overhead
          overrideLeftArm = true
          overrideRightArm = true
          overrideLeftFore = true
          overrideRightFore = true
          _euler.set(0.25, 0.15, 1.62, 'YXZ')
          _qActionArmL.setFromEuler(_euler)
          _euler.set(0.25, -0.15, -1.62, 'YXZ')
          _qActionArmR.setFromEuler(_euler)
          const cheerPump = Math.sin(time * 5.0) * 0.12
          _euler.set(0, 0, 0.32 + cheerPump, 'YXZ')
          _qActionForeL.setFromEuler(_euler)
          _euler.set(0, 0, -(0.32 + cheerPump), 'YXZ')
          _qActionForeR.setFromEuler(_euler)
        } else if (curAction === 'sit') {
          // Relaxed arms resting on thighs while seated
          overrideLeftArm = true
          overrideRightArm = true
          overrideLeftFore = true
          overrideRightFore = true
          _euler.set(0, -0.10, 0.40, 'YXZ')
          _qActionArmL.setFromEuler(_euler)
          _euler.set(0, 0.10, -0.40, 'YXZ')
          _qActionArmR.setFromEuler(_euler)
          _euler.set(0, 0, 1.35, 'YXZ')
          _qActionForeL.setFromEuler(_euler)
          _euler.set(0, 0, -1.35, 'YXZ')
          _qActionForeR.setFromEuler(_euler)
        } else if (curAction === 'talk' || curAction === 'dialogue' || curAction === 'wishes') {
          // Conversational speaking: subtle right-hand emphasis with smooth natural posture
          const isSpk = (isCreator && interaction?.activeSpeaker === 'creator') ||
                        (!isCreator && interaction?.activeSpeaker === 'player')
          if (isSpk) {
            overrideRightArm = true
            overrideRightFore = true
            const talkG = Math.sin(time * 2.8) * 0.12
            _euler.set(0.08 + talkG * 0.4, -0.20, -(0.65 + talkG), 'YXZ')
            _qActionArmR.setFromEuler(_euler)
            _euler.set(0, 0, -(0.85 + talkG), 'YXZ')
            _qActionForeR.setFromEuler(_euler)
          }
        }
      }

      // Apply Left Upper Arm
      if (bones.LeftArm) {
        if (overrideLeftArm) {
          _qTargetArmL.copy(IDLE_POSE_QUATS.LeftArm).multiply(_qActionArmL)
          bones.LeftArm.quaternion.copy(_qBaseArmL).slerp(_qTargetArmL, actW)
        } else {
          bones.LeftArm.quaternion.copy(_qBaseArmL)
        }
      }

      // Apply Right Upper Arm
      if (bones.RightArm) {
        if (overrideRightArm) {
          _qTargetArmR.copy(IDLE_POSE_QUATS.RightArm).multiply(_qActionArmR)
          bones.RightArm.quaternion.copy(_qBaseArmR).slerp(_qTargetArmR, actW)
        } else {
          bones.RightArm.quaternion.copy(_qBaseArmR)
        }
      }

      // Apply Left Forearm
      if (bones.LeftForeArm) {
        if (overrideLeftFore) {
          _qTargetForeL.copy(IDLE_POSE_QUATS.LeftForeArm).multiply(_qActionForeL)
          bones.LeftForeArm.quaternion.copy(_qBaseForeL).slerp(_qTargetForeL, actW)
        } else {
          bones.LeftForeArm.quaternion.copy(_qBaseForeL)
        }
      }

      // Apply Right Forearm
      if (bones.RightForeArm) {
        if (overrideRightFore) {
          _qTargetForeR.copy(IDLE_POSE_QUATS.RightForeArm).multiply(_qActionForeR)
          bones.RightForeArm.quaternion.copy(_qBaseForeR).slerp(_qTargetForeR, actW)
        } else {
          bones.RightForeArm.quaternion.copy(_qBaseForeR)
        }
      }

      // Wrists
      const wristFollow = -armSwingScale * THREE.MathUtils.lerp(0.10, 0.04, runBlendFactor)
      if (bones.LeftHand && restTransforms.LeftHand) {
        if (overrideLeftHand) {
          bones.LeftHand.quaternion.copy(restTransforms.LeftHand.quaternion).multiply(_qActionHandL)
        } else {
          _qDelta.setFromAxisAngle(_vAxisZ, wristFollow)
          bones.LeftHand.quaternion.copy(restTransforms.LeftHand.quaternion).multiply(_qDelta)
        }
      }
      if (bones.RightHand && restTransforms.RightHand) {
        if (overrideRightHand) {
          bones.RightHand.quaternion.copy(restTransforms.RightHand.quaternion).multiply(_qActionHandR)
        } else {
          _qDelta.setFromAxisAngle(_vAxisZ, -wristFollow)
          bones.RightHand.quaternion.copy(restTransforms.RightHand.quaternion).multiply(_qDelta)
        }
      }

      // Natural finger posture (relaxed or pointing)
      const currentActionType = curAction === 'point' ? 'point' : 'relaxed'
      const fingerWeight = actW > 0.001 ? actW : idleB
      solveHandFingerPosture(bones, restTransforms, 'Right', currentActionType, fingerWeight)
      solveHandFingerPosture(bones, restTransforms, 'Left', 'relaxed', fingerWeight)
    }

    // -------------------------------------------------------------
    // 5. TELEMETRY & 3D FOOT CONTACT VISUAL MARKERS
    // -------------------------------------------------------------
    if (bones.LeftFoot && bones.RightFoot && bones.Hips) {
      avatarClone.updateMatrixWorld(true)
      bones.LeftFoot.getWorldPosition(_vFootL)
      bones.RightFoot.getWorldPosition(_vFootR)
      bones.Hips.getWorldPosition(_vHips)

      // Actual animated shoe sole height in world centimeters
      const leftSoleYCm = Math.max(0, (_vFootL.y - calibration.ankleHeightRest) * 100)
      const rightSoleYCm = Math.max(0, (_vFootR.y - calibration.ankleHeightRest) * 100)

      const isLeftPlanted = (!isAirborne) && (locoW < 0.05 || (leftTarget.isStance && leftSoleYCm < 0.6))
      const isRightPlanted = (!isAirborne) && (locoW < 0.05 || (rightTarget.isStance && rightSoleYCm < 0.6))

      // Flight phase during running/sprinting or airborne jump
      const isFlightPhase = isAirborne || ((!leftTarget.isStance && !rightTarget.isStance) && (runBlendFactor > 0.25))

      // Active locomotion state label
      let currentLocoState = 'IDLE'
      if (idleB < 0.001) currentLocoState = 'REST'
      else if (isAirborne) currentLocoState = 'JUMP'
      else if (normSprint > 0.5) currentLocoState = 'SPRINT'
      else if (normRun > 0.5) currentLocoState = 'RUN'
      else if (activeSpeed > 0.08 || currentAnimMode === 'walkPreview') currentLocoState = 'WALK'
      else if (curAction) currentLocoState = curAction.toUpperCase()

      const targetFootDebug = charStateRef.footDebug
      if (targetFootDebug) {
        targetFootDebug.locomotionState = currentLocoState
        targetFootDebug.leftMode = isAirborne ? 'AIRBORNE' : (locoW < 0.05 ? 'IDLE' : (leftTarget.isStance ? 'STANCE' : 'SWING'))
        targetFootDebug.leftGrounded = isLeftPlanted
        targetFootDebug.leftSoleYCm = Number.isFinite(leftSoleYCm) ? parseFloat(leftSoleYCm.toFixed(1)) : 0.0
        targetFootDebug.leftKneeDeg = Math.round(leftIK.kneeFlexionDeg)
        targetFootDebug.rightMode = isAirborne ? 'AIRBORNE' : (locoW < 0.05 ? 'IDLE' : (rightTarget.isStance ? 'STANCE' : 'SWING'))
        targetFootDebug.rightGrounded = isRightPlanted
        targetFootDebug.rightSoleYCm = Number.isFinite(rightSoleYCm) ? parseFloat(rightSoleYCm.toFixed(1)) : 0.0
        targetFootDebug.rightKneeDeg = Math.round(rightIK.kneeFlexionDeg)
        targetFootDebug.pelvisYCm = Number.isFinite(_vHips.y) ? parseFloat((_vHips.y * 100).toFixed(1)) : (isCreator ? 94.0 : 100.7)
        targetFootDebug.doubleSupport = (!isAirborne) && (locoW < 0.05 || (leftTarget.isStance && rightTarget.isStance))
        targetFootDebug.isFlightPhase = isFlightPhase
        targetFootDebug.airborneWarning = (!isAirborne) && (normWalk > 0.6 && !leftTarget.isStance && !rightTarget.isStance && locoW > 0.1)
      }

      // Update 3D Visual Markers
      if (showFootDebug && leftMarkerRef.current && rightMarkerRef.current) {
        if (rootGroupRef.current) {
          const lLocal = _vFootL.clone()
          rootGroupRef.current.worldToLocal(lLocal)
          leftMarkerRef.current.position.set(lLocal.x, 0.005, lLocal.z)

          const rLocal = _vFootR.clone()
          rootGroupRef.current.worldToLocal(rLocal)
          rightMarkerRef.current.position.set(rLocal.x, 0.005, rLocal.z)

          const plantedHex = 0x10b981 // Emerald green
          const swingHex = isFlightPhase ? 0x6366f1 : 0xf59e0b // Indigo in flight phase, Amber in swing

          if (leftRingMatRef.current) leftRingMatRef.current.color.setHex(leftTarget.isStance ? plantedHex : swingHex)
          if (leftSphereMatRef.current) leftSphereMatRef.current.color.setHex(leftTarget.isStance ? plantedHex : swingHex)
          if (rightRingMatRef.current) rightRingMatRef.current.color.setHex(rightTarget.isStance ? plantedHex : swingHex)
          if (rightSphereMatRef.current) rightSphereMatRef.current.color.setHex(rightTarget.isStance ? plantedHex : swingHex)
        }
      }
    }

    // -------------------------------------------------------------
    // 6. FACIAL BLENDSHAPES & ARKIT BLINK CONTROLLER
    // -------------------------------------------------------------
    let blinkWeight = 0
    if (debugBlinkSlider > 0) {
      blinkWeight = debugBlinkSlider
    } else {
      s.blinkTimer -= dt
      if (s.blinkTimer <= 0 && !s.isBlinking) {
        s.isBlinking = true
        s.blinkProgress = 0
      }

      if (s.isBlinking) {
        s.blinkProgress += dt * 6.5
        if (s.blinkProgress < 0.45) {
          blinkWeight = Math.sin((s.blinkProgress / 0.45) * Math.PI * 0.5)
        } else if (s.blinkProgress <= 1.0) {
          blinkWeight = Math.cos(((s.blinkProgress - 0.45) / 0.55) * Math.PI * 0.5)
        } else {
          s.isBlinking = false
          blinkWeight = 0
          s.blinkTimer = 2.4 + Math.random() * 2.6
        }
      }
    }

    // ARKit Facial Expressions & Speech Lip Sync (Phase 2D.3)
    const facial = isCreator ? characterState.interaction?.creatorFacial : characterState.interaction?.playerFacial
    const isSpeakingActive = speechLipSync.isSpeaking
    const isCurrentSpeaker = (isCreator && interaction?.activeSpeaker === 'creator') ||
                             (!isCreator && interaction?.activeSpeaker === 'player') ||
                             (isCreator && speechLipSync.activeSpeaker === 'creator') ||
                             (!isCreator && speechLipSync.activeSpeaker === 'player')

    // Listener avatars strictly have zero speech visemes
    const allowSpeechVisemes = !isSpeakingActive || isCurrentSpeaker

    const smileW = (facial?.smile || 0) + (curAction === 'celebrate' ? 0.65 : 0)
    const happyW = (facial?.happy || 0) + (curAction === 'celebrate' ? 0.5 : 0)
    const surpriseW = facial?.surprise || 0
    const jawOpenW = allowSpeechVisemes ? (facial?.jawOpen || 0) : 0
    const funnelW = allowSpeechVisemes ? (facial?.mouthFunnel || 0) : 0
    const puckerW = allowSpeechVisemes ? (facial?.mouthPucker || 0) : 0
    const lowerDownW = allowSpeechVisemes ? (facial?.mouthLowerDown !== undefined ? facial.mouthLowerDown : (jawOpenW * 0.45)) : 0
    const mouthCloseW = allowSpeechVisemes ? (facial?.mouthClose || 0) : 0

    morphMeshes.forEach(({ dict, influences }) => {
      // 1. Independent Eye Blinking
      if (dict.eyeBlinkLeft !== undefined) influences[dict.eyeBlinkLeft] = blinkWeight
      if (dict.eyeBlinkRight !== undefined) influences[dict.eyeBlinkRight] = blinkWeight

      // 2. Smiles & Cheek Squints
      if (dict.mouthSmileLeft !== undefined) influences[dict.mouthSmileLeft] = THREE.MathUtils.lerp(influences[dict.mouthSmileLeft] || 0, Math.min(1.0, 0.06 + smileW * 0.65), 14.0 * dt)
      if (dict.mouthSmileRight !== undefined) influences[dict.mouthSmileRight] = THREE.MathUtils.lerp(influences[dict.mouthSmileRight] || 0, Math.min(1.0, 0.06 + smileW * 0.65), 14.0 * dt)
      if (dict.cheekSquintLeft !== undefined) influences[dict.cheekSquintLeft] = THREE.MathUtils.lerp(influences[dict.cheekSquintLeft] || 0, Math.min(1.0, smileW * 0.45), 14.0 * dt)
      if (dict.cheekSquintRight !== undefined) influences[dict.cheekSquintRight] = THREE.MathUtils.lerp(influences[dict.cheekSquintRight] || 0, Math.min(1.0, smileW * 0.45), 14.0 * dt)

      // 3. Eyebrows & Happy Eyes
      if (dict.eyeSquintLeft !== undefined) influences[dict.eyeSquintLeft] = THREE.MathUtils.lerp(influences[dict.eyeSquintLeft] || 0, Math.min(1.0, happyW * 0.40), 14.0 * dt)
      if (dict.eyeSquintRight !== undefined) influences[dict.eyeSquintRight] = THREE.MathUtils.lerp(influences[dict.eyeSquintRight] || 0, Math.min(1.0, happyW * 0.40), 14.0 * dt)
      if (dict.browInnerUp !== undefined) influences[dict.browInnerUp] = THREE.MathUtils.lerp(influences[dict.browInnerUp] || 0, Math.min(1.0, 0.03 + happyW * 0.25 + surpriseW * 0.45), 14.0 * dt)

      // 4. Surprise Expression
      if (dict.eyeWideLeft !== undefined) influences[dict.eyeWideLeft] = THREE.MathUtils.lerp(influences[dict.eyeWideLeft] || 0, Math.min(1.0, surpriseW * 0.65), 14.0 * dt)
      if (dict.eyeWideRight !== undefined) influences[dict.eyeWideRight] = THREE.MathUtils.lerp(influences[dict.eyeWideRight] || 0, Math.min(1.0, surpriseW * 0.65), 14.0 * dt)
      if (dict.browOuterUpLeft !== undefined) influences[dict.browOuterUpLeft] = THREE.MathUtils.lerp(influences[dict.browOuterUpLeft] || 0, Math.min(1.0, surpriseW * 0.55), 14.0 * dt)
      if (dict.browOuterUpRight !== undefined) influences[dict.browOuterUpRight] = THREE.MathUtils.lerp(influences[dict.browOuterUpRight] || 0, Math.min(1.0, surpriseW * 0.55), 14.0 * dt)

      // 5. Speech Lip Sync Visemes (Jaw & Mouth & Lower Teeth)
      if (dict.jawOpen !== undefined) influences[dict.jawOpen] = THREE.MathUtils.lerp(influences[dict.jawOpen] || 0, Math.min(1.0, jawOpenW + surpriseW * 0.35), 24.0 * dt)
      if (dict.mouthFunnel !== undefined) influences[dict.mouthFunnel] = THREE.MathUtils.lerp(influences[dict.mouthFunnel] || 0, Math.min(1.0, funnelW * 0.65), 22.0 * dt)
      if (dict.mouthPucker !== undefined) influences[dict.mouthPucker] = THREE.MathUtils.lerp(influences[dict.mouthPucker] || 0, Math.min(1.0, puckerW * 0.55), 22.0 * dt)
      if (dict.mouthLowerDownLeft !== undefined) influences[dict.mouthLowerDownLeft] = THREE.MathUtils.lerp(influences[dict.mouthLowerDownLeft] || 0, Math.min(1.0, lowerDownW), 22.0 * dt)
      if (dict.mouthLowerDownRight !== undefined) influences[dict.mouthLowerDownRight] = THREE.MathUtils.lerp(influences[dict.mouthLowerDownRight] || 0, Math.min(1.0, lowerDownW), 22.0 * dt)
      if (dict.mouthClose !== undefined) influences[dict.mouthClose] = THREE.MathUtils.lerp(influences[dict.mouthClose] || 0, Math.min(1.0, mouthCloseW), 22.0 * dt)
    })
  })

  return (
    <group
      ref={rootGroupRef}
      position={syncWithPlayer ? [0, 0, 0] : position}
      rotation={syncWithPlayer ? [0, 0, 0] : (Array.isArray(rotation) ? rotation : [0, rotation, 0])}
      scale={scale}
    >
      <primitive ref={avatarSceneRef} object={avatarClone} />

      {/* 3D Visual Foot Ground Contact Debug Markers */}
      {showFootDebug && (
        <group>
          {/* Left Foot Contact Marker */}
          <group ref={leftMarkerRef} position={[calibration.stanceFootX, 0.005, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.07, 0.12, 32]} />
              <meshBasicMaterial ref={leftRingMatRef} color="#10b981" side={THREE.DoubleSide} transparent opacity={0.85} />
            </mesh>
            <mesh position={[0, calibration.ankleHeightRest, 0]}>
              <sphereGeometry args={[0.022, 16, 16]} />
              <meshBasicMaterial ref={leftSphereMatRef} color="#10b981" />
            </mesh>
          </group>

          {/* Right Foot Contact Marker */}
          <group ref={rightMarkerRef} position={[-calibration.stanceFootX, 0.005, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.07, 0.12, 32]} />
              <meshBasicMaterial ref={rightRingMatRef} color="#10b981" side={THREE.DoubleSide} transparent opacity={0.85} />
            </mesh>
            <mesh position={[0, calibration.ankleHeightRest, 0]}>
              <sphereGeometry args={[0.022, 16, 16]} />
              <meshBasicMaterial ref={rightSphereMatRef} color="#10b981" />
            </mesh>
          </group>
        </group>
      )}
    </group>
  )
}
