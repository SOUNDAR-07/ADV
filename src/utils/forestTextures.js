/**
 * Photorealistic Procedural Forest Textures & Surface Maps (Phase 3C)
 * 
 * Generates high-fidelity organic textures using Canvas 2D:
 * - Forest soil with decaying leaves and pine needles
 * - Vibrant woodland moss
 * - Natural dirt trail with pebble inclusions
 * - Detailed pine and birch tree bark
 * - Wet granite rock with moss striations
 * - Animated water flow and foam maps
 * - Weathered timber bridge planks
 */

import * as THREE from 'three'

// Simple deterministic hash for procedural organic noise
function pseudoNoise(x, y, seed = 0) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 43.123) * 43758.5453123
  return n - Math.floor(n)
}

/**
 * Forest Floor Soil Texture with Pine Needles & Organic Detritus
 */
export function createForestFloorTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Base rich dark earth
  ctx.fillStyle = '#221911'
  ctx.fillRect(0, 0, 512, 512)

  // Soil variation layers
  const imgData = ctx.getImageData(0, 0, 512, 512)
  const d = imgData.data

  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const idx = (y * 512 + x) * 4
      const n1 = pseudoNoise(x * 0.05, y * 0.05, 1)
      const n2 = pseudoNoise(x * 0.12, y * 0.12, 2)
      const n3 = pseudoNoise(x * 0.015, y * 0.015, 3)

      const brightness = (n1 * 0.4 + n2 * 0.3 + n3 * 0.3) * 35

      // Earthy brownish-green tint
      d[idx] = Math.min(255, 38 + brightness * 0.9)     // R
      d[idx + 1] = Math.min(255, 32 + brightness * 0.8) // G
      d[idx + 2] = Math.min(255, 20 + brightness * 0.4) // B
    }
  }
  ctx.putImageData(imgData, 0, 0)

  // Overlay pine needles & leaf litter
  ctx.lineWidth = 1.4
  for (let i = 0; i < 450; i++) {
    const nx = Math.random() * 512
    const ny = Math.random() * 512
    const len = 4 + Math.random() * 9
    const angle = Math.random() * Math.PI * 2

    ctx.strokeStyle = Math.random() > 0.4 ? '#4a2f18' : '#332010'
    ctx.beginPath()
    ctx.moveTo(nx, ny)
    ctx.lineTo(nx + Math.cos(angle) * len, ny + Math.sin(angle) * len)
    ctx.stroke()
  }

  // Soft moss clumps
  for (let i = 0; i < 70; i++) {
    const mx = Math.random() * 512
    const my = Math.random() * 512
    const rad = 6 + Math.random() * 16
    const grad = ctx.createRadialGradient(mx, my, 1, mx, my, rad)
    grad.addColorStop(0, 'rgba(42, 68, 28, 0.65)')
    grad.addColorStop(0.7, 'rgba(28, 48, 18, 0.35)')
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(mx, my, rad, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(16, 16)
  return texture
}

/**
 * Winding Dirt Trail Texture with Weathered Footsteps & Pebbles
 */
export function createForestTrailTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Packed dry earth
  ctx.fillStyle = '#443525'
  ctx.fillRect(0, 0, 512, 512)

  // Graded micro-grain
  const imgData = ctx.getImageData(0, 0, 512, 512)
  const d = imgData.data
  for (let i = 0; i < d.length; i += 4) {
    const noise = (Math.random() - 0.5) * 28
    d[i] = Math.min(255, Math.max(0, 68 + noise))
    d[i + 1] = Math.min(255, Math.max(0, 54 + noise * 0.85))
    d[i + 2] = Math.min(255, Math.max(0, 38 + noise * 0.65))
  }
  ctx.putImageData(imgData, 0, 0)

  // Tiny scattered pebbles
  for (let i = 0; i < 300; i++) {
    const px = Math.random() * 512
    const py = Math.random() * 512
    const pr = 1.2 + Math.random() * 2.5
    ctx.fillStyle = Math.random() > 0.5 ? '#6e6255' : '#887d70'
    ctx.beginPath()
    ctx.ellipse(px, py, pr, pr * 0.7, Math.random() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(6, 24)
  return texture
}

/**
 * Realistic Tree Bark Texture (Pine / Cedar with Organic Ridges)
 */
export function createPineBarkTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#302217'
  ctx.fillRect(0, 0, 256, 512)

  // Vertical furrowed ridges
  for (let x = 0; x < 256; x += 6) {
    const furrowW = 3 + Math.random() * 5
    const depth = 20 + Math.random() * 25
    ctx.fillStyle = `rgb(${48 - depth * 0.6}, ${34 - depth * 0.5}, ${23 - depth * 0.4})`
    ctx.fillRect(x, 0, furrowW, 512)

    // Highlight ridge edge
    ctx.fillStyle = `rgb(${75 + Math.random() * 20}, ${55 + Math.random() * 15}, ${38 + Math.random() * 10})`
    ctx.fillRect(x + furrowW - 1.5, 0, 1.5, 512)
  }

  // Cross cracks and bark scales
  for (let i = 0; i < 160; i++) {
    const cx = Math.random() * 256
    const cy = Math.random() * 512
    const clen = 8 + Math.random() * 18
    ctx.strokeStyle = '#1b130c'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + clen, cy + (Math.random() - 0.5) * 6)
    ctx.stroke()
  }

  // Patches of pale lichen
  for (let i = 0; i < 25; i++) {
    const lx = Math.random() * 256
    const ly = Math.random() * 512
    const lr = 4 + Math.random() * 10
    ctx.fillStyle = 'rgba(125, 148, 120, 0.4)'
    ctx.beginPath()
    ctx.arc(lx, ly, lr, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 4)
  return texture
}

/**
 * Natural Birch Bark Texture with Distinctive Dark Horizontal Lenticels
 */
export function createBirchBarkTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Silvery white-buff base
  ctx.fillStyle = '#ddd5c7'
  ctx.fillRect(0, 0, 256, 512)

  // Subtle vertical papery noise
  for (let x = 0; x < 256; x += 2) {
    const shade = (Math.random() - 0.5) * 18
    ctx.fillStyle = `rgba(180, 170, 155, ${0.1 + Math.random() * 0.15})`
    ctx.fillRect(x, 0, 2, 512)
  }

  // Characteristic horizontal dark lenticel dashes
  for (let i = 0; i < 180; i++) {
    const lx = Math.random() * 230
    const ly = Math.random() * 512
    const lw = 6 + Math.random() * 28
    const lh = 1.5 + Math.random() * 2.2
    ctx.fillStyle = '#261e18'
    ctx.fillRect(lx, ly, lw, lh)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1, 4)
  return texture
}

/**
 * Weathered Mountain Granite Rock Texture with Moss Veins
 */
export function createMossyRockTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Base stone grey
  ctx.fillStyle = '#4c4e50'
  ctx.fillRect(0, 0, 512, 512)

  // Granite grain
  const imgData = ctx.getImageData(0, 0, 512, 512)
  const d = imgData.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 45
    d[i] = Math.min(255, Math.max(0, 76 + n))
    d[i + 1] = Math.min(255, Math.max(0, 78 + n))
    d[i + 2] = Math.min(255, Math.max(0, 80 + n))
  }
  ctx.putImageData(imgData, 0, 0)

  // Organic moss growth across top surfaces
  for (let i = 0; i < 40; i++) {
    const rx = Math.random() * 512
    const ry = Math.random() * 512
    const rrad = 12 + Math.random() * 35
    const g = ctx.createRadialGradient(rx, ry, 1, rx, ry, rrad)
    g.addColorStop(0, 'rgba(48, 82, 34, 0.75)')
    g.addColorStop(0.6, 'rgba(32, 56, 22, 0.4)')
    g.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(rx, ry, rrad, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(4, 4)
  return texture
}

/**
 * Weathered Wooden Bridge Planks Texture
 */
export function createBridgeWoodTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#5a4635'
  ctx.fillRect(0, 0, 512, 256)

  // Planks separated by dark seams
  const plankW = 64
  for (let x = 0; x < 512; x += plankW) {
    // Plank wood grain lines
    for (let y = 0; y < 256; y += 3) {
      const gColor = (Math.random() - 0.5) * 25
      ctx.fillStyle = `rgb(${90 + gColor}, ${70 + gColor * 0.8}, ${53 + gColor * 0.6})`
      ctx.fillRect(x + 2, y, plankW - 4, 3)
    }

    // Nail heads at plank ends
    ctx.fillStyle = '#221a14'
    ctx.beginPath()
    ctx.arc(x + 10, 16, 3, 0, Math.PI * 2)
    ctx.arc(x + plankW - 10, 16, 3, 0, Math.PI * 2)
    ctx.arc(x + 10, 240, 3, 0, Math.PI * 2)
    ctx.arc(x + plankW - 10, 240, 3, 0, Math.PI * 2)
    ctx.fill()

    // Plank gap shadow
    ctx.fillStyle = '#1c140e'
    ctx.fillRect(x, 0, 2, 256)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1, 2)
  return texture
}

/**
 * Animated River Surface Normal Map (for directional water ripples)
 */
export function createRiverNormalMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  const imgData = ctx.createImageData(256, 256)
  const d = imgData.data

  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4
      const wave1 = Math.sin(x * 0.15 + y * 0.08)
      const wave2 = Math.cos(x * 0.08 - y * 0.2)
      const wave3 = Math.sin((x + y) * 0.12)
      const sum = (wave1 + wave2 + wave3) / 3

      // Convert height gradient to normal vector (R = Nx, G = Ny, B = Nz)
      d[idx] = Math.floor(128 + sum * 40)      // Normal X
      d[idx + 1] = Math.floor(128 + wave2 * 35) // Normal Y
      d[idx + 2] = 255                         // Normal Z pointing up
      d[idx + 3] = 255
    }
  }
  ctx.putImageData(imgData, 0, 0)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(3, 12)
  return texture
}
