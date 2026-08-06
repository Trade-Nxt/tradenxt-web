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

function extractDominant(src: string): Promise<string> {
  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const size = 40
      canvas.width = size; canvas.height = size
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, size, size)
      const data = ctx.getImageData(0, 0, size, size).data
      const buckets: Record<string, number> = {}
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3]
        if (a < 128) continue
        const lum = luminance(r, g, b)
        const sat = Math.max(r,g,b) - Math.min(r,g,b)
        if (lum > 220 || sat < 30) continue
        const qr = Math.round(r / 32) * 32
        const qg = Math.round(g / 32) * 32
        const qb = Math.round(b / 32) * 32
        const key = `${qr},${qg},${qb}`
        buckets[key] = (buckets[key] || 0) + 1
      }
      const top = Object.entries(buckets).sort((a, b) => b[1] - a[1])[0]
      if (!top) { resolve('#2563eb'); return }
      const [r, g, b] = top[0].split(',').map(Number)
      resolve(rgbToHex(r, g, b))
    }
    img.onerror = () => resolve('#2563eb')
    img.src = src
  })
}

function derivePalette(hex: string): BrandPalette {
  const { r, g, b } = hexToRgb(hex)
  // Near-white bg — just a whisper of brand color
  const bgR = Math.round(r * 0.04 + 255 * 0.96)
  const bgG = Math.round(g * 0.04 + 255 * 0.96)
  const bgB = Math.round(b * 0.04 + 255 * 0.96)
  // Subtle border
  const boR = Math.round(r * 0.35 + 255 * 0.65)
  const boG = Math.round(g * 0.35 + 255 * 0.65)
  const boB = Math.round(b * 0.35 + 255 * 0.65)
  // Near-black text with brand tint
  const tR = Math.round(r * 0.2)
  const tG = Math.round(g * 0.2)
  const tB = Math.round(b * 0.2)
  return {
    accent: hex,
    bg: rgbToHex(bgR, bgG, bgB),
    border: rgbToHex(boR, boG, boB),
    text: rgbToHex(tR, tG, tB),
  }
}

const paletteCache: Record<string, BrandPalette> = {
  'HDFC Bank': derivePalette('#004C8F'),
  'Punjab National Bank': derivePalette('#E8A000'),
  'SBI Bank': derivePalette('#003087'),
  'G4S India': derivePalette('#cc0000'),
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

export function getFallbackPalette(name: string): BrandPalette {
  return paletteCache[name] ?? derivePalette('#888888')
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
