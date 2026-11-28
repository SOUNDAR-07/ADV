/**
 * Humanoid Motion Retargeting & Animation Asset Pipeline (Phase 2E)
 * 
 * Provides:
 * 1. Robust Three.js FBXLoader and GLTFLoader pipeline for genuine motion capture clips.
 * 2. Biomechanical skeleton retargeter with bone mapping, rest-pose correction,
 *    scale-stripping, and root-motion management.
 * 3. AvatarAnimationController: Three.js AnimationMixer manager supporting
 *    independent Player and Creator animation tracks, smooth blending, and crossfading.
 * 4. In-memory clip cache and registry with verified free mocap sources.
 */

import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/**
 * Direct bone name mapping from standard Mixamo / FBX / GLTF hierarchies to the 73-joint MetaPerson skeleton.
 */
export const MIXAMO_TO_METAPERSON_MAP = {
  // Standard mixamorig prefixes
  'mixamorig:Hips': 'Hips',
  'mixamorig:Spine': 'Spine',
  'mixamorig:Spine1': 'Spine1',
  'mixamorig:Spine2': 'Spine2',
  'mixamorig:Neck': 'Neck',
  'mixamorig:Head': 'Head',
  'mixamorig:LeftShoulder': 'LeftShoulder',
  'mixamorig:LeftArm': 'LeftArm',
  'mixamorig:LeftForeArm': 'LeftForeArm',
  'mixamorig:LeftHand': 'LeftHand',
  'mixamorig:RightShoulder': 'RightShoulder',
  'mixamorig:RightArm': 'RightArm',
  'mixamorig:RightForeArm': 'RightForeArm',
  'mixamorig:RightHand': 'RightHand',
  'mixamorig:LeftUpLeg': 'LeftUpLeg',
  'mixamorig:LeftLeg': 'LeftLeg',
  'mixamorig:LeftFoot': 'LeftFoot',
  'mixamorig:LeftToeBase': 'LeftToeBase',
  'mixamorig:RightUpLeg': 'RightUpLeg',
  'mixamorig:RightLeg': 'RightLeg',
  'mixamorig:RightFoot': 'RightFoot',
  'mixamorig:RightToeBase': 'RightToeBase',

  // Blender / FBX variants without mixamorig prefix
  'Spine01': 'Spine1',
  'Spine02': 'Spine2',
  'neck': 'Neck',
  'headfront': 'Head',
  'head': 'Head',
  'spine': 'Spine',
  'spine1': 'Spine1',
  'spine2': 'Spine2',
  'hips': 'Hips'
}

// Finger joint mappings
;['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].forEach((f) => {
  ;['1', '2', '3'].forEach((j) => {
    MIXAMO_TO_METAPERSON_MAP[`mixamorig:LeftHand${f}${j}`] = `LeftHand${f}${j}`
    MIXAMO_TO_METAPERSON_MAP[`mixamorig:RightHand${f}${j}`] = `RightHand${f}${j}`
    MIXAMO_TO_METAPERSON_MAP[`LeftHand${f}${j}`] = `LeftHand${f}${j}`
    MIXAMO_TO_METAPERSON_MAP[`RightHand${f}${j}`] = `RightHand${f}${j}`
  })
})

// Direct rest rotations for the 73-joint MetaPerson skeleton [x, y, z, w]
export const METAPERSON_REST_ROTATIONS = {
  Spine: [0.008726297877728939, 0, 0, 0.9999619126319885],
  Spine1: [-0.0828082263469696, 0, 0, 0.9965655207633972],
  Spine2: [0.01308962237089872, 0, 0, 0.9999143481254578],
  Neck: [0.06104877218604088, 0, 0, 0.9981347918510437],
  Head: [-0.06104877218604088, 0, 0, 0.9981347918510437],
  LeftShoulder: [0.568368673324585, 0.4820874333381653, -0.4045192003250122, 0.5300122499465942],
  LeftArm: [0.05204906314611435, 9.65269464359153e-8, -0.1045280694961548, 0.9931589961051941],
  LeftForeArm: [-0.05288181826472282, -0.0001536732306703925, 0.1476778388023376, 0.9876207709312439],
  LeftHand: [-8.260042250185506e-7, 0.004106431733816862, -0.07835163176059723, 0.9969173073768616],
  RightShoulder: [0.5683687329292297, -0.4820875823497772, 0.4045192003250122, 0.5300120711326599],
  RightArm: [0.05204956606030464, 1.526512676264247e-7, 0.1045275330543518, 0.9931589961051941],
  RightForeArm: [-0.05176153406500816, 1.643029321485301e-7, -0.1478085517883301, 0.9876605272293091],
  RightHand: [0.05217498540878296, -2.540270145345858e-7, 0.07845897972583771, 0.9955511093139648],
  Hips: [0, 0, 0, 1]
}

// Bones to ignore during retargeting (root containers, helper tips, meshes)
const IGNORED_TRACK_NODES = new Set([
  'Armature',
  'armature',
  'head_end',
  'mixamorig:HeadTop_End',
  'headfront',
  'Root',
  'root'
])

/**
 * Retargets an AnimationClip to match the MetaPerson bone names.
 * Applies biomechanical rest-pose delta retargeting to maintain natural posture
 * and strips distorting non-root position tracks and scale tracks.
 *
 * @param {THREE.AnimationClip} clip - Raw source clip (from FBX, GLTF or JSON)
 * @param {string} [nameOverride] - Optional new name for the clip
 * @param {Object} [options] - Configuration options:
 *   - rootMotion: 'none' (default) | 'relative' | 'full'
 *   - targetBones: Optional bone map to strictly filter available bones
 *   - useDeltaRetargeting: boolean (default true)
 * @returns {THREE.AnimationClip} Retargeted animation clip
 */
export function retargetMixamoClip(clip, nameOverride = null, options = {}) {
  if (!clip || !clip.tracks) return clip

  const { rootMotion = 'none', targetBones = null, useDeltaRetargeting = true } = options
  const newTracks = []

  clip.tracks.forEach((track) => {
    // track.name format: "BoneName.property"
    const dotIdx = track.name.lastIndexOf('.')
    if (dotIdx === -1) return

    let boneName = track.name.substring(0, dotIdx)
    const property = track.name.substring(dotIdx + 1)

    // Remove any mixamorig: or path prefixes
    if (boneName.startsWith('mixamorig:')) {
      boneName = MIXAMO_TO_METAPERSON_MAP[boneName] || boneName.replace(/^mixamorig:/, '')
    } else if (MIXAMO_TO_METAPERSON_MAP[boneName]) {
      boneName = MIXAMO_TO_METAPERSON_MAP[boneName]
    }

    // Skip ignored nodes
    if (IGNORED_TRACK_NODES.has(boneName)) return

    // Never copy scale tracks to prevent avatar mesh deformation
    if (property === 'scale') return

    // Position tracks on non-Hips bones break rigged limb lengths
    if (property === 'position') {
      if (boneName !== 'Hips') return

      if (rootMotion === 'none') {
        // Strip hips position entirely for in-place gestures so avatar stays firmly grounded
        return
      }

      if (rootMotion === 'relative') {
        // Scale down if source is in centimeters (Mixamo default: ~100 units = 1 meter)
        const sampleY = Math.abs(track.values[1] || 0)
        const scaleFactor = sampleY > 10.0 ? 0.01 : 1.0

        const newValues = new Float32Array(track.values.length)
        const initialX = track.values[0] * scaleFactor
        const initialZ = track.values[2] * scaleFactor

        for (let i = 0; i < track.values.length; i += 3) {
          // Zero out horizontal drift relative to start frame, keep subtle vertical sway
          newValues[i] = (track.values[i] * scaleFactor) - initialX
          newValues[i + 1] = track.values[i + 1] * scaleFactor
          newValues[i + 2] = (track.values[i + 2] * scaleFactor) - initialZ
        }

        const newTrackName = `${boneName}.${property}`
        newTracks.push(new track.constructor(newTrackName, track.times, newValues, track.getInterpolation()))
        return
      }
    }

    // Filter by targetBones if provided
    if (targetBones && !targetBones[boneName]) return

    // Rest-pose aware Delta Retargeting for Quaternions:
    // Delta = Q_source(t) * Q_source(0)^-1
    // Q_target(t) = Delta * Q_target,rest
    if (property === 'quaternion' && useDeltaRetargeting) {
      const restArr = METAPERSON_REST_ROTATIONS[boneName]
      if (restArr && track.values.length >= 4) {
        const targetRest = new THREE.Quaternion(restArr[0], restArr[1], restArr[2], restArr[3]).normalize()
        const q0 = new THREE.Quaternion(track.values[0], track.values[1], track.values[2], track.values[3]).normalize()
        const q0Inv = q0.clone().invert()

        const newValues = new Float32Array(track.values.length)
        for (let i = 0; i < track.values.length; i += 4) {
          const qSrc = new THREE.Quaternion(track.values[i], track.values[i + 1], track.values[i + 2], track.values[i + 3]).normalize()
          const deltaParent = qSrc.clone().multiply(q0Inv)
          const qTarget = deltaParent.clone().multiply(targetRest).normalize()
          newValues[i] = qTarget.x
          newValues[i + 1] = qTarget.y
          newValues[i + 2] = qTarget.z
          newValues[i + 3] = qTarget.w
        }

        const newTrackName = `${boneName}.${property}`
        newTracks.push(new track.constructor(newTrackName, track.times, newValues, track.getInterpolation()))
        return
      }
    }

    const newTrackName = `${boneName}.${property}`
    newTracks.push(new track.constructor(newTrackName, track.times, track.values, track.getInterpolation()))
  })

  return new THREE.AnimationClip(nameOverride || clip.name, clip.duration, newTracks)
}

// In-memory cache for loaded animation clips
const clipCache = new Map()

/**
 * Loads a motion capture animation clip from URL (.json, .fbx, or .glb) and retargets it.
 * 
 * @param {string} url - Asset URL
 * @param {string} clipName - Registered name (e.g. 'wave')
 * @param {Object} [options] - Retargeting options
 * @returns {Promise<THREE.AnimationClip>}
 */
export async function loadMocapClip(url, clipName, options = {}) {
  const cacheKey = `${url}:${clipName}`
  if (clipCache.has(cacheKey)) {
    return clipCache.get(cacheKey)
  }

  let rawClip = null

  if (url.endsWith('.json')) {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Failed to fetch animation JSON: ${url} (status ${res.status})`)
    const data = await res.json()
    rawClip = THREE.AnimationClip.parse(data)
    if (data.isDeltaRetargeted) {
      clipCache.set(cacheKey, rawClip)
      return rawClip
    }
  } else if (url.endsWith('.fbx')) {
    rawClip = await new Promise((resolve, reject) => {
      const loader = new FBXLoader()
      loader.load(
        url,
        (fbx) => {
          if (fbx.animations && fbx.animations.length > 0) {
            resolve(fbx.animations[0])
          } else {
            reject(new Error(`No animations found in FBX: ${url}`))
          }
        },
        undefined,
        reject
      )
    })
  } else if (url.endsWith('.glb') || url.endsWith('.gltf')) {
    rawClip = await new Promise((resolve, reject) => {
      const loader = new GLTFLoader()
      loader.load(
        url,
        (gltf) => {
          if (gltf.animations && gltf.animations.length > 0) {
            // Find by name or take first
            const found = THREE.AnimationClip.findByName(gltf.animations, clipName) || gltf.animations[0]
            resolve(found)
          } else {
            reject(new Error(`No animations found in GLTF: ${url}`))
          }
        },
        undefined,
        reject
      )
    })
  } else {
    throw new Error(`Unsupported animation format: ${url}`)
  }

  const retargeted = retargetMixamoClip(rawClip, clipName, options)
  clipCache.set(cacheKey, retargeted)
  return retargeted
}

/**
 * Creates an independent AvatarAnimationController for an avatar.
 * Manages Three.js AnimationMixer, crossfading, action weights, and playback.
 * 
 * @param {THREE.Object3D} rootObject - Avatar scene root or skeleton
 * @param {string} [id] - Identifier ('player' | 'creator')
 * @returns {Object} Controller interface
 */
export function createAvatarAnimationController(rootObject, id = 'player') {
  if (!rootObject) {
    console.warn(`[AvatarAnimationController] Root object missing for ${id}`)
    return null
  }

  const mixer = new THREE.AnimationMixer(rootObject)
  const actions = new Map() // name -> AnimationAction
  let currentAction = null
  let currentActionName = null

  return {
    id,
    mixer,

    /**
     * Registers an AnimationClip under a logical action name.
     */
    registerClip(name, clip) {
      if (!clip) return null
      const action = mixer.clipAction(clip)
      actions.set(name, action)
      return action
    },

    /**
     * Plays registered action with smooth crossfade from previous action.
     * 
     * @param {string} name - Action name (e.g. 'wave')
     * @param {number} [crossfadeDuration=0.3] - Fade time in seconds
     * @param {number} [loopMode=THREE.LoopRepeat] - Loop mode
     * @param {number} [weight=1.0] - Target action weight
     * @returns {THREE.AnimationAction|null}
     */
    playAction(name, crossfadeDuration = 0.3, loopMode = THREE.LoopRepeat, weight = 1.0) {
      const action = actions.get(name)
      if (!action) {
        console.warn(`[AvatarAnimationController] Action "${name}" not registered on ${id}`)
        return null
      }

      if (currentActionName === name && action.isRunning()) {
        action.setEffectiveWeight(weight)
        return action
      }

      action.reset()
      action.setLoop(loopMode)
      action.clampWhenFinished = (loopMode === THREE.LoopOnce)
      action.setEffectiveWeight(weight)
      action.play()

      if (currentAction && currentAction !== action) {
        action.crossFadeFrom(currentAction, crossfadeDuration, true)
      } else {
        action.fadeIn(crossfadeDuration)
      }

      currentAction = action
      currentActionName = name
      return action
    },

    /**
     * Smoothly stops current action.
     * 
     * @param {number} [fadeOutDuration=0.3] - Fade out time in seconds
     */
    stopAction(fadeOutDuration = 0.3) {
      if (currentAction) {
        currentAction.fadeOut(fadeOutDuration)
        currentAction = null
        currentActionName = null
      }
    },

    /**
     * Updates mixer clock by delta seconds.
     */
    update(delta) {
      if (delta > 0) {
        mixer.update(delta)
      }
    },

    /**
     * Returns true if action is actively playing with non-zero weight.
     */
    isActionActive(name) {
      const a = actions.get(name)
      return a ? a.isRunning() && a.getEffectiveWeight() > 0.01 : false
    },

    getActiveActionName() {
      return currentActionName
    },

    getAction(name) {
      return actions.get(name) || null
    },

    dispose() {
      mixer.stopAllAction()
      actions.clear()
      currentAction = null
      currentActionName = null
    }
  }
}

/**
 * Registry of recommended free Mixamo animation assets for dual human interaction
 */
export const RECOMMENDED_FREE_ANIMATIONS = [
  {
    actionId: 'wave',
    mixamoName: 'Waving (Or Standing Greeting)',
    sourceUrl: 'https://www.mixamo.com/#/?page=1&query=wave',
    format: 'FBX for Unity / glTF (Without Skin, 30fps)',
    license: 'Royalty-Free for Commercial and Personal use (Standard Adobe Mixamo License)',
    notes: 'Natural human wave with gentle side-to-side wrist sway and relaxed shoulder'
  },
  {
    actionId: 'clap',
    mixamoName: 'Clapping (Or Standing Applause)',
    sourceUrl: 'https://www.mixamo.com/#/?page=1&query=clapping',
    format: 'FBX for Unity / glTF (Without Skin, 30fps)',
    license: 'Royalty-Free for Commercial and Personal use (Standard Adobe Mixamo License)',
    notes: 'Rhythmic chest-height applause with soft contact timing'
  },
  {
    actionId: 'handshake',
    mixamoName: 'Handshake (Or Greeting Handshake)',
    sourceUrl: 'https://www.mixamo.com/#/?page=1&query=handshake',
    format: 'FBX for Unity / glTF (Without Skin, 30fps)',
    license: 'Royalty-Free for Commercial and Personal use (Standard Adobe Mixamo License)',
    notes: 'Reaches right hand at waist level with firm grasp and 2-3 vertical pumps'
  },
  {
    actionId: 'hug',
    mixamoName: 'Two Person Embrace (Or Friendly Hug)',
    sourceUrl: 'https://www.mixamo.com/#/?page=1&query=hug',
    format: 'FBX for Unity / glTF (Without Skin, 30fps)',
    license: 'Royalty-Free for Commercial and Personal use (Standard Adobe Mixamo License)',
    notes: 'Full torso contact with arms wrapping around partner back'
  },
  {
    actionId: 'highfive',
    mixamoName: 'High Five',
    sourceUrl: 'https://www.mixamo.com/#/?page=1&query=high+five',
    format: 'FBX for Unity / glTF (Without Skin, 30fps)',
    license: 'Royalty-Free for Commercial and Personal use (Standard Adobe Mixamo License)',
    notes: 'Synchronized overhead slap with athletic recoil'
  }
]
