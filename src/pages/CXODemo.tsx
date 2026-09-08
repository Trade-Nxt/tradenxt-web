import { useState, useEffect, useRef, Component } from 'react'
import * as React from 'react'
import tradenxtLogoDark from '@/assets/tradenxt-logo-dark.svg'
import awsLogo from '@/assets/aws-logo.webp'
import locationLogo from '@/assets/locationLogo.png'
import headquarterLogo from '@/assets/headquarterLogo.png'
import logoCFO from '@/assets/logo-cfo.png'
import genericCompanyLogo from '@/assets/logo-generic-company.png'
import { getFallbackPalette, type BrandPalette } from './CXOLogoHelpers'

class ErrorBoundary extends Component<{children: any},{error:any}> {
  constructor(p: any) { super(p); this.state = { error: null } }
  static getDerivedStateFromError(e: any) { return { error: e } }
  render() {
    if (this.state.error) return (
      <div style={{padding:40,fontFamily:'monospace',color:'red'}}>
        <h2>Runtime Error</h2>
        <pre style={{whiteSpace:'pre-wrap'}}>{this.state.error?.message}{`\n\n`}{this.state.error?.stack}</pre>
      </div>
    )
    return this.props.children
  }
}

const CONFIG = {
  companyName: 'Generic Company',
  businessUnits: ['Mumbai', 'Pune', 'Delhi', 'Bengaluru', 'Chennai'],
}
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
  'Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata',
  'Hyderabad', 'Ahmedabad', 'Pune', 'Jaipur', 'Lucknow',
  'Bhopal', 'Patna', 'Bhubaneswar', 'Chandigarh', 'Dehradun',
  'Gandhinagar', 'Raipur', 'Ranchi', 'Thiruvananthapuram', 'Panaji',
]

const LOCATION_TYPES = ['Branch', 'Regional Office', 'Zonal Office', 'City Branch', 'Metro Branch']

export function generateBUData(label: string, accentIdx: number): BUData {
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
  const locCount = 4 + Math.floor(rnd() * 4)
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
  if (!locations.find((l) => l.name === 'Mumbai')) {
    const mb = Math.round(budget / locCount * 0.9 * 10) / 10
    locations.push({ name: 'Mumbai', type: 'Metro Branch', budget: mb, spend: Math.round(mb * 0.9 * 10) / 10, po: 3, aging: false })
  }
  // Ensure at least one Metro Branch
  if (!locations.find((l) => l.type === 'Metro Branch')) {
    locations[0] = { ...locations[0], type: 'Metro Branch' }
  }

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

// ── Dead mock data — kept only for BU_KEYS reference in section 3 all-view ──
// CONFIG, BU_DATA, generateBUData etc. are no longer rendered to users.
// The only live usage of BU_KEYS/BU_DATA remaining is in section 3 all-view
// which uses liveData?.companyStats.lifecycle — BU_DATA is not rendered there.
// Removing the availableLocations BU_DATA reference below.

function fmtCur(l: number) {
  if (l === undefined || l === null || isNaN(l)) return '₹—'
  if (Math.abs(l) >= 100) return '\u20b9' + (l / 100).toFixed(2) + ' Cr'
  return '\u20b9' + l.toFixed(1) + ' L'
}
function fmtPct(p: number) { return (p > 0 ? '+' : '') + p.toFixed(1) + '%' }
function getBUPaletteColor(idx: number): BrandPalette {
  const name = CONFIG.businessUnits[idx] ?? CONFIG.companyName
  return getFallbackPalette(name)
}
// Dynamic theme helpers — all keyed by BU key string
function getAccent(key: string): string {
  if (key === 'all') return getFallbackPalette(CONFIG.companyName).accent
  const idx = parseInt(key.replace('bu_', '')) || 0
  return getBUPaletteColor(idx).border
}

function isAllView(key: string) { return key === 'all' }

function getSidebarBg(key: string, g4s: BrandPalette): string {
  if (key === 'all') return `linear-gradient(180deg, ${g4s.accent}22 0%, #ffffff 50%, ${g4s.accent}22 100%)`
  const idx = parseInt(key.replace('bu_', '')) || 0
  const col = getBUPaletteColor(idx)
  return `linear-gradient(180deg, ${col.accent}22 0%, #ffffff 60%, ${col.accent}22 100%)`
}

function getPageBg(key: string, g4s: BrandPalette): string {
  if (key === 'all') return `radial-gradient(ellipse at 80% 0%, ${g4s.bg}, transparent 40%), #ffffff`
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

// ── Fixed branch color palette ─────────────────────────────────────────────
const BRANCH_PALETTE = [
  '#e25759', // Red (was branch[1])
  '#2d9200', // Dark Green (was branch[1])
  '#f0c571', // Gold
  '#0b81a2', // Blue
  '#59a89c', // Teal
  '#7e4794', // Purple
  '#9d2c00', // Dark Red
  '#c8c8c8', // Gray
  '#8fd7d7', // Light Blue
  '#00b0be', // Med Blue
  '#ff8ca1', // Light Pink
  '#f45f74', // Med Pink
  '#bdd373', // Light Green
  '#98c127', // Med Green
  '#ffcd8e', // Light Orange
  '#ffb255', // Med Orange
]

function getBranchColor(idx: number): string {
  if (idx < BRANCH_PALETTE.length) return BRANCH_PALETTE[idx]
  // Beyond 16: blend adjacent palette colors
  const cycle = idx - BRANCH_PALETTE.length
  const a = BRANCH_PALETTE[cycle % BRANCH_PALETTE.length]
  const b = BRANCH_PALETTE[(cycle + 1) % BRANCH_PALETTE.length]
  const an = parseInt(a.replace('#',''), 16)
  const bn = parseInt(b.replace('#',''), 16)
  const r = Math.round(((an>>16)&255) * 0.5 + ((bn>>16)&255) * 0.5)
  const g = Math.round(((an>>8)&255)  * 0.5 + ((bn>>8)&255)  * 0.5)
  const bl = Math.round((an&255)       * 0.5 + (bn&255)       * 0.5)
  return '#' + [r,g,bl].map(v=>v.toString(16).padStart(2,'0')).join('')
}
const TRADENXT_CYAN   = '#0ea5c9'
const TRADENXT_PURPLE = '#a27dd3'
const TRADENXT_DARK   = '#0d1424'  // hsl(220,45%,8%) — TradeNXT dark navy
const TRADENXT_DARK_MUTED = '#0d142499'  // 60% opacity for secondary text

const TRADENXT_PALETTE: BrandPalette = {
  accent: TRADENXT_CYAN,
  bg: 'rgba(36,193,234,0.06)',
  border: 'rgba(36,193,234,0.35)',
  text: '#0c4a6e',
  allColors: [TRADENXT_CYAN, TRADENXT_PURPLE],
}

function getBranchPalette(idx: number): BrandPalette {
  const color = getBranchColor(idx)
  const n = parseInt(color.replace('#',''), 16)
  const r = (n>>16)&255, g = (n>>8)&255, b = n&255
  const bg     = `rgba(${r},${g},${b},0.07)`
  const border = `rgba(${r},${g},${b},0.4)`
  const text   = `rgb(${Math.round(r*0.3)},${Math.round(g*0.3)},${Math.round(b*0.3)})`
  return { accent: color, bg, border, text, allColors: [color] }
}

function DonutChart({ slices, statusRows, totalWithOrders, buBg, buBorder, buText }: {
  slices: { key: string; label: string; color: string; count: number }[]
  statusRows: { key: string; label: string; color: string; count: number }[]
  totalWithOrders: number
  buBg: string
  buBorder: string
  buText: string
}) {
  const [hovered, setHovered] = React.useState<string | null>(null)
  let angle = -Math.PI / 2
  return (
    <div className="flex flex-col items-center">
      <svg width="180" height="180" viewBox="0 0 180 180" style={{ cursor: 'pointer' }}
        onMouseLeave={() => setHovered(null)}>
        {slices.length === 1 ? (
          <g onMouseEnter={() => setHovered(slices[0].key)}>
            <path
              d="M90,18 A72,72 0 0,1 90,162 A72,72 0 0,1 90,18 Z M90,52 A38,38 0 0,0 90,128 A38,38 0 0,0 90,52 Z"
              fill={slices[0].color} stroke="white" strokeWidth="2" fillRule="evenodd"
              opacity={hovered && hovered !== slices[0].key ? 0.45 : 1}/>
          </g>
        ) : slices.map(s => {
          const pct = s.count / totalWithOrders
          const startA = angle
          angle += pct * 2 * Math.PI
          const endA = angle
          const R = 72, IR = 38, cx = 90, cy = 90
          const x1 = cx + R * Math.cos(startA), y1 = cy + R * Math.sin(startA)
          const x2 = cx + R * Math.cos(endA),   y2 = cy + R * Math.sin(endA)
          const ix1 = cx + IR * Math.cos(endA),  iy1 = cy + IR * Math.sin(endA)
          const ix2 = cx + IR * Math.cos(startA), iy2 = cy + IR * Math.sin(startA)
          const large = pct > 0.5 ? 1 : 0
          const isHov = hovered === s.key
          const midA = startA + pct * Math.PI
          return (
            <g key={s.key} onMouseEnter={() => setHovered(s.key)}>
              <path
                d={`M${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 ${large},1 ${x2.toFixed(2)},${y2.toFixed(2)} L${ix1.toFixed(2)},${iy1.toFixed(2)} A${IR},${IR} 0 ${large},0 ${ix2.toFixed(2)},${iy2.toFixed(2)} Z`}
                fill={s.color} stroke="white" strokeWidth="2"
                opacity={hovered && !isHov ? 0.45 : 1}
                transform={isHov ? `translate(${(Math.cos(midA)*4).toFixed(1)},${(Math.sin(midA)*4).toFixed(1)})` : ''}
                style={{ transition: 'opacity 0.15s' }}/>
            </g>
          )
        })}
        {slices.length === 0 && (
          <path d="M90,18 A72,72 0 0,1 90,162 A72,72 0 0,1 90,18 Z M90,52 A38,38 0 0,0 90,128 A38,38 0 0,0 90,52 Z"
            fill={`${buBorder}33`} fillRule="evenodd"/>
        )}
        {hovered ? (() => {
          const hs = statusRows.find(s => s.key === hovered)
          if (!hs) return null
          const pct = totalWithOrders > 0 ? Math.round(hs.count / totalWithOrders * 100) : 0
          return (
            <>
              <text x="90" y="80" textAnchor="middle" fontSize="18" fontWeight="900" fill="#0f172a">{pct}%</text>
              <text x="90" y="96" textAnchor="middle" fontSize="8" fontWeight="600" fill="#0f172a">{hs.label}</text>
              <text x="90" y="108" textAnchor="middle" fontSize="8" fill="#64748b">{hs.count} orders</text>
            </>
          )
        })() : (
          <>
            <text x="90" y="85" textAnchor="middle" fontSize="20" fontWeight="900" fill={buText}>{totalWithOrders}</text>
            <text x="90" y="100" textAnchor="middle" fontSize="8" fill={`${buText}88`}>orders</text>
          </>
        )}
      </svg>
      <div className="w-full space-y-1.5 mt-1">
        {statusRows.map(s => {
          const pct = totalWithOrders > 0 ? Math.round(s.count / totalWithOrders * 100) : 0
          return (
            <div key={s.key} className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: s.color }}/>
              <span className="text-[11px] flex-1" style={{ color: buText }}>{s.label}</span>
              <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: s.color }}/>
              </div>
              <span className="text-[11px] font-bold w-5 text-right"
                style={{ color: s.count > 0 ? s.color : `${buText}33` }}>{s.count}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MonthlySpendChart({ companyStats, accent, periodLabel }: {
  companyStats: LiveData['companyStats']
  accent: string
  periodLabel: string
}) {
  const [hovered, setHovered] = React.useState<number | null>(null)
  const data = (companyStats.monthlyData ?? []).map(d => ({
    month: new Date(d.month + '-01').toLocaleString('en', { month: 'short' }),
    budget: d.budget,
    spend: d.spend,
  }))
  const W = 800, H = 312, PL = 64, PR = 24, PT = 20, PB = 36
  const cW = W - PL - PR, cH = H - PT - PB
  const maxVal = Math.max(...data.flatMap(d => [d.budget, d.spend])) * 1.2 || 1
  const xStep  = cW / (data.length - 1)
  const yScale = (v: number) => PT + cH - (v / maxVal) * cH
  const xPos   = (i: number) => PL + i * xStep
  const fmtV   = (v: number) => v >= 10000000 ? `₹${(v/10000000).toFixed(1)}Cr` : `₹${Math.round(v/100000)}L`
  const linePath = (key: 'budget'|'spend') =>
    data.map((d,i) => `${i===0?'M':'L'}${xPos(i).toFixed(1)},${yScale(d[key]).toFixed(1)}`).join(' ')
  const areaPath = (key: 'budget'|'spend') => {
    const line = data.map((d,i) => `${i===0?'M':'L'}${xPos(i).toFixed(1)},${yScale(d[key]).toFixed(1)}`).join(' ')
    return `${line} L${xPos(data.length-1).toFixed(1)},${(PT+cH).toFixed(1)} L${PL},${(PT+cH).toFixed(1)} Z`
  }
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Monthly Spend vs Budget</h3>
          <p className="text-[11px] text-gray-400 mt-0.5">All Branches · {periodLabel}</p>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-gray-400">
          <span className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-2 border-dashed border-gray-300" />Budget</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-0.5 rounded" style={{background:accent}} />Spend</span>
        </div>
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{overflow:'visible'}} onMouseLeave={()=>setHovered(null)}>
        <defs>
          <linearGradient id="cxoSpendGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.15"/>
            <stop offset="100%" stopColor={accent} stopOpacity="0"/>
          </linearGradient>
        </defs>
        {[0,1,2,3,4].map(i => {
          const v = (maxVal/4)*i; const y = yScale(v)
          return <g key={i}>
            <line x1={PL} y1={y} x2={W-PR} y2={y} stroke="#f1f5f9" strokeWidth="1"/>
            <text x={PL-6} y={y+4} textAnchor="end" fontSize="10" fill="#94a3b8">{fmtV(v)}</text>
          </g>
        })}
        {data.map((d,i) => <text key={i} x={xPos(i)} y={H-6} textAnchor="middle" fontSize="10" fill="#94a3b8">{d.month}</text>)}
        <path d={areaPath('spend')} fill="url(#cxoSpendGrad)"/>
        <path d={linePath('budget')} fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="5 3"/>
        <path d={linePath('spend')} fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        {data.map((d,i) => (
          <g key={i} onMouseEnter={()=>setHovered(i)} style={{cursor:'pointer'}}>
            <rect x={xPos(i)-xStep/2} y={PT} width={xStep} height={cH} fill="transparent"/>
            {hovered===i && <>
              <line x1={xPos(i)} y1={PT} x2={xPos(i)} y2={PT+cH} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 2"/>
              <rect x={xPos(i)-56} y={yScale(Math.max(d.budget,d.spend))-52} width={112} height={46} rx="6" fill="#0f172a"/>
              <text x={xPos(i)} y={yScale(Math.max(d.budget,d.spend))-34} textAnchor="middle" fontSize="10" fill="#94a3b8">{d.month}</text>
              <text x={xPos(i)-4} y={yScale(Math.max(d.budget,d.spend))-18} textAnchor="end" fontSize="10" fill="#cbd5e1">B:{fmtV(d.budget)}</text>
              <text x={xPos(i)+4} y={yScale(Math.max(d.budget,d.spend))-18} textAnchor="start" fontSize="10" fill={accent}>S:{fmtV(d.spend)}</text>
            </>}
            <circle cx={xPos(i)} cy={yScale(d.budget)} r={hovered===i?4:2.5} fill="#fff" stroke="#cbd5e1" strokeWidth="1.5"/>
            <circle cx={xPos(i)} cy={yScale(d.spend)} r={hovered===i?5:3} fill={d.spend > d.budget ? '#ef4444' : accent} stroke="#fff" strokeWidth="1.5"/>
            {d.spend > d.budget && (
              <text x={xPos(i)} y={yScale(d.spend) - 8} textAnchor="middle" fontSize="10" fill="#ef4444">⚠</text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

function BranchInitials({ name, size, accent }: { name: string; size: number; accent: string }) {
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  const fontSize = size <= 30 ? 15 : size <= 40 ? 20 : 33
  return (
    <div style={{
      width: '100%', height: '100%', minWidth: size, minHeight: size,
      background: accent, borderRadius: 8, boxSizing: 'border-box',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 800, fontSize,
      color: '#fff', fontFamily: 'inherit',
      padding: 0, margin: 0,
      letterSpacing: 0, lineHeight: `${size}px`,
      textAlign: 'center',
    }}>
      {initials}
    </div>
  )
}

// ── Build static demo data from CONFIG ────────────────────────────────────
function buildDemoData() {
  const branches = CONFIG.businessUnits.map((city, i) => {
    const rnd = seededRand(city)
    const allocated = Math.round((rnd() * 5000000 + 2000000) / 1000) * 1000
    const used = Math.round(allocated * (0.55 + rnd() * 0.45) / 1000) * 1000
    const totalSpend = used
    const committedSpend = Math.round(allocated * (0.03 + rnd() * 0.06) / 1000) * 1000
    const totalOrders = Math.round(40 + rnd() * 160)
    const pendingApprovals = Math.round(rnd() * 8)
    const totalInvoice = Math.round(totalSpend * 0.9 / 1000) * 1000
    const paidInvoice = Math.round(totalInvoice * (0.6 + rnd() * 0.38) / 1000) * 1000
    const overdueInvoice = Math.round((totalInvoice - paidInvoice) * rnd() * 0.4 / 1000) * 1000
    const ordersByStatus = {
      delivered: Math.round(totalOrders * 0.45),
      approved: Math.round(totalOrders * 0.15),
      processing: Math.round(totalOrders * 0.12),
      shipped: Math.round(totalOrders * 0.1),
      pending: Math.round(totalOrders * 0.08),
      pending_approval: pendingApprovals,
      cancelled: Math.round(totalOrders * 0.05),
    }
    const baseCount = Math.round(30 + rnd() * 120)
    const lifecycle = [
      { stage: 'PR Raised', count: baseCount },
      { stage: 'Approved', count: Math.round(baseCount * 0.93) },
      { stage: 'PO Issued', count: Math.round(baseCount * 0.87) },
      { stage: 'GRN Received', count: Math.round(baseCount * 0.79) },
      { stage: 'Invoice Processed', count: Math.round(baseCount * 0.73) },
      { stage: 'Payment Released', count: Math.round(baseCount * 0.67) },
    ]
    const rawCats = GENERIC_CATEGORIES.map((name, ci) => {
      const r2 = seededRand(city + name)
      const amount = Math.round(totalSpend * (0.04 + r2() * 0.18) / 1000) * 1000
      return { name, amount, pct: 0 }
    })
    const catTotal = rawCats.reduce((s, c) => s + c.amount, 0) || 1
    const categories = rawCats.map(c => ({ ...c, pct: Math.round(c.amount / catTotal * 100) }))
    const months = ['2025-01','2025-02','2025-03','2025-04','2025-05','2025-06','2025-07','2025-08','2025-09','2025-10','2025-11','2025-12']
    // Budget varies slightly month to month (±15%) to look realistic
    const baseBudget = Math.round(allocated / 12 / 1000) * 1000
    const monthlyData = months.map((month, mi) => {
      const r3 = seededRand(city + month)
      const r4 = seededRand(city + month + 'b')
      // Budget: slight seasonal variation
      const budgetVariance = 0.88 + r4() * 0.24
      const monthBudget = Math.round(baseBudget * budgetVariance / 500) * 500
      // Spend: ramp up mid-year, dip in summer, spike in Q4
      const seasonalFactor = [0.55, 0.62, 0.78, 0.85, 0.72, 0.68, 0.74, 0.88, 0.95, 1.05, 1.12, 1.18][mi]
      const noise = 0.82 + r3() * 0.42
      const monthSpend = Math.round(monthBudget * seasonalFactor * noise / 500) * 500
      return { month, budget: monthBudget, spend: monthSpend }
    })
    const recentOrders = Array.from({ length: 8 }, (_, oi) => {
      const r5 = seededRand(city + 'order' + oi)
      const r6 = seededRand(city + 'amt' + oi)
      // Prices range ₹500 to ₹1,00,000 with log-normal-like distribution
      const raw = 500 + Math.round(r6() * r6() * 99500)
      const grandTotal = Math.round(raw / 50) * 50
      return {
        orderNumber: `ORD-${city.slice(0,3).toUpperCase()}-${1000 + oi}`,
        status: ['delivered','approved','processing','pending','shipped','delivered','pending_approval','cancelled'][oi % 8],
        grandTotal,
        itemCount: 1 + Math.floor(r5() * 8),
        branchName: `${city} Branch`,
        createdAt: new Date(2025, 9 + Math.floor(oi / 3), 1 + (oi * 4) % 28).toISOString(),
      }
    })
    return {
      _id: `branch_${i}`,
      branchName: `${city} Branch`,
      branchCode: `BR-${city.slice(0,3).toUpperCase()}`,
      city, state: 'India', gstin: null, contact: null,
      wallet: { balance: Math.round((allocated - used) * 0.1 / 1000) * 1000, holdAmount: 0 },
      users: [],
      recentOrders,
      stats: {
        budget: { allocated, used, available: allocated - used },
        totalSpend, committedSpend, totalOrders, pendingApprovals,
        ordersByStatus,
        invoices: { totalAmount: totalInvoice, paidAmount: paidInvoice, overdueAmount: overdueInvoice, overdue: overdueInvoice > 0 ? 2 : 0 },
        payments: { totalDue: totalInvoice, totalPaid: paidInvoice, totalOverdue: overdueInvoice },
        lifecycle, categories, monthlyData,
      },
    }
  })

  const totalAllocated = branches.reduce((s, b) => s + b.stats.budget.allocated, 0)
  const totalUsed = branches.reduce((s, b) => s + b.stats.budget.used, 0)
  const totalSpend = branches.reduce((s, b) => s + b.stats.totalSpend, 0)
  const totalOrders = branches.reduce((s, b) => s + b.stats.totalOrders, 0)
  const totalPending = branches.reduce((s, b) => s + b.stats.pendingApprovals, 0)
  const totalInvoice = branches.reduce((s, b) => s + b.stats.invoices.totalAmount, 0)
  const totalPaid = branches.reduce((s, b) => s + b.stats.invoices.paidAmount, 0)
  const totalOverdue = branches.reduce((s, b) => s + b.stats.invoices.overdueAmount, 0)
  const companyOrdersByStatus: Record<string, number> = {}
  branches.forEach(b => Object.entries(b.stats.ordersByStatus).forEach(([k, v]) => { companyOrdersByStatus[k] = (companyOrdersByStatus[k] ?? 0) + v }))
  const companyLifecycle = branches[0].stats.lifecycle.map((s, si) => ({
    stage: s.stage,
    count: branches.reduce((sum, b) => sum + (b.stats.lifecycle[si]?.count ?? 0), 0),
  }))
  const months = ['2025-01','2025-02','2025-03','2025-04','2025-05','2025-06','2025-07','2025-08','2025-09','2025-10','2025-11','2025-12']
  const companyMonthly = months.map((month, mi) => ({
    month,
    budget: branches.reduce((s, b) => s + (b.stats.monthlyData[mi]?.budget ?? 0), 0),
    spend: branches.reduce((s, b) => s + (b.stats.monthlyData[mi]?.spend ?? 0), 0),
  }))
  const recentOrders = branches.flatMap(b => b.recentOrders).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10)

  const hqRnd = seededRand('HQ-Generic')
  const hqAllocated = Math.round((hqRnd() * 3000000 + 1000000) / 1000) * 1000
  const hqUsed = Math.round(hqAllocated * (0.5 + hqRnd() * 0.45) / 1000) * 1000
  const hqSpend = hqUsed
  const hqCommitted = Math.round(hqAllocated * (0.03 + hqRnd() * 0.05) / 1000) * 1000
  const hqOrders = Math.round(30 + hqRnd() * 80)
  const hqPending = Math.round(hqRnd() * 5)
  const hqInvoiceTotal = Math.round(hqSpend * 0.9 / 1000) * 1000
  const hqInvoicePaid = Math.round(hqInvoiceTotal * (0.65 + hqRnd() * 0.3) / 1000) * 1000
  const hqInvoiceOverdue = Math.round((hqInvoiceTotal - hqInvoicePaid) * hqRnd() * 0.35 / 1000) * 1000
  const hqRawCats = GENERIC_CATEGORIES.map(name => {
    const r = seededRand('HQ' + name); const amount = Math.round(hqSpend * (0.04 + r() * 0.16) / 1000) * 1000
    return { name, amount, pct: 0 }
  })
  const hqCatTotal = hqRawCats.reduce((s, c) => s + c.amount, 0) || 1
  const hqCategories = hqRawCats.map(c => ({ ...c, pct: Math.round(c.amount / hqCatTotal * 100) }))
  const hqBaseCount = Math.round(20 + hqRnd() * 60)
  const hqLifecycle = [
    { stage: 'PR Raised', count: hqBaseCount },
    { stage: 'Approved', count: Math.round(hqBaseCount * 0.92) },
    { stage: 'PO Issued', count: Math.round(hqBaseCount * 0.85) },
    { stage: 'GRN Received', count: Math.round(hqBaseCount * 0.77) },
    { stage: 'Invoice Processed', count: Math.round(hqBaseCount * 0.71) },
    { stage: 'Payment Released', count: Math.round(hqBaseCount * 0.65) },
  ]
  const hqMonths = ['2025-01','2025-02','2025-03','2025-04','2025-05','2025-06','2025-07','2025-08','2025-09','2025-10','2025-11','2025-12']
  const hqBaseBudget = Math.round(hqAllocated / 12 / 1000) * 1000
  const hqMonthlyData = hqMonths.map((month, mi) => {
    const r3 = seededRand('HQ' + month); const r4 = seededRand('HQ' + month + 'b')
    const monthBudget = Math.round(hqBaseBudget * (0.88 + r4() * 0.24) / 500) * 500
    const seasonal = [0.5, 0.6, 0.75, 0.82, 0.7, 0.65, 0.72, 0.85, 0.92, 1.02, 1.1, 1.15][mi]
    return { month, budget: monthBudget, spend: Math.round(monthBudget * seasonal * (0.8 + r3() * 0.44) / 500) * 500 }
  })
  const hqRecentOrders = Array.from({ length: 8 }, (_, oi) => {
    const r5 = seededRand('HQ-order' + oi); const r6 = seededRand('HQ-amt' + oi)
    return {
      orderNumber: `ORD-HQ-${1000 + oi}`,
      status: ['delivered','approved','processing','pending','shipped','delivered','pending_approval','cancelled'][oi % 8],
      grandTotal: Math.round((500 + r6() * r6() * 99500) / 50) * 50,
      itemCount: 1 + Math.floor(r5() * 8),
      branchName: 'Headquarters',
      createdAt: new Date(2025, 9 + Math.floor(oi / 3), 1 + (oi * 4) % 28).toISOString(),
    }
  })
  const hqStats = {
    budget: { allocated: hqAllocated, used: hqUsed, available: hqAllocated - hqUsed },
    totalSpend: hqSpend, committedSpend: hqCommitted, totalOrders: hqOrders, pendingApprovals: hqPending,
    ordersByStatus: {
      delivered: Math.round(hqOrders * 0.42), approved: Math.round(hqOrders * 0.15),
      processing: Math.round(hqOrders * 0.13), shipped: Math.round(hqOrders * 0.1),
      pending: Math.round(hqOrders * 0.08), pending_approval: hqPending, cancelled: Math.round(hqOrders * 0.05),
    },
    invoices: { totalAmount: hqInvoiceTotal, paidAmount: hqInvoicePaid, overdueAmount: hqInvoiceOverdue, overdue: hqInvoiceOverdue > 0 ? 2 : 0 },
    payments: { totalDue: hqInvoiceTotal, totalPaid: hqInvoicePaid, totalOverdue: hqInvoiceOverdue },
    lifecycle: hqLifecycle, categories: hqCategories, monthlyData: hqMonthlyData,
  }

  return {
    company: { companyName: CONFIG.companyName, logoUrl: null },
    headquarters: {
      companyName: CONFIG.companyName, city: 'Mumbai', state: 'Maharashtra',
      gstin: null, contact: null, logoUrl: null,
      wallet: { balance: Math.round((hqAllocated - hqUsed) * 0.1 / 1000) * 1000, holdAmount: 0 },
      users: [], recentOrders: hqRecentOrders,
      stats: hqStats,
    },
    companyStats: {
      totalOrders, ordersByStatus: companyOrdersByStatus, totalSpend,
      committedSpend: branches.reduce((s, b) => s + b.stats.committedSpend, 0),
      pendingApprovals: totalPending,
      monthlyData: companyMonthly,
      budget: { allocated: totalAllocated, used: totalUsed, available: totalAllocated - totalUsed },
      invoices: { totalAmount: totalInvoice, paidAmount: totalPaid, overdueAmount: totalOverdue, overdue: totalOverdue > 0 ? 3 : 0 },
      payments: { totalDue: totalInvoice, totalPaid: totalPaid, totalOverdue },
      lifecycle: companyLifecycle,
    },
    branches,
    recentOrders,
  }
}

const DEMO_DATA = buildDemoData()

interface LiveBranch {
  _id: string
  branchName: string
  branchCode: string
  city: string | null
  state: string | null
  gstin: string | null
  contact: { email?: string; phone?: string; primaryContact?: string } | null
  wallet: { balance: number; holdAmount: number }
  users: { name: string; email: string; role: string; lastLogin: string | null }[]
  recentOrders: { orderNumber: string; status: string; grandTotal: number; itemCount: number; branchName: string; createdAt: string }[]
  stats: {
    budget: { allocated: number; used: number; available: number }
    totalSpend: number
    committedSpend: number
    totalOrders: number
    pendingApprovals: number
    ordersByStatus: Record<string, number>
    invoices: { overdueAmount: number; overdue: number; totalAmount: number; paidAmount: number }
    payments: { totalDue: number; totalPaid: number; totalOverdue: number }
    lifecycle: { stage: string; count: number }[]
    categories: { name: string; amount: number; pct: number }[]
    monthlyData: { month: string; budget: number; spend: number }[]
  }
}
interface LiveHeadquarters {
  companyName: string
  city: string | null
  state: string | null
  gstin: string | null
  contact: { email?: string; phone?: string; primaryContact?: string } | null
  logoUrl: string | null
  wallet: { balance: number; holdAmount: number }
  users: { name: string; email: string; role: string; lastLogin: string | null }[]
  recentOrders: { orderNumber: string; status: string; grandTotal: number; itemCount: number; branchName: string; createdAt: string }[]
  stats: LiveBranch['stats']
}
interface LiveData {
  headquarters: LiveHeadquarters
  company: { companyName: string; logoUrl: string | null }
  companyStats: {
    totalOrders: number
    ordersByStatus: Record<string, number>
    totalSpend: number
    committedSpend: number
    pendingApprovals: number
    monthlyData: { month: string; budget: number; spend: number }[]
    budget: { allocated: number; used: number; available: number }
    invoices: { totalAmount: number; paidAmount: number; overdueAmount: number; overdue?: number }
    payments: { totalDue: number; totalPaid: number; totalOverdue: number }
    lifecycle: { stage: string; count: number }[]
  }
  branches: LiveBranch[]
  recentOrders: { orderNumber: string; status: string; grandTotal: number; itemCount: number; branchName: string; createdAt: string }[]
}

function CXOClientDashboardInner() {
  const [current, setCurrent] = useState<string>('all')
  type TabKey = 'all' | 'hq' | `bu_${number}`
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [periodOpen, setPeriodOpen] = useState(false)
  const [locationOpen, setLocationOpen] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState('all_time')
  const [selectedLocation, setSelectedLocation] = useState('All Locations')
  const [animating, setAnimating] = useState(true)
  const [visibleSections, setVisibleSections] = useState<number[]>([])
  const [showLoader, setShowLoader] = useState(false)
  const entranceTimers = useRef<number[]>([])
  const liveData = DEMO_DATA

  const startEntrance = (withLoader = false) => {
    entranceTimers.current.forEach(clearTimeout)
    entranceTimers.current = []
    setAnimating(true)
    setVisibleSections([])
    if (withLoader) setShowLoader(true)
    const loaderDuration = withLoader ? 600 : 80
    const start = window.setTimeout(() => {
      setShowLoader(false)
      const timers = [0, 1, 2, 3, 4, 5, 6].map((i) =>
        window.setTimeout(() => setVisibleSections(prev => [...prev, i]), i * 150)
      )
      const done = window.setTimeout(() => setAnimating(false), 1200)
      entranceTimers.current.push(...timers, done)
    }, loaderDuration)
    entranceTimers.current.push(start)
  }

  const PERIODS: { key: string; label: string }[] = [
    { key: 'FY 2025-26 · Q1', label: 'FY 2025-26 · Q1' },
    { key: 'FY 2025-26 · Q2', label: 'FY 2025-26 · Q2' },
    { key: 'FY 2025-26 · Q3', label: 'FY 2025-26 · Q3' },
    { key: 'FY 2025-26 · Q4', label: 'FY 2025-26 · Q4' },
    { key: 'FY 2024-25 · Full Year', label: 'FY 2024-25 · Full Year' },
  ]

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

  const selectedPeriodLabel = PERIODS.find(p => p.key === selectedPeriod)?.label ?? selectedPeriod

  const g4sPal: BrandPalette = TRADENXT_PALETTE

  const getLiveBranchPalette = (idx: number): BrandPalette => getBranchPalette(idx)

  // Dynamic per-current values
  const isAll = isAllView(current)
  const isHQ = current === 'hq'
  const liveBranchIdx = (isAll || isHQ) ? -1 : parseInt(current.replace('bu_', ''))
  const HQ_PALETTE: BrandPalette = {
    accent: '#7c3aed',
    bg: 'rgba(124,58,237,0.06)',
    border: 'rgba(124,58,237,0.35)',
    text: '#4c1d95',
    allColors: ['#7c3aed', '#a78bfa'],
  }
  const buPalette = isAll ? g4sPal : isHQ ? HQ_PALETTE : getLiveBranchPalette(liveBranchIdx)
  const chartColors = [TRADENXT_CYAN, TRADENXT_PURPLE, '#0891b2', '#6366f1', '#22d3ee', '#c084fc', '#f59e0b', '#10b981', '#ef4444', '#f97316', '#14b8a6']
  const buBg = buPalette.bg
  const buText = buPalette.text
  const buBorder = buPalette.border
  const hq = liveData?.headquarters

  // HQ branch-shaped object — always defined when isHQ, safe defaults if hq missing
  const hqBranch = {
    _id: 'hq',
    branchName: 'Headquarters',
    branchCode: null,
    city: hq?.city ?? null,
    state: hq?.state ?? null,
    gstin: hq?.gstin ?? null,
    contact: hq?.contact ?? null,
    wallet: hq?.wallet ?? { balance: 0, holdAmount: 0 },
    users: hq?.users ?? [],
    recentOrders: hq?.recentOrders ?? [],
    stats: hq?.stats ?? {
      budget: { allocated: 0, used: 0, available: 0 },
      totalSpend: 0, committedSpend: 0, totalOrders: 0, pendingApprovals: 0,
      ordersByStatus: {}, invoices: { overdueAmount: 0, overdue: 0, totalAmount: 0, paidAmount: 0 },
      payments: { totalDue: 0, totalPaid: 0, totalOverdue: 0 },
      lifecycle: [], categories: [], monthlyData: [],
    },
  }

  // availableLocations — derived from live branch data only
  const availableLocations = (isAll || isHQ)
    ? ['All Locations']
    : ['All Locations', ...Array.from(new Set(
        (liveData?.branches[liveBranchIdx]?.stats.categories ?? []).map((c: any) => c.name)
      ))]

  // ── All-view includes HQ as a branch ──
  const allBranches = [hqBranch, ...liveData.branches]

  if (false) return null // no loading state needed for demo

  return (
    <div className="min-h-screen flex transition-all duration-700 ease-in-out" style={{ background: isAll
      ? `radial-gradient(ellipse at 80% 0%, ${g4sPal.accent}12, transparent 40%), #ffffff`
      : `radial-gradient(ellipse at 80% 0%, ${buPalette.accent}15, transparent 50%), radial-gradient(ellipse at 10% 100%, ${buPalette.accent}10, transparent 50%), #f8fafc`,
      fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[268px] flex flex-col transform transition-all duration-500 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          background: '#ffffff',
          borderRight: `1px solid rgba(0,0,0,0.07)`,
          boxShadow: '4px 0 24px rgba(0,0,0,0.06)',
        }}
      >
        {/* ── Header: Logo + collapse ── */}
        <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: '1px solid rgba(0,0,0,0.07)' }}>
          <div className="flex items-center gap-2.5">
            <img src={tradenxtLogoDark} alt="TradeNXT™" className="h-7 w-auto object-contain" />
            <div className="h-4 w-px bg-slate-200" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">CXO Cockpit</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="11 17 6 12 11 7" /><polyline points="18 17 13 12 18 7" />
            </svg>
          </button>
        </div>

        {/* ── Company identity card ── */}
        <div className="mx-3 mt-3 mb-1 rounded-xl p-3" style={{ background: `${TRADENXT_CYAN}0d`, border: `1px solid ${TRADENXT_CYAN}30` }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-white shadow-sm" style={{ background: '#fff' }}>
              <img src={genericCompanyLogo} alt={CONFIG.companyName} style={{ width: '100%', height: '100%', objectFit: 'cover', padding: 0 }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-extrabold text-slate-800 truncate leading-tight">{liveData?.company.companyName ?? CONFIG.companyName}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Enterprise Account</p>
            </div>
          </div>
          {/* Company-level KPI strip */}
          {liveData && (
            <div className="grid grid-cols-3 gap-1.5 mt-3 pt-2.5" style={{ borderTop: `1px solid ${TRADENXT_CYAN}25` }}>
              {[
                { label: 'Branches', value: liveData.branches.length },
                { label: 'Orders', value: liveData.companyStats.totalOrders },
                { label: 'Pending', value: liveData.companyStats.pendingApprovals, alert: liveData.companyStats.pendingApprovals > 0 },
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <p className="text-[15px] font-black leading-tight" style={{ color: stat.alert ? '#ef4444' : TRADENXT_DARK }}>{stat.value}</p>
                  <p className="text-[9px] text-slate-400 uppercase tracking-wide">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5 scrollbar-hide">
          {/* All / Overview */}
          <div className="px-2 pt-2 pb-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Overview</p>
          </div>
          <button
            onClick={() => { if ('all' === current) return; setCurrent('all'); setSelectedLocation('All Locations'); startEntrance(true) }}
            className="group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[12px] font-semibold transition-all duration-200 relative"
            style={{
              background: current === 'all' ? `${TRADENXT_CYAN}12` : 'transparent',
              color: current === 'all' ? TRADENXT_DARK : '#64748b',
              borderLeft: current === 'all' ? `3px solid ${TRADENXT_CYAN}` : '3px solid transparent',
            }}
          >
            <span className="w-8 h-8 rounded-lg flex-shrink-0 overflow-hidden shadow-sm" style={{ border: `1px solid ${TRADENXT_CYAN}40`, background: '#fff' }}>
              <img src={genericCompanyLogo} alt={CONFIG.companyName} style={{ width: '100%', height: '100%', objectFit: 'cover', padding: 0 }} />
            </span>
            <div className="flex-1 min-w-0 text-left">
              <p className="truncate leading-tight">All Branches</p>
              {liveData && <p className="text-[10px] font-normal text-slate-400 leading-tight">{liveData.branches.length} branches · group view</p>}
            </div>
            {current === 'all' && (
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 animate-pulse" style={{ background: TRADENXT_CYAN }} />
            )}
          </button>

          {/* Headquarters */}
          <div className="px-2 pt-3 pb-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Headquarters</p>
          </div>
          <button
            onClick={() => { if ('hq' === current) return; setCurrent('hq'); setSelectedLocation('All Locations'); startEntrance(true) }}
            className="group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[12px] font-semibold transition-all duration-200 relative"
            style={{
              background: current === 'hq' ? `${HQ_PALETTE.accent}12` : 'transparent',
              color: current === 'hq' ? TRADENXT_DARK : '#64748b',
              borderLeft: current === 'hq' ? `3px solid ${HQ_PALETTE.accent}` : '3px solid transparent',
            }}
          >
            <span className="w-8 h-8 rounded-lg flex-shrink-0 overflow-hidden shadow-sm" style={{ border: `1px solid ${HQ_PALETTE.accent}40`, background: HQ_PALETTE.accent }}>
              <img src={headquarterLogo} alt="HQ" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '3px' }} />
            </span>
            <div className="flex-1 min-w-0 text-left">
              <p className="truncate leading-tight">Headquarters</p>
              {liveData && <p className="text-[10px] font-normal text-slate-400 leading-tight">{liveData.company.companyName}</p>}
            </div>
            {current === 'hq' && (
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 animate-pulse" style={{ background: HQ_PALETTE.accent }} />
            )}
          </button>

          {/* Branches */}
          <div className="px-2 pt-3 pb-1 flex items-center justify-between">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Branches</p>
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">{(liveData?.branches ?? []).length}</span>
          </div>

          {(liveData?.branches ?? []).map((branch, kIdx) => {
            const k = `bu_${kIdx}`
            const kPal = getLiveBranchPalette(kIdx)
            const isActive = current === k
            const allocated = branch.stats.budget.allocated
            const used = branch.stats.budget.used
            const pct = allocated > 0 ? Math.round(used / allocated * 100) : 0
            const over = used > allocated
            const totalOrders = branch.stats.totalOrders
            const pending = branch.stats.pendingApprovals
            const location = [branch.city, branch.state].filter(Boolean).join(', ')
            return (
              <button
                key={branch._id}
                onClick={() => { if (k === current) return; setCurrent(k); setSelectedLocation('All Locations'); startEntrance(true) }}
                className="group w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-[12px] font-semibold transition-all duration-200"
                style={{
                  background: isActive ? `${kPal.accent}12` : 'transparent',
                  color: isActive ? TRADENXT_DARK : '#64748b',
                  borderLeft: isActive ? `3px solid ${kPal.accent}` : '3px solid transparent',
                }}
              >
                <span className="w-8 h-8 rounded-lg flex-shrink-0 overflow-hidden shadow-sm mt-0.5" style={{ border: `1px solid ${kPal.accent}40`, background: kPal.accent }}>
                  <img src={locationLogo} alt={branch.branchName} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '2px' }} />
                </span>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate leading-tight text-[12px]">{branch.branchName}</p>
                    <span className="text-[10px] font-bold flex-shrink-0 px-1.5 py-0.5 rounded-full"
                      style={over
                        ? { background: 'rgba(220,38,38,0.1)', color: '#dc2626' }
                        : { background: 'rgba(5,150,105,0.1)', color: '#059669' }
                      }>{pct}%</span>
                  </div>
                  {location && <p className="text-[10px] font-normal text-slate-400 leading-tight truncate">{location}</p>}
                  {/* Budget utilization bar */}
                  <div className="mt-1.5 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.07)' }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${Math.min(pct, 100)}%`, background: over ? '#ef4444' : kPal.accent }} />
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[9px] text-slate-400">{totalOrders} orders</span>
                    {pending > 0 && (
                      <span className="text-[9px] font-bold" style={{ color: '#f97316' }}>{pending} pending</span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </nav>

        {/* ── Footer: User + Sign Out ── */}
        <div className="px-3 py-3" style={{ borderTop: '1px solid rgba(0,0,0,0.07)' }}>
          {/* Budget health summary */}
          {liveData && (() => {
            const overBudgetCount = liveData.branches.filter(b => b.stats.budget.used > b.stats.budget.allocated).length
            const totalAllocated = liveData.companyStats.budget.allocated
            const totalUsed = liveData.companyStats.budget.used
            const overallPct = totalAllocated > 0 ? Math.round(totalUsed / totalAllocated * 100) : 0
            return (
              <div className="mb-3 px-3 py-2.5 rounded-xl" style={{ background: overBudgetCount > 0 ? 'rgba(239,68,68,0.06)' : 'rgba(5,150,105,0.06)', border: `1px solid ${overBudgetCount > 0 ? 'rgba(239,68,68,0.2)' : 'rgba(5,150,105,0.2)'}` }}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold" style={{ color: overBudgetCount > 0 ? '#dc2626' : '#059669' }}>
                    {overBudgetCount > 0 ? `${overBudgetCount} branch${overBudgetCount > 1 ? 'es' : ''} over budget` : 'Budget on track'}
                  </span>
                  <span className="text-[10px] font-bold" style={{ color: overallPct > 100 ? '#dc2626' : '#059669' }}>{overallPct}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.08)' }}>
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(overallPct, 100)}%`, background: overallPct > 100 ? '#ef4444' : '#059669' }} />
                </div>
              </div>
            )
          })()}
          {/* User row */}
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl">
            <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 shadow-sm" style={{ border: '1px solid rgba(0,0,0,0.08)', background: '#fff' }}>
              <img src={logoCFO} alt="CXO" style={{ width: '100%', height: '100%', objectFit: 'cover', padding: 0 }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-bold text-slate-700 truncate leading-tight">CXO Dashboard</p>
              <p className="text-[10px] text-slate-400 truncate leading-tight">{liveData?.company.companyName ?? CONFIG.companyName}</p>
            </div>
            <a
              href={`${import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'}/client-login?loginType=cxo`}
              className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-slate-400 hover:text-red-500 flex-shrink-0"
              title="Sign Out"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 min-h-screen flex flex-col transition-all duration-300 ease-in-out ${sidebarOpen ? 'ml-[268px]' : 'ml-0'}`}>
        {/* Header */}
        <header className="sticky top-0 z-30 transition-all duration-500 backdrop-blur-xl"
          style={{ background: isAll ? `${g4sPal.accent}18` : `${buPalette.accent}14`, borderBottom: `1px solid ${isAll ? g4sPal.border : buBorder}`, boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>

          {/* ── Top bar: logo + title + controls ── */}
          <div className="flex items-center gap-4 px-4 lg:px-6 h-[72px]">

            {/* Hamburger — only when sidebar closed */}
            {!sidebarOpen && (
              <button onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl hover:bg-black/5 transition-colors flex-shrink-0"
                style={{ color: isAll ? TRADENXT_DARK : buText }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
            )}

            {/* Logo / avatar */}
            <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 shadow-sm border-2"
              style={{ borderColor: isAll ? 'rgba(255,255,255,0.5)' : buBorder, background: '#fff' }}>
              {isAll
                ? <img src={genericCompanyLogo} alt={CONFIG.companyName} style={{ width: '100%', height: '100%', objectFit: 'cover', padding: 0 }} />
                : isHQ
                ? <div style={{ width: '100%', height: '100%', background: HQ_PALETTE.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src={headquarterLogo} alt="HQ" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }} />
                  </div>
                : <div style={{ width: '100%', height: '100%', background: buPalette.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src={isHQ ? headquarterLogo : locationLogo} alt={isHQ ? 'HQ' : liveData?.branches[liveBranchIdx]?.branchName ?? ''} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '5px' }} />
                  </div>
              }
            </div>

            {/* Title + breadcrumb + meta */}
            <div className="flex-1 min-w-0">
              {/* Breadcrumb */}
              {(!isAll && !isHQ) && (
                <div className="flex items-center gap-1 mb-0.5">
                  <button onClick={() => { setCurrent('all'); setSelectedLocation('All Locations'); startEntrance(true) }}
                    className="text-[11px] font-medium hover:underline transition-colors"
                    style={{ color: isAll ? `${TRADENXT_DARK}66` : `${buText}88` }}>
                    {liveData?.company.companyName ?? CONFIG.companyName}
                  </button>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: isAll ? `${TRADENXT_DARK}44` : `${buText}55`, flexShrink: 0 }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>
              )}
              {isHQ && (
                <div className="flex items-center gap-1 mb-0.5">
                  <button onClick={() => { setCurrent('all'); setSelectedLocation('All Locations'); startEntrance(true) }}
                    className="text-[11px] font-medium hover:underline transition-colors"
                    style={{ color: `${buText}88` }}>
                    {liveData?.company.companyName ?? CONFIG.companyName}
                  </button>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: `${buText}55`, flexShrink: 0 }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>
              )}
              <h1 className="text-xl font-extrabold truncate leading-tight" style={{ color: isAll ? TRADENXT_DARK : buText }}>
                {isAll ? (liveData?.company.companyName ?? CONFIG.companyName) : isHQ ? 'Headquarters' : liveData?.branches[liveBranchIdx]?.branchName ?? current}
              </h1>
              <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                {isAll
                  ? <span className="text-[11px]" style={{ color: `${TRADENXT_DARK}77` }}>{liveData?.branches.length ?? 0} branches · enterprise view</span>
                  : isHQ
                  ? (() => {
                      const loc = [hq?.city, hq?.state].filter(Boolean).join(', ')
                      return (
                        <>
                          {loc && <span className="text-[11px]" style={{ color: `${buText}88` }}>📍 {loc}</span>}
                          {hq?.gstin && <span className="text-[12px]" style={{ color: `${buText}99` }}>GST: <span className="font-mono font-semibold" style={{ color: buText }}>{hq.gstin}</span></span>}
                        </>
                      )
                    })()
                  : (() => {
                      const br = liveData?.branches[liveBranchIdx]
                      if (!br) return null
                      const loc = [br.city, br.state].filter(Boolean).join(', ')
                      return (
                        <>
                          {br.branchCode && <span className="text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ background: `${buText}15`, color: `${buText}99` }}>{br.branchCode}</span>}
                          {loc && <span className="text-[11px]" style={{ color: `${buText}88` }}>📍 {loc}</span>}
                          {br.gstin && <span className="text-[12px]" style={{ color: `${buText}99` }}>GST: <span className="font-mono font-semibold" style={{ color: buText }}>{br.gstin}</span></span>}
                        </>
                      )
                    })()
                }
              </div>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Live badge */}
              <span className="hidden sm:flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-full" style={{ color: '#dc2626' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />LIVE
              </span>

              {/* KPI chips — all view */}
              {isAll && liveData && (
                <div className="hidden lg:flex items-center gap-1.5">
                  {[
                    { label: 'Budget', value: `₹${(liveData.companyStats.budget.allocated/100000).toFixed(0)}L`, color: TRADENXT_CYAN },
                    { label: 'Spend', value: `₹${(liveData.companyStats.totalSpend/100000).toFixed(0)}L`, color: liveData.companyStats.totalSpend > liveData.companyStats.budget.allocated ? '#ef4444' : '#059669' },
                    { label: 'Orders', value: String(liveData.companyStats.totalOrders), color: TRADENXT_PURPLE },
                    ...(liveData.companyStats.pendingApprovals > 0 ? [{ label: 'Pending', value: String(liveData.companyStats.pendingApprovals), color: '#f97316' }] : []),
                  ].map((chip, i) => (
                    <span key={i} className="text-[11px] font-bold px-2.5 py-1 rounded-lg"
                      style={{ background: `${chip.color}15`, color: chip.color, border: `1px solid ${chip.color}30` }}>
                      {chip.label}: {chip.value}
                    </span>
                  ))}
                </div>
              )}

              {/* KPI chips — HQ / branch view */}
              {!isAll && (isHQ ? hq : liveData?.branches[liveBranchIdx]) && (() => {
                const bs = isHQ ? hq!.stats : liveData!.branches[liveBranchIdx].stats
                const spendPct = bs.budget.allocated > 0 ? Math.round(bs.totalSpend / bs.budget.allocated * 100) : 0
                const over = bs.totalSpend > bs.budget.allocated
                return (
                  <div className="hidden lg:flex items-center gap-1.5">
                    {[
                      { label: 'Spend', value: `${spendPct}%`, color: over ? '#ef4444' : '#059669' },
                      { label: 'Orders', value: String(bs.totalOrders), color: TRADENXT_PURPLE },
                      ...(bs.pendingApprovals > 0 ? [{ label: 'Pending', value: String(bs.pendingApprovals), color: '#f97316' }] : []),
                      ...(bs.invoices.overdueAmount > 0 ? [{ label: 'Overdue', value: `₹${(bs.invoices.overdueAmount/100000).toFixed(0)}L`, color: '#ef4444' }] : []),
                    ].map((chip, i) => (
                      <span key={i} className="text-[11px] font-bold px-2.5 py-1 rounded-lg"
                        style={{ background: `${chip.color}15`, color: chip.color, border: `1px solid ${chip.color}30` }}>
                        {chip.label}: {chip.value}
                      </span>
                    ))}
                  </div>
                )
              })()}

              {/* Period selector */}
              <div className="relative" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => { setPeriodOpen(p => !p); setLocationOpen(false) }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold transition-all"
                  style={{ color: isAll ? TRADENXT_DARK : buText, background: 'rgba(255,255,255,0.6)', border: `1px solid ${isAll ? 'rgba(0,0,0,0.12)' : buBorder}` }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  {selectedPeriodLabel}
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                {periodOpen && (
                  <div className="absolute right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-50 min-w-[180px]">
                    {PERIODS.map(p => (
                      <button key={p.key} onClick={() => { setSelectedPeriod(p.key); setPeriodOpen(false); startEntrance(true) }}
                        className="w-full text-left px-4 py-2.5 text-[12px] hover:bg-slate-50 transition-colors flex items-center gap-2"
                        style={{ color: p.key === selectedPeriod ? TRADENXT_CYAN : '#374151', fontWeight: p.key === selectedPeriod ? 700 : 500 }}>
                        <span className="w-3.5 text-center">{p.key === selectedPeriod ? '✓' : ''}</span>{p.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Branch tab rail with logos ── */}
          <div className="flex items-end px-4 lg:px-6 overflow-x-auto scrollbar-hide gap-0.5"
            style={{ borderTop: `1px solid ${isAll ? g4sPal.border : buBorder}44` }}>
            {[{ k: 'all', label: liveData?.company.companyName ?? CONFIG.companyName }, { k: 'hq', label: 'Headquarters' }].concat(
              (liveData?.branches ?? []).map((b, i) => ({ k: `bu_${i}`, label: b.branchName }))
            ).map(({ k, label }) => {
              const isActive = current === k
              const kIdx = k === 'all' || k === 'hq' ? -1 : parseInt(k.replace('bu_', ''))
              const kPal = k === 'all' ? g4sPal : k === 'hq' ? HQ_PALETTE : getLiveBranchPalette(kIdx)
              const branchStats = k !== 'all' && liveData ? liveData.branches[kIdx]?.stats : null
              const over = branchStats ? branchStats.totalSpend > branchStats.budget.allocated : false
              return (
                <button
                  key={k}
                  onClick={() => { if (k === current) return; setCurrent(k); setSelectedLocation('All Locations'); startEntrance(true) }}
                  className="relative flex items-center gap-2 px-4 py-2.5 text-[12px] font-semibold whitespace-nowrap transition-all duration-200 rounded-t-xl"
                  style={{
                    color: isActive ? (isAll ? TRADENXT_DARK : buText) : isAll ? `${TRADENXT_DARK}66` : `${buText}77`,
                    background: isActive ? 'rgba(255,255,255,0.55)' : 'transparent',
                    boxShadow: isActive ? `inset 0 -3px 0 0 ${kPal.accent}` : 'none',
                  }}
                >
                  {/* Logo thumbnail */}
                  <span className="w-[26px] h-[26px] rounded-lg flex-shrink-0 overflow-hidden"
                    style={{ border: `1.5px solid ${isActive ? kPal.accent : 'rgba(0,0,0,0.1)'}`, background: k === 'all' ? '#fff' : kPal.accent }}>
                    {k === 'all'
                      ? <img src={genericCompanyLogo} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover', padding: 0 }} />
                      : k === 'hq'
                      ? <img src={headquarterLogo} alt={label} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '2px' }} />
                      : <img src={locationLogo} alt={label} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '2px' }} />
                    }
                  </span>
                  {label}
                  {over && <span className="text-[9px] font-black text-red-500">▲</span>}
                  {branchStats && branchStats.pendingApprovals > 0 && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-600 leading-none">
                      {branchStats.pendingApprovals}
                    </span>
                  )}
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
            if (isAll) {
              // ── ALL VIEW: hero cards ──
              const cs = liveData?.companyStats
              const budgetAllocated = cs?.budget.allocated ?? 0
              const budgetUsed = cs?.budget.used ?? 0
              const budgetAvailable = cs?.budget.available ?? 0
              const totalSpend = cs?.totalSpend ?? 0
              const committedSpend = cs?.committedSpend ?? 0
              const spendPct = budgetAllocated > 0 ? Math.round(totalSpend / budgetAllocated * 100) : 0
  const committedPct = budgetAllocated > 0 ? Math.round(committedSpend / budgetAllocated * 100) : 0
              const overdueAmt = cs?.invoices.overdueAmount ?? 0
              const overdueCount = cs?.invoices.overdue ?? 0
              const invoicePaidPct = cs?.invoices.totalAmount > 0 ? Math.round((cs?.invoices.paidAmount ?? 0) / cs.invoices.totalAmount * 100) : 0
              const pendingApprovals = cs?.pendingApprovals ?? 0
              const totalOrders = cs?.totalOrders ?? 0
              const overBudget = totalSpend > budgetAllocated
              const overBudgetBranches = allBranches.filter(b => b.stats.budget.used > b.stats.budget.allocated).length

              const heroCards = [
                {
                  label: 'Total Budget',
                  value: budgetAllocated.toLocaleString('en-IN'),
                  prefix: '₹',
                  sub1: `₹${budgetAvailable.toLocaleString('en-IN')} available`,
                  sub2: `₹${budgetUsed.toLocaleString('en-IN')} used`,
                  color: TRADENXT_CYAN,
                  bar: budgetAllocated > 0 ? Math.min(Math.round(budgetUsed / budgetAllocated * 100), 100) : 0,
                  barColor: TRADENXT_CYAN,
                  barLabel: `${Math.round(budgetUsed / (budgetAllocated || 1) * 100)}% utilised`,
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                    </svg>
                  ),
                },
                {
                  label: 'Total Spend',
                  value: totalSpend.toLocaleString('en-IN'),
                  prefix: '₹',
                  sub1: `${spendPct}% of budget utilised`,
                  sub2: `₹${committedSpend.toLocaleString('en-IN')} committed`,
                  color: overBudget ? '#dc2626' : '#059669',
                  bar: Math.min(spendPct, 100),
                  barColor: overBudget ? '#ef4444' : '#059669',
                  barLabel: overBudget ? `${spendPct - 100}% over budget` : `${100 - spendPct}% headroom`,
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                    </svg>
                  ),
                },
                {
                  label: 'Total Orders',
                  value: String(totalOrders),
                  prefix: '',
                  sub1: `${pendingApprovals} pending approval`,
                  sub2: `${Object.values(cs?.ordersByStatus ?? {}).reduce((s: number, v) => s + (v as number), 0)} across all statuses`,
                  color: TRADENXT_PURPLE,
                  bar: null,
                  barColor: '',
                  barLabel: '',
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>
                    </svg>
                  ),
                },
                {
                  label: 'Invoice Health',
                  value: `${invoicePaidPct}%`,
                  prefix: '',
                  sub1: `₹${(cs?.invoices.paidAmount ?? 0).toLocaleString('en-IN')} collected`,
                  sub2: overdueAmt > 0 ? `₹${overdueAmt.toLocaleString('en-IN')} overdue (${overdueCount})` : 'No overdue invoices',
                  color: invoicePaidPct >= 80 ? '#059669' : invoicePaidPct >= 50 ? '#f59e0b' : '#ef4444',
                  bar: invoicePaidPct,
                  barColor: invoicePaidPct >= 80 ? '#059669' : invoicePaidPct >= 50 ? '#f59e0b' : '#ef4444',
                  barLabel: `${overdueCount} overdue invoice${overdueCount !== 1 ? 's' : ''}`,
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
                    </svg>
                  ),
                },
              ]

              return (
                <div className="space-y-4">
                  {/* ── Hero KPI cards ── */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {heroCards.map((h, i) => (
                      <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
                        {/* Top accent bar */}
                        <div className="h-1" style={{ background: h.color }} />
                        <div className="p-5">
                          {/* Label + icon */}
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-[13px] font-bold text-gray-900">{h.label}</span>
                            <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                              style={{ background: `${h.color}15`, color: h.color }}>
                              {h.icon}
                            </span>
                          </div>
                          {/* Value */}
                          <div className="flex items-baseline gap-1 mb-1">
                            {h.prefix && <span className="text-lg font-bold" style={{ color: h.color }}>₹</span>}
                            <span className="text-[28px] font-black leading-none" style={{ color: h.color }}>
                              {h.prefix ? h.value : h.value}
                            </span>
                          </div>
                          {/* Sub lines */}
                          <p className="text-[11px] text-gray-500 font-medium leading-tight">{h.sub1}</p>
                          <p className="text-[10px] text-gray-400 leading-tight mt-0.5">{h.sub2}</p>
                          {/* Progress bar */}
                          {h.bar !== null && (
                            <div className="mt-3">
                              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                <div className="h-full rounded-full transition-all duration-700"
                                  style={{ width: `${h.bar}%`, background: h.barColor }} />
                              </div>
                              <p className="text-[10px] mt-1" style={{ color: h.barColor }}>{h.barLabel}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            }

            // ── BRANCH VIEW: Section 1 — Identity + KPIs + Team ──
            const branch = isHQ ? hqBranch : liveData?.branches[liveBranchIdx]
            if (!branch) return null
            const bs = branch.stats
            const budgetAlloc = bs.budget.allocated
            const budgetUsed = bs.budget.used
            const budgetAvail = bs.budget.available ?? (budgetAlloc - budgetUsed)
            const spendPct = budgetAlloc > 0 ? Math.round(bs.totalSpend / budgetAlloc * 100) : 0
            const overBudget = bs.totalSpend > budgetAlloc
            const invoicePaidPct = bs.invoices.totalAmount > 0 ? Math.round(bs.invoices.paidAmount / bs.invoices.totalAmount * 100) : 0
              const paymentCollectedPct = bs.payments.totalDue > 0 ? Math.round(bs.payments.totalPaid / bs.payments.totalDue * 100) : 0
            const centralAdmins = branch.users.filter(u => u.role === 'central_admin')
            const branchAdmins = branch.users.filter(u => u.role === 'branch_admin')

            const statusBadge = overBudget
              ? { label: '▲ Over Budget', bg: 'rgba(220,38,38,0.08)', border: '#fca5a5', color: '#dc2626' }
              : spendPct > 80
              ? { label: '⚠ High Utilisation', bg: 'rgba(245,158,11,0.08)', border: '#fcd34d', color: '#d97706' }
              : { label: '✓ Healthy', bg: 'rgba(5,150,105,0.08)', border: '#6ee7b7', color: '#059669' }

            const kpis = [
              {
                label: 'Budget Allocated', value: `₹${budgetAlloc.toLocaleString('en-IN')}`,
                sub: `₹${budgetAvail.toLocaleString('en-IN')} available`,
                color: buPalette.accent, bar: budgetAlloc > 0 ? Math.min(Math.round(budgetUsed / budgetAlloc * 100), 100) : 0,
                barColor: overBudget ? '#ef4444' : buPalette.accent,
              },
              {
                label: 'Total Spend', value: `₹${bs.totalSpend.toLocaleString('en-IN')}`,
                sub: `${spendPct}% of budget utilised`,
                color: overBudget ? '#ef4444' : '#059669', bar: Math.min(spendPct, 100),
                barColor: overBudget ? '#ef4444' : '#059669',
              },
              {
                label: 'Committed Spend', value: `₹${(bs.committedSpend ?? 0).toLocaleString('en-IN')}`,
                sub: 'Approved, not yet delivered',
                color: '#f59e0b', bar: null, barColor: '',
              },
              {
                label: 'Wallet Balance', value: `₹${branch.wallet.balance.toLocaleString('en-IN')}`,
                sub: branch.wallet.holdAmount > 0 ? `₹${branch.wallet.holdAmount.toLocaleString('en-IN')} on hold` : 'No holds',
                color: '#f0c571', bar: null, barColor: '',
              },
              {
                label: 'Total Orders', value: String(bs.totalOrders),
                sub: `${bs.pendingApprovals ?? 0} pending approval`,
                color: TRADENXT_PURPLE, bar: null, barColor: '',
              },
              {
                label: 'Invoice Collection', value: `${invoicePaidPct}%`,
                sub: `₹${bs.invoices.paidAmount.toLocaleString('en-IN')} of ₹${bs.invoices.totalAmount.toLocaleString('en-IN')}`,
                color: invoicePaidPct >= 80 ? '#059669' : invoicePaidPct >= 50 ? '#f59e0b' : '#ef4444',
                bar: invoicePaidPct, barColor: invoicePaidPct >= 80 ? '#059669' : invoicePaidPct >= 50 ? '#f59e0b' : '#ef4444',
              },
            ]

            return (
              <div className="space-y-3">
                {/* ── Identity card ── */}
                <div className="rounded-2xl p-5 flex items-center gap-5 flex-wrap shadow-sm"
                  style={{ background: `${buPalette.accent}10`, border: `1.5px solid ${buPalette.border}` }}>
                  {/* Avatar */}
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-md overflow-hidden"
                    style={{ background: buPalette.accent, border: `1.5px solid ${buPalette.border}` }}>
                    <img src={isHQ ? headquarterLogo : locationLogo} alt={branch.branchName} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }} />
                  </div>
                  {/* Name + location */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-xl font-black" style={{ color: buPalette.text }}>{branch.branchName}</h2>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full border"
                        style={{ background: statusBadge.bg, borderColor: statusBadge.border, color: statusBadge.color }}>
                        {statusBadge.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 mt-1 flex-wrap">
                      <span className="text-[12px] font-mono" style={{ color: `${buPalette.text}99` }}>{branch.branchCode}</span>
                      {(branch.city || branch.state) && (
                        <span className="text-[12px]" style={{ color: `${buPalette.text}99` }}>
                          📍 {[branch.city, branch.state].filter(Boolean).join(', ')}
                        </span>
                      )}
                      {branch.gstin && (
                        <span className="text-[12px]" style={{ color: `${buPalette.text}99` }}>
                          GST: <span className="font-mono font-semibold" style={{ color: buPalette.text }}>{branch.gstin}</span>
                        </span>
                      )}
                      {branch.contact?.email && (
                        <span className="text-[12px]" style={{ color: `${buPalette.text}99` }}>✉ {branch.contact.email}</span>
                      )}
                      {branch.contact?.phone && (
                        <span className="text-[12px]" style={{ color: `${buPalette.text}99` }}>📞 {branch.contact.phone}</span>
                      )}
                    </div>
                  </div>
                  {/* Overdue alert pill */}
                  {bs.invoices.overdueAmount > 0 && (
                    <div className="flex-shrink-0 text-right">
                      <p className="text-[10px] font-semibold text-red-400 uppercase tracking-wider">Overdue</p>
                      <p className="text-lg font-black text-red-600">₹{bs.invoices.overdueAmount.toLocaleString('en-IN')}</p>
                      <p className="text-[10px] text-red-400">{bs.invoices.overdue ?? 0} invoice{(bs.invoices.overdue ?? 0) !== 1 ? 's' : ''}</p>
                    </div>
                  )}
                </div>

                {/* ── 6 KPI cards ── */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {kpis.map((k, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex flex-col gap-1.5"
                      style={{ borderTop: `3px solid ${k.color}` }}>
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider leading-tight">{k.label}</span>
                      <div className="text-[22px] font-black leading-tight" style={{ color: k.color }}>{k.value}</div>
                      <div className="text-[10px] text-gray-400 leading-tight">{k.sub}</div>
                      {k.bar !== null && (
                        <div className="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${k.bar}%`, background: k.barColor }} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* ── Team strip ── */}
                {branch.users.length > 0 && (
                  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">Branch Team</p>
                    <div className="flex items-center gap-3 flex-wrap">
                      {[...centralAdmins, ...branchAdmins].map((u, i) => {
                        const initials = u.name.split(' ').filter(Boolean).map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)
                        const isCA = u.role === 'central_admin'
                        const roleColor = isCA ? buPalette.accent : '#8b5cf6'
                        const lastLoginStr = u.lastLogin
                          ? new Date(u.lastLogin).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })
                          : 'Never'
                        return (
                          <div key={i} className="flex items-center gap-2.5 px-3 py-2 rounded-xl border bg-gray-50"
                            style={{ borderColor: `${roleColor}33` }}>
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-black flex-shrink-0"
                              style={{ background: roleColor }}>
                              {initials}
                            </div>
                            <div>
                              <p className="text-[12px] font-bold text-gray-800 leading-tight">{u.name}</p>
                              <p className="text-[10px] leading-tight" style={{ color: roleColor }}>
                                {isCA ? 'Central Admin' : 'Branch Admin'}
                              </p>
                              <p className="text-[10px] text-gray-400 leading-tight">Last login: {lastLoginStr}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )
          })()}
          </div>
          {/* Budget vs Spend + Category Split row */}
          <div style={sectionStyle(1)}>
          {(() => {
            // ── BRANCH VIEW: Section 2 ──
            if (isAll) {
              const buList = allBranches.map((branch, i) => {
                const kPal = getLiveBranchPalette(i)
                const b = branch.stats.budget.allocated
                const s = branch.stats.totalSpend
                const pct = b > 0 ? Math.round(s / b * 100) : 0
                const over = s > b
                return { key: `bu_${i}`, label: branch.branchName, accent: kPal.accent, budget: b, spend: s, pct, over }
              })
              const maxBarVal = buList.length > 0 ? Math.max(...buList.flatMap(b => [b.budget, b.spend])) * 1.15 : 1

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                    {/* Grouped bar chart: budget vs spend per BU */}
                    <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-5">
                        <div>
                          <h3 className="text-[15px] font-bold text-gray-900">Budget vs Spend</h3>
                          <p className="text-[11px] text-gray-400 mt-0.5">All branches · {selectedPeriodLabel}</p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-gray-400">
                          <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-slate-200 inline-block" />
                            Budget
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm inline-block" style={{ background: TRADENXT_CYAN }} />
                            Spend
                          </span>
                        </div>
                      </div>
                      {(() => {
                        const fmtY = (v: number) => v >= 10000000 ? `₹${(v/10000000).toFixed(1)}Cr` : v >= 100000 ? `₹${(v/100000).toFixed(0)}L` : `₹${(v/1000).toFixed(0)}K`
                        const yTicks = 5
                        const yStep = maxBarVal / yTicks
                        const CHART_H = 200
                        const X_LABEL_H = 36
                        return (
                          <div className="flex gap-2">
                            {/* Y-axis labels */}
                            <div className="flex flex-col justify-between flex-shrink-0" style={{ height: CHART_H }}>
                              {Array.from({ length: yTicks + 1 }, (_, i) => yTicks - i).map(i => (
                                <span key={i} className="text-[9px] text-gray-400 text-right w-10 leading-none">
                                  {fmtY(yStep * i)}
                                </span>
                              ))}
                            </div>
                            {/* Chart + X-axis */}
                            <div className="flex-1 flex flex-col">
                              {/* Chart area with grid + bars */}
                              <div className="relative" style={{ height: CHART_H }}>
                                {/* Horizontal grid lines */}
                                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                                  {Array.from({ length: yTicks + 1 }).map((_, i) => (
                                    <div key={i} className="w-full border-t"
                                      style={{ borderColor: '#f1f5f9', borderWidth: 1 }} />
                                  ))}
                                </div>
                                {/* Bars */}
                                <div className="absolute inset-0 flex items-end gap-3 px-2 pb-0">
                                  {buList.map((bu, i) => {
                                    const bh = Math.max(4, (bu.budget / maxBarVal) * CHART_H)
                                    const sh = Math.max(4, (bu.spend / maxBarVal) * CHART_H)
                                    const pct = bu.budget > 0 ? Math.round(bu.spend / bu.budget * 100) : 0
                                    const kPal = getLiveBranchPalette(i)
                                    return (
                                      <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                                        onClick={() => { setCurrent(`bu_${i}`); setSelectedLocation('All Locations'); startEntrance(true) }}>
                                        {/* % badge */}
                                        <div className="mb-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
                                          style={bu.over
                                            ? { background: 'rgba(220,38,38,0.1)', color: '#dc2626' }
                                            : { background: 'rgba(5,150,105,0.1)', color: '#059669' }
                                          }>{pct}%</div>
                                        {/* Bar pair */}
                                        <div className="w-full flex items-end justify-center gap-1" style={{ height: CHART_H - 28 }}>
                                          {/* Budget bar */}
                                          <div className="flex flex-col items-center justify-end" style={{ width: '40%', height: '100%' }}>
                                            <span className="text-[8px] text-gray-400 mb-0.5 font-medium leading-none">
                                              {bu.budget >= 10000000 ? `₹${(bu.budget/10000000).toFixed(1)}Cr` : `₹${(bu.budget/100000).toFixed(0)}L`}
                                            </span>
                                            <div className="w-full rounded-t-md bg-slate-200 group-hover:bg-slate-300 transition-colors"
                                              style={{ height: bh }} />
                                          </div>
                                          {/* Spend bar */}
                                          <div className="flex flex-col items-center justify-end" style={{ width: '40%', height: '100%' }}>
                                            <span className="text-[8px] font-semibold mb-0.5 leading-none"
                                              style={{ color: bu.over ? '#ef4444' : kPal.accent }}>
                                              {bu.spend >= 10000000 ? `₹${(bu.spend/10000000).toFixed(1)}Cr` : `₹${(bu.spend/100000).toFixed(0)}L`}
                                            </span>
                                            <div className="w-full rounded-t-md transition-colors"
                                              style={{ height: sh, background: bu.over ? '#ef4444' : kPal.accent }} />
                                          </div>
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                              {/* X-axis line */}
                              <div className="border-t border-slate-300" />
                              {/* X-axis labels */}
                              <div className="flex gap-3 px-2" style={{ height: X_LABEL_H }}>
                                {buList.map((bu, i) => (
                                  <div key={i} className="flex-1 flex flex-col items-center justify-start pt-1.5">
                                    <p className="text-[9px] font-semibold text-center text-gray-500 leading-tight truncate w-full px-0.5">{bu.label}</p>
                                    {bu.over && <p className="text-[8px] font-bold text-red-500 leading-none mt-0.5">▲ over</p>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )
                      })()}
                    </div>

                    {/* Orders by branch + status */}
                    <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-[15px] font-bold text-gray-900">Orders by Branch</h3>
                          <p className="text-[11px] text-gray-400 mt-0.5">{liveData?.companyStats.totalOrders ?? 0} total · {selectedPeriodLabel}</p>
                        </div>
                      </div>
                      {(() => {
                        const statusColors: Record<string, string> = {
                          pending_approval: '#f97316', pending: '#fb923c', processing: '#f59e0b',
                          approved: '#3b82f6', shipped: '#8b5cf6', invoiced: '#6366f1',
                          delivered: '#22c55e', completed: '#0891b2', cancelled: '#dc2626', draft: '#94a3b8',
                        }
                        const branches = allBranches
                        const totalOrders = liveData?.companyStats.totalOrders ?? 0
                        if (!branches.length) return <p className="text-[11px] text-gray-400">No order data</p>

                        // One slice per branch+status: delivered = branch color, others = semantic status color
                        const donutSlices: { key: string; label: string; count: number; color: string; branchName: string; status: string }[] = []
                        branches.forEach((branch, bi) => {
                          const kPal = getLiveBranchPalette(bi)
                          Object.entries(branch.stats.ordersByStatus ?? {}).filter(([, c]) => (c as number) > 0).forEach(([status, count]) => {
                            const color = (status === 'delivered' || status === 'completed') ? kPal.accent : (statusColors[status] ?? '#94a3b8')
                            donutSlices.push({
                              key: `${bi}-${status}`,
                              label: `${branch.branchName} · ${status.replace(/_/g, ' ')}`,
                              branchName: branch.branchName,
                              status,
                              count: count as number,
                              color,
                            })
                          })
                        })
                        const donutTotal = donutSlices.reduce((s, d) => s + d.count, 0) || 1
                        let angle = -Math.PI / 2
                        const R = 100, IR = 58, cx = 110, cy = 110
                        return (
                          <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-4">
                              <svg width="220" height="220" viewBox="0 0 220 220" className="flex-shrink-0">
                                {donutSlices.map((s, i) => {
                                  const pct = s.count / donutTotal
                                  const startA = angle
                                  angle += pct * 2 * Math.PI
                                  const endA = angle
                                  const x1 = cx + R * Math.cos(startA), y1 = cy + R * Math.sin(startA)
                                  const x2 = cx + R * Math.cos(endA),   y2 = cy + R * Math.sin(endA)
                                  const ix1 = cx + IR * Math.cos(endA),  iy1 = cy + IR * Math.sin(endA)
                                  const ix2 = cx + IR * Math.cos(startA), iy2 = cy + IR * Math.sin(startA)
                                  const large = pct > 0.5 ? 1 : 0
                                  return (
                                    <path key={i}
                                      d={`M${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 ${large},1 ${x2.toFixed(2)},${y2.toFixed(2)} L${ix1.toFixed(2)},${iy1.toFixed(2)} A${IR},${IR} 0 ${large},0 ${ix2.toFixed(2)},${iy2.toFixed(2)} Z`}
                                      fill={s.color} stroke="white" strokeWidth="2" />
                                  )
                                })}
                                <text x={cx} y={cy - 10} textAnchor="middle" fontSize="28" fontWeight="900" fill="#0f172a">{totalOrders}</text>
                                <text x={cx} y={cy + 14} textAnchor="middle" fontSize="12" fill="#94a3b8">orders</text>
                              </svg>
                              <div className="flex-1 space-y-3 overflow-y-auto pr-3" style={{ maxHeight: 220 }}>
                                {branches.map((branch, bi) => {
                                  const branchSlices = donutSlices.filter(s => s.branchName === branch.branchName)
                                  if (!branchSlices.length) return null
                                  const kPal = getLiveBranchPalette(bi)
                                  const branchTotal = branchSlices.reduce((s, d) => s + d.count, 0)
                                  return (
                                    <div key={branch._id}>
                                      <div className="flex items-center justify-between mb-1">
                                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-gray-800">
                                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: kPal.accent }} />
                                          {branch.branchName}
                                        </span>
                                        <span className="text-[10px] font-bold text-gray-400">{branchTotal}</span>
                                      </div>
                                      <div className="flex flex-wrap gap-x-2 gap-y-0.5 pl-3.5">
                                        {branchSlices.map(s => (
                                          <span key={s.key} className="flex items-center gap-1 text-[10px] text-gray-500">
                                            <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: s.color }} />
                                            {s.status.replace(/_/g, ' ')}: <span className="font-bold text-gray-700">{s.count}</span>
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                          </div>
                          </div>
                        )
                      })()}
                    </div>
                  </div>
                  {/* Monthly Spend vs Budget + Branch Analytics */}
                  {liveData?.companyStats && (<>
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-stretch">
                      {/* Chart — 60% */}
                      <div className="lg:col-span-3">
                        <MonthlySpendChart companyStats={liveData.companyStats} accent={TRADENXT_CYAN} periodLabel={selectedPeriodLabel} />
                      </div>
                      {/* Branch Analytics — 40% */}
                      <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex flex-col gap-3 h-full">
                        <h3 className="text-sm font-bold text-gray-900">Branch Wallet Balances</h3>
                        <div className="flex-1 space-y-2 overflow-y-auto">
                          {allBranches.map((branch, i) => {
                            const balance = branch.wallet?.balance ?? 0
                            const hold = branch.wallet?.holdAmount ?? 0
                            const kPal = getLiveBranchPalette(i)
                            return (
                              <div key={branch._id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50">
                                <div className="flex items-center gap-2">
                                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: kPal.accent }} />
                                  <span className="text-[12px] font-semibold text-gray-800">{branch.branchName}</span>
                                </div>
                                <div className="text-right">
                                  <p className="text-[13px] font-black" style={{ color: balance > 0 ? '#059669' : '#94a3b8' }}>₹{balance.toLocaleString('en-IN')}</p>
                                  {hold > 0 && <p className="text-[10px] text-amber-500">₹{hold.toLocaleString('en-IN')} on hold</p>}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                       </div>
                     </div>

                {/* Category Spend by Branch — stacked bars */}
                <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="text-sm font-bold text-gray-900">Category Spend by Branch</h3>
                    <span className="text-[11px] text-gray-400">Hover for breakdown</span>
                  </div>
                  <div className="space-y-3">
                    {allBranches.map((branch, bi) => {
                      const cats = branch.stats.categories ?? []
                      const kPal = getLiveBranchPalette(bi)
                      const CAT_COLORS = [kPal.accent, "#f59e0b", "#8b5cf6", "#06b6d4", "#ef4444", "#10b981", "#f97316", "#6366f1", "#14b8a6", "#ec4899"]
                      const total = cats.reduce((s: number, c: any) => s + c.amount, 0) || 1
                      return (
                        <div key={branch._id}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[12px] font-semibold text-gray-700">{branch.branchName}</span>
                            <span className="text-[11px] text-gray-400">{cats.length} categories</span>
                          </div>
                          {cats.length === 0 ? (
                            <div className="h-6 rounded-full bg-gray-100 flex items-center px-3">
                              <span className="text-[10px] text-gray-400">No spend data</span>
                            </div>
                          ) : (
                            <div className="group relative">
                              {/* Stacked bar */}
                               <div className="h-7 rounded-full overflow-hidden flex w-full" style={{ minWidth: 0 }}>
                                {cats.map((cat: any, ci: number) => {
                                   const pct = cat.pct ?? Math.round(cat.amount / total * 100)
                                  const color = CAT_COLORS[ci % CAT_COLORS.length]
                                  return (
                                    <div key={cat.name}
                                      className="h-full flex items-center justify-center overflow-hidden transition-all duration-300"
                                       style={{ width: ci === cats.length - 1 ? undefined : `${pct}%`, flex: ci === cats.length - 1 ? 1 : undefined, background: color, flexShrink: 0 }}
                                      title={`${cat.name}: ${pct}%`}
                                    >
                                      {pct > 8 && (
                                        <span className="text-[9px] font-bold text-white truncate px-1">{pct}%</span>
                                      )}
                                    </div>
                                  )
                                })}
                              </div>
                              {/* Hover legend */}
                               <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
                                {cats.map((cat: any, ci: number) => {
                                  const pct = Math.round(cat.amount / total * 100)
                                  const color = CAT_COLORS[ci % CAT_COLORS.length]
                                  return (
                                    <span key={cat.name} className="flex items-center gap-1 text-[10px] text-gray-600">
                                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: color }} />
                                      {cat.name} <span className="font-bold" style={{ color }}>{pct}%</span>
                                    </span>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
                  </>)}

                </div>
              )
            }

            // ── BRANCH VIEW: Section 2 — Monthly Spend chart + Orders by status donut ──
            const branchS2 = isHQ ? hqBranch : liveData?.branches[liveBranchIdx]
            if (!branchS2) return null
            const monthlyData = branchS2.stats.monthlyData ?? []
            const ordersByStatus = branchS2.stats.ordersByStatus ?? {}

            // All 8 statuses always shown, 0 if no orders
            const ALL_STATUSES: { key: string; label: string; color: string }[] = [
              { key: 'delivered',        label: 'Delivered',        color: '#22c55e' },
              { key: 'approved',         label: 'Approved',         color: '#3b82f6' },
              { key: 'processing',       label: 'Processing',       color: '#8b5cf6' },
              { key: 'shipped',          label: 'Shipped',          color: '#06b6d4' },
              { key: 'pending',          label: 'Pending',          color: '#f59e0b' },
              { key: 'pending_approval', label: 'Pending Approval', color: '#f97316' },
              { key: 'rejected',         label: 'Rejected',         color: '#ef4444' },
              { key: 'cancelled',        label: 'Cancelled',        color: '#94a3b8' },
            ]
            const statusRows = ALL_STATUSES.map(s => ({ ...s, count: ordersByStatus[s.key] ?? 0 }))
            const donutTotal = statusRows.reduce((s, r) => s + r.count, 0) || 1
            const donutSlices = statusRows.filter(s => s.count > 0)

            // chart constants
            const chartData = monthlyData.map(d => ({
              month: new Date(d.month + '-01').toLocaleString('en', { month: 'short' }),
              budget: d.budget, spend: d.spend,
            }))
            const W2 = 560, H2 = 240, PL2 = 56, PR2 = 16, PT2 = 16, PB2 = 32
            const cW2 = W2 - PL2 - PR2, cH2 = H2 - PT2 - PB2
            const maxVal2 = Math.max(...chartData.flatMap(d => [d.budget, d.spend]), 1) * 1.2
            const xStep2 = chartData.length > 1 ? cW2 / (chartData.length - 1) : cW2
            const yScale2 = (v: number) => PT2 + cH2 - (v / maxVal2) * cH2
            const xPos2 = (i: number) => PL2 + i * xStep2
            const fmtV2 = (v: number) => v >= 10000000 ? `₹${(v/10000000).toFixed(1)}Cr` : `₹${Math.round(v/100000)}L`
            const linePath2 = (key: 'budget'|'spend') =>
              chartData.map((d,i) => `${i===0?'M':'L'}${xPos2(i).toFixed(1)},${yScale2(d[key]).toFixed(1)}`).join(' ')
            const areaPath2 = () => {
              const line = chartData.map((d,i) => `${i===0?'M':'L'}${xPos2(i).toFixed(1)},${yScale2(d.spend).toFixed(1)}`).join(' ')
              return `${line} L${xPos2(chartData.length-1).toFixed(1)},${(PT2+cH2).toFixed(1)} L${PL2},${(PT2+cH2).toFixed(1)} Z`
            }
            // donut slices (non-zero only, for rendering)
            const totalWithOrders = donutSlices.reduce((s, r) => s + r.count, 0)

            return (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {/* Monthly Spend vs Budget */}
                <div className="lg:col-span-3 rounded-2xl p-5 shadow-sm" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-bold" style={{ color: buText }}>Monthly Spend vs Budget</h3>
                      <p className="text-[11px] mt-0.5" style={{ color: `${buText}88` }}>{branchS2.branchName} · Last 12 months</p>
                    </div>
                    <div className="flex items-center gap-4 text-[11px]" style={{ color: `${buText}88` }}>
                      <span className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-2 border-dashed" style={{ borderColor: buBorder }} />Budget</span>
                      <span className="flex items-center gap-1.5"><span className="inline-block w-5 h-0.5 rounded" style={{ background: buPalette.accent }} />Spend</span>
                    </div>
                  </div>
                  {chartData.length < 2 ? (
                    <p className="text-[12px] text-center py-16" style={{ color: `${buText}66` }}>No monthly data yet</p>
                  ) : (
                    <svg width="100%" viewBox={`0 0 ${W2} ${H2}`} style={{ overflow: 'visible' }}>
                      <defs>
                        <linearGradient id={`bsg${liveBranchIdx}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={buPalette.accent} stopOpacity="0.18" />
                          <stop offset="100%" stopColor={buPalette.accent} stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {[0,1,2,3,4].map(i => {
                        const v = (maxVal2/4)*i; const y = yScale2(v)
                        return <g key={i}>
                          <line x1={PL2} y1={y} x2={W2-PR2} y2={y} stroke={`${buBorder}55`} strokeWidth="1"/>
                          <text x={PL2-5} y={y+4} textAnchor="end" fontSize="9" fill={`${buText}88`}>{fmtV2(v)}</text>
                        </g>
                      })}
                      {chartData.map((d,i) => (
                        <text key={i} x={xPos2(i)} y={H2-6} textAnchor="middle" fontSize="9" fill={`${buText}88`}>{d.month}</text>
                      ))}
                      <path d={areaPath2()} fill={`url(#bsg${liveBranchIdx})`}/>
                      <path d={linePath2('budget')} fill="none" stroke={buBorder} strokeWidth="1.5" strokeDasharray="5 3"/>
                      <path d={linePath2('spend')} fill="none" stroke={buPalette.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                      {chartData.map((d,i) => (
                        <g key={i}>
                          <circle cx={xPos2(i)} cy={yScale2(d.budget)} r="2.5" fill="#fff" stroke={buBorder} strokeWidth="1.5"/>
                          <circle cx={xPos2(i)} cy={yScale2(d.spend)} r="3" fill={d.spend > d.budget ? '#ef4444' : buPalette.accent} stroke="#fff" strokeWidth="1.5"/>
                          {d.spend > d.budget && (
                            <text x={xPos2(i)} y={yScale2(d.spend)-7} textAnchor="middle" fontSize="9" fill="#ef4444">⚠</text>
                          )}
                        </g>
                      ))}
                    </svg>
                  )}
                </div>

                {/* Order Analytics */}
                <div className="lg:col-span-2 rounded-2xl p-5 shadow-sm" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-0.5">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Order Analytics</h3>
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Live
                    </span>
                  </div>
                  <p className="text-[11px] mb-3" style={{ color: `${buText}88` }}>{totalWithOrders} orders · live data</p>
                  <DonutChart
                    slices={donutSlices}
                    statusRows={statusRows}
                    totalWithOrders={totalWithOrders}
                    buBg={buBg}
                    buBorder={buBorder}
                    buText={buText}
                  />
                </div>
              </div>
            )
          })()}
          </div>
          {/* Order Fulfilment Lifecycle */}
          <div style={sectionStyle(2)}>
          {(() => {
            // ── BRANCH VIEW: Section 3 ──
            if (isAll) {
              // All-view section 3: Invoice Collection by Branch (live data)
              return (
                <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                  <div className="flex items-baseline justify-between mb-5">
                    <h3 className="text-sm font-bold text-gray-900">Invoice Collection by Branch</h3>
                    <span className="text-[11px] text-gray-400">Paid vs Unpaid</span>
                  </div>
                  <div className="space-y-4">
                    {allBranches.map((branch, i) => {
                      const inv = branch.stats.invoices
                      const totalInv = inv?.totalAmount || 0
                      const paidInv = inv?.paidAmount || 0
                      const unpaidInv = totalInv - paidInv
                      const paidPct = totalInv > 0 ? Math.round(paidInv / totalInv * 100) : 0
                      const color = getBranchColor(i)
                      return (
                        <div key={branch._id}>
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
                              <span className="text-[12px] font-semibold text-gray-800">{branch.branchName}</span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px]">
                              <span className="text-emerald-600 font-semibold">₹{paidInv.toLocaleString('en-IN')} paid</span>
                              <span className="text-red-500 font-semibold">₹{unpaidInv.toLocaleString('en-IN')} unpaid</span>
                            </div>
                          </div>
                          <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${paidPct}%`, background: color }} />
                          </div>
                          <div className="flex justify-between mt-0.5">
                            <span className="text-[9px] text-gray-400">{paidPct}% collected</span>
                            <span className="text-[9px] text-gray-400">₹{totalInv.toLocaleString('en-IN')} total</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  {/* Legend */}
                  <div className="flex items-center gap-4 mt-4 pt-3 border-t border-gray-50 text-[10px] text-gray-400">
                    <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-emerald-500 inline-block" /> Paid</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-gray-200 inline-block" /> Unpaid</span>
                  </div>
                </div>
              )
            }

            // ── BRANCH VIEW: Section 3 — Order Fulfilment Lifecycle ──
            const branchS3 = isHQ ? hqBranch : liveData?.branches[liveBranchIdx]
            if (!branchS3) return null
            const stages = branchS3.stats.lifecycle ?? []
            const maxCount = stages[0]?.count || 1
            const stageColors = [buPalette.accent, '#3b82f6', '#8b5cf6', '#f59e0b', '#0891b2', '#059669']

            return (
              <div className="rounded-2xl p-5 shadow-sm" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="text-sm font-bold" style={{ color: buText }}>Order Fulfilment Lifecycle</h3>
                  <span className="text-[11px]" style={{ color: `${buText}88` }}>{branchS3.branchName} {"\u00b7"} Volume per stage</span>
                </div>
                {stages.length === 0 ? (
                  <p className="text-[12px] text-center py-12" style={{ color: `${buText}66` }}>No order data yet</p>
                ) : (
                  <div className="flex items-end justify-between gap-2" style={{ height: 220 }}>
                    {stages.map((s, i) => {
                      const dropPct = i > 0 && stages[i - 1].count > 0
                        ? Math.round((1 - s.count / stages[i - 1].count) * 100)
                        : null
                      const barH = Math.max(12, Math.round(s.count / maxCount * 90))
                      const color = stageColors[i % stageColors.length]
                      return (
                        <div key={s.stage} className="flex-1 flex flex-col items-center justify-end gap-1.5" style={{ height: '100%' }}>
                          <div className="flex-1 flex flex-col items-center justify-end">
                            {dropPct !== null && dropPct > 0 && (
                              <span className="text-[10px] font-bold text-red-400 mb-1">-{dropPct}%</span>
                            )}
                            <span className="text-[15px] font-black mb-1" style={{ color }}>{s.count}</span>
                            <div className="w-8 rounded-t-lg transition-all duration-700"
                              style={{ height: `${barH}px`, background: `linear-gradient(180deg, ${color}99 0%, ${color} 100%)` }} />
                          </div>
                          <span className="text-[10px] font-semibold text-center leading-tight" style={{ color: `${buText}88`, maxWidth: 72 }}>
                            {s.stage}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()}
          </div>
          {/* Branch Table + Alerts */}
          <div style={sectionStyle(3)}>
          {(() => {
            // ── BRANCH VIEW: Section 4 ──
            if (isAll) {
              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                  {/* Order Lifecycle Funnel */}
                  <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                    <div className="flex items-baseline justify-between mb-5">
                      <h3 className="text-sm font-bold text-gray-900">Order Lifecycle Funnel</h3>
                      <span className="text-[11px] text-gray-400">All branches combined</span>
                    </div>
                    {(() => {
                      const stages = liveData?.companyStats.lifecycle ?? []
                      const max = stages[0]?.count || 1
                      const stageColors = ['#0b81a2','#36b700','#f0c571','#e25759','#59a89c','#7e4794']
                      return (
                        <div className="flex items-end justify-between gap-1 h-48">
                          {stages.map((stage, i) => {
                            const heightPct = Math.max(8, Math.round(stage.count / max * 100))
                            const color = stageColors[i % stageColors.length]
                            const dropPct = i > 0 && (stages[i-1]?.count ?? 0) > 0
                              ? Math.round((1 - stage.count / stages[i-1].count) * 100)
                              : null
                            return (
                              <div key={stage.stage} className="flex-1 flex flex-col items-center justify-end gap-1">
                                {dropPct !== null && dropPct > 0 && (
                                  <span className="text-[15px] font-bold text-red-400">↓{dropPct}%</span>
                                )}
                                <span className="text-[25px] font-black" style={{ color }}>{stage.count}</span>
                                <div
                                  className="w-full rounded-t-lg transition-all duration-700"
                                  style={{ height: `${heightPct}%`, background: `linear-gradient(180deg, ${color}cc 0%, ${color} 100%)` }}
                                />
                                <span className="text-[12px] text-gray-400 text-center leading-tight mt-1" style={{ wordBreak: 'break-word' }}>
                                  {stage.stage.split(' ').map((w, wi) => <span key={wi} className="block">{w}</span>)}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )
                    })()}
                  </div>

                  {/* Recent Orders */}
                  <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                    <div className="flex items-baseline justify-between mb-4">
                      <h3 className="text-sm font-bold text-gray-900">Recent Orders</h3>
                      <span className="text-[11px] text-gray-400">{liveData?.recentOrders?.length ?? 0} latest</span>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {(liveData?.recentOrders ?? []).map((order, i) => {
                        const statusColors: Record<string,string> = { delivered:'#059669', pending_approval:'#f97316', processing:'#f59e0b', shipped:'#8b5cf6', cancelled:'#e25759', approved:'#3b82f6' }
                        const statusColor = statusColors[order.status] ?? '#94a3b8'
                        const branchIdx = allBranches.findIndex(b => b.branchName === order.branchName)
                        const color = branchIdx >= 0 ? getBranchColor(branchIdx) : '#94a3b8'
                        return (
                          <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-gray-800 truncate">{order.orderNumber}</p>
                              <p className="text-[10px] text-gray-400">{order.branchName} · {order.itemCount} item{order.itemCount !== 1 ? 's' : ''} · {new Date(order.createdAt).toLocaleDateString('en-IN', {day:'2-digit',month:'short'})}</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-[11px] font-bold text-gray-800">₹{order.grandTotal.toLocaleString('en-IN')}</p>
                              <span className="text-[9px] font-bold capitalize px-1.5 py-0.5 rounded-full" style={{ background: `${statusColor}18`, color: statusColor }}>{order.status.replace('_',' ')}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                </div>
              )
            }

            // ── BRANCH VIEW: Section 4 — Recent Orders + Payments Health ──
            const branchS4 = isHQ ? hqBranch : liveData?.branches[liveBranchIdx]
            if (!branchS4) return null
            const branchRecentOrders = branchS4.recentOrders ?? []
            const pmts = branchS4.stats.payments
            const inv4 = branchS4.stats.invoices
            const statusColors4: Record<string, string> = {
              delivered: '#059669', pending_approval: '#f97316', pending: '#fb923c',
              processing: '#f59e0b', approved: '#3b82f6', shipped: '#8b5cf6',
              dispatched: '#6366f1', invoiced: '#0891b2', completed: '#0ea5c9',
              cancelled: '#dc2626', draft: '#94a3b8',
            }
            const paymentRows = [
              { label: 'Total Due',     value: pmts.totalDue,     color: buPalette.accent },
              { label: 'Total Paid',    value: pmts.totalPaid,    color: '#059669' },
              { label: 'Total Overdue', value: pmts.totalOverdue, color: pmts.totalOverdue > 0 ? '#ef4444' : '#94a3b8' },
            ]
            const collectedPct = pmts.totalDue > 0 ? Math.round(pmts.totalPaid / pmts.totalDue * 100) : 0
            const overduePct   = pmts.totalDue > 0 ? Math.round(pmts.totalOverdue / pmts.totalDue * 100) : 0

            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                {/* Recent Orders */}
                <div className="rounded-2xl p-5 shadow-sm flex flex-col" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Recent Orders</h3>
                    <span className="text-[11px]" style={{ color: `${buText}88` }}>{branchRecentOrders.length} latest</span>
                  </div>
                  {branchRecentOrders.length === 0 ? (
                    <p className="text-[12px] text-center py-12" style={{ color: `${buText}66` }}>No recent orders</p>
                  ) : (
                    <div className="space-y-2 overflow-y-auto" style={{ maxHeight: 320 }}>
                      {branchRecentOrders.map((order, i) => {
                        const sc = statusColors4[order.status] ?? '#94a3b8'
                        return (
                          <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl"
                            style={{ background: `${buPalette.accent}08`, border: `1px solid ${buBorder}55` }}>
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: sc }} />
                            <div className="flex-1 min-w-0">
                              <p className="text-[12px] font-bold truncate" style={{ color: buText }}>{order.orderNumber}</p>
                              <p className="text-[10px]" style={{ color: `${buText}88` }}>
                                {order.itemCount} item{order.itemCount !== 1 ? 's' : ''} · {new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-[12px] font-black" style={{ color: buText }}>₹{order.grandTotal.toLocaleString('en-IN')}</p>
                              <span className="text-[9px] font-bold capitalize px-1.5 py-0.5 rounded-full"
                                style={{ background: `${sc}18`, color: sc }}>{order.status.replace(/_/g, ' ')}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Payments Health */}
                <div className="rounded-2xl p-5 shadow-sm flex flex-col" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Payments Health</h3>
                    <span className="text-[11px]" style={{ color: `${buText}88` }}>{collectedPct}% collected</span>
                  </div>
                  {/* Payment summary rows */}
                  <div className="space-y-3 mb-5">
                    {paymentRows.map((row, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <span className="text-[12px]" style={{ color: `${buText}99` }}>{row.label}</span>
                        <span className="text-[15px] font-black" style={{ color: row.color }}>₹{row.value.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                  {/* Collection progress bar */}
                  {pmts.totalDue > 0 && (
                    <div className="mb-5">
                      <div className="flex justify-between text-[10px] mb-1" style={{ color: `${buText}88` }}>
                        <span>Collection progress</span>
                        <span>{collectedPct}% paid · {overduePct}% overdue</span>
                      </div>
                      <div className="h-3 rounded-full overflow-hidden" style={{ background: `${buBorder}33` }}>
                        <div className="h-full flex">
                          <div className="h-full rounded-l-full transition-all duration-700" style={{ width: `${collectedPct}%`, background: '#059669' }} />
                          <div className="h-full transition-all duration-700" style={{ width: `${overduePct}%`, background: '#ef4444' }} />
                        </div>
                      </div>
                      <div className="flex gap-4 mt-1.5 text-[10px]" style={{ color: `${buText}88` }}>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Paid</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />Overdue</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: `${buBorder}66` }} />Pending</span>
                      </div>
                    </div>
                  )}
                  {/* Invoice summary */}
                  <div className="pt-4 border-t" style={{ borderColor: `${buBorder}55` }}>
                    <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: `${buText}66` }}>Invoices</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Total', value: `₹${inv4.totalAmount.toLocaleString('en-IN')}`, color: buPalette.accent },
                        { label: 'Paid',  value: `₹${inv4.paidAmount.toLocaleString('en-IN')}`,  color: '#059669' },
                        { label: 'Overdue', value: `₹${inv4.overdueAmount.toLocaleString('en-IN')}`, color: inv4.overdueAmount > 0 ? '#ef4444' : '#94a3b8' },
                      ].map((item, i) => (
                        <div key={i} className="text-center p-2 rounded-xl" style={{ background: `${buPalette.accent}08` }}>
                          <p className="text-[10px]" style={{ color: `${buText}88` }}>{item.label}</p>
                          <p className="text-[12px] font-black mt-0.5" style={{ color: item.color }}>{item.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
          </div>

          {/* Section 5: Category Spend (branch + HQ view) */}
          {!isAll && (() => {
            const branchS5 = isHQ ? hqBranch : liveData?.branches[liveBranchIdx]
            if (!branchS5) return null
            const cats = branchS5.stats.categories ?? []
            const totalCatSpend = cats.reduce((s, c) => s + c.amount, 0) || 1
            const barColors = [buPalette.accent, '#8b5cf6', '#f59e0b', '#0891b2', '#059669', '#ef4444', '#f97316', '#6366f1', '#14b8a6', '#ec4899']

            return (
              <div style={sectionStyle(4)}>
                <div className="rounded-2xl p-5 shadow-sm" style={{ background: `${buBg}cc`, border: `1px solid ${buBorder}` }}>
                  <div className="flex items-baseline justify-between mb-5">
                    <h3 className="text-sm font-bold" style={{ color: buText }}>Category Spend Breakdown</h3>
                    <span className="text-[11px]" style={{ color: `${buText}88` }}>
                      {cats.length > 0 ? `${cats.length} categories · ₹${totalCatSpend.toLocaleString('en-IN')} total` : 'No spend data'}
                    </span>
                  </div>
                  {cats.length === 0 ? (
                    <p className="text-[12px] text-center py-10" style={{ color: `${buText}66` }}>No category data yet — spend will appear once orders are delivered</p>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-3">
                      {cats.map((cat, i) => {
                        const color = barColors[i % barColors.length]
                        const widthPct = Math.round(cat.amount / totalCatSpend * 100)
                        return (
                          <div key={cat.name}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="flex items-center gap-2 text-[12px] font-semibold" style={{ color: buText }}>
                                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: color }} />
                                {cat.name}
                              </span>
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="font-black" style={{ color }}>₹{cat.amount.toLocaleString('en-IN')}</span>
                                <span className="font-mono" style={{ color: `${buText}66` }}>{cat.pct}%</span>
                              </div>
                            </div>
                            <div className="h-2 rounded-full overflow-hidden" style={{ background: `${buBorder}33` }}>
                              <div className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${widthPct}%`, background: color }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          })()}

          {/* Data Refresh Strip */}
          <div style={sectionStyle(isAll ? 4 : 5)}>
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

export default function CXOClientDashboard() {
  return <ErrorBoundary><CXOClientDashboardInner /></ErrorBoundary>
}
