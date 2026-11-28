// Use Three.js to compute exact rest positions of bones
const fs = require('fs')
const THREE = require('three')

// Simple gltf scene graph reconstructor for bones
function reconstructSkeleton(glbPath) {
  const buf = fs.readFileSync(glbPath)
  const chunk0Length = buf.readUInt32LE(12)
  const jsonStr = buf.toString('utf8', 20, 20 + chunk0Length)
  const gltf = JSON.parse(jsonStr)

  const nodes = gltf.nodes.map(n => {
    const obj = new THREE.Object3D()
    obj.name = n.name
    if (n.translation) obj.position.fromArray(n.translation)
    if (n.rotation) obj.quaternion.fromArray(n.rotation)
    if (n.scale) obj.scale.fromArray(n.scale)
    return obj
  })

  // Build hierarchy
  gltf.nodes.forEach((n, idx) => {
    if (n.children) {
      n.children.forEach(cIdx => {
        nodes[idx].add(nodes[cIdx])
      })
    }
  })

  // Find root node (e.g. scene roots)
  const root = new THREE.Object3D()
  gltf.scenes[0].nodes.forEach(nIdx => root.add(nodes[nIdx]))

  root.updateMatrixWorld(true)

  const getBoneWorldPos = (name) => {
    const b = nodes.find(n => n.name === name)
    if (!b) return null
    const v = new THREE.Vector3()
    b.getWorldPosition(v)
    return v
  }

  const hips = getBoneWorldPos('Hips')
  const lUpLeg = getBoneWorldPos('LeftUpLeg')
  const lLeg = getBoneWorldPos('LeftLeg')
  const lFoot = getBoneWorldPos('LeftFoot')
  const lToe = getBoneWorldPos('LeftToeBase')

  return { hips, lUpLeg, lLeg, lFoot, lToe }
}

console.log('CREATOR BONE WORLD REST POSITIONS:')
const creatorBones = reconstructSkeleton('E:/BirthdayAdventure/public/models/avatars/creator.glb')
console.log('Hips:    ', creatorBones.hips)
console.log('LeftUpLeg:', creatorBones.lUpLeg)
console.log('LeftLeg:  ', creatorBones.lLeg)
console.log('LeftFoot: ', creatorBones.lFoot)
console.log('LeftToe:  ', creatorBones.lToe)
console.log('Ankle Height (LeftFoot.y):', creatorBones.lFoot.y.toFixed(5), 'm')

console.log('\nPLAYER BONE WORLD REST POSITIONS:')
const playerBones = reconstructSkeleton('E:/BirthdayAdventure/public/models/avatars/player.glb')
console.log('Hips:    ', playerBones.hips)
console.log('LeftUpLeg:', playerBones.lUpLeg)
console.log('LeftLeg:  ', playerBones.lLeg)
console.log('LeftFoot: ', playerBones.lFoot)
console.log('LeftToe:  ', playerBones.lToe)
console.log('Ankle Height (LeftFoot.y):', playerBones.lFoot.y.toFixed(5), 'm')
