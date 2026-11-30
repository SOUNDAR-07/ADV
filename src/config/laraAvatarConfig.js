/**
 * laraAvatarConfig.js — Dedicated Queen Lara Avatar Architecture & Rig Configuration (Phase 3E.4.1)
 * 
 * Supports the dedicated MetaPerson realistic female Queen Lara GLB model at:
 * public/models/avatars/queen_lara.glb
 * 
 * Preserves the authentic face, hairstyle, glasses, body proportions, skin tone,
 * and black suit costume, while utilizing humanoid_animations.glb and ARKit blendshapes.
 */

import * as THREE from 'three'

export const LARA_AVATAR_CONFIG = {
  // 1. Model asset paths
  primaryModelPath: '/ADV/models/avatars/queen_lara.glb',
  fallbackModelPath: '/ADV/models/avatars/creator.glb',
  isDedicatedModelAvailable: true,
  modelStatus: 'DEDICATED_REALISTIC_AVATAR',
  avatarOrigin: 'MetaPerson Creator',
  costume: 'Tailored Black Suit with Glasses & Haircut',

  // 2. Transform calibration
  scale: [1.0, 1.0, 1.0],
  groundOffset: 0.0,

  // 3. Animation source & clip mappings
  animations: {
    source: '/ADV/models/animations/humanoid_animations.glb',
    clips: {
      idle: 'idle',
      walk: 'walk',
      run: 'run',
      agree: 'agree',
      headShake: 'headShake',
      sad: 'sad_pose'
    },
    crossfadeDuration: 0.25
  },

  // 4. Mathematical target quaternions for natural relaxed female idle posture
  // Prevents horizontal T-pose when skeletal bind pose has horizontal arms.
  // Arms rest naturally alongside the black suit jacket, forearms slightly angled forward.
  restingPoseQuats: {
    LeftArm: new THREE.Quaternion(0.6308419, -0.0834043, -0.0249423, 0.7710124).normalize(),
    RightArm: new THREE.Quaternion(0.6308423, 0.0834046, 0.0249417, 0.7710121).normalize(),
    LeftForeArm: new THREE.Quaternion(-0.0361240, 0.0424598, -0.0020201, 0.9984429).normalize(),
    RightForeArm: new THREE.Quaternion(-0.0349890, -0.0424413, 0.0019365, 0.9984842).normalize(),
    Spine: new THREE.Quaternion(0.015, 0, 0, 0.9998).normalize()
  },

  // 5. Facial Morph Target & Viseme blendshape names (51 ARKit standard)
  morphTargetAliases: {
    jawOpen: ['jawOpen', 'viseme_aa', 'mouthOpen', 'MouthOpen', 'jaw_open'],
    mouthFunnel: ['mouthFunnel', 'viseme_O', 'viseme_U', 'mouth_funnel'],
    mouthPucker: ['mouthPucker', 'viseme_oo', 'viseme_w', 'mouth_pucker'],
    mouthSmileLeft: ['mouthSmileLeft', 'MouthSmileLeft', 'smile_left', 'browInnerUp'],
    mouthSmileRight: ['mouthSmileRight', 'MouthSmileRight', 'smile_right', 'browInnerUp'],
    eyeBlinkLeft: ['eyeBlinkLeft', 'EyeBlinkLeft', 'blink_left', 'Blink_L'],
    eyeBlinkRight: ['eyeBlinkRight', 'EyeBlinkRight', 'blink_right', 'Blink_R']
  },

  // 6. Skeletal Bone Name Hierarchy
  boneNames: {
    hips: 'Hips',
    spine: 'Spine',
    chest: 'Spine1',
    chestUpper: 'Spine2',
    neck: 'Neck',
    head: 'Head',
    leftArm: 'LeftArm',
    leftForeArm: 'LeftForeArm',
    leftHand: 'LeftHand',
    rightArm: 'RightArm',
    rightForeArm: 'RightForeArm',
    rightHand: 'RightHand',
    leftUpLeg: 'LeftUpLeg',
    leftLeg: 'LeftLeg',
    leftFoot: 'LeftFoot',
    rightUpLeg: 'RightUpLeg',
    rightLeg: 'RightLeg',
    rightFoot: 'RightFoot'
  }
}

/**
 * Resolves the active model path for Queen Lara.
 * Returns queen_lara.glb by default, or fallback if forceFallback is requested.
 */
export function getLaraAvatarModelPath(forceFallback = false) {
  return forceFallback ? LARA_AVATAR_CONFIG.fallbackModelPath : LARA_AVATAR_CONFIG.primaryModelPath
}
