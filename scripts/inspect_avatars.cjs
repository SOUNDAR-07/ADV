const fs = require('fs')
const path = require('path')

function parseGLB(filePath) {
  const buf = fs.readFileSync(filePath)
  const magic = buf.readUInt32LE(0)
  if (magic !== 0x46546c67) throw new Error('Not GLB')
  const version = buf.readUInt32LE(4)
  const totalLength = buf.readUInt32LE(8)
  
  const chunk0Length = buf.readUInt32LE(12)
  const chunk0Type = buf.readUInt32LE(16) // 0x4e4f534a (JSON)
  const jsonStr = buf.toString('utf8', 20, 20 + chunk0Length)
  const gltf = JSON.parse(jsonStr)

  return { gltf, totalLength, version }
}

function analyzeAvatar(name, filePath) {
  console.log(`\n========================================`)
  console.log(`ANALYSIS FOR: ${name} (${filePath})`)
  console.log(`========================================`)
  
  const { gltf, totalLength } = parseGLB(filePath)
  console.log(`File size: ${(totalLength / 1024 / 1024).toFixed(2)} MB, Nodes: ${gltf.nodes?.length}, Meshes: ${gltf.meshes?.length}, Materials: ${gltf.materials?.length}`)

  // 1. Skin & Skeleton
  if (gltf.skins && gltf.skins.length > 0) {
    const skin = gltf.skins[0]
    console.log(`Skin joints count: ${skin.joints.length}`)
    const jointNames = skin.joints.map(j => gltf.nodes[j].name)
    console.log(`Key joint names sample:`, jointNames.slice(0, 15).join(', '))

    // Find key bones
    const findJoint = (bName) => {
      const idx = gltf.nodes.findIndex(n => n.name === bName)
      return idx >= 0 ? { idx, node: gltf.nodes[idx] } : null
    }

    const keyBones = [
      'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
      'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
      'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
      'LeftArm', 'LeftForeArm', 'LeftHand',
      'RightArm', 'RightForeArm', 'RightHand'
    ]

    console.log(`\n--- Key Bone Rest Transforms & Relative Offsets ---`)
    const boneData = {}
    keyBones.forEach(b => {
      const j = findJoint(b)
      if (j) {
        boneData[b] = {
          translation: j.node.translation || [0, 0, 0],
          rotation: j.node.rotation || [0, 0, 0, 1],
          scale: j.node.scale || [1, 1, 1]
        }
        console.log(`${b.padEnd(14)}: pos=[${boneData[b].translation.map(v => v.toFixed(5)).join(', ')}] rot=[${boneData[b].rotation.map(v => v.toFixed(5)).join(', ')}]`)
      } else {
        console.log(`${b.padEnd(14)}: NOT FOUND!`)
      }
    })

    // Bone lengths:
    if (boneData.LeftLeg && boneData.LeftFoot) {
      const tShin = boneData.LeftLeg.translation
      const tFoot = boneData.LeftFoot.translation
      const L1 = Math.hypot(tShin[0], tShin[1], tShin[2])
      const L2 = Math.hypot(tFoot[0], tFoot[1], tFoot[2])
      console.log(`\nLimb Measurements:`)
      console.log(`Left Thigh (L1, LeftLeg local pos len): ${L1.toFixed(5)} m`)
      console.log(`Left Shin  (L2, LeftFoot local pos len): ${L2.toFixed(5)} m`)
      console.log(`Total leg length (L1+L2): ${(L1 + L2).toFixed(5)} m`)
    }

    if (boneData.LeftForeArm && boneData.LeftHand) {
      const tForeArm = boneData.LeftForeArm.translation
      const tHand = boneData.LeftHand.translation
      const upperArmLen = Math.hypot(tForeArm[0], tForeArm[1], tForeArm[2])
      const foreArmLen = Math.hypot(tHand[0], tHand[1], tHand[2])
      console.log(`Upper Arm Length: ${upperArmLen.toFixed(5)} m`)
      console.log(`Forearm Length: ${foreArmLen.toFixed(5)} m`)
    }

    if (boneData.Hips) {
      console.log(`Hips Rest Y: ${boneData.Hips.translation[1].toFixed(5)} m`)
    }
  }

  // 2. Meshes & Morph Targets
  console.log(`\n--- Meshes & Blendshapes ---`)
  gltf.meshes.forEach((m, idx) => {
    const hasTargets = m.primitives?.some(p => p.targets && p.targets.length > 0)
    const targetNames = m.extras?.targetNames || []
    console.log(`Mesh ${idx}: ${m.name} | Primitives: ${m.primitives?.length} | Morph Targets: ${targetNames.length}`)
    if (targetNames.length > 0) {
      console.log(`   Sample targets:`, targetNames.slice(0, 10).join(', '))
      const hasBlink = targetNames.includes('eyeBlinkLeft') || targetNames.includes('eyeBlink_L') || targetNames.includes('eyeBlinkLeft')
      console.log(`   Has eyeBlinkLeft: ${targetNames.includes('eyeBlinkLeft')}, eyeBlinkRight: ${targetNames.includes('eyeBlinkRight')}`)
    }
  })

  // 3. Materials
  console.log(`\n--- Materials ---`)
  gltf.materials.forEach((mat, idx) => {
    console.log(`Material ${idx}: ${mat.name} (alphaMode: ${mat.alphaMode || 'OPAQUE'})`)
  })
}

const dir = 'E:/BirthdayAdventure/public/models/avatars'
analyzeAvatar('CREATOR', path.join(dir, 'creator.glb'))
analyzeAvatar('PLAYER', path.join(dir, 'player.glb'))
