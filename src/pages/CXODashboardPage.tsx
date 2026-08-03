import { useState, useEffect, useRef } from 'react'
import tradenxtLogoDark from '@/assets/tradenxt-logo-dark.svg'
import awsLogo from '@/assets/aws-logo.webp'

// ── Config from URL ──────────────────────────────────────────────────────────
function readConfig(): { companyName: string; businessUnits: string[] } {
  try {
    const raw = new URLSearchParams(window.location.search).get('config')
    if (raw) {
      const parsed = JSON.parse(atob(raw))
      if (parsed.companyName && Array.isArray(parsed.businessUnits) && parsed.businessUnits.length >= 2) {
        return parsed
      }
    }
  } catch {}
  return { companyName: 'Acme Corporation', businessUnits: ['North Division', 'South Division'] }
}

const CONFIG = readConfig()
const BU_KEYS = ['all', ...CONFIG.businessUnits.map((_, i) => `bu_${i}`)] as const

interface BUData {
  label: string; accent: string; accentLight: string;
  budget: number; spend: number; committed: number; cycleDays: number;
  categories: { name: string; pct: number }[];
  locations: { name: string; type: string; budget: number; spend: number; po: number; aging: boolean }[];
  lifecycle: { stage: string; count: number; days: number }[];
  alerts: { sev: string; text: string }[];
}

// ── Seeded random (stable per BU name) ─────────────────────────────────────────────
function seededRand(seed: string) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0
  return () => { h = (Math.imul(1664525, h) + 1013904223) | 0; return (h >>> 0) / 0xffffffff }
}

const ACCENT_PALETTE = [
  '#2563eb', '#7c3aed', '#db2777', '#059669', '#d97706',
  '#0891b2', '#dc2626', '#65a30d', '#9333ea', '#0284c7',
]

const GENERIC_CATEGORIES = [
  'Raw Materials', 'Office Supplies', 'IT & Software', 'Facility Management',
  'Logistics & Freight', 'Marketing & Events', 'PPE & Safety', 'Utilities',
  'Professional Services', 'Maintenance & Repair',
]

const LOCATION_NAMES = [
  'Head Office', 'North Hub', 'South Hub', 'East Branch', 'West Branch',
  'Central Office', 'Regional Centre', 'Operations Base', 'Field Office', 'Satellite Unit',
]

const LOCATION_TYPES = ['Operations', 'Sales', 'Support', 'Distribution', 'Admin']

function generateBUData(label: string, accentIdx: number): BUData {
  const rnd = seededRand(label)
  const accent = ACCENT_PALETTE[accentIdx % ACCENT_PALETTE.length]
  const budget = Math.round((rnd() * 300 + 80) * 10) / 10
  const spendRatio = 0.82 + rnd() * 0.28
  const spend = Math.round(budget * spendRatio * 10) / 10
  const committed = Math.round(budget * (0.03 + rnd() * 0.07) * 10) / 10
  const cycleDays = Math.round((4 + rnd() * 7) * 10) / 10

  // categories — random weights normalised to 100
  const rawPcts = GENERIC_CATEGORIES.map(() => Math.round(rnd() * 20 + 3))
  const total = rawPcts.reduce((a, b) => a + b, 0)
  const categories = GENERIC_CATEGORIES.map((name, i) => ({ name, pct: Math.round(rawPcts[i] / total * 100) }))

  // locations — 2 to 4
  const locCount = 2 + Math.floor(rnd() * 3)
  const usedNames = new Set<string>()
  const locations = Array.from({ length: locCount }, (_, i) => {
    let name = LOCATION_NAMES[Math.floor(rnd() * LOCATION_NAMES.length)]
    while (usedNames.has(name)) name = LOCATION_NAMES[Math.floor(rnd() * LOCATION_NAMES.length)]
    usedNames.add(name)
    const type = LOCATION_TYPES[Math.floor(rnd() * LOCATION_TYPES.length)]
    const locBudget = Math.round(budget / locCount * (0.7 + rnd() * 0.6) * 10) / 10
    const locSpend = Math.round(locBudget * (0.8 + rnd() * 0.35) * 10) / 10
    return { name, type, budget: locBudget, spend: locSpend, po: 1 + Math.floor(rnd() * 6), aging: rnd() > 0.55 }
  })

  // lifecycle
  const baseCount = Math.round(30 + rnd() * 200)
  const lifecycle = [
    { stage: 'PR Raised',         count: baseCount,                        days: Math.round((0.3 + rnd() * 0.8) * 10) / 10 },
    { stage: 'Approved',          count: Math.round(baseCount * 0.95),     days: Math.round((0.8 + rnd() * 1.5) * 10) / 10 },
    { stage: 'PO Issued',         count: Math.round(baseCount * 0.90),     days: Math.round((0.4 + rnd() * 0.9) * 10) / 10 },
    { stage: 'GRN Received',      count: Math.round(baseCount * 0.83),     days: Math.round((1.5 + rnd() * 3.5) * 10) / 10 },
    { stage: 'Invoice Processed', count: Math.round(baseCount * 0.78),     days: Math.round((0.6 + rnd() * 1.2) * 10) / 10 },
    { stage: 'Payment Released',  count: Math.round(baseCount * 0.72),     days: Math.round((0.3 + rnd() * 0.8) * 10) / 10 },
  ]

  // alerts
  const alertTemplates = [
    { sev: 'high',   text: `${label}: spend is ${(Math.round(rnd() * 80 + 20) / 10).toFixed(1)}% over budget this quarter` },
    { sev: 'high',   text: `${label}: ${1 + Math.floor(rnd() * 4)} purchase orders pending approval beyond SLA` },
    { sev: 'medium', text: `${label}: GRN pending on ${1 + Math.floor(rnd() * 3)} high-value orders beyond agreed timeline` },
    { sev: 'medium', text: `${label}: invoice processing backlog — ${2 + Math.floor(rnd() * 5)} invoices awaiting review` },
    { sev: 'low',    text: `${label}: tracking ${(Math.round(rnd() * 80 + 10) / 10).toFixed(1)}% under budget — healthy cadence` },
  ]
  const alertCount = 1 + Math.floor(rnd() * 3)
  const alerts = alertTemplates.slice(0, alertCount)

  return { label, accent, accentLight: `${accent}18`, budget, spend, committed, cycleDays, categories, locations, lifecycle, alerts }
}

// Build BU_DATA dynamically from config
const BU_DATA: Record<string, BUData> = {
  all: {
    label: CONFIG.companyName,
    accent: '#1e40af',
    accentLight: 'rgba(30,64,175,0.08)',
    budget: 0, spend: 0, committed: 0, cycleDays: 0,
    categories: [], locations: [], lifecycle: [], alerts: [],
  },
  ...Object.fromEntries(
    CONFIG.businessUnits.map((name, i) => [`bu_${i}`, generateBUData(name, i)])
  ),
}

// Aggregate 'all' from individual BUs
const buEntries = CONFIG.businessUnits.map((_, i) => BU_DATA[`bu_${i}`])
BU_DATA.all.budget    = Math.round(buEntries.reduce((s, b) => s + b.budget, 0) * 10) / 10
BU_DATA.all.spend     = Math.round(buEntries.reduce((s, b) => s + b.spend, 0) * 10) / 10
BU_DATA.all.committed = Math.round(buEntries.reduce((s, b) => s + b.committed, 0) * 10) / 10
BU_DATA.all.cycleDays = Math.round(buEntries.reduce((s, b) => s + b.cycleDays, 0) / buEntries.length * 10) / 10
BU_DATA.all.locations = buEntries.flatMap((b, i) =>
  b.locations.map(l => ({ ...l, type: `${l.type} · ${CONFIG.businessUnits[i]}` }))
)
BU_DATA.all.categories = GENERIC_CATEGORIES.map((name, ci) => ({
  name,
  pct: Math.round(buEntries.reduce((s, b) => s + (b.categories[ci]?.pct || 0), 0) / buEntries.length)
}))
BU_DATA.all.lifecycle = BU_DATA[`bu_0`].lifecycle.map((stage, si) => ({
  ...stage,
  count: buEntries.reduce((s, b) => s + b.lifecycle[si].count, 0),
  days: Math.round(buEntries.reduce((s, b) => s + b.lifecycle[si].days, 0) / buEntries.length * 10) / 10,
}))
BU_DATA.all.alerts = buEntries.flatMap(b => b.alerts).slice(0, 5)

function fmtCur(l: number) {
  if (Math.abs(l) >= 100) return '\u20b9' + (l / 100).toFixed(2) + ' Cr'
  return '\u20b9' + l.toFixed(1) + ' L'
}
function fmtPct(p: number) { return (p > 0 ? '+' : '') + p.toFixed(1) + '%' }

function makeGeoSVG(seed: string, bgFill: string, rounded: string) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0
  const rng = () => { h = (Math.imul(1664525, h) + 1013904223) | 0; return (h >>> 0) / 0xffffffff }
  const C = ['#dc2626','#2563eb','#16a34a','#9333ea','#ea580c','#0891b2','#be185d','#ca8a04','#0f766e','#7c3aed','#b45309','#0369a1','#15803d','#c026d3','#b91c1c','#1d4ed8']
  const pc = () => C[Math.floor(rng() * C.length)]
  const n = (min: number, max: number) => min + rng() * (max - min)

  // Pick a shape personality from the seed
  const personality = Math.floor(rng() * 6)

  const shapes: React.ReactNode[] = []

  if (personality === 0) {
    // All circles — varying sizes
    for (let i = 0; i < 6; i++)
      shapes.push(<circle key={i} cx={n(8,32)} cy={n(8,32)} r={n(3,9)} fill={pc()} stroke="#000" strokeWidth="0.8" />)

  } else if (personality === 1) {
    // All triangles
    for (let i = 0; i < 5; i++) {
      const cx = n(10,30), cy = n(10,30), s = n(5,10)
      shapes.push(<polygon key={i} points={`${cx},${cy-s} ${cx-s*0.87},${cy+s*0.5} ${cx+s*0.87},${cy+s*0.5}`} fill={pc()} stroke="#000" strokeWidth="0.8" />)
    }

  } else if (personality === 2) {
    // All rectangles / squares — some rotated
    for (let i = 0; i < 5; i++) {
      const x = n(6,24), y = n(6,24), w = n(6,14), ht = n(6,14), rot = n(-45,45)
      shapes.push(<rect key={i} x={x} y={y} width={w} height={ht} fill={pc()} stroke="#000" strokeWidth="0.8" rx="1" transform={`rotate(${rot} 20 20)`} />)
    }

  } else if (personality === 3) {
    // Diamonds / rhombuses
    for (let i = 0; i < 5; i++) {
      const cx = n(10,30), cy = n(10,30), w = n(4,9), ht = n(4,9)
      shapes.push(<polygon key={i} points={`${cx},${cy-ht} ${cx+w},${cy} ${cx},${cy+ht} ${cx-w},${cy}`} fill={pc()} stroke="#000" strokeWidth="0.8" />)
    }

  } else if (personality === 4) {
    // Stars / pentagons
    for (let i = 0; i < 4; i++) {
      const cx = n(10,30), cy = n(10,30), r1 = n(4,8), r2 = r1 * 0.45
      const pts = Array.from({length:10}, (_,j) => {
        const a = (j * Math.PI / 5) - Math.PI/2
        const r = j % 2 === 0 ? r1 : r2
        return `${cx + r*Math.cos(a)},${cy + r*Math.sin(a)}`
      }).join(' ')
      shapes.push(<polygon key={i} points={pts} fill={pc()} stroke="#000" strokeWidth="0.8" />)
    }

  } else {
    // Mixed — one of each
    const cx1 = n(10,25), cy1 = n(10,25)
    shapes.push(<circle key={0} cx={cx1} cy={cy1} r={n(4,8)} fill={pc()} stroke="#000" strokeWidth="0.8" />)
    const x2 = n(8,22), y2 = n(8,22)
    shapes.push(<rect key={1} x={x2} y={y2} width={n(7,13)} height={n(7,13)} fill={pc()} stroke="#000" strokeWidth="0.8" rx="1" transform={`rotate(${n(-30,30)} 20 20)`} />)
    const cx3 = n(12,28), cy3 = n(12,28), s3 = n(5,9)
    shapes.push(<polygon key={2} points={`${cx3},${cy3-s3} ${cx3-s3*0.87},${cy3+s3*0.5} ${cx3+s3*0.87},${cy3+s3*0.5}`} fill={pc()} stroke="#000" strokeWidth="0.8" />)
    const cx4 = n(10,30), cy4 = n(10,30), w4 = n(4,7)
    shapes.push(<polygon key={3} points={`${cx4},${cy4-w4} ${cx4+w4},${cy4} ${cx4},${cy4+w4} ${cx4-w4},${cy4}`} fill={pc()} stroke="#000" strokeWidth="0.8" />)
    shapes.push(<circle key={4} cx={n(10,30)} cy={n(10,30)} r={n(2,5)} fill={pc()} stroke="#000" strokeWidth="0.8" />)
  }

  return (
    <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', height: '100%', borderRadius: rounded, display: 'block' }}>
      <rect width="40" height="40" fill={bgFill} />
      {shapes}
    </svg>
  )
}

function BUAvatar({ name, bgColor, size = 20 }: { name: string; bgColor: string; size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
      {makeGeoSVG(name, bgColor, '50%')}
    </div>
  )
}

function CompanyLogo({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
      {makeGeoSVG(name, '#000000', '6px')}
    </div>
  )
}

// ── Strongly differentiated light palette — one distinct hue per BU ────────
const PALETTE = [
  { bg: '#DBEAFE', text: '#1E3A8A', border: '#93C5FD', name: 'blue' },       // 0 — Sky Blue
  { bg: '#DCFCE7', text: '#14532D', border: '#86EFAC', name: 'green' },      // 1 — Mint Green
  { bg: '#FEF9C3', text: '#713F12', border: '#FDE047', name: 'yellow' },     // 2 — Sunflower Yellow
  { bg: '#FFE4E6', text: '#881337', border: '#FDA4AF', name: 'rose' },       // 3 — Rose Red
  { bg: '#EDE9FE', text: '#3B0764', border: '#C4B5FD', name: 'violet' },     // 4 — Deep Violet
  { bg: '#D1FAE5', text: '#064E3B', border: '#6EE7B7', name: 'emerald' },    // 5 — Emerald
  { bg: '#FEE2E2', text: '#7F1D1D', border: '#FCA5A5', name: 'red' },        // 6 — Coral Red
  { bg: '#FDF4FF', text: '#581C87', border: '#E879F9', name: 'fuchsia' },    // 7 — Fuchsia
  { bg: '#FFF7ED', text: '#7C2D12', border: '#FDBA74', name: 'orange' },     // 8 — Burnt Orange
  { bg: '#F0FDF4', text: '#052E16', border: '#4ADE80', name: 'lime' },       // 9 — Lime
  { bg: '#EFF6FF', text: '#1E3A8A', border: '#60A5FA', name: 'indigo' },     // 10 — Indigo
  { bg: '#FDF2F8', text: '#831843', border: '#F9A8D4', name: 'pink' },       // 11 — Pink
  { bg: '#ECFDF5', text: '#022C22', border: '#34D399', name: 'teal' },       // 12 — Teal
  { bg: '#FFFBEB', text: '#451A03', border: '#F59E0B', name: 'gold' },       // 13 — Gold
  { bg: '#F5F3FF', text: '#2E1065', border: '#A78BFA', name: 'purple' },     // 14 — Purple
  { bg: '#FFF1F2', text: '#4C0519', border: '#FB7185', name: 'crimson' },    // 15 — Crimson
  { bg: '#F0F9FF', text: '#0C4A6E', border: '#38BDF8', name: 'sky' },        // 16 — Sky
  { bg: '#FEFCE8', text: '#365314', border: '#A3E635', name: 'chartreuse' }, // 17 — Chartreuse
  { bg: '#FFF5F5', text: '#7B341E', border: '#FC8181', name: 'salmon' },     // 18 — Salmon
  { bg: '#E0F2FE', text: '#0C4A6E', border: '#7DD3FC', name: 'lightblue' },  // 19 — Light Blue
  { bg: '#F7FEE7', text: '#1A2E05', border: '#BEF264', name: 'yellowgreen' },// 20 — Yellow Green
  { bg: '#FDF8F0', text: '#5C3317', border: '#D4A574', name: 'brown' },      // 21 — Warm Brown
  { bg: '#F0FFF4', text: '#1A4731', border: '#68D391', name: 'sage' },       // 22 — Sage
  { bg: '#FEF3C7', text: '#78350F', border: '#FCD34D', name: 'amber' },      // 23 — Warm Amber
  { bg: '#CFFAFE', text: '#164E63', border: '#67E8F9', name: 'cyan' },       // 24 — Cyan Teal
]

function getBUPaletteColor(idx: number) {
  return PALETTE[idx % PALETTE.length]
}
// Dynamic theme helpers — all keyed by BU key string
function getAccent(key: string): string {
  if (key === 'all') return '#1e40af'
  const idx = parseInt(key.replace('bu_', '')) || 0
  return getBUPaletteColor(idx).border
}

function isAllView(key: string) { return key === 'all' }

function getSidebarBg(key: string): string {
  if (key === 'all') return 'linear-gradient(180deg, #e0e7ff 0%, #ffffff 50%, #e0e7ff 100%)'
  const idx = parseInt(key.replace('bu_', '')) || 0
  const col = getBUPaletteColor(idx)
  return `linear-gradient(180deg, ${col.bg} 0%, #ffffff 60%, ${col.bg} 100%)`
}

function getPageBg(key: string): string {
  if (key === 'all') return 'radial-gradient(ellipse at 80% 0%, rgba(30,64,175,0.06), transparent 40%), #ffffff'
  const idx = parseInt(key.replace('bu_', '')) || 0
  const col = getBUPaletteColor(idx)
  return `radial-gradient(ellipse at 80% 0%, ${col.bg}, transparent 50%), radial-gradient(ellipse at 10% 100%, ${col.bg}88, transparent 50%), #f8fafc`
}

function getChartColors(key: string): string[] {
  const accent = getAccent(key)
  return [
    accent, '#f59e0b', '#10b981', '#8b5cf6', '#ef4444',
    '#06b6d4', '#f97316', '#84cc16', '#ec4899', '#6366f1', '#14b8a6',
  ]
}

export default function CXODashboardPage() {
  const [current, setCurrent] = useState<string>('all')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [periodOpen, setPeriodOpen] = useState(false)
  const [locationOpen, setLocationOpen] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState('FY 2025-26 · Q2')
  const [selectedLocation, setSelectedLocation] = useState('All Locations')
  const [animating, setAnimating] = useState(true)
  const [visibleSections, setVisibleSections] = useState<number[]>([])
  const [showLoader, setShowLoader] = useState(false)
  const entranceTimers = useRef<number[]>([])

  const startEntrance = (withLoader = false) => {
    entranceTimers.current.forEach(clearTimeout)
    entranceTimers.current = []
    setAnimating(true)
    setVisibleSections([])
    if (withLoader) setShowLoader(true)
    const loaderDuration = withLoader ? 600 : 80
    const start = window.setTimeout(() => {
      setShowLoader(false)
      const timers = [0, 1, 2, 3, 4, 5].map((i) =>
        window.setTimeout(() => setVisibleSections(prev => [...prev, i]), i * 150)
      )
      const done = window.setTimeout(() => setAnimating(false), 1200)
      entranceTimers.current.push(...timers, done)
    }, loaderDuration)
    entranceTimers.current.push(start)
  }

  useEffect(() => { startEntrance() }, [])

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = () => { setPeriodOpen(false); setLocationOpen(false) }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [])

  const sectionStyle = (idx: number): React.CSSProperties => {
    if (!animating) return {}
    const visible = visibleSections.includes(idx)
    return visible
      ? { opacity: 1, transform: 'translateY(0)', transition: 'opacity 500ms ease, transform 500ms ease' }
      : { opacity: 0, transform: 'translateY(30px)' }
  }

  const periods = ['FY 2025-26 · Q1', 'FY 2025-26 · Q2', 'FY 2025-26 · Q3', 'FY 2025-26 · Q4', 'FY 2024-25 · Full Year']

  // Multipliers to simulate different period data
  const periodMultiplier: Record<string, number> = {
    'FY 2025-26 · Q1': 0.62,
    'FY 2025-26 · Q2': 1.0,
    'FY 2025-26 · Q3': 1.35,
    'FY 2025-26 · Q4': 1.58,
    'FY 2024-25 · Full Year': 4.2,
  }

  // Dynamic per-current values
  const accent = getAccent(current)
  const isAll = isAllView(current)
  const chartColors = getChartColors(current)
  const buPalette = isAll ? null : getBUPaletteColor(parseInt(current.replace('bu_', '')) || 0)
  // For BU view: use palette bg/text/border instead of dark theme
  const buBg = buPalette?.bg || '#ffffff'
  const buText = buPalette?.text || '#1a1a1a'
  const buBorder = buPalette?.border || '#e5e7eb'

  // Hide location filter on 'all' view — locations are cross-BU aggregates
  const availableLocations = isAll
    ? ['All Locations']
    : ['All Locations', ...Array.from(new Set(BU_DATA[current]?.locations.map(l => l.name) || []))]

  // Per-period spend variance factor (simulates seasonal differences)
  const periodSpendVariance: Record<string, number> = {
    'FY 2025-26 · Q1': 0.88,
    'FY 2025-26 · Q2': 1.0,
    'FY 2025-26 · Q3': 1.18,
    'FY 2025-26 · Q4': 0.92,
    'FY 2024-25 · Full Year': 1.05,
  }
  const spendVar = periodSpendVariance[selectedPeriod] || 1.0

  const mult = periodMultiplier[selectedPeriod] || 1.0

  return (
    <div className="min-h-screen flex transition-all duration-700 ease-in-out" style={{ background: getPageBg(current), fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[250px] flex flex-col transform transition-all duration-500 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: getSidebarBg(current) }}
      >
        {/* Logo */}
        <div className="flex items-center justify-center px-5 py-4 border-b relative" style={{ borderColor: isAll ? 'rgba(0,0,0,0.1)' : buBorder }}>
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute left-4 p-1 rounded-lg transition-colors"
            style={{ color: isAll ? '#000000' : buText }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="11 17 6 12 11 7" /><polyline points="18 17 13 12 18 7" />
            </svg>
          </button>
          <div className="flex flex-col items-center gap-1">
            <img src={tradenxtLogoDark} alt="TradeNXT™" className="h-9 w-auto object-contain" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: isAll ? '#000000' : buText }}>
              CXO Cockpit
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-hide">
          <div className="pb-2 px-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em]" style={{ color: isAll ? '#000000' : buText }}>Management</p>
          </div>
          <button
            key="all"
            onClick={() => { if ('all' === current) return; setCurrent('all'); setSelectedLocation('All Locations'); startEntrance(true) }}
            className={`group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[12px] font-medium transition-all duration-200 ${
              current === 'all'
                ? 'bg-black/8 text-black border border-black/10'
                : 'text-black hover:bg-black/5'
            }`}
          >
            <span className="w-5 h-5 rounded-full flex-shrink-0 overflow-hidden border border-black/10">
              <CompanyLogo name={CONFIG.companyName} size={20} />
            </span>
            <span>{CONFIG.companyName}</span>
            {current === 'all' && <div className="ml-auto w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#1e40af' }} />}
          </button>

          <div className="pb-2 pt-4 px-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em]" style={{ color: isAll ? '#000000' : buText }}>Business Units</p>
          </div>
          {BU_KEYS.filter(k => k !== 'all').map(k => {
            const kIdx = parseInt(k.replace('bu_', '')) || 0
            const kPal = getBUPaletteColor(kIdx)
            const isActive = current === k
            const activeInlineStyle = isAll
              ? {}
              : isActive
              ? { background: kPal.bg, borderColor: kPal.border, color: kPal.text, border: `1px solid ${kPal.border}` }
              : { color: kPal.text }
            return (
              <button
                key={k}
                onClick={() => { if (k === current) return; setCurrent(k); setSelectedLocation('All Locations'); startEntrance(true) }}
                className={`group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[12px] font-medium transition-all duration-200 ${
                  isAll ? (isActive ? 'bg-black/8 text-black border border-black/10' : 'text-black hover:bg-black/5') : ''
                }`}
                style={activeInlineStyle}
              >
                <span className="w-5 h-5 rounded-full flex-shrink-0 overflow-hidden border border-white/10">
                  <BUAvatar name={BU_DATA[k].label} bgColor={kPal.bg} size={20} />
                </span>
                <span className="truncate">{BU_DATA[k].label}</span>
                <div className="ml-auto flex items-center gap-1.5 flex-shrink-0">
                  {(() => {
                    const bu = BU_DATA[k]
                    const over = bu.spend > bu.budget
                    const pct = bu.budget > 0 ? Math.round(bu.spend / bu.budget * 100) : 0
                    return (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                        style={over
                          ? { background: 'rgba(220,38,38,0.12)', color: '#dc2626' }
                          : { background: 'rgba(5,150,105,0.12)', color: '#059669' }
                        }>{pct}%</span>
                    )
                  })()}
                  {current === k && <div className="w-1.5 h-1.5 rounded-full animate-pulse flex-shrink-0" style={{ background: kPal.border }} />}
                </div>
              </button>
            )
          })}
        </nav>

        {/* User Info */}
        <div className="px-4 py-4 border-t" style={{ borderColor: isAll ? 'rgba(0,0,0,0.1)' : buBorder }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0" style={{ border: `1px solid ${isAll ? 'rgba(0,0,0,0.1)' : buBorder}` }}>
              <CompanyLogo name={CONFIG.companyName} size={36} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs truncate" style={{ color: isAll ? '#000000' : buText }}>CXO</p>
              <p className="text-[11px] truncate" style={{ color: isAll ? 'rgba(0,0,0,0.5)' : `${buText}99` }}>{CONFIG.companyName}</p>
            </div>
          </div>
          <a
            href={`${import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'}/?tab=client&loginType=cxo`}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200"
            style={{ color: isAll ? '#000000' : buText }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="text-xs font-medium">Sign Out</span>
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 min-h-screen flex flex-col transition-all duration-300 ease-in-out ${sidebarOpen ? 'ml-[250px]' : 'ml-0'}`}>
        {/* Header */}
        <header className="border-b sticky top-0 z-30 shadow-sm transition-all duration-500 backdrop-blur-xl"
          style={{ background: isAll ? `#1e40afdd` : `${buBg}f0`, borderColor: isAll ? 'rgba(0,0,0,0.08)' : buBorder }}>
          <div className="flex items-center gap-4 px-4 lg:px-6 py-3 h-[72px]">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl transition-all"
              style={{ color: isAll ? '#ffffff' : buText }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {/* Left: Title + BU Avatar */}
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 border-2" style={{ borderColor: isAll ? 'rgba(255,255,255,0.3)' : buBorder }}>
                {isAll
                  ? <CompanyLogo name={CONFIG.companyName} size={48} />
                  : <BUAvatar name={BU_DATA[current].label} bgColor={buBg} size={48} />
                }
              </div>
              <div>
                <h2 className="text-2xl font-extrabold truncate transition-colors duration-300" style={{ color: isAll ? '#ffffff' : buText }}>
                  {isAll ? CONFIG.companyName : BU_DATA[current].label + ' — Cockpit'}
                </h2>
                <p className="text-[11px] mt-0.5" style={{ color: isAll ? 'rgba(255,255,255,0.6)' : `${buText}99` }}>
                  {isAll
                    ? `${BU_KEYS.length - 1} Business Units · ${selectedPeriod}`
                    : `${BU_DATA[current].locations.length} Locations · ${selectedPeriod}${selectedLocation !== 'All Locations' ? ' · ' + selectedLocation : ''}`
                  }
                </p>
              </div>
            </div>

            {/* Right: Controls */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Period Dropdown */}
              <div className="relative hidden sm:block">
                <button
                  onClick={(e) => { e.stopPropagation(); setPeriodOpen(!periodOpen); setLocationOpen(false) }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300"
                  style={{ background: isAll ? 'rgba(255,255,255,0.1)' : `${buBg}`, borderColor: isAll ? 'rgba(255,255,255,0.2)' : buBorder, color: isAll ? '#ffffff' : buText }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  {selectedPeriod} ▾
                </button>
                {periodOpen && (
                  <div className="absolute top-full right-0 mt-1 w-52 bg-white border border-black/10 rounded-xl shadow-xl z-50 py-1 overflow-hidden">
                    {periods.map(p => (
                      <button key={p} onClick={() => { setPeriodOpen(false); setSelectedPeriod(p) }}
                        className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors ${selectedPeriod === p ? 'bg-blue-50 text-blue-700 font-bold' : 'text-black hover:bg-black/5'}`}>
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {/* Location Dropdown */}
              <div className="relative hidden sm:block">
                <button
                  onClick={(e) => { e.stopPropagation(); setLocationOpen(!locationOpen); setPeriodOpen(false) }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300"
                  style={{ background: isAll ? 'rgba(255,255,255,0.1)' : buBg, borderColor: isAll ? 'rgba(255,255,255,0.2)' : buBorder, color: isAll ? '#ffffff' : buText }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {selectedLocation} ▾
                </button>
                {locationOpen && (
                  <div className="absolute top-full right-0 mt-1 w-44 bg-white border border-black/10 rounded-xl shadow-xl z-50 py-1 overflow-hidden">
                    {availableLocations.map(loc => (
                      <button key={loc} onClick={() => { setLocationOpen(false); setSelectedLocation(loc) }}
                        className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors ${selectedLocation === loc ? 'bg-blue-50 text-blue-700 font-bold' : 'text-black hover:bg-black/5'}`}>
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="w-px h-6 mx-1 hidden sm:block bg-white/20" />
              <div className="w-9 h-9 rounded-xl overflow-hidden border border-white/20">
                <CompanyLogo name={CONFIG.companyName} size={36} />
              </div>
            </div>
          </div>

          {/* BU Rail Tabs */}
          <div className="flex items-end px-4 lg:px-6 overflow-x-auto scrollbar-hide">
            {BU_KEYS.map(k => {
              const isActive = current === k
              const kIdx = parseInt(k.replace('bu_', '')) || 0
              const kPal = k === 'all' ? null : getBUPaletteColor(kIdx)
              const kAccentColor = k === 'all' ? '#1e40af' : kPal!.border
              return (
                <button
                  key={k}
                  onClick={() => { if (k === current) return; setCurrent(k); setSelectedLocation('All Locations'); startEntrance(true) }}
                  className="relative flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all duration-200 rounded-t-xl"
                  style={{
                    background: isActive
                      ? (isAll ? 'rgba(255,255,255,0.15)' : `${buBg}`)
                      : 'transparent',
                    color: isActive
                      ? (isAll ? '#ffffff' : buText)
                      : isAll
                      ? 'rgba(255,255,255,0.6)'
                      : kPal ? `${kPal.text}99` : 'rgba(255,255,255,0.6)',
                    boxShadow: isActive ? `inset 0 -3px 0 0 ${kAccentColor}` : 'none',
                  }}
                >
                  <span className="w-5 h-5 rounded-full flex-shrink-0 overflow-hidden border border-white/20">
                    {k === 'all'
                      ? <CompanyLogo name={CONFIG.companyName} size={20} />
                      : <BUAvatar name={BU_DATA[k].label} bgColor={getBUPaletteColor(parseInt(k.replace('bu_',''))||0).bg} size={20} />
                    }
                  </span>
                  {BU_DATA[k].label}
                </button>
              )
            })}
          </div>
        </header>

        {/* Main area */}
        <main className={`flex-1 p-4 lg:p-6 space-y-5 relative`}>
          {showLoader && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className="w-9 h-9 rounded-full animate-spin" style={{ border: `3px solid ${buBorder}44`, borderTopColor: buBorder }} />
            </div>
          )}
          {/* KPI Strip */}
          <div style={sectionStyle(0)}>
          {(() => {
            const d = BU_DATA[current]
            const filteredLocs = d.locations.filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
            const locBudgetTotal1 = d.locations.reduce((s, l) => s + l.budget, 0)
            const locRatio = selectedLocation === 'All Locations' || locBudgetTotal1 === 0 ? 1 : filteredLocs.reduce((s, l) => s + l.budget, 0) / locBudgetTotal1
            const budget = Math.round(d.budget * mult * locRatio)
            const spend = Math.round(d.spend * mult * spendVar * locRatio)
            const committed = Math.round(d.committed * mult * locRatio)
            const variance = budget > 0 ? (spend - budget) / budget * 100 : 0
            const savings = -variance

            if (isAll) {
              // ── ALL VIEW: 4 hero cards + 2 stat pills ──
              const totalBUs = BU_KEYS.length - 1
              const overBudgetBUs = BU_KEYS.filter(k => k !== 'all').filter(k => BU_DATA[k].spend > BU_DATA[k].budget).length
              const spendPct = budget > 0 ? Math.round(spend / budget * 100) : 0
              const heroes = [
                { label: 'Group Budget', value: fmtCur(budget), sub: selectedPeriod, icon: '🎯', color: '#1e40af', bg: 'rgba(30,64,175,0.06)' },
                { label: 'Group Spend', value: fmtCur(spend), sub: `${spendPct}% utilised`, icon: '💸', color: variance > 0 ? '#dc2626' : '#059669', bg: variance > 0 ? 'rgba(220,38,38,0.06)' : 'rgba(5,150,105,0.06)' },
                { label: 'Open Commitments', value: fmtCur(committed), sub: 'Pending POs', icon: '📦', color: '#d97706', bg: 'rgba(217,119,6,0.06)' },
                { label: 'Avg Cycle Time', value: d.cycleDays.toFixed(1) + 'd', sub: 'PR to Payment', icon: '⏱️', color: '#7c3aed', bg: 'rgba(124,58,237,0.06)' },
              ]
              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {heroes.map((h, i) => (
                      <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-2 shadow-sm hover:shadow-md transition-shadow" style={{ borderLeft: `4px solid ${h.color}` }}>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{h.label}</span>
                          <span className="text-lg">{h.icon}</span>
                        </div>
                        <div className="text-3xl font-black" style={{ color: h.color }}>{h.value}</div>
                        <div className="text-[11px] text-gray-400">{h.sub}</div>
                        {i === 1 && budget > 0 && (
                          <div className="mt-1">
                            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                              <div className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${Math.min(spendPct, 100)}%`, background: variance > 0 ? '#ef4444' : '#059669' }} />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  {/* BU health pills */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Business Units:</span>
                    {BU_KEYS.filter(k => k !== 'all').map(k => {
                      const bu = BU_DATA[k]
                      const over = bu.spend > bu.budget
                      return (
                        <button key={k} onClick={() => { setCurrent(k); setSelectedLocation('All Locations'); startEntrance(true) }}
                          className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border transition-all hover:scale-105"
                          style={{ background: over ? 'rgba(220,38,38,0.08)' : 'rgba(5,150,105,0.08)', borderColor: over ? '#fca5a5' : '#6ee7b7', color: over ? '#dc2626' : '#059669' }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: over ? '#dc2626' : '#059669' }} />
                          {bu.label}
                          <span className="opacity-70">{over ? '▲' : '▼'}</span>
                        </button>
                      )
                    })}
                    <span className="ml-auto text-[11px] text-gray-400">{overBudgetBUs}/{totalBUs} BUs over budget</span>
                  </div>
                </div>
              )
            }

            // ── BU VIEW: existing 6-card strip ──
            const kpis = [
              { label: 'Total Budget', value: fmtCur(budget), icon: '🎯' },
              { label: 'Total Spend', value: fmtCur(spend), icon: '💸' },
              { label: 'Committed (Open POs)', value: fmtCur(committed), icon: '📦' },
              { label: 'Budget Variance', value: fmtPct(variance), icon: '📉', color: variance > 0 ? '#dc2626' : '#16a34a' },
              { label: variance > 0 ? 'Overrun vs Plan' : 'Savings vs Plan', value: Math.abs(savings).toFixed(1) + '%', icon: variance > 0 ? '⚠️' : '✅', color: savings > 0 ? '#16a34a' : '#dc2626' },
              { label: 'Avg Fulfilment Cycle', value: d.cycleDays.toFixed(1) + ' days', icon: '⏱️' },
            ]
            return (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {kpis.map((k, i) => (
                  <div key={i} className="rounded-xl p-4 transition-all relative overflow-hidden"
                    style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                    <div className="absolute top-0 left-0 w-full h-0.5" style={{ background: buBorder }} />
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-base">{k.icon}</span>
                      <span className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: `${buText}99` }}>{k.label}</span>
                    </div>
                    <div className="text-xl font-bold font-mono" style={{ color: k.color || buText }}>
                      {k.value}
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}
          </div>
          {/* Budget vs Spend + Category Split row */}
          <div style={sectionStyle(1)}>
          {(() => {
            const d = BU_DATA[current]

            if (isAll) {
              // ── ALL VIEW: horizontal spend bars per BU + category breakdown table ──
              const buList = BU_KEYS.filter(k => k !== 'all').map(k => {
                const bu = BU_DATA[k]
                const kIdx = parseInt(k.replace('bu_', '')) || 0
                const kCol = getBUPaletteColor(kIdx)
                const b = Math.round(bu.budget * mult)
                const s = Math.round(bu.spend * mult * spendVar)
                const pct = b > 0 ? Math.round(s / b * 100) : 0
                const over = s > b
                return { key: k, label: bu.label, accent: kCol.border, budget: b, spend: s, pct, over, committed: Math.round(bu.committed * mult) }
              })
              // top 5 categories across all BUs by avg pct
              const topCats = GENERIC_CATEGORIES.map((name, ci) => ({
                name,
                pct: Math.round(buEntries.reduce((s, b) => s + (b.categories[ci]?.pct || 0), 0) / buEntries.length)
              })).sort((a, b) => b.pct - a.pct).slice(0, 5)

              // bar chart: budget vs spend per BU
              const maxBarVal = buList.length > 0 ? Math.max(...buList.flatMap(b => [b.budget, b.spend])) * 1.15 : 1

              // pie chart: category split (top 6 + other)
              const allCatsSorted = GENERIC_CATEGORIES.map((name, ci) => ({
                name,
                pct: Math.round(buEntries.reduce((s, b) => s + (b.categories[ci]?.pct || 0), 0) / buEntries.length)
              })).sort((a, b) => b.pct - a.pct)
              const top6 = allCatsSorted.slice(0, 6)
              const otherPct = allCatsSorted.slice(6).reduce((s, c) => s + c.pct, 0)
              const pieSlices = [...top6, ...(otherPct > 0 ? [{ name: 'Other', pct: otherPct }] : [])]
              const pieTotal = pieSlices.reduce((s, c) => s + c.pct, 0)
              const pieColors = ['#2563eb','#7c3aed','#db2777','#059669','#d97706','#0891b2','#94a3b8']

              return (
                <div className="space-y-4">
                  {/* Row 1: horizontal spend bars + top categories */}
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                    {/* Spend progress bars */}
                    <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 px-5 py-3.5 shadow-sm">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-gray-900">Budget Utilisation by Business Unit</h3>
                        <span className="text-[11px] text-gray-400">{selectedPeriod}</span>
                      </div>
                      <div className="space-y-2.5">
                        {buList.map((bu, i) => (
                          <div key={i}>
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: bu.accent }} />
                                <button onClick={() => { setCurrent(bu.key); setSelectedLocation('All Locations'); startEntrance(true) }}
                                  className="text-[12px] font-semibold text-gray-800 hover:underline">{bu.label}</button>
                              </div>
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="text-gray-400">{fmtCur(bu.spend)} / {fmtCur(bu.budget)}</span>
                                <span className={`font-bold ${bu.over ? 'text-red-500' : 'text-emerald-600'}`}>{bu.pct}%</span>
                              </div>
                            </div>
                            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                              <div className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${Math.min(bu.pct, 100)}%`, background: bu.over ? '#ef4444' : bu.accent }} />
                            </div>
                            {bu.over && <div className="text-[10px] text-red-500 mt-0.5">⚠ Overrun by {fmtCur(bu.spend - bu.budget)}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                    {/* Top categories */}
                    <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 px-5 py-3.5 shadow-sm">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-gray-900">Top Spend Categories</h3>
                        <span className="text-[11px] text-gray-400">Group avg</span>
                      </div>
                      <div className="space-y-2">
                        {topCats.map((c, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-gray-400 w-3.5">{i + 1}</span>
                            <div className="flex-1">
                              <div className="flex justify-between mb-0.5">
                                <span className="text-[11px] font-medium text-gray-700">{c.name}</span>
                                <span className="text-[11px] font-bold text-gray-500">{c.pct}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-gray-100">
                                <div className="h-full rounded-full" style={{ width: `${c.pct}%`, background: `hsl(${220 + i * 30}, 70%, 55%)` }} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 pt-2 border-t border-gray-50">
                        <p className="text-[10px] text-gray-400">Remaining categories account for {100 - topCats.reduce((s, c) => s + c.pct, 0)}% of group spend</p>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: grouped bar chart + pie chart */}
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                    {/* Grouped bar chart: budget vs spend per BU */}
                    <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                      <div className="flex items-baseline justify-between mb-4">
                        <h3 className="text-sm font-bold text-gray-900">Budget vs Spend — Group Overview</h3>
                        <div className="flex items-center gap-3 text-[11px] text-gray-400">
                          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-gray-200 inline-block" />Budget</span>
                          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" />Spend</span>
                        </div>
                      </div>
                      <div className="flex items-end gap-4 h-44 px-2">
                        {buList.map((bu, i) => {
                          const bh = Math.max(6, (bu.budget / maxBarVal) * 100)
                          const sh = Math.max(6, (bu.spend / maxBarVal) * 100)
                          return (
                            <div key={i} className="flex-1 flex flex-col items-center h-full">
                              <div className="flex-1 w-full flex items-end justify-center gap-1">
                                <div className="flex-1 rounded-t-md bg-gray-200" style={{ height: `${bh}%` }} title={`Budget: ${fmtCur(bu.budget)}`} />
                                <div className="flex-1 rounded-t-md" style={{ height: `${sh}%`, background: bu.over ? '#ef4444' : bu.accent }} title={`Spend: ${fmtCur(bu.spend)}`} />
                              </div>
                              <p className="text-[10px] font-medium mt-2 text-center text-gray-600 leading-tight truncate w-full px-1">{bu.label}</p>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Pie chart: category split */}
                    <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                      <div className="flex items-baseline justify-between mb-4">
                        <h3 className="text-sm font-bold text-gray-900">Category Mix</h3>
                        <span className="text-[11px] text-gray-400">Group spend split</span>
                      </div>
                      <div className="flex items-center gap-4">
                        {/* SVG pie */}
                        <svg width="110" height="110" viewBox="0 0 110 110" className="flex-shrink-0">
                          {(() => {
                            let cumPct = 0
                            return pieSlices.map((slice, i) => {
                              const pct = slice.pct / pieTotal
                              const startAngle = cumPct * 2 * Math.PI - Math.PI / 2
                              cumPct += pct
                              const endAngle = cumPct * 2 * Math.PI - Math.PI / 2
                              const r = 50, cx = 55, cy = 55
                              const x1 = cx + r * Math.cos(startAngle)
                              const y1 = cy + r * Math.sin(startAngle)
                              const x2 = cx + r * Math.cos(endAngle)
                              const y2 = cy + r * Math.sin(endAngle)
                              const large = pct > 0.5 ? 1 : 0
                              return (
                                <path key={i}
                                  d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large},1 ${x2},${y2} Z`}
                                  fill={pieColors[i % pieColors.length]}
                                  stroke="white" strokeWidth="1.5"
                                />
                              )
                            })
                          })()}
                          <circle cx="55" cy="55" r="22" fill="white" />
                        </svg>
                        {/* Legend */}
                        <div className="flex-1 space-y-1.5 overflow-y-auto max-h-[110px]">
                          {pieSlices.map((slice, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-gray-700">
                                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: pieColors[i % pieColors.length] }} />
                                {slice.name}
                              </span>
                              <span className="font-mono font-semibold text-gray-500">{Math.round(slice.pct / pieTotal * 100)}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            }

            // ── BU VIEW: existing bar chart + donut ──
            const barItems = d.locations
              .filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
              .map(l => ({ name: l.name, sub: l.type, budget: Math.round(l.budget * mult), spend: Math.round(l.spend * mult * spendVar), color: buBorder }))
            const maxBar = barItems.length > 0 ? Math.max(...barItems.map(i => Math.max(i.budget, i.spend))) * 1.15 : 1

            return (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {/* Budget vs Spend */}
                <div className="lg:col-span-3 rounded-xl p-5" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Budget vs Spend · {d.label}</h3>
                    <span className="text-[11px]" style={{ color: `${buText}88` }}>By location · ₹ in Lakh</span>
                  </div>
                  <div className="flex items-end gap-3 h-48">
                    {barItems.map((item, i) => {
                      const over = item.spend > item.budget
                      const bh = Math.max(8, (item.budget / maxBar) * 100)
                      const sh = Math.max(8, (item.spend / maxBar) * 100)
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center h-full">
                          <div className="flex-1 w-full flex items-end justify-center gap-1.5 relative">
                            {over && <span className="absolute text-base font-bold" style={{ bottom: `${sh}%`, left: '50%', transform: 'translateX(-50%)' }}>⚠️</span>}
                            <div className="w-4 rounded-t-md border-2 border-dashed" style={{ height: `${bh}%`, borderColor: buBorder }} title={`Budget: ${fmtCur(item.budget)}`} />
                            <div className="w-4 rounded-t-md" style={{ height: `${sh}%`, background: over ? '#dc2626' : buBorder }} title={`Spend: ${fmtCur(item.spend)}`} />
                          </div>
                          <p className="text-[10px] font-medium mt-2 text-center leading-tight" style={{ color: buText }}>{item.name}</p>
                          <p className="text-[9px]" style={{ color: `${buText}88` }}>{item.sub}</p>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex gap-4 mt-3 text-[11px]" style={{ color: `${buText}88` }}>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 border-2 border-dashed rounded-sm" style={{ borderColor: buBorder }} />Budget</span>
                    <span className="flex items-center gap-1.5">⚠️ Over Budget</span>
                  </div>
                </div>

                {/* Category Split donut */}
                <div className="lg:col-span-2 rounded-xl p-5" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Category Split</h3>
                    <span className="text-[11px]" style={{ color: `${buText}88` }}>Share of spend</span>
                  </div>
                  {(() => {
                    const periodIdx = periods.indexOf(selectedPeriod)
                    const categories = d.categories.map((c, i) => {
                      const shift = ((periodIdx - 1) * (i % 2 === 0 ? 3.5 : -2.8) + (i % 3 === 0 ? periodIdx * 2 : -periodIdx * 1.5))
                      return { ...c, pct: Math.max(2, Math.round(c.pct + shift)) }
                    })
                    const total = categories.reduce((s, c) => s + c.pct, 0)
                    const normalized = categories.map(c => ({ ...c, pct: Math.round(c.pct / total * 100) }))
                    const colors = chartColors
                    return (
                      <div className="flex items-center gap-4">
                        <svg width="120" height="120" viewBox="0 0 120 120" className="flex-shrink-0">
                          <circle cx="60" cy="60" r="53" fill="none" stroke={`${buBorder}88`} strokeWidth="1" />
                          {(() => {
                            const r = 45, cx = 60, cy = 60, circ = 2 * Math.PI * r
                            let offset = 0
                            return normalized.map((c, i) => {
                              const len = circ * (c.pct / 100)
                              const el = <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={colors[i % colors.length]} strokeWidth="16" strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-offset} transform={`rotate(-90 ${cx} ${cy})`} />
                              offset += len
                              return el
                            })
                          })()}
                          <circle cx="60" cy="60" r="29" fill={buBg} stroke={`${buBorder}88`} strokeWidth="1" />
                        </svg>
                        <div className="flex-1 space-y-1.5 max-h-[180px] overflow-y-auto">
                          {normalized.map((c, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-2" style={{ color: buText }}>
                                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: colors[i % colors.length] }} />
                                {c.name}
                              </span>
                              <span className="font-mono" style={{ color: `${buText}99` }}>{c.pct}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </div>
              </div>
            )
          })()}
          </div>
          {/* Order Fulfilment Lifecycle */}
          <div style={sectionStyle(2)}>
          {(() => {
            const d = BU_DATA[current]

            if (isAll) {
              // ── ALL VIEW: BU scorecard grid ──
              const buCards = BU_KEYS.filter(k => k !== 'all').map(k => {
                const bu = BU_DATA[k]
                const kIdx = parseInt(k.replace('bu_', '')) || 0
                const kCol = getBUPaletteColor(kIdx)
                const lc = bu.lifecycle
                const bottleneck = lc.length > 0 ? lc.reduce((a, b) => b.days > a.days ? b : a) : null
                const totalOrders = lc[0]?.count || 0
                const completedOrders = lc[lc.length - 1]?.count || 0
                const completionRate = totalOrders > 0 ? Math.round(completedOrders / totalOrders * 100) : 0
                return { key: k, label: bu.label, accent: kCol.border, accentBg: kCol.bg, accentText: kCol.text, cycleDays: bu.cycleDays, totalOrders, completionRate, bottleneck }
              })
              return (
                <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                  <div className="flex items-baseline justify-between mb-5">
                    <h3 className="text-sm font-bold text-gray-900">Fulfilment Performance by Business Unit</h3>
                    <span className="text-[11px] text-gray-400">Cycle time · completion rate · bottleneck</span>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {buCards.map((bu, i) => (
                      <button key={i} onClick={() => { setCurrent(bu.key); setSelectedLocation('All Locations'); startEntrance(true) }}
                        className="text-left p-4 rounded-xl border hover:shadow-sm transition-all group"
                        style={{ borderLeft: `3px solid ${bu.accent}`, borderColor: bu.accent, background: `${bu.accentBg}88` }}
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <span className="w-2 h-2 rounded-full" style={{ background: bu.accent }} />
                          <span className="text-[12px] font-bold group-hover:underline" style={{ color: bu.accentText }}>{bu.label}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mb-3">
                          <div>
                            <p className="text-[10px] mb-0.5" style={{ color: `${bu.accentText}88` }}>Cycle Time</p>
                            <p className="text-lg font-black" style={{ color: bu.accent }}>{bu.cycleDays}d</p>
                          </div>
                          <div>
                            <p className="text-[10px] mb-0.5" style={{ color: `${bu.accentText}88` }}>Completion</p>
                            <p className="text-lg font-black" style={{ color: bu.accentText }}>{bu.completionRate}%</p>
                          </div>
                        </div>
                        {bu.bottleneck && (
                          <div className="text-[10px] px-2 py-1 rounded-lg bg-amber-50 border border-amber-100 text-amber-700">
                            ⏳ Bottleneck: <span className="font-semibold">{bu.bottleneck.stage}</span> ({bu.bottleneck.days}d)
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )
            }

            // ── BU VIEW: existing lifecycle funnel ──
            const filteredLocs = d.locations.filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
            const locBudgetTotal2 = d.locations.reduce((s, l) => s + l.budget, 0)
            const locRatio = selectedLocation === 'All Locations' || locBudgetTotal2 === 0 ? 1 : filteredLocs.reduce((s, l) => s + l.budget, 0) / locBudgetTotal2
            const stages = d.lifecycle.map(s => ({ ...s, count: Math.round(s.count * mult * locRatio) }))
            const maxDays = stages.length > 0 ? Math.max(...stages.map(s => s.days)) : 0
            return (
              <div className="rounded-xl p-5" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                <div className="flex items-baseline justify-between mb-5">
                  <h3 className="text-sm font-bold" style={{ color: buText }}>Order Fulfilment Lifecycle · {d.label}</h3>
                  <span className="text-[11px]" style={{ color: `${buText}88` }}>Volume per stage · avg days · bottleneck flagged</span>
                </div>
                <div className="relative flex items-start justify-between px-4 pt-6">
                  <div className="absolute top-[44px] left-[60px] right-[60px] h-0.5" style={{ background: `${buBorder}88` }} />
                  {stages.map((s, i) => {
                    const isBottleneck = s.days === maxDays
                    const dropPct = i > 0 && stages[i-1].count > 0 ? Math.round((1 - s.count / stages[i-1].count) * 100) : null
                    return (
                      <div key={i} className="relative flex flex-col items-center text-center flex-1">
                        {dropPct !== null && dropPct > 0 && (
                          <span className="absolute -top-5 text-[9px] text-red-500 font-semibold">-{dropPct}%</span>
                        )}
                        <div className="w-10 h-10 rounded-full flex items-center justify-center z-10 border-2 text-xs font-bold"
                          style={isBottleneck
                            ? { borderColor: '#ef4444', background: 'rgba(239,68,68,0.1)', color: '#dc2626' }
                            : { borderColor: buBorder, background: buBg, color: buText }
                          }>
                          {isBottleneck ? '!' : (i + 1)}
                        </div>
                        <span className="font-mono text-base font-bold mt-2" style={{ color: buText }}>{s.count}</span>
                        <span className="text-[10px] mt-1 max-w-[80px] leading-tight" style={{ color: `${buText}99` }}>{s.stage}</span>
                        <span className="text-[11px] font-mono mt-1.5 px-2 py-0.5 rounded-full"
                          style={isBottleneck
                            ? { background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#dc2626' }
                            : { background: buBg, border: `1px solid ${buBorder}`, color: buText }
                          }>{s.days.toFixed(1)}d</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}
          </div>
          {/* Branch Table + Alerts */}
          <div style={sectionStyle(3)}>
          {(() => {
            const d = BU_DATA[current]

            if (isAll) {
              // ── ALL VIEW: BU comparison table + consolidated alerts ──
              const buRows = BU_KEYS.filter(k => k !== 'all').map(k => {
                const bu = BU_DATA[k]
                const kIdx = parseInt(k.replace('bu_', '')) || 0
                const kCol = getBUPaletteColor(kIdx)
                const b = Math.round(bu.budget * mult)
                const s = Math.round(bu.spend * mult * spendVar)
                const v = b > 0 ? (s - b) / b * 100 : 0
                const agingCount = bu.locations.filter(l => l.aging).length
                return { key: k, label: bu.label, accent: kCol.border, budget: b, spend: s, variance: v, cycleDays: bu.cycleDays, agingCount, alertCount: bu.alerts.length }
              })
              const allAlerts = BU_KEYS.filter(k => k !== 'all').flatMap(k => {
                const kIdx = parseInt(k.replace('bu_', '')) || 0
                const kCol = getBUPaletteColor(kIdx)
                return BU_DATA[k].alerts.map(a => ({ ...a, bu: BU_DATA[k].label, accent: kCol.border, key: k }))
              }).sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.sev] ?? 3) - ({ high: 0, medium: 1, low: 2 }[b.sev] ?? 3))

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* BU comparison table */}
                  <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                    <div className="flex items-baseline justify-between mb-4">
                      <h3 className="text-sm font-bold text-gray-900">Business Unit Comparison</h3>
                      <span className="text-[11px] text-gray-400">{selectedPeriod}</span>
                    </div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left py-2 text-[10px] uppercase tracking-wider font-semibold text-gray-400">BU</th>
                          <th className="text-right py-2 text-[10px] uppercase tracking-wider font-semibold text-gray-400">Budget</th>
                          <th className="text-right py-2 text-[10px] uppercase tracking-wider font-semibold text-gray-400">Spend</th>
                          <th className="text-right py-2 text-[10px] uppercase tracking-wider font-semibold text-gray-400">Var.</th>
                          <th className="text-right py-2 text-[10px] uppercase tracking-wider font-semibold text-gray-400">Cycle</th>
                          <th className="py-2 text-[10px] uppercase tracking-wider font-semibold text-gray-400">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {buRows.map((row, i) => (
                          <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                            <td className="py-2.5">
                              <button onClick={() => { setCurrent(row.key); setSelectedLocation('All Locations'); startEntrance(true) }}
                                className="flex items-center gap-2 hover:underline">
                                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: row.accent }} />
                                <span className="font-semibold text-gray-800">{row.label}</span>
                              </button>
                            </td>
                            <td className="text-right py-2.5 font-mono text-gray-600">{fmtCur(row.budget)}</td>
                            <td className="text-right py-2.5 font-mono text-gray-600">{fmtCur(row.spend)}</td>
                            <td className={`text-right py-2.5 font-mono font-bold ${row.variance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{fmtPct(row.variance)}</td>
                            <td className="text-right py-2.5 font-mono text-gray-500">{row.cycleDays}d</td>
                            <td className="py-2.5 pl-2">
                              {(() => {
                                const status = row.variance > 5 ? { label: 'Critical', cls: 'bg-red-50 text-red-600 border-red-200' } : row.variance > 0 ? { label: 'Watch', cls: 'bg-amber-50 text-amber-700 border-amber-200' } : { label: 'Healthy', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                                return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${status.cls}`}>{status.label}</span>
                              })()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Consolidated alerts */}
                  <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                    <div className="flex items-baseline justify-between mb-4">
                      <h3 className="text-sm font-bold text-gray-900">Group Risk & Alerts</h3>
                      <div className="flex items-center gap-1.5">
                        {[['high','red'], ['medium','amber'], ['low','emerald']].map(([sev, col]) => {
                          const count = allAlerts.filter(a => a.sev === sev).length
                          if (!count) return null
                          return <span key={sev} className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-${col}-50 text-${col}-600 border border-${col}-200`}>{count} {sev}</span>
                        })}
                      </div>
                    </div>
                    <div className="space-y-2.5 max-h-64 overflow-y-auto">
                      {allAlerts.map((alert, i) => (
                        <div key={i} className="flex gap-3 p-3 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                          <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                            alert.sev === 'high' ? 'bg-red-500' : alert.sev === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                          }`} />
                          <div className="flex-1 min-w-0">
                            <button onClick={() => { setCurrent(alert.key); setSelectedLocation('All Locations'); startEntrance(true) }}
                              className="text-[10px] font-bold mb-0.5 hover:underline" style={{ color: alert.accent }}>{alert.bu}</button>
                            <p className="text-xs text-gray-600 leading-relaxed">{alert.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )
            }

            // ── BU VIEW: existing location table + alerts ──
            const filteredLocations = d.locations.filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl p-5" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Location Fulfilment · {d.label}</h3>
                    <span className="text-[11px]" style={{ color: `${buText}88` }}>Budget vs spend by location</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b" style={{ borderColor: buBorder }}>
                          {['Location', 'Budget', 'Spend', 'Var.', 'POs', ''].map((h, i) => (
                            <th key={i} className={`py-2 px-2 text-[10px] uppercase tracking-wider font-semibold ${i === 0 ? 'text-left' : 'text-right'}`} style={{ color: `${buText}88` }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLocations.map((loc, i) => {
                          const locBudget = Math.round(loc.budget * mult)
                          const locSpend = Math.round(loc.spend * mult * spendVar)
                          const v = locBudget > 0 ? (locSpend - locBudget) / locBudget * 100 : 0
                          return (
                            <tr key={i} className="border-b transition-colors" style={{ borderColor: `${buBorder}66` }}>
                              <td className="py-2.5 px-2">
                                <span className="font-semibold" style={{ color: buText }}>{loc.name}</span>
                                <span className="block text-[10px]" style={{ color: `${buText}88` }}>{loc.type}</span>
                              </td>
                              <td className="text-right py-2.5 px-2 font-mono" style={{ color: buText }}>{fmtCur(locBudget)}</td>
                              <td className="py-2.5 px-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-right w-14 flex-shrink-0" style={{ color: buText }}>{fmtCur(locSpend)}</span>
                                  <div className="flex-1 h-1.5 rounded-full overflow-hidden min-w-[40px]" style={{ background: `${buBorder}66` }}>
                                    <div className="h-full rounded-full" style={{ width: `${Math.min(locBudget > 0 ? locSpend / locBudget * 100 : 0, 120)}%`, background: v > 0 ? '#dc2626' : '#059669' }} />
                                  </div>
                                </div>
                              </td>
                              <td className={`text-right py-2.5 px-2 font-mono font-semibold ${v > 0 ? 'text-red-600' : 'text-emerald-700'}`}>{fmtPct(v)}</td>
                              <td className="text-right py-2.5 px-2 font-mono" style={{ color: buText }}>{loc.po}</td>
                              <td className="py-2.5 px-2">
                                {loc.aging
                                  ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-600 border border-red-200">Aging</span>
                                  : <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">On track</span>
                                }
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="rounded-xl p-5" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Risk & Approvals Watchlist</h3>
                    <span className="text-[11px]" style={{ color: `${buText}88` }}>Actionable items</span>
                  </div>
                  <div className="space-y-2.5">
                    {d.alerts.length > 0 ? d.alerts.map((alert, i) => (
                      <div key={i} className="flex gap-3 p-3 rounded-lg transition-colors" style={{ background: buBg, border: `1px solid ${buBorder}` }}>
                        <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          alert.sev === 'high' ? 'bg-red-500' : alert.sev === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                        }`} />
                        <p className="text-xs leading-relaxed" style={{ color: buText }}>{alert.text}</p>
                      </div>
                    )) : (
                      <div className="flex gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                        <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0 bg-emerald-500" />
                        <p className="text-xs text-emerald-700 leading-relaxed">No open risk items for this business unit.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })()}
          </div>

          {/* Data Refresh Strip */}
          <div style={sectionStyle(4)}>
          {(() => {
            const now = new Date()
            const timeStr = now.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }) + ' IST'
            if (isAll) {
              return (
                <div className="mt-2 px-5 py-3 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-2">
                  <span className="text-[11px] flex items-center gap-1.5 text-gray-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Data as of {timeStr} · Refreshed hourly from TradeNXT™ Procure-to-Pay ledger
                  </span>
                  <span className="text-[11px] font-medium text-gray-400">TradeNXT™ · Agentic Aggregator Platform for Multi-Brand Enterprise Procurement</span>
                </div>
              )
            }
            return (
              <div className="mt-4 px-4 py-3 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-1" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                <span className="text-[11px] flex items-center gap-1.5" style={{ color: `${buText}99` }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Data as of {timeStr} · Refreshed hourly from TradeNXT™ Procure-to-Pay ledger
                </span>
                <span className="text-[11px] font-medium" style={{ color: `${buText}88` }}>TradeNXT™ · Agentic Aggregator Platform for Multi-Brand Enterprise Procurement</span>
              </div>
            )
          })()}
          </div>
        </main>

        {/* Footer */}
        <footer style={isAll ? { borderTop: '1px solid #f3f4f6', background: '#ffffff' } : { borderTop: `1px solid ${buBorder}`, background: buBg }}>
          <div className="flex flex-col sm:flex-row justify-between items-center px-6 py-3 gap-2">
            <span className="text-[11px]" style={{ color: isAll ? '#9ca3af' : `${buText}88` }}>
              © 2026 ProcurAI Technologies Pvt. Ltd.
            </span>
            <div className="flex items-center gap-4">
              <a href="/privacy-policy.pdf" target="_blank" rel="noopener noreferrer" className="text-[11px] transition-colors" style={{ color: isAll ? '#9ca3af' : `${buText}88` }}>
                Privacy Policy
              </a>
              <a href="https://www.linkedin.com/company/procur-ai-poweredbyaws/posts/?feedView=all" target="_blank" rel="noopener noreferrer" style={{ color: isAll ? '#9ca3af' : `${buText}88` }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px]" style={{ color: isAll ? '#9ca3af' : `${buText}88` }}>Powered by</span>
                <img src={awsLogo} alt="AWS" className="h-4 w-auto object-contain opacity-60" />
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
