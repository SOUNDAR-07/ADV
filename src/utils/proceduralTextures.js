/**
 * High-Fidelity Procedural PBR Textures for 1920s Art Deco Retro Auditorium
 * Generates rich, authentic textures using HTML5 Canvas for zero-overhead, instant loading.
 */

import * as THREE from 'three'

// Cache generated textures so canvas drawing only runs once
const textureCache = new Map()

/**
 * Creates rich mahogany parquet floor texture with interlocking herringbone/plank pattern.
 */
export function getMahoganyParquetTexture() {
  if (textureCache.has('mahogany_parquet')) return textureCache.get('mahogany_parquet')

  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')

  // Base rich mahogany tone
  ctx.fillStyle = '#3a1708'
  ctx.fillRect(0, 0, 1024, 1024)

  const plankW = 128
  const plankH = 32

  for (let y = 0; y < 1024; y += plankH) {
    const rowOffset = (Math.floor(y / plankH) % 2) * (plankW / 2)
    for (let x = -plankW; x < 1024 + plankW; x += plankW) {
      const px = x + rowOffset
      // Slight tone variations per plank
      const toneVar = Math.sin(x * 12.5 + y * 7.2) * 15
      const r = Math.min(255, Math.max(0, 68 + Math.floor(toneVar * 0.9)))
      const g = Math.min(255, Math.max(0, 26 + Math.floor(toneVar * 0.4)))
      const b = Math.min(255, Math.max(0, 12 + Math.floor(toneVar * 0.2)))

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.fillRect(px + 1, y + 1, plankW - 2, plankH - 2)

      // Wood grain lines
      ctx.fillStyle = 'rgba(20, 5, 2, 0.22)'
      for (let gStep = 0; gStep < 5; gStep++) {
        const gy = y + 4 + gStep * 5 + (Math.sin(px + gStep) * 2)
        ctx.fillRect(px + 2, gy, plankW - 4, 1.2)
      }

      // Plank bevel shadow & highlight
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
      ctx.fillRect(px, y + plankH - 1.5, plankW, 1.5)
      ctx.fillRect(px + plankW - 1.5, y, 1.5, plankH)

      ctx.fillStyle = 'rgba(255, 180, 100, 0.12)'
      ctx.fillRect(px + 1, y + 1, plankW - 2, 1)
      ctx.fillRect(px + 1, y + 1, 1, plankH - 2)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  textureCache.set('mahogany_parquet', texture)
  return texture
}

/**
 * Creates deep crimson velvet texture with soft woven fiber grain and golden shimmer.
 */
export function getVelvetFabricTexture() {
  if (textureCache.has('crimson_velvet')) return textureCache.get('crimson_velvet')

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Deep royal crimson
  ctx.fillStyle = '#6a081a'
  ctx.fillRect(0, 0, 512, 512)

  // Soft fiber pile noise
  const imgData = ctx.getImageData(0, 0, 512, 512)
  const d = imgData.data
  for (let i = 0; i < d.length; i += 4) {
    const noise = (Math.random() - 0.5) * 28
    d[i] = Math.min(255, Math.max(0, d[i] + noise * 1.2))
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + noise * 0.3))
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + noise * 0.4))
  }
  ctx.putImageData(imgData, 0, 0)

  // Gentle vertical fold shadows
  const grad = ctx.createLinearGradient(0, 0, 512, 0)
  grad.addColorStop(0.0, 'rgba(30, 2, 8, 0.45)')
  grad.addColorStop(0.25, 'rgba(180, 20, 50, 0.15)')
  grad.addColorStop(0.5, 'rgba(20, 0, 4, 0.5)')
  grad.addColorStop(0.75, 'rgba(180, 20, 50, 0.15)')
  grad.addColorStop(1.0, 'rgba(30, 2, 8, 0.45)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  textureCache.set('crimson_velvet', texture)
  return texture
}

/**
 * Creates vintage theater aisle carpet with deep maroon center and ornate gold Greek key border.
 */
export function getOrnateCarpetTexture() {
  if (textureCache.has('aisle_carpet')) return textureCache.get('aisle_carpet')

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const ctx = canvas.getContext('2d')

  // Deep burgundy field
  ctx.fillStyle = '#4c0612'
  ctx.fillRect(0, 0, 512, 1024)

  // Outer gold borders
  ctx.fillStyle = '#c59b27'
  ctx.fillRect(16, 0, 8, 1024)
  ctx.fillRect(488, 0, 8, 1024)

  ctx.fillStyle = '#d4af37'
  ctx.fillRect(32, 0, 16, 1024)
  ctx.fillRect(464, 0, 16, 1024)

  // Repeating Art Deco chevron / diamond medallion motif along center
  ctx.strokeStyle = '#e5c158'
  ctx.lineWidth = 3
  for (let y = 32; y < 1024; y += 64) {
    ctx.beginPath()
    ctx.moveTo(256, y - 20)
    ctx.lineTo(290, y)
    ctx.lineTo(256, y + 20)
    ctx.lineTo(222, y)
    ctx.closePath()
    ctx.stroke()

    // Inner small gold diamond
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.arc(256, y, 4, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  textureCache.set('aisle_carpet', texture)
  return texture
}

/**
 * Creates brushed Art Deco gold metallic normal & roughness texture.
 */
export function getArtDecoGoldTexture() {
  if (textureCache.has('art_deco_gold')) return textureCache.get('art_deco_gold')

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#d4af37'
  ctx.fillRect(0, 0, 256, 256)

  // Fine directional brushing
  ctx.strokeStyle = 'rgba(255, 235, 160, 0.25)'
  ctx.lineWidth = 1
  for (let i = 0; i < 60; i++) {
    const y = Math.random() * 256
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(256, y)
    ctx.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  textureCache.set('art_deco_gold', texture)
  return texture
}

/**
 * Creates authentic 1920s vintage theater poster for framed wall artwork.
 */
export function getVintagePosterTexture(title = 'GRAND PREMIERE', year = '1925') {
  const key = `poster_${title}`
  if (textureCache.has(key)) return textureCache.get(key)

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const ctx = canvas.getContext('2d')

  // Aged sepia parchment base
  ctx.fillStyle = '#1e140d'
  ctx.fillRect(0, 0, 512, 768)

  // Ornate gold border frame
  ctx.strokeStyle = '#c59b27'
  ctx.lineWidth = 10
  ctx.strokeRect(20, 20, 472, 728)
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 2
  ctx.strokeRect(32, 32, 448, 704)

  // Art Deco Sunburst graphic
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)'
  ctx.lineWidth = 2
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
    ctx.beginPath()
    ctx.moveTo(256, 320)
    ctx.lineTo(256 + Math.cos(a) * 160, 320 + Math.sin(a) * 160)
    ctx.stroke()
  }

  // Medallion Silhouette
  ctx.fillStyle = '#100a06'
  ctx.beginPath()
  ctx.arc(256, 320, 90, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 4
  ctx.stroke()

  // Typography
  ctx.fillStyle = '#fef3c7'
  ctx.textAlign = 'center'
  ctx.font = 'bold 24px "Cinzel", "Playfair Display", Georgia, serif'
  ctx.fillText('THE ROYAL THEATER', 256, 90)

  ctx.fillStyle = '#d4af37'
  ctx.font = 'italic 16px serif'
  ctx.fillText('PRESENTS A SPECTACULAR JOURNEY', 256, 125)

  ctx.fillStyle = '#f59e0b'
  ctx.font = 'extrabold 36px "Cinzel", "Playfair Display", Georgia, serif'
  ctx.fillText(title, 256, 540)

  ctx.fillStyle = '#fbbf24'
  ctx.font = 'bold 20px monospace'
  ctx.fillText(`ANNO DOMINI ${year}`, 256, 585)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '13px sans-serif'
  ctx.fillText('AN EXCLUSIVE BIRTHDAY ODYSSEY', 256, 640)
  ctx.fillText('STARRING THE CREATOR & COMPANION', 256, 665)

  const texture = new THREE.CanvasTexture(canvas)
  textureCache.set(key, texture)
  return texture
}

/**
 * Creates aged backstage brick texture with mortar lines.
 */
export function getBackstageBrickTexture() {
  if (textureCache.has('backstage_brick')) return textureCache.get('backstage_brick')

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  // Dark mortar base
  ctx.fillStyle = '#181210'
  ctx.fillRect(0, 0, 512, 512)

  const bW = 64
  const bH = 24

  for (let y = 0; y < 512; y += bH) {
    const offset = (Math.floor(y / bH) % 2) * (bW / 2)
    for (let x = -bW; x < 512 + bW; x += bW) {
      const bx = x + offset
      const tone = (Math.sin(x * 7 + y * 13) + 1) * 0.5
      const r = Math.floor(65 + tone * 35)
      const g = Math.floor(30 + tone * 15)
      const b = Math.floor(22 + tone * 10)

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.fillRect(bx + 2, y + 2, bW - 4, bH - 4)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  textureCache.set('backstage_brick', texture)
  return texture
}
