/**
 * companyTheme.ts
 *
 * Extracts up to 3 maximally distinct colors from a company logo,
 * builds light variants of each, and exposes a theme usable across all pages.
 *
 * Usage:
 *   const theme = useCompanyTheme()          // React hook
 *   buildCompanyTheme(logoUrl)               // imperative, returns Promise<CompanyTheme>
 */

// ── Color math ────────────────────────────────────────────────────────────────

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map(v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, '0')).join('')
}

function luminance(r: number, g: number, b: number) {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

function toHue(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  const rN = r / 255, gN = g / 255, bN = b / 255
  const max = Math.max(rN, gN, bN), min = Math.min(rN, gN, bN), d = max - min
  if (d === 0) return 0
  if (max === rN) return (((gN - bN) / d % 6) + 6) % 6 * 60
  if (max === gN) return ((bN - rN) / d + 2) * 60
  return ((rN - gN) / d + 4) * 60
}

function hueDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ThemeColor {
  raw: string        // original extracted color e.g. '#f07830'
  light: string      // very light tint for backgrounds e.g. '#fef4ee'
  medium: string     // medium tint for borders/accents
  dark: string       // dark variant for text
}

export interface CompanyTheme {
  colors: ThemeColor[]   // 1–3 distinct colors from the logo
  primary: ThemeColor    // most dominant color
  // Convenience: CSS vars string to inject into a container
  cssVars: string
}

// ── Build a ThemeColor from a raw hex ─────────────────────────────────────────

function buildThemeColor(hex: string): ThemeColor {
  const { r, g, b } = hexToRgb(hex)
  // light: 5% color + 95% white
  const light = rgbToHex(r * 0.05 + 255 * 0.95, g * 0.05 + 255 * 0.95, b * 0.05 + 255 * 0.95)
  // medium: 40% color + 60% white
  const medium = rgbToHex(r * 0.4 + 255 * 0.6, g * 0.4 + 255 * 0.6, b * 0.4 + 255 * 0.6)
  // dark: 25% of color (near-black with brand tint)
  const dark = rgbToHex(r * 0.25, g * 0.25, b * 0.25)
  return { raw: hex, light, medium, dark }
}

// ── Extract 3 maximally distinct colors from a logo URL ───────────────────────

function extractDistinctColors(src: string): Promise<string[]> {
  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 120; canvas.height = 120
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0, 120, 120)
        const data = ctx.getImageData(0, 0, 120, 120).data

        // Bucket pixels by quantised color
        const buckets: Record<string, number> = {}
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3]
          if (a < 80) continue
          const lum = luminance(r, g, b)
          const sat = Math.max(r, g, b) - Math.min(r, g, b)
          if (lum > 235 || sat < 15) continue   // skip near-white and near-grey
          const key = `${Math.round(r / 16) * 16},${Math.round(g / 16) * 16},${Math.round(b / 16) * 16}`
          buckets[key] = (buckets[key] || 0) + 1
        }

        const sorted = Object.entries(buckets).sort((a, b) => b[1] - a[1])
        if (!sorted.length) { resolve(['#2563eb']); return }

        // Pick up to 3 colors that are each at least 60° apart in hue
        const picked: string[] = []
        for (const [key] of sorted) {
          const [r, g, b] = key.split(',').map(Number)
          const hex = rgbToHex(r, g, b)
          const hue = toHue(hex)
          if (!picked.some(p => hueDiff(toHue(p), hue) < 60)) {
            picked.push(hex)
          }
          if (picked.length >= 3) break
        }

        resolve(picked.length ? picked : ['#2563eb'])
      } catch {
        resolve(['#2563eb'])
      }
    }
    img.onerror = () => resolve(['#2563eb'])
    img.src = src
  })
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function buildCompanyTheme(logoUrl: string | null | undefined): Promise<CompanyTheme> {
  const rawColors = logoUrl
    ? await extractDistinctColors(logoUrl)
    : ['#2563eb']

  const colors = rawColors.map(buildThemeColor)
  const primary = colors[0]

  // Build CSS custom properties for easy use anywhere
  const cssVars = colors.map((c, i) => [
    `--brand-${i + 1}: ${c.raw};`,
    `--brand-${i + 1}-light: ${c.light};`,
    `--brand-${i + 1}-medium: ${c.medium};`,
    `--brand-${i + 1}-dark: ${c.dark};`,
  ].join(' ')).join(' ')

  return { colors, primary, cssVars }
}

// ── React hook ────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react'

export function useCompanyTheme(logoUrl: string | null | undefined): CompanyTheme | null {
  const [theme, setTheme] = useState<CompanyTheme | null>(null)
  useEffect(() => {
    if (!logoUrl) return
    buildCompanyTheme(logoUrl).then(setTheme)
  }, [logoUrl])
  return theme
}
