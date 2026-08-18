import { useEffect, useState } from 'react'
import logoG4S from '@/assets/logo-g4s.png'
import logoHDFC from '@/assets/logo-hdfc.png'
import logoAxis from '@/assets/logo-axis.png'
import logoBOB from '@/assets/logo-bob.png'
import logoSBI from '@/assets/logo-sbi.png'
import logoPNB from '@/assets/logo-pnb.png'

export const BU_LOGOS: Record<string, string> = {
  'G4S India': logoG4S,
  'HDFC Bank': logoHDFC,
  'Axis Bank': logoAxis,
  'Bank of Baroda': logoBOB,
  'SBI Bank': logoSBI,
  'Punjab National Bank': logoPNB,
}

export interface BrandPalette {
  bg: string
  text: string
  border: string
  accent: string
  allColors: string[] // all dominant colors extracted from logo
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')
}

function luminance(r: number, g: number, b: number) {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

// Extract top N dominant colors from an image URL, skipping near-white/grey/transparent
function extractColors(src: string, topN = 8): Promise<string[]> {
  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        const size = 120
        canvas.width = size; canvas.height = size
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0, size, size)
        const data = ctx.getImageData(0, 0, size, size).data
        const buckets: Record<string, number> = {}
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3]
          if (a < 80) continue
          const lum = luminance(r, g, b)
          const sat = Math.max(r,g,b) - Math.min(r,g,b)
          // skip near-white and near-grey only — allow dark colors
          if (lum > 235 || sat < 15) continue
          // finer quantisation to preserve more distinct colors
          const qr = Math.round(r / 16) * 16
          const qg = Math.round(g / 16) * 16
          const qb = Math.round(b / 16) * 16
          const key = `${qr},${qg},${qb}`
          buckets[key] = (buckets[key] || 0) + 1
        }
        const sorted = Object.entries(buckets).sort((a, b) => b[1] - a[1])
        if (!sorted.length) { resolve(['#2563eb']); return }

        const toHue = (hex: string) => {
          const { r, g, b } = hexToRgb(hex)
          const rN = r/255, gN = g/255, bN = b/255
          const max = Math.max(rN,gN,bN), min = Math.min(rN,gN,bN), d = max - min
          if (d === 0) return 0
          if (max === rN) return (((gN-bN)/d % 6) + 6) % 6 * 60
          if (max === gN) return ((bN-rN)/d + 2) * 60
          return ((rN-gN)/d + 4) * 60
        }
        const hueDiff = (a: number, b: number) => {
          const d = Math.abs(a - b) % 360
          return d > 180 ? 360 - d : d
        }

        // Keep colors at least 60° apart in hue
        const deduped: string[] = []
        for (const [key] of sorted) {
          const [r, g, b] = key.split(',').map(Number)
          const hex = rgbToHex(r, g, b)
          const hue = toHue(hex)
          const tooClose = deduped.some(existing => hueDiff(toHue(existing), hue) < 60)
          if (!tooClose) deduped.push(hex)
          if (deduped.length >= topN) break
        }
        resolve(deduped.length ? deduped : ['#2563eb'])
      } catch (e) {
        console.error('[CXO] canvas getImageData failed (likely CORS):', e)
        resolve(['#2563eb'])
      }
    }
    img.onerror = () => resolve(['#2563eb'])
    img.src = src
  })
}

// Keep single-color version for backward compat
export function extractDominant(src: string): Promise<string> {
  return extractColors(src, 1).then(c => c[0])
}

// Extract full palette from a logo URL using all its dominant colors
export function extractPaletteFromUrl(src: string): Promise<BrandPalette> {
  return extractColors(src, 5).then(colors => {
    const primary = colors[0]
    const { r: pr, g: pg, b: pb } = hexToRgb(primary)
    const secondary = colors[1] ? hexToRgb(colors[1]) : { r: pr, g: pg, b: pb }
    const bgR = Math.round(pr * 0.06 + 255 * 0.94)
    const bgG = Math.round(pg * 0.06 + 255 * 0.94)
    const bgB = Math.round(pb * 0.06 + 255 * 0.94)
    const boR = Math.round((pr * 0.5 + secondary.r * 0.5) * 0.45 + 255 * 0.55)
    const boG = Math.round((pg * 0.5 + secondary.g * 0.5) * 0.45 + 255 * 0.55)
    const boB = Math.round((pb * 0.5 + secondary.b * 0.5) * 0.45 + 255 * 0.55)
    const tR = Math.round(pr * 0.25)
    const tG = Math.round(pg * 0.25)
    const tB = Math.round(pb * 0.25)
    return {
      accent: primary,
      bg: rgbToHex(bgR, bgG, bgB),
      border: rgbToHex(boR, boG, boB),
      text: rgbToHex(tR, tG, tB),
      allColors: colors,
    }
  })
}

export function derivePalette(hex: string): BrandPalette {
  const { r, g, b } = hexToRgb(hex)
  const bgR = Math.round(r * 0.04 + 255 * 0.96)
  const bgG = Math.round(g * 0.04 + 255 * 0.96)
  const bgB = Math.round(b * 0.04 + 255 * 0.96)
  const boR = Math.round(r * 0.35 + 255 * 0.65)
  const boG = Math.round(g * 0.35 + 255 * 0.65)
  const boB = Math.round(b * 0.35 + 255 * 0.65)
  const tR = Math.round(r * 0.2)
  const tG = Math.round(g * 0.2)
  const tB = Math.round(b * 0.2)
  return {
    accent: hex,
    bg: rgbToHex(bgR, bgG, bgB),
    border: rgbToHex(boR, boG, boB),
    text: rgbToHex(tR, tG, tB),
    allColors: [hex],
  }
}

const paletteCache: Record<string, BrandPalette> = {
  'HDFC Bank': { ...derivePalette('#004C8F'), allColors: ['#004C8F', '#E31837'] },
  'Punjab National Bank': { ...derivePalette('#E8A000'), allColors: ['#E8A000', '#003087'] },
  'SBI Bank': { ...derivePalette('#003087'), allColors: ['#003087', '#00A651'] },
  'G4S India': { ...derivePalette('#cc0000'), allColors: ['#cc0000', '#1a1a1a'] },
}

export function useBrandPalette(name: string): BrandPalette | null {
  const [palette, setPalette] = useState<BrandPalette | null>(paletteCache[name] ?? null)
  useEffect(() => {
    if (paletteCache[name]) { setPalette(paletteCache[name]); return }
    const src = BU_LOGOS[name]
    if (!src) return
    extractDominant(src).then(hex => {
      const p = derivePalette(hex)
      paletteCache[name] = p
      setPalette(p)
    })
  }, [name])
  return palette
}

// Derive a branch-specific palette as a shade of a given color
// Rotate hue of a hex color by degrees
export function rotateHue(hex: string, degrees: number): string {
  const { r, g, b } = hexToRgb(hex)
  const rN = r / 255, gN = g / 255, bN = b / 255
  const max = Math.max(rN, gN, bN), min = Math.min(rN, gN, bN)
  const d = max - min
  let h = 0, s = 0
  const l = (max + min) / 2
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === rN) h = ((gN - bN) / d + 6) % 6
    else if (max === gN) h = (bN - rN) / d + 2
    else h = (rN - gN) / d + 4
    h = h * 60
  }
  h = (h + degrees + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs((h / 60) % 2 - 1))
  const m = l - c / 2
  let r1 = 0, g1 = 0, b1 = 0
  if (h < 60)       { r1 = c; g1 = x; b1 = 0 }
  else if (h < 120) { r1 = x; g1 = c; b1 = 0 }
  else if (h < 180) { r1 = 0; g1 = c; b1 = x }
  else if (h < 240) { r1 = 0; g1 = x; b1 = c }
  else if (h < 300) { r1 = x; g1 = 0; b1 = c }
  else              { r1 = c; g1 = 0; b1 = x }
  return rgbToHex(
    Math.min(255, Math.round((r1 + m) * 255)),
    Math.min(255, Math.round((g1 + m) * 255)),
    Math.min(255, Math.round((b1 + m) * 255))
  )
}

export function deriveBranchPalette(hex: string, shade: number = 1): BrandPalette {
  const { r, g, b } = hexToRgb(hex)
  // shade 0 = lightest (60%), 1 = base (100%), 2 = darker (130%), 3 = darkest (160%), 4 = desaturated light
  const factors = [0.55, 1.0, 1.35, 1.65, 0.75]
  const f = factors[shade % factors.length]
  const sr = Math.min(255, Math.round(r * f))
  const sg = Math.min(255, Math.round(g * f))
  const sb = Math.min(255, Math.round(b * f))
  const shaded = rgbToHex(sr, sg, sb)
  const bgR = Math.round(sr * 0.06 + 255 * 0.94)
  const bgG = Math.round(sg * 0.06 + 255 * 0.94)
  const bgB = Math.round(sb * 0.06 + 255 * 0.94)
  const boR = Math.round(sr * 0.4 + 255 * 0.6)
  const boG = Math.round(sg * 0.4 + 255 * 0.6)
  const boB = Math.round(sb * 0.4 + 255 * 0.6)
  const tR = Math.round(sr * 0.25)
  const tG = Math.round(sg * 0.25)
  const tB = Math.round(sb * 0.25)
  return {
    accent: shaded,
    bg: rgbToHex(bgR, bgG, bgB),
    border: rgbToHex(boR, boG, boB),
    text: rgbToHex(tR, tG, tB),
    allColors: [shaded],
  }
}

export function getFallbackPalette(name: string): BrandPalette {
  return paletteCache[name] ?? { ...derivePalette('#888888'), allColors: ['#888888'] }
}

export function BUAvatar({ name, size = 20 }: { name: string; bgColor?: string; size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
      <img src={BU_LOGOS[name]} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  )
}

export function CompanyLogo({ size = 36 }: { name?: string; size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
      <img src={logoG4S} alt="G4S" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  )
}
