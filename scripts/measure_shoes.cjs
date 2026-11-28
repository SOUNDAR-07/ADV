const fs = require('fs')
const path = require('path')

// Read accessor data from GLB binary buffer
function getAccessorData(glbPath) {
  const buf = fs.readFileSync(glbPath)
  const chunk0Length = buf.readUInt32LE(12)
  const jsonStr = buf.toString('utf8', 20, 20 + chunk0Length)
  const gltf = JSON.parse(jsonStr)

  const chunk1Start = 20 + chunk0Length
  const chunk1Length = buf.readUInt32LE(chunk1Start)
  const binBuf = buf.subarray(chunk1Start + 8, chunk1Start + 8 + chunk1Length)

  return { gltf, binBuf }
}

function analyzeBounds(name, glbPath) {
  const { gltf, binBuf } = getAccessorData(glbPath)
  console.log(`\n=== Bounds & Ankle Measurement: ${name} ===`)

  // Find LeftFoot node
  const footNode = gltf.nodes.find(n => n.name === 'LeftFoot')
  const toeNode = gltf.nodes.find(n => n.name === 'LeftToeBase')
  const hipsNode = gltf.nodes.find(n => n.name === 'Hips')

  console.log(`Hips Translation Y:`, hipsNode.translation[1])

  // Compute world/model space positions in rest pose:
  // Root -> Hips -> LeftUpLeg -> LeftLeg -> LeftFoot
  // We can also find mesh primitives for shoes:
  const shoesMesh = gltf.meshes.find(m => {
    return gltf.materials.some((mat, idx) => mat.name === 'outfit_shoes' && m.primitives.some(p => p.material === idx))
  })

  // Find min/max Y of all primitives
  let globalMinY = Infinity
  let globalMaxY = -Infinity

  gltf.accessors.forEach((acc, idx) => {
    if (acc.type === 'VEC3' && acc.min && acc.max) {
      if (acc.min[1] < globalMinY) globalMinY = acc.min[1]
      if (acc.max[1] > globalMaxY) globalMaxY = acc.max[1]
    }
  })

  console.log(`Global Accessor Min Y: ${globalMinY}, Max Y: ${globalMaxY}`)
}

const dir = 'E:/BirthdayAdventure/public/models/avatars'
analyzeBounds('CREATOR', path.join(dir, 'creator.glb'))
analyzeBounds('PLAYER', path.join(dir, 'player.glb'))
