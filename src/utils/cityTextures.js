/**
 * High-Fidelity Procedural PBR Textures for Chapter 2: Photorealistic City
 * 
 * Generates photorealistic textures via HTML5 Canvas for zero external network dependency,
 * instant asset loading, and crisp browser execution.
 */

import * as THREE from 'three'

const cityTextureCache = new Map()

/**
 * Creates photorealistic wet asphalt road texture with aggregate grain and painted road markings.
 */
export function getWetAsphaltTexture() {
  if (cityTextureCache.has('wet_asphalt')) return cityTextureCache.get('wet_asphalt')

  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')

  // Base wet asphalt dark charcoal
  ctx.fillStyle = '#14171a'
  ctx.fillRect(0, 0, 1024, 1024)

  // Asphalt gravel aggregate noise
  const imgData = ctx.getImageData(0, 0, 1024, 1024)
  const d = imgData.data
  for (let i = 0; i < d.length; i += 4) {
    const grain = (Math.random() - 0.5) * 22
    d[i] = Math.min(255, Math.max(0, d[i] + grain))
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + grain))
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + grain + 2)) // Slightly cooler blue sheen for wet reflection
  }
  ctx.putImageData(imgData, 0, 0)

  // Subtle tar patches and hairline road seams
  ctx.strokeStyle = 'rgba(10, 12, 14, 0.65)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(120, 0)
  ctx.bezierCurveTo(240, 300, 180, 700, 310, 1024)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(780, 0)
  ctx.bezierCurveTo(690, 420, 760, 680, 840, 1024)
  ctx.stroke()

  // Crisp weathered white center dashed road marking
  ctx.fillStyle = 'rgba(235, 238, 240, 0.82)'
  const dashWidth = 24
  const dashHeight = 120
  const dashGap = 100
  const centerX = 512 - dashWidth / 2
  for (let y = 10; y < 1024; y += dashHeight + dashGap) {
    ctx.fillRect(centerX, y, dashWidth, dashHeight)
  }

  // Edge parking demarcation lines
  ctx.fillStyle = 'rgba(240, 240, 240, 0.55)'
  ctx.fillRect(40, 0, 12, 1024)
  ctx.fillRect(1024 - 52, 0, 12, 1024)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  cityTextureCache.set('wet_asphalt', texture)
  return texture
}

/**
 * Creates granite sidewalk pavers with curb borders and stone texture.
 */
export function getSidewalkPaverTexture() {
  if (cityTextureCache.has('sidewalk_paver')) return cityTextureCache.get('sidewalk_paver')

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Base stone tone
  ctx.fillStyle = '#475569'
  ctx.fillRect(0, 0, 512, 512)

  const paverW = 64
  const paverH = 64

  for (let y = 0; y < 512; y += paverH) {
    const rowOffset = (Math.floor(y / paverH) % 2) * (paverW / 2)
    for (let x = -paverW; x < 512 + paverW; x += paverW) {
      const px = x + rowOffset
      const toneVar = Math.sin(x * 15.3 + y * 9.1) * 18
      const r = Math.min(255, Math.max(0, 95 + toneVar))
      const g = Math.min(255, Math.max(0, 105 + toneVar))
      const b = Math.min(255, Math.max(0, 115 + toneVar))

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.fillRect(px + 1, y + 1, paverW - 2, paverH - 2)

      // Stone bevel shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)'
      ctx.fillRect(px, y + paverH - 1.5, paverW, 1.5)
      ctx.fillRect(px + paverW - 1.5, y, 1.5, paverH)

      // Wet highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
      ctx.fillRect(px + 1, y + 1, paverW - 2, 1)
      ctx.fillRect(px + 1, y + 1, 1, paverH - 2)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  cityTextureCache.set('sidewalk_paver', texture)
  return texture
}

/**
 * Creates multi-tone architectural building facade brickwork with limestone trim.
 */
export function getCityBuildingFacadeTexture(style = 'classic_brick') {
  const cacheKey = `facade_${style}`
  if (cityTextureCache.has(cacheKey)) return cityTextureCache.get(cacheKey)

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Base mortar
  ctx.fillStyle = '#1e2024'
  ctx.fillRect(0, 0, 512, 512)

  const brickW = 48
  const brickH = 20

  for (let y = 0; y < 512; y += brickH) {
    const isHeaderRow = (Math.floor(y / brickH) % 6) === 0
    const rowOffset = (Math.floor(y / brickH) % 2) * (brickW / 2)

    for (let x = -brickW; x < 512 + brickW; x += brickW) {
      const px = x + rowOffset
      const noise = Math.sin(x * 37.1 + y * 19.3)

      let r, g, b
      if (style === 'classic_brick') {
        r = Math.floor(135 + noise * 25)
        g = Math.floor(65 + noise * 18)
        b = Math.floor(55 + noise * 12)
      } else if (style === 'limestone') {
        r = Math.floor(180 + noise * 15)
        g = Math.floor(175 + noise * 15)
        b = Math.floor(165 + noise * 15)
      } else {
        // 'slate_modern'
        r = Math.floor(55 + noise * 12)
        g = Math.floor(60 + noise * 12)
        b = Math.floor(70 + noise * 15)
      }

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.fillRect(px + 1, y + 1, brickW - 2, brickH - 2)

      // Fine brick surface speckling
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.fillRect(px + 4, y + 4, brickW - 8, brickH - 8)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  cityTextureCache.set(cacheKey, texture)
  return texture
}

/**
 * Creates warm glowing shop front display window texture (Café, Bakery, Books).
 */
export function getShopDisplayTexture(type = 'cafe') {
  const cacheKey = `shop_${type}`
  if (cityTextureCache.has(cacheKey)) return cityTextureCache.get(cacheKey)

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  // Warm interior amber glow gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 256)
  bgGrad.addColorStop(0, '#1c1308')
  bgGrad.addColorStop(0.5, '#452a10')
  bgGrad.addColorStop(1, '#6b4012')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 512, 256)

  // Wood frame borders
  ctx.strokeStyle = '#2d1808'
  ctx.lineWidth = 14
  ctx.strokeRect(7, 7, 498, 242)

  // Window mullions (panes)
  ctx.fillStyle = '#2d1808'
  ctx.fillRect(250, 0, 12, 256)
  ctx.fillRect(0, 120, 512, 10)

  // Warm glowing interior lamps/chandeliers
  ctx.fillStyle = 'rgba(255, 230, 150, 0.85)'
  ctx.beginPath()
  ctx.arc(125, 60, 22, 0, Math.PI * 2)
  ctx.arc(385, 60, 22, 0, Math.PI * 2)
  ctx.fill()

  // Window Typography / Shop Branding
  ctx.fillStyle = '#fbbf24'
  ctx.font = 'bold 22px Georgia, serif'
  ctx.textAlign = 'center'
  if (type === 'cafe') {
    ctx.fillText("Café de la Nuit", 256, 45)
    ctx.font = 'italic 12px serif'
    ctx.fillStyle = '#fed7aa'
    ctx.fillText("Espresso & Patisserie", 256, 68)
  } else if (type === 'bakery') {
    ctx.fillText("Boulangerie Dorée", 256, 45)
    ctx.font = 'italic 12px serif'
    ctx.fillStyle = '#fed7aa'
    ctx.fillText("Artisan Bakery & Confections", 256, 68)
  } else {
    ctx.fillText("Librairie des Étoiles", 256, 45)
    ctx.font = 'italic 12px serif'
    ctx.fillStyle = '#fed7aa'
    ctx.fillText("Rare Books & Antiques", 256, 68)
  }

  // Display shelf silhouettes
  ctx.fillStyle = 'rgba(15, 8, 4, 0.75)'
  ctx.fillRect(20, 180, 220, 60)
  ctx.fillRect(272, 180, 220, 60)

  const texture = new THREE.CanvasTexture(canvas)
  cityTextureCache.set(cacheKey, texture)
  return texture
}

/**
 * Creates classic Parisian striped awning texture.
 */
export function getStripedAwningTexture(color1 = '#7f1d1d', color2 = '#fef3c7') {
  const cacheKey = `awning_${color1}_${color2}`
  if (cityTextureCache.has(cacheKey)) return cityTextureCache.get(cacheKey)

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  const stripeW = 32
  for (let x = 0; x < 256; x += stripeW * 2) {
    ctx.fillStyle = color1
    ctx.fillRect(x, 0, stripeW, 256)
    ctx.fillStyle = color2
    ctx.fillRect(x + stripeW, 0, stripeW, 256)
  }

  // Fabric weave shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
  for (let y = 0; y < 256; y += 8) {
    ctx.fillRect(0, y, 256, 2)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  cityTextureCache.set(cacheKey, texture)
  return texture
}

/**
 * Creates dynamic glowing neon sign texture.
 */
export function getNeonSignTexture(text = 'JAZZ CLUB', neonColor = '#38bdf8', glowColor = '#0284c7') {
  const cacheKey = `neon_${text}_${neonColor}`
  if (cityTextureCache.has(cacheKey)) return cityTextureCache.get(cacheKey)

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')

  // Transparent / Dark metal backing
  ctx.fillStyle = '#0a0d14'
  ctx.fillRect(0, 0, 512, 128)

  // Border frame
  ctx.strokeStyle = glowColor
  ctx.lineWidth = 4
  ctx.shadowColor = neonColor
  ctx.shadowBlur = 18
  ctx.strokeRect(16, 16, 480, 96)

  // Neon text
  ctx.font = 'bold 36px "Trebuchet MS", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = neonColor
  ctx.shadowBlur = 25
  ctx.fillStyle = '#ffffff'
  ctx.fillText(text, 256, 64)
  ctx.fillStyle = neonColor
  ctx.fillText(text, 256, 64)

  const texture = new THREE.CanvasTexture(canvas)
  cityTextureCache.set(cacheKey, texture)
  return texture
}

/**
 * Generates animated rain puddle ripple texture.
 */
export function getPuddleRippleTexture() {
  if (cityTextureCache.has('puddle_ripple')) return cityTextureCache.get('puddle_ripple')

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  ctx.clearRect(0, 0, 256, 256)

  // Concentric ripple rings
  const centers = [
    { x: 128, y: 128, r: 80 },
    { x: 70, y: 190, r: 45 },
    { x: 195, y: 80, r: 55 }
  ]

  for (const c of centers) {
    for (let r = 10; r < c.r; r += 16) {
      const alpha = Math.max(0, 1 - r / c.r) * 0.35
      ctx.strokeStyle = `rgba(186, 230, 253, ${alpha})`
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  cityTextureCache.set('puddle_ripple', texture)
  return texture
}
