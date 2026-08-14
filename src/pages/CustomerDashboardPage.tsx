import React, { useState, useEffect } from 'react'
import tradenxtLogoDark from '@/assets/tradenxt-logo-dark.svg'
import awsLogo from '@/assets/aws-logo.webp'
import logoCFO from '@/assets/logo-cfo.png'
import { BU_LOGOS, useBrandPalette, getFallbackPalette } from './CXOLogoHelpers'
import { generateBUData } from './CXODashboardPage'

// ── Read BU from URL ─────────────────────────────────────────────────────────
function getBUName(): string {
  try {
    const raw = new URLSearchParams(window.location.search).get('bu')
    if (raw) return decodeURIComponent(raw)
  } catch {}
  return 'HDFC Bank'
}

const BU_NAME = getBUName()

// ── Monthly spend data generator (seeded, stable) ──────────────────────────
function generateMonthlyData(buData: ReturnType<typeof generateBUData>, locationFilter: string, mult: number = 1) {
  const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']
  const locs = locationFilter === 'All Locations' ? buData.locations : buData.locations.filter(l => l.name === locationFilter)
  const totalBudget = locs.reduce((s, l) => s + l.budget, 0) || buData.budget
  // Distribute across 12 months with a realistic ramp curve
  const budgetPerMonth = totalBudget / 12
  return months.map((month, i) => {
    const ramp = 0.6 + (i / 11) * 0.8
    const noise = 0.85 + ((i * 7 + 3) % 5) * 0.07
    return {
      month,
      budget: Math.round(budgetPerMonth * mult * 10) / 10,
      spend:  Math.round(budgetPerMonth * mult * ramp * noise * 10) / 10,
    }
  })
}

// ── SVG Line Chart ────────────────────────────────────────────────────────────
function SpendChart({ buData, accent, bg, border, text, selectedLocation, mult, selectedPeriod }: {
  buData: ReturnType<typeof generateBUData>
  accent: string; bg: string; border: string; text: string; selectedLocation: string; mult: number; selectedPeriod: string
}) {
  const data = generateMonthlyData(buData, selectedLocation, mult)
  const W = 800, H = 260, PL = 56, PR = 24, PT = 24, PB = 40
  const cW = W - PL - PR, cH = H - PT - PB

  const maxVal = Math.max(...data.flatMap(d => [d.budget, d.spend])) * 1.15
  const xStep = cW / (data.length - 1)
  const yScale = (v: number) => PT + cH - (v / maxVal) * cH
  const xPos   = (i: number) => PL + i * xStep

  const linePath = (key: 'budget' | 'spend') =>
    data.map((d, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yScale(d[key]).toFixed(1)}`).join(' ')

  const areaPath = (key: 'budget' | 'spend') => {
    const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yScale(d[key]).toFixed(1)}`).join(' ')
    return `${line} L${xPos(data.length-1).toFixed(1)},${(PT+cH).toFixed(1)} L${PL},${(PT+cH).toFixed(1)} Z`
  }

  const yTicks = 5
  const fmtL = (v: number) => v >= 100 ? `₹${(v/100).toFixed(1)}Cr` : `₹${v.toFixed(0)}L`

  const [hovered, setHovered] = React.useState<number | null>(null)

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: `1px solid ${border}`, padding: '20px 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', marginBottom: 0, height: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Monthly Spend vs Budget</h3>
          <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{selectedLocation === 'All Locations' ? 'All Branches' : selectedLocation} · {selectedPeriod}</p>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#64748b' }}>
            <span style={{ width: 24, height: 3, background: '#cbd5e1', borderRadius: 2, display: 'inline-block' }} /> Budget
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#64748b' }}>
            <span style={{ width: 24, height: 3, background: accent, borderRadius: 2, display: 'inline-block' }} /> Spend
          </span>
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}
        onMouseLeave={() => setHovered(null)}>
        <defs>
          <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="budgetGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Y grid lines + labels */}
        {Array.from({ length: yTicks + 1 }, (_, i) => {
          const v = (maxVal / yTicks) * i
          const y = yScale(v)
          return (
            <g key={i}>
              <line x1={PL} y1={y} x2={W - PR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={PL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{fmtL(v)}</text>
            </g>
          )
        })}

        {/* X labels */}
        {data.map((d, i) => (
          <text key={i} x={xPos(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#94a3b8">{d.month}</text>
        ))}

        {/* Area fills */}
        <path d={areaPath('budget')} fill="url(#budgetGrad)" />
        <path d={areaPath('spend')} fill="url(#spendGrad)" />

        {/* Lines */}
        <path d={linePath('budget')} fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="5 3" />
        <path d={linePath('spend')} fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Hover zones + dots */}
        {data.map((d, i) => (
          <g key={i} onMouseEnter={() => setHovered(i)} style={{ cursor: 'pointer' }}>
            <rect x={xPos(i) - xStep/2} y={PT} width={xStep} height={cH} fill="transparent" />
            {hovered === i && (
              <>
                <line x1={xPos(i)} y1={PT} x2={xPos(i)} y2={PT + cH} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 2" />
                {/* Tooltip */}
                <rect x={xPos(i) - 52} y={yScale(Math.max(d.budget, d.spend)) - 52} width={104} height={46} rx="6" fill="#0f172a" />
                <text x={xPos(i)} y={yScale(Math.max(d.budget, d.spend)) - 34} textAnchor="middle" fontSize="10" fill="#94a3b8">{d.month}</text>
                <text x={xPos(i) - 4} y={yScale(Math.max(d.budget, d.spend)) - 18} textAnchor="end" fontSize="10" fill="#cbd5e1">B: {fmtL(d.budget)}</text>
                <text x={xPos(i) + 4} y={yScale(Math.max(d.budget, d.spend)) - 18} textAnchor="start" fontSize="10" fill={accent}>S: {fmtL(d.spend)}</text>
              </>
            )}
            <circle cx={xPos(i)} cy={yScale(d.budget)} r={hovered === i ? 4 : 2.5} fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
            <circle cx={xPos(i)} cy={yScale(d.spend)} r={hovered === i ? 5 : 3} fill={accent} stroke="#fff" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    </div>
  )
}

// ── Category Pie Chart ───────────────────────────────────────────────────────
const PIE_COLORS = ['#2563eb','#f59e0b','#10b981','#ef4444','#8b5cf6','#0891b2','#f97316','#84cc16','#ec4899','#14b8a6']

function CategoryPieChart({ buData, border, text, selectedLocation, mult }: {
  buData: ReturnType<typeof generateBUData>; border: string; text: string; selectedLocation: string; mult: number
}) {
  const [hovered, setHovered] = React.useState<number | null>(null)
  const locs = selectedLocation === 'All Locations' ? buData.locations : buData.locations.filter(l => l.name === selectedLocation)
  // Weight categories by location budget ratio
  const locBudgetRatio = buData.budget > 0 ? locs.reduce((s, l) => s + l.budget, 0) / buData.budget : 1
  const cats = buData.categories.slice(0, 8).map((cat, ci) => ({ ...cat, pct: Math.max(1, Math.round(cat.pct * (0.7 + locBudgetRatio * 0.6) * (0.85 + (ci % 3) * 0.1 * (0.8 + mult * 0.2)))) }))
  const total = cats.reduce((s, c) => s + c.pct, 0)
  const cx = 90, cy = 90, r = 72, ri = 38
  let cumAngle = -Math.PI / 2

  const slices = cats.map((c, i) => {
    const angle = (c.pct / total) * 2 * Math.PI
    const start = cumAngle
    cumAngle += angle
    const end = cumAngle
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start)
    const x2 = cx + r * Math.cos(end),   y2 = cy + r * Math.sin(end)
    const ix1 = cx + ri * Math.cos(start), iy1 = cy + ri * Math.sin(start)
    const ix2 = cx + ri * Math.cos(end),   iy2 = cy + ri * Math.sin(end)
    const large = angle > Math.PI ? 1 : 0
    const mid = start + angle / 2
    return { ...c, path: `M${ix1.toFixed(1)},${iy1.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} L${ix2.toFixed(1)},${iy2.toFixed(1)} A${ri},${ri} 0 ${large},0 ${ix1.toFixed(1)},${iy1.toFixed(1)} Z`, color: PIE_COLORS[i % PIE_COLORS.length], mid, pct: Math.round(c.pct / total * 100) }
  })

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: `1px solid ${border}`, padding: '20px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', flex: 1, display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Spend by Category</h3>
        <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Share of total procurement spend</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1 }}>
        <svg width={180} height={180} viewBox="0 0 180 180" style={{ flexShrink: 0 }}>
          {slices.map((s, i) => (
            <path key={i} d={s.path}
              fill={s.color}
              stroke="#fff" strokeWidth={hovered === i ? 0 : 2}
              transform={hovered === i ? `translate(${(Math.cos(s.mid)*6).toFixed(1)},${(Math.sin(s.mid)*6).toFixed(1)})` : ''}
              style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
          {hovered !== null && (
            <>
              <text x={cx} y={cy - 8} textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">{slices[hovered].pct}%</text>
              <text x={cx} y={cy + 10} textAnchor="middle" fontSize="8" fill="#64748b">{slices[hovered].name.split(' ')[0]}</text>
            </>
          )}
        </svg>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5, overflowY: 'auto', maxHeight: 180 }}>
          {slices.map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color, flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: text, flex: 1, fontWeight: hovered === i ? 700 : 400 }}>{s.name}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: s.color }}>{s.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Branch Performance Bar Chart ───────────────────────────────────────────────────
function BranchBarChart({ buData, accent, border, text, selectedLocation, mult }: {
  buData: ReturnType<typeof generateBUData>; accent: string; border: string; text: string; selectedLocation: string; mult: number
}) {
  const [hovered, setHovered] = React.useState<number | null>(null)
  const rawLocs = selectedLocation === 'All Locations' ? buData.locations : buData.locations.filter(l => l.name === selectedLocation)
  const locs = rawLocs.map(l => ({ ...l, budget: Math.round(l.budget * mult * 10)/10, spend: Math.round(l.spend * mult * 10)/10 }))
  const maxVal = Math.max(...locs.flatMap(l => [l.budget, l.spend])) * 1.15
  const fmtL = (v: number) => v >= 100 ? `₹${(v/100).toFixed(1)}Cr` : `₹${v.toFixed(0)}L`

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: `1px solid ${border}`, padding: '20px 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', marginBottom: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Branch-wise Budget vs Spend</h3>
          <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Procurement performance across all branches</p>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#64748b' }}>
            <span style={{ width: 12, height: 12, background: '#e2e8f0', borderRadius: 3, display: 'inline-block' }} /> Budget
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#64748b' }}>
            <span style={{ width: 12, height: 12, background: accent, borderRadius: 3, display: 'inline-block' }} /> Spend
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 200, padding: '0 8px', position: 'relative' }}>
        {locs.map((l, i) => {
          const bh = Math.max(4, (l.budget / maxVal) * 180)
          const sh = Math.max(4, (l.spend / maxVal) * 180)
          const over = l.spend > l.budget
          const pct = l.budget > 0 ? Math.round(l.spend / l.budget * 100) : 0
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%' }}
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
              {/* Tooltip */}
              {hovered === i && (
                <div style={{ position: 'absolute', background: '#0f172a', color: '#fff', borderRadius: 8, padding: '8px 12px', fontSize: 11, zIndex: 10, whiteSpace: 'nowrap', marginTop: -60, pointerEvents: 'none' }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>{l.name}</div>
                  <div style={{ color: '#94a3b8' }}>Budget: <span style={{ color: '#fff' }}>{fmtL(l.budget)}</span></div>
                  <div style={{ color: '#94a3b8' }}>Spend: <span style={{ color: over ? '#f87171' : '#4ade80' }}>{fmtL(l.spend)}</span></div>
                  <div style={{ color: over ? '#f87171' : '#4ade80', fontWeight: 700 }}>{pct}% utilised</div>
                </div>
              )}
              {/* Bars */}
              <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 3 }}>
                <div style={{ width: '42%', height: bh, background: hovered === i ? '#cbd5e1' : '#e2e8f0', borderRadius: '4px 4px 0 0', transition: 'all 0.2s', cursor: 'pointer' }} title={`Budget: ${fmtL(l.budget)}`} />
                <div style={{ width: '42%', height: sh, background: over ? (hovered === i ? '#ef4444' : '#fca5a5') : (hovered === i ? accent : `${accent}bb`), borderRadius: '4px 4px 0 0', transition: 'all 0.2s', cursor: 'pointer' }} title={`Spend: ${fmtL(l.spend)}`} />
              </div>
              {/* Label */}
              <div style={{ marginTop: 8, textAlign: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: text }}>{l.name}</div>
                <div style={{ fontSize: 10, color: over ? '#dc2626' : '#059669', fontWeight: 700 }}>{pct}%</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Summary strip */}
      <div style={{ display: 'flex', gap: 24, marginTop: 16, paddingTop: 16, borderTop: `1px solid #f1f5f9`, flexWrap: 'wrap' }}>
        {locs.map((l, i) => {
          const over = l.spend > l.budget
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: over ? '#dc2626' : '#059669', flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: text, fontWeight: 600 }}>{l.name}</span>
              <span style={{ fontSize: 10, color: '#94a3b8' }}>{l.type}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: over ? '#dc2626' : '#059669' }}>
                {over ? '▲' : '▼'} {Math.abs(Math.round((l.spend - l.budget) / l.budget * 100))}%
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Alerts + Orders with pagination ─────────────────────────────────────────────────
function AlertsOrdersRow({ buData, accent, border, text, selectedLocation, mult }: {
  buData: ReturnType<typeof generateBUData>; accent: string; border: string; text: string; selectedLocation: string; mult: number
}) {
  const [alertPage, setAlertPage] = React.useState(0)
  const [orderPage, setOrderPage] = React.useState(0)
  const PAGE = 5

  React.useEffect(() => { setAlertPage(0); setOrderPage(0) }, [selectedLocation])

  const locs = selectedLocation === 'All Locations' ? buData.locations : buData.locations.filter(l => l.name === selectedLocation)

  // Generate 20+ alerts
  const allAlerts = [
    ...buData.alerts,
    ...locs.flatMap(l => [
      { sev: 'high',   text: `${l.name}: PO approval pending beyond SLA — ${l.po} orders awaiting sign-off` },
      { sev: 'high',   text: `${l.name}: Spend at ${Math.round(l.spend/l.budget*100)}% of budget — overrun risk this quarter` },
      { sev: 'medium', text: `${l.name}: GRN not received for 2 high-value orders placed 14 days ago` },
      { sev: 'medium', text: `${l.name}: Invoice processing backlog — 3 invoices pending review for over 7 days` },
      { sev: 'medium', text: `${l.name}: Vendor SLA breach detected on last delivery — escalation recommended` },
      { sev: 'low',    text: `${l.name}: Budget utilisation on track at ${Math.round(l.spend/l.budget*100)}% — healthy cadence` },
      { sev: 'low',    text: `${l.name}: Rate card renewal due in 30 days — initiate vendor negotiation` },
      { sev: 'low',    text: `${l.name}: Monthly spend report ready for review and download` },
    ])
  ].slice(0, 24)

  // Generate 20+ orders
  const items = ['Office Supplies', 'IT Equipment', 'Facility Mgmt', 'PPE & Safety', 'Logistics', 'Marketing', 'Utilities', 'Maintenance', 'Raw Materials', 'Professional Services']
  const statuses = ['Delivered', 'In Transit', 'Pending', 'Delayed', 'Delivered', 'Delivered', 'In Transit', 'Pending']
  const allOrders = locs.flatMap((l, li) =>
    items.map((item, ii) => ({
      branch: l.name,
      id: `PO-${l.name.slice(0,3).toUpperCase()}-${2800 + li * 10 + ii}`,
      item,
      amount: Math.round(l.budget * mult * (0.04 + ii * 0.012) * 10) / 10,
      status: statuses[(li + ii) % statuses.length],
      date: `${10 + ii} Jul 2025`,
    }))
  ).slice(0, 30)

  const statusColor: Record<string, string> = { Delivered: '#059669', 'In Transit': '#d97706', Pending: '#6366f1', Delayed: '#dc2626' }
  const statusBg:    Record<string, string> = { Delivered: '#f0fdf4', 'In Transit': '#fffbeb', Pending: '#eef2ff', Delayed: '#fef2f2' }

  const alertSlice = allAlerts.slice(alertPage * PAGE, alertPage * PAGE + PAGE)
  const orderSlice = allOrders.slice(orderPage * PAGE, orderPage * PAGE + PAGE)
  const alertPages = Math.ceil(allAlerts.length / PAGE)
  const orderPages = Math.ceil(allOrders.length / PAGE)

  const Pager = ({ page, total, onPrev, onNext }: { page: number; total: number; onPrev: () => void; onNext: () => void }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
      <button onClick={onPrev} disabled={page === 0}
        style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: page === 0 ? '#f8fafc' : '#fff', color: page === 0 ? '#cbd5e1' : '#374151', cursor: page === 0 ? 'default' : 'pointer', fontSize: 12, fontWeight: 600 }}>‹</button>
      <span style={{ fontSize: 11, color: '#94a3b8' }}>{page + 1} / {total}</span>
      <button onClick={onNext} disabled={page === total - 1}
        style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: page === total - 1 ? '#f8fafc' : '#fff', color: page === total - 1 ? '#cbd5e1' : '#374151', cursor: page === total - 1 ? 'default' : 'pointer', fontSize: 12, fontWeight: 600 }}>›</button>
    </div>
  )

  return (
    <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>

      {/* Alerts */}
      <div style={{ flex: 1, background: '#fff', borderRadius: 16, border: '1px solid #f1f5f9', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>⚠️ Risk & Alerts</h3>
            <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{allAlerts.length} total alerts</p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['high','medium','low'] as const).map(s => (
              <span key={s} style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: s==='high'?'#fef2f2':s==='medium'?'#fffbeb':'#f0fdf4', color: s==='high'?'#dc2626':s==='medium'?'#d97706':'#059669', border: `1px solid ${s==='high'?'#fecaca':s==='medium'?'#fde68a':'#bbf7d0'}` }}>
                {allAlerts.filter(a=>a.sev===s).length} {s}
              </span>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {alertSlice.map((a, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '9px 12px', borderRadius: 10, background: a.sev==='high'?'#fef2f2':a.sev==='medium'?'#fffbeb':'#f0fdf4', border: `1px solid ${a.sev==='high'?'#fecaca':a.sev==='medium'?'#fde68a':'#bbf7d0'}` }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: a.sev==='high'?'#dc2626':a.sev==='medium'?'#d97706':'#059669', flexShrink: 0, marginTop: 5 }} />
              <div>
                <p style={{ margin: 0, fontSize: 12, color: '#0f172a', lineHeight: 1.5 }}>{a.text}</p>
                <span style={{ fontSize: 10, fontWeight: 700, color: a.sev==='high'?'#dc2626':a.sev==='medium'?'#d97706':'#059669', textTransform: 'uppercase' }}>{a.sev}</span>
              </div>
            </div>
          ))}
        </div>
        <Pager page={alertPage} total={alertPages} onPrev={() => setAlertPage(p => Math.max(0, p-1))} onNext={() => setAlertPage(p => Math.min(alertPages-1, p+1))} />
      </div>

      {/* Orders */}
      <div style={{ flex: 1, background: '#fff', borderRadius: 16, border: '1px solid #f1f5f9', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a' }}>📦 Recent Orders</h3>
            <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{allOrders.length} total orders</p>
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: '#eef2ff', color: '#6366f1', border: '1px solid #c7d2fe' }}>{allOrders.filter(o=>o.status==='Pending').length} Pending</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {orderSlice.map((o, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #f1f5f9' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{o.id}</span>
                  <span style={{ fontSize: 10, color: '#94a3b8' }}>{o.branch}</span>
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{o.item} · {o.date}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>₹{o.amount.toFixed(1)}L</div>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: statusBg[o.status], color: statusColor[o.status] }}>{o.status}</span>
              </div>
            </div>
          ))}
        </div>
        <Pager page={orderPage} total={orderPages} onPrev={() => setOrderPage(p => Math.max(0, p-1))} onNext={() => setOrderPage(p => Math.min(orderPages-1, p+1))} />
      </div>

    </div>
  )
}

export default function CustomerDashboardPage() {
  const palette = useBrandPalette(BU_NAME) ?? getFallbackPalette(BU_NAME)
  const [periodOpen, setPeriodOpen] = useState(false)
  const [locationOpen, setLocationOpen] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState('FY 2025-26 · Q2')
  const [selectedLocation, setSelectedLocation] = useState('All Locations')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const periods = ['FY 2025-26 · Q1', 'FY 2025-26 · Q2', 'FY 2025-26 · Q3', 'FY 2025-26 · Q4', 'FY 2024-25 · Full Year']
  const periodMult: Record<string, number> = {
    'FY 2025-26 · Q1': 0.62, 'FY 2025-26 · Q2': 1.0,
    'FY 2025-26 · Q3': 1.35, 'FY 2025-26 · Q4': 1.58, 'FY 2024-25 · Full Year': 4.2,
  }
  const mult = periodMult[selectedPeriod] ?? 1.0

  // Generate BU data using same seeded logic as CXO dashboard (memoized — stable per BU)
  const buData = React.useMemo(() => generateBUData(BU_NAME, 0), [])
  const locations = buData.locations
  const availableLocations = ['All Locations', ...locations.map(l => l.name)]

  const { bg, text, border, accent } = palette

  useEffect(() => {
    const handler = () => { setPeriodOpen(false); setLocationOpen(false) }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [])

  const logoSrc = BU_LOGOS[BU_NAME]

  return (
    <div style={{ minHeight: '100vh', background: `radial-gradient(ellipse at 80% 0%, ${bg}, transparent 40%), #f8fafc`, fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif" }}>

      {/* Sidebar */}
      <aside style={{
        position: 'fixed', top: 0, left: 0, zIndex: 50, height: '100%', width: 250,
        display: 'flex', flexDirection: 'column',
        background: `linear-gradient(180deg, ${bg} 0%, #ffffff 60%, ${bg} 100%)`,
        transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.5s ease',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px 20px', borderBottom: `1px solid ${border}`, position: 'relative' }}>
          <button onClick={() => setSidebarOpen(false)} style={{ position: 'absolute', left: 16, background: 'none', border: 'none', cursor: 'pointer', color: text, padding: 4 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="11 17 6 12 11 7" /><polyline points="18 17 13 12 18 7" />
            </svg>
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <img src={tradenxtLogoDark} alt="TradeNXT™" style={{ height: 36, objectFit: 'contain' }} />
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.2em', color: text }}>Customer Portal</span>
          </div>
        </div>

        {/* BU Identity — clickable to go back to Cockpit (all branches) */}
        <button
          onClick={() => setSelectedLocation('All Locations')}
          style={{ padding: '20px 16px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: 12, width: '100%', background: selectedLocation === 'All Locations' ? `${bg}` : 'transparent', border: 'none', cursor: 'pointer', borderLeft: selectedLocation === 'All Locations' ? `3px solid ${accent}` : '3px solid transparent', textAlign: 'left' }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, overflow: 'hidden', flexShrink: 0, border: `2px solid ${border}` }}>
            <img src={logoSrc} alt={BU_NAME} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: text, margin: 0 }}>{BU_NAME}</p>
            <p style={{ fontSize: 11, color: `${text}99`, margin: 0 }}>{locations.length} Branches</p>
          </div>
        </button>

        {/* Branches */}
        <div style={{ padding: '16px 12px', borderBottom: `1px solid ${border}` }}>
          <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: text, padding: '0 12px 8px' }}>Branches</p>
          {locations.map(l => (
            <button key={l.name}
              onClick={() => setSelectedLocation(l.name)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '7px 12px', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: selectedLocation === l.name ? bg : 'transparent',
                borderLeft: selectedLocation === l.name ? `3px solid ${accent}` : '3px solid transparent',
                color: text, fontSize: 10, fontWeight: selectedLocation === l.name ? 700 : 500,
              }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <span style={{ fontSize: 13 }}>📍</span>{l.name}
              </span>
              <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 6, background: l.spend > l.budget ? 'rgba(220,38,38,0.1)' : 'rgba(5,150,105,0.1)', color: l.spend > l.budget ? '#dc2626' : '#059669', fontWeight: 700 }}>
                {l.type}
              </span>
            </button>
          ))}
        </div>



        {/* User */}
        <div style={{ padding: '16px', borderTop: `1px solid ${border}`, marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, overflow: 'hidden', border: `1px solid ${border}` }}>
              <img src={logoCFO} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: text }}>CXO</p>
              <p style={{ fontSize: 11, color: `${text}99` }}>{BU_NAME}</p>
            </div>
          </div>
          <a href={`${import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'}/client-login?loginType=cxo`}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 8, color: text, textDecoration: 'none', fontSize: 12, fontWeight: 500 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign Out
          </a>
        </div>
      </aside>

      {/* Main */}
      <div style={{ marginLeft: sidebarOpen ? 250 : 0, transition: 'margin-left 0.3s ease', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <header style={{
          position: 'sticky', top: 0, zIndex: 30,
          background: `${bg}f0`, borderBottom: `1px solid ${border}`,
          backdropFilter: 'blur(12px)', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        }}>
          {/* Top bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px', height: 86 }}>

            {/* Hamburger */}
            <button onClick={() => setSidebarOpen(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: text, padding: 8, borderRadius: 10 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {/* BU Logo + Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 }}>
              <div style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', flexShrink: 0, border: `2px solid ${border}` }}>
                <img src={logoSrc} alt={BU_NAME} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 800, color: text, margin: 0, letterSpacing: '-0.3px' }}>
                  {BU_NAME} — Cockpit
                </h2>
                <p style={{ fontSize: 11, color: `${text}99`, margin: 0, marginTop: 2 }}>
                  {locations.length} Branches · {selectedPeriod}{selectedLocation !== 'All Locations' ? ` · ${selectedLocation}` : ''}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>

              {/* Period */}
              <div style={{ position: 'relative' }}>
                <button onClick={e => { e.stopPropagation(); setPeriodOpen(!periodOpen); setLocationOpen(false) }}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 20, border: `1px solid ${border}`, background: bg, color: text, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  {selectedPeriod} ▾
                </button>
                {periodOpen && (
                  <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, width: 210, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: 50, overflow: 'hidden' }}>
                    {periods.map(p => (
                      <button key={p} onClick={() => { setPeriodOpen(false); setSelectedPeriod(p) }}
                        style={{ width: '100%', textAlign: 'left', padding: '8px 16px', border: 'none', background: selectedPeriod === p ? `${bg}` : '#fff', color: selectedPeriod === p ? accent : '#111', fontSize: 12, fontWeight: selectedPeriod === p ? 700 : 500, cursor: 'pointer' }}>
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Location */}
              <div style={{ position: 'relative' }}>
                <button onClick={e => { e.stopPropagation(); setLocationOpen(!locationOpen); setPeriodOpen(false) }}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 20, border: `1px solid ${border}`, background: bg, color: text, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {selectedLocation} ▾
                </button>
                {locationOpen && (
                  <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, width: 180, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: 50, overflow: 'hidden' }}>
                    {availableLocations.map(loc => (
                      <button key={loc} onClick={() => { setLocationOpen(false); setSelectedLocation(loc) }}
                        style={{ width: '100%', textAlign: 'left', padding: '8px 16px', border: 'none', background: selectedLocation === loc ? `${bg}` : '#fff', color: selectedLocation === loc ? accent : '#111', fontSize: 12, fontWeight: selectedLocation === loc ? 700 : 500, cursor: 'pointer' }}>
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ width: 1, height: 24, background: `${border}` }} />

              {/* CFO Avatar */}
              <div style={{ width: 36, height: 36, borderRadius: 10, overflow: 'hidden', border: `1px solid ${border}` }}>
                <img src={logoCFO} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            </div>
          </div>

          {/* Branch tabs */}
          <div style={{ display: 'flex', overflowX: 'auto', padding: '0 24px', borderTop: `1px solid ${border}88` }}>
            {['Cockpit', ...locations.map(l => l.name)].map(loc => {
              const isActive = selectedLocation === (loc === 'Cockpit' ? 'All Locations' : loc)
              return (
                <button key={loc}
                  onClick={() => setSelectedLocation(loc === 'Cockpit' ? 'All Locations' : loc)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px',
                    border: 'none', background: 'transparent', cursor: 'pointer', whiteSpace: 'nowrap',
                    fontSize: 12, fontWeight: isActive ? 700 : 500,
                    color: isActive ? accent : `${text}88`,
                    borderBottom: isActive ? `3px solid ${accent}` : '3px solid transparent',
                    transition: 'all 0.2s',
                  }}>
                  {loc === 'Cockpit' ? '🏦' : '📍'} {loc}
                </button>
              )
            })}
          </div>
        </header>

        {/* Placeholder for content */}
        <main style={{ flex: 1, padding: '24px', color: text }}>

          <div style={{ display: 'flex', gap: 16, alignItems: 'stretch', marginBottom: 20 }}>
            <div style={{ width: '60%', display: 'flex', flexDirection: 'column' }}>
              <SpendChart buData={buData} accent={accent} bg={bg} border={border} text={text} selectedLocation={selectedLocation} mult={mult} selectedPeriod={selectedPeriod} />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <CategoryPieChart buData={buData} border={border} text={text} selectedLocation={selectedLocation} mult={mult} />
            </div>
          </div>

          {/* KPI Cards */}
          {(() => {
            const locs = selectedLocation === 'All Locations' ? buData.locations : buData.locations.filter(l => l.name === selectedLocation)
            const budget = (locs.reduce((s, l) => s + l.budget, 0) || buData.budget) * mult
            const spend  = (locs.reduce((s, l) => s + l.spend, 0)  || buData.spend)  * mult
            const variance = budget > 0 ? ((spend - budget) / budget * 100) : 0
            const savings = budget - spend
            const kpis = [
              { icon: '🎯', label: 'Total Budget',       value: spend >= 100 ? `₹${(budget/100).toFixed(2)} Cr` : `₹${budget.toFixed(1)} L`,  sub: 'FY 2025-26',           color: accent },
              { icon: '💸', label: 'Total Spend',        value: spend >= 100 ? `₹${(spend/100).toFixed(2)} Cr`  : `₹${spend.toFixed(1)} L`,   sub: `${Math.round(spend/budget*100)}% utilised`, color: spend > budget ? '#dc2626' : '#059669' },
              { icon: '📉', label: 'Budget Variance',    value: `${variance > 0 ? '+' : ''}${variance.toFixed(1)}%`,                          sub: variance > 0 ? 'Over budget' : 'Under budget', color: variance > 0 ? '#dc2626' : '#059669' },
              { icon: '💰', label: 'Savings vs Plan',    value: savings >= 0 ? (savings >= 100 ? `₹${(savings/100).toFixed(2)} Cr` : `₹${savings.toFixed(1)} L`) : `−₹${Math.abs(savings).toFixed(1)} L`, sub: savings >= 0 ? 'On track ✅' : 'Overrun ⚠️', color: savings >= 0 ? '#059669' : '#dc2626' },
              { icon: '⏱️', label: 'Avg Cycle Time',    value: `${buData.cycleDays.toFixed(1)} days`,                                         sub: 'PR to Payment',        color: '#7c3aed' },
            ]
            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
                {kpis.map((k, i) => (
                  <div key={i} style={{ background: '#fff', borderRadius: 14, border: `1px solid #f1f5f9`, borderLeft: `4px solid ${k.color}`, padding: '16px 16px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k.label}</span>
                      <span style={{ fontSize: 18 }}>{k.icon}</span>
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: k.color, marginBottom: 4, fontVariantNumeric: 'tabular-nums' }}>{k.value}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>{k.sub}</div>
                  </div>
                ))}
              </div>
            )
          })()}

          {/* Branch Performance Bar Chart */}
          <BranchBarChart buData={buData} accent={accent} border={border} text={text} selectedLocation={selectedLocation} mult={mult} />

          <AlertsOrdersRow buData={buData} accent={accent} border={border} text={text} selectedLocation={selectedLocation} mult={mult} />

        </main>

        {/* Footer */}
        <footer style={{ borderTop: `1px solid ${border}`, background: bg, padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: `${text}88` }}>© 2026 ProcurAI Technologies Pvt. Ltd.</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: `${text}88` }}>Powered by</span>
            <img src={awsLogo} alt="AWS" style={{ height: 16, opacity: 0.6 }} />
          </div>
        </footer>
      </div>
    </div>
  )
}
