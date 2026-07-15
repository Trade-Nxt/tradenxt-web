import { useState, useEffect, useRef } from 'react'
import tradenxtLogoWhite from '@/assets/tradenxt-logo-white.svg'
import tradenxtLogoDark from '@/assets/tradenxt-logo-dark.svg'
import awsLogo from '@/assets/aws-logo.webp'

const BU_KEYS = ['all', 'ferrari', 'rr', 'maserati', 'bmw', 'mercedes'] as const
type BUKey = typeof BU_KEYS[number]

interface BUData {
  label: string; accent: string; accentLight: string; gradient: string;
  budget: number; spend: number; committed: number; cycleDays: number;
  categories: { name: string; pct: number }[];
  locations: { name: string; type: string; budget: number; spend: number; po: number; aging: boolean }[];
  lifecycle: { stage: string; count: number; days: number }[];
  alerts: { sev: string; text: string }[];
}

const BU_DATA: Record<BUKey, BUData> = {
  all: {
    label: 'CXO Dashboard', accent: '#b91c1c', accentLight: 'rgba(185,28,28,0.08)', gradient: 'from-red-600/10 via-white/5 to-blue-600/10',
    budget: 1220, spend: 1183, committed: 58, cycleDays: 7.0,
    categories: [
      { name: 'Lubricants & Fluids', pct: 27 }, { name: 'Body Paints & Coatings', pct: 20 },
      { name: 'Spares & Fasteners', pct: 16 }, { name: 'PPE & Safety', pct: 8 },
      { name: 'Tools & Equipment', pct: 7 }, { name: 'Housekeeping', pct: 5 },
      { name: 'Office Supplies', pct: 5 }, { name: 'Client Gifting', pct: 5 },
      { name: 'Work Wear', pct: 4 }, { name: 'Other', pct: 3 },
    ],
    locations: [
      { name: 'Gurugram', type: 'Workshop · BMW', budget: 110, spend: 118, po: 6, aging: true },
      { name: 'Gurugram', type: 'Workshop · Mercedes', budget: 95, spend: 92, po: 4, aging: false },
      { name: 'Mumbai', type: 'Workshop · RR', budget: 50, spend: 53, po: 3, aging: true },
      { name: 'Gurugram', type: 'Showroom · BMW', budget: 90, spend: 96, po: 5, aging: true },
      { name: 'New Delhi', type: 'Showroom · Ferrari', budget: 70, spend: 64, po: 2, aging: false },
      { name: 'Mumbai', type: 'Showroom · Mercedes', budget: 75, spend: 73, po: 2, aging: false },
    ],
    lifecycle: [
      { stage: 'PR Raised', count: 867, days: 0.4 }, { stage: 'Approved', count: 833, days: 1.0 },
      { stage: 'PO Issued', count: 797, days: 0.6 }, { stage: 'GRN Received', count: 744, days: 2.5 },
      { stage: 'Invoice Processed', count: 709, days: 0.9 }, { stage: 'Payment Released', count: 662, days: 0.5 },
    ],
    alerts: [
      { sev: 'high', text: 'Gurugram Workshop (BMW): consumables spend 7.3% over budget, driven by spares category' },
      { sev: 'high', text: 'Rolls-Royce group spend exceeds budget by 7.8% — bespoke paint consumables driving overrun' },
      { sev: 'high', text: 'Mumbai Workshop (RR): GRN pending on 3 high-value imports beyond SLA' },
      { sev: 'medium', text: 'BMW: 6 purchase orders pending approval beyond 5 working days' },
      { sev: 'medium', text: 'Ferrari: Body-shop paint imports tracking 12% above quarterly budget' },
      { sev: 'low', text: 'Mercedes-Benz tracking 3.9% under budget group-wide — healthy cadence' },
    ],
  },
  ferrari: {
    label: 'Ferrari', accent: '#F5C400', accentLight: 'rgba(245,196,0,0.08)', gradient: 'from-green-600/8 via-white/5 to-red-600/10',
    budget: 180, spend: 162, committed: 9, cycleDays: 8.2,
    categories: [
      { name: 'Lubricants & Fluids', pct: 30 }, { name: 'Body Paints & Coatings', pct: 22 },
      { name: 'Spares & Fasteners', pct: 13 }, { name: 'PPE & Safety', pct: 7 },
      { name: 'Tools & Equipment', pct: 6 }, { name: 'Housekeeping', pct: 5 },
      { name: 'Office Supplies', pct: 4 }, { name: 'Client Gifting (Cake)', pct: 4 },
      { name: 'Client Gifting (Bouquet)', pct: 4 }, { name: 'Work Wear', pct: 3 }, { name: 'Other', pct: 2 },
    ],
    locations: [
      { name: 'New Delhi', type: 'Showroom', budget: 70, spend: 64, po: 2, aging: false },
      { name: 'New Delhi', type: 'Workshop', budget: 55, spend: 53, po: 4, aging: true },
      { name: 'Mumbai', type: 'Showroom', budget: 35, spend: 30, po: 1, aging: false },
      { name: 'Bengaluru', type: 'Workshop', budget: 20, spend: 15, po: 2, aging: false },
    ],
    lifecycle: [
      { stage: 'PR Raised', count: 64, days: 0.6 }, { stage: 'Approved', count: 61, days: 1.4 },
      { stage: 'PO Issued', count: 58, days: 0.8 }, { stage: 'GRN Received', count: 52, days: 3.9 },
      { stage: 'Invoice Processed', count: 49, days: 1.0 }, { stage: 'Payment Released', count: 45, days: 0.5 },
    ],
    alerts: [
      { sev: 'high', text: 'New Delhi Workshop: 4 purchase orders pending approval beyond 5 working days' },
      { sev: 'medium', text: 'Body-shop paint imports tracking 12% above quarterly budget' },
    ],
  },
  rr: {
    label: 'Rolls-Royce', accent: '#4A4A4A', accentLight: 'rgba(74,74,74,0.08)', gradient: 'from-neutral-600/10 via-neutral-300/8 to-neutral-900/8',
    budget: 90, spend: 97, committed: 4, cycleDays: 9.5,
    categories: [
      { name: 'Body Paints & Coatings', pct: 27 }, { name: 'Lubricants & Fluids', pct: 24 },
      { name: 'Spares & Fasteners', pct: 14 }, { name: 'Client Gifting (Bouquet)', pct: 6 },
      { name: 'PPE & Safety', pct: 6 }, { name: 'Tools & Equipment', pct: 6 },
      { name: 'Housekeeping', pct: 5 }, { name: 'Client Gifting (Cake)', pct: 5 },
      { name: 'Office Supplies', pct: 3 }, { name: 'Work Wear', pct: 3 }, { name: 'Other', pct: 1 },
    ],
    locations: [
      { name: 'New Delhi', type: 'Showroom', budget: 40, spend: 44, po: 2, aging: true },
      { name: 'Mumbai', type: 'Workshop', budget: 50, spend: 53, po: 3, aging: true },
    ],
    lifecycle: [
      { stage: 'PR Raised', count: 22, days: 0.8 }, { stage: 'Approved', count: 21, days: 2.1 },
      { stage: 'PO Issued', count: 19, days: 1.1 }, { stage: 'GRN Received', count: 17, days: 4.6 },
      { stage: 'Invoice Processed', count: 16, days: 1.3 }, { stage: 'Payment Released', count: 14, days: 0.6 },
    ],
    alerts: [
      { sev: 'high', text: 'Group spend exceeds budget by 7.8% — bespoke paint consumables driving overrun' },
      { sev: 'high', text: 'Mumbai Workshop: GRN pending on 3 high-value imports beyond SLA' },
    ],
  },
  maserati: {
    label: 'Maserati', accent: '#1C0F05', accentLight: 'rgba(28,15,5,0.08)', gradient: 'from-red-950/10 via-amber-900/8 to-neutral-950/8',
    budget: 120, spend: 105, committed: 6, cycleDays: 7.1,
    categories: [
      { name: 'Lubricants & Fluids', pct: 29 }, { name: 'Body Paints & Coatings', pct: 19 },
      { name: 'Spares & Fasteners', pct: 16 }, { name: 'PPE & Safety', pct: 8 },
      { name: 'Tools & Equipment', pct: 7 }, { name: 'Housekeeping', pct: 5 },
      { name: 'Office Supplies', pct: 4 }, { name: 'Client Gifting (Cake)', pct: 4 },
      { name: 'Client Gifting (Bouquet)', pct: 3 }, { name: 'Work Wear', pct: 3 }, { name: 'Other', pct: 2 },
    ],
    locations: [
      { name: 'New Delhi', type: 'Showroom', budget: 45, spend: 38, po: 1, aging: false },
      { name: 'Pune', type: 'Workshop', budget: 40, spend: 37, po: 2, aging: false },
      { name: 'Ahmedabad', type: 'Showroom', budget: 35, spend: 30, po: 1, aging: false },
    ],
    lifecycle: [
      { stage: 'PR Raised', count: 31, days: 0.5 }, { stage: 'Approved', count: 29, days: 1.2 },
      { stage: 'PO Issued', count: 27, days: 0.7 }, { stage: 'GRN Received', count: 25, days: 2.8 },
      { stage: 'Invoice Processed', count: 23, days: 0.9 }, { stage: 'Payment Released', count: 21, days: 0.4 },
    ],
    alerts: [
      { sev: 'low', text: 'Ahmedabad Showroom tracking 14% under allocated budget — candidate to reallocate to Pune' },
    ],
  },
  bmw: {
    label: 'BMW', accent: '#0066B1', accentLight: 'rgba(0,102,177,0.08)', gradient: 'from-blue-600/10 via-white/5 to-slate-900/8',
    budget: 450, spend: 472, committed: 21, cycleDays: 5.8,
    categories: [
      { name: 'Lubricants & Fluids', pct: 27 }, { name: 'Spares & Fasteners', pct: 21 },
      { name: 'Body Paints & Coatings', pct: 15 }, { name: 'PPE & Safety', pct: 9 },
      { name: 'Tools & Equipment', pct: 7 }, { name: 'Housekeeping', pct: 6 },
      { name: 'Office Supplies', pct: 5 }, { name: 'Work Wear', pct: 5 },
      { name: 'Client Gifting (Cake)', pct: 2 }, { name: 'Client Gifting (Bouquet)', pct: 2 }, { name: 'Other', pct: 1 },
    ],
    locations: [
      { name: 'Gurugram', type: 'Showroom', budget: 90, spend: 96, po: 5, aging: true },
      { name: 'Gurugram', type: 'Workshop', budget: 110, spend: 118, po: 6, aging: true },
      { name: 'Mumbai', type: 'Workshop', budget: 95, spend: 98, po: 3, aging: false },
      { name: 'Chennai', type: 'Showroom', budget: 75, spend: 74, po: 2, aging: false },
      { name: 'Bengaluru', type: 'Workshop', budget: 80, spend: 86, po: 4, aging: true },
    ],
    lifecycle: [
      { stage: 'PR Raised', count: 212, days: 0.4 }, { stage: 'Approved', count: 204, days: 0.9 },
      { stage: 'PO Issued', count: 196, days: 0.6 }, { stage: 'GRN Received', count: 181, days: 2.3 },
      { stage: 'Invoice Processed', count: 172, days: 1.1 }, { stage: 'Payment Released', count: 160, days: 0.5 },
    ],
    alerts: [
      { sev: 'high', text: 'Gurugram Workshop: consumables spend 7.3% over budget, driven by spares category' },
      { sev: 'medium', text: '6 purchase orders pending approval beyond 5 working days' },
    ],
  },
  mercedes: {
    label: 'Mercedes-Benz', accent: '#000000', accentLight: 'rgba(0,0,0,0.06)', gradient: 'from-neutral-950/10 via-amber-500/8 to-neutral-600/8',
    budget: 380, spend: 365, committed: 18, cycleDays: 6.0,
    categories: [
      { name: 'Lubricants & Fluids', pct: 26 }, { name: 'Body Paints & Coatings', pct: 20 },
      { name: 'Spares & Fasteners', pct: 18 }, { name: 'PPE & Safety', pct: 9 },
      { name: 'Tools & Equipment', pct: 7 }, { name: 'Housekeeping', pct: 5 },
      { name: 'Office Supplies', pct: 5 }, { name: 'Client Gifting (Cake)', pct: 3 },
      { name: 'Client Gifting (Bouquet)', pct: 3 }, { name: 'Work Wear', pct: 3 }, { name: 'Other', pct: 1 },
    ],
    locations: [
      { name: 'Gurugram', type: 'Showroom', budget: 85, spend: 82, po: 3, aging: false },
      { name: 'Gurugram', type: 'Workshop', budget: 95, spend: 92, po: 4, aging: false },
      { name: 'Mumbai', type: 'Showroom', budget: 75, spend: 73, po: 2, aging: false },
      { name: 'Hyderabad', type: 'Workshop', budget: 65, spend: 62, po: 3, aging: false },
      { name: 'Bengaluru', type: 'Showroom', budget: 60, spend: 56, po: 2, aging: false },
    ],
    lifecycle: [
      { stage: 'PR Raised', count: 185, days: 0.4 }, { stage: 'Approved', count: 178, days: 0.9 },
      { stage: 'PO Issued', count: 170, days: 0.5 }, { stage: 'GRN Received', count: 160, days: 2.4 },
      { stage: 'Invoice Processed', count: 153, days: 1.0 }, { stage: 'Payment Released', count: 145, days: 0.4 },
    ],
    alerts: [
      { sev: 'low', text: 'Group tracking 3.9% under budget — strong fulfilment cadence across all locations' },
      { sev: 'medium', text: 'Hyderabad Workshop: 3 POs awaiting vendor confirmation beyond 3 days' },
    ],
  },
}

function fmtCur(l: number) {
  if (Math.abs(l) >= 100) return '\u20b9' + (l / 100).toFixed(2) + ' Cr'
  return '\u20b9' + l.toFixed(1) + ' L'
}
function fmtPct(p: number) { return (p > 0 ? '+' : '') + p.toFixed(1) + '%' }

// Returns true if the accent color is dark enough to need white text on it
function isDark(hex: string): boolean {
  const c = hex.replace('#', '')
  const r = parseInt(c.substring(0, 2), 16)
  const g = parseInt(c.substring(2, 4), 16)
  const b = parseInt(c.substring(4, 6), 16)
  return (r * 0.299 + g * 0.587 + b * 0.114) < 140
}

// Brands that should use black text in header regardless of luminance
const headerUsesBlackText: Record<BUKey, boolean> = {
  all: false, ferrari: false, rr: false, maserati: false, bmw: false, mercedes: false,
}

export default function CXODashboardPage() {
  const [current, setCurrent] = useState<BUKey>('all')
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

  // Locations available for current brand
  const availableLocations = current === 'all'
    ? ['All Locations', 'Gurugram', 'New Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Pune', 'Hyderabad', 'Ahmedabad']
    : ['All Locations', ...Array.from(new Set(BU_DATA[current].locations.map(l => l.name)))]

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



  // Brand logos (local) and true brand colors
  const brandInfo: Record<BUKey, { logo: string; color1: string; color2: string }> = {
    all:      { logo: '/logos/carscompany.png', color1: '#CC0000', color2: '#003DA5' },
    ferrari:  { logo: '/logos/ferrari.png', color1: '#CE1126', color2: '#008C45' },
    rr:       { logo: '/logos/rollsroyce.png', color1: '#4A4A4A', color2: '#C0C0C0' },
    maserati: { logo: '/logos/maserati.png', color1: '#1C0F05', color2: '#D4AF37' },
    bmw:      { logo: '/logos/bmw.png', color1: '#0066B1', color2: '#1A1A1A' },
    mercedes: { logo: '/logos/mercedes.png', color1: '#000000', color2: '#D4AF37' },
  }

  // Brand-themed chart color palettes
  const chartColors: Record<BUKey, string[]> = {
    all:      ['#CC0000', '#ffffff', '#003DA5', '#E8E8E8', '#D32F2F', '#F5F5F5', '#1565C0', '#CCCCCC', '#B71C1C', '#FAFAFA', '#0D47A1'],
    ferrari:  ['#CE1126', '#008C45', '#FFCC00', '#1A1A1A', '#8B0000', '#006B3F', '#CC9900', '#4A0000', '#004D2E', '#E63946', '#2D6A4F'],
    rr:       ['#1A1A1A', '#4A4A4A', '#808080', '#C0C0C0', '#2C2C2C', '#666666', '#999999', '#D4D4D4', '#383838', '#555555', '#ABABAB'],
    maserati: ['#1C0F05', '#8B0000', '#D4AF37', '#3E2712', '#6B0000', '#B8860B', '#2A1A0A', '#A0522D', '#DAA520', '#4A2C17', '#800000'],
    bmw:      ['#0066B1', '#1A1A1A', '#FFFFFF', '#003D6B', '#333333', '#0088E0', '#4A4A4A', '#005A9E', '#666666', '#0077CC', '#222222'],
    mercedes: ['#000000', '#D4AF37', '#C0C0C0', '#1A1A1A', '#B8860B', '#808080', '#333333', '#DAA520', '#999999', '#4A4A4A', '#A0A0A0'],
  }

  // Sidebar gradient per brand
  const sidebarBg: Record<BUKey, string> = {
    all:      'linear-gradient(180deg, #ffffff 0%, #f8f8f8 50%, #ffffff 100%)',
    ferrari:  'linear-gradient(180deg, #1a1400 0%, #3d2e00 30%, #1a0000 70%, #0a0a0a 100%)',
    rr:       'linear-gradient(180deg, #0a0a0a 0%, #1a1a1a 50%, #0a0a0a 100%)',
    maserati: 'linear-gradient(180deg, #0a0500 0%, #1C0F05 30%, #2a0000 70%, #0a0500 100%)',
    bmw:      'linear-gradient(180deg, #001a33 0%, #003366 50%, #001a33 100%)',
    mercedes: 'linear-gradient(180deg, #000000 0%, #1a1a1a 40%, #0d0d0d 70%, #000000 100%)',
  }

  // Page background - dark like sidebar with brand-colored glows
  const bgThemes: Record<BUKey, string> = {
    all: 'radial-gradient(ellipse at 80% 0%, rgba(204,0,0,0.05), transparent 40%), radial-gradient(ellipse at 10% 100%, rgba(0,61,165,0.04), transparent 40%), #ffffff',
    ferrari: 'radial-gradient(ellipse at 80% 0%, rgba(245,196,0,0.12), transparent 40%), radial-gradient(ellipse at 10% 100%, rgba(206,17,38,0.10), transparent 40%), #1a1400',
    rr: 'radial-gradient(ellipse at 80% 0%, rgba(192,192,192,0.08), transparent 40%), radial-gradient(ellipse at 10% 100%, rgba(74,74,74,0.10), transparent 40%), #0a0a0a',
    maserati: 'radial-gradient(ellipse at 80% 0%, rgba(212,175,55,0.08), transparent 40%), radial-gradient(ellipse at 10% 100%, rgba(139,0,0,0.12), transparent 40%), #0a0500',
    bmw: 'radial-gradient(ellipse at 80% 0%, rgba(0,102,177,0.15), transparent 40%), radial-gradient(ellipse at 10% 100%, rgba(0,50,100,0.10), transparent 40%), #001a33',
    mercedes: 'radial-gradient(ellipse at 80% 0%, rgba(212,175,55,0.08), transparent 40%), radial-gradient(ellipse at 10% 100%, rgba(192,192,192,0.06), transparent 40%), #000000',
  }

  return (
    <div className="min-h-screen flex transition-all duration-700 ease-in-out" style={{ background: bgThemes[current], fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[250px] flex flex-col transform transition-all duration-500 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: sidebarBg[current] }}
      >
        {/* Logo */}
        <div className={`flex items-center justify-center px-5 py-4 border-b relative ${current === 'all' ? 'border-black/10' : 'border-white/10'}`}>
          <button
            onClick={() => setSidebarOpen(false)}
            className={`absolute left-4 p-1 rounded-lg transition-colors ${current === 'all' ? 'text-black hover:bg-black/5' : 'text-white hover:bg-white/10'}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="11 17 6 12 11 7" /><polyline points="18 17 13 12 18 7" />
            </svg>
          </button>
          <div className="flex flex-col items-center gap-1">
            <img src={current === 'all' ? tradenxtLogoDark : tradenxtLogoWhite} alt="TradeNXT™" className="h-9 w-auto object-contain" />
            <span className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${current === 'all' ? 'text-black' : 'text-white'}`}>
              CXO Cockpit
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-hide">
          <div className="pb-2 px-3">
            <p className={`text-[10px] font-bold uppercase tracking-[0.15em] ${current === 'all' ? 'text-black' : 'text-white'}`}>Management</p>
          </div>
          <button
            key="all"
            onClick={() => { if ('all' === current) return; setCurrent('all'); setSelectedLocation('All Locations'); startEntrance(true) }}
            className={`group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[12px] font-medium transition-all duration-200 ${
              current === 'all'
                ? (current === 'all' ? 'bg-black/8 text-black border border-black/10' : 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-white/10')
                : (current === 'all' ? 'text-black hover:bg-black/5' : 'text-white hover:text-white hover:bg-white/10')
            }`}
          >
            {brandInfo['all'].logo ? (
              <img src={brandInfo['all'].logo} alt={BU_DATA['all'].label} className="w-5 h-5 rounded-full object-cover flex-shrink-0" />
            ) : (
              <span className="w-5 h-5 rounded-full flex-shrink-0" style={{ background: BU_DATA['all'].accent }} />
            )}
            <span>{BU_DATA['all'].label}</span>
            {current === 'all' && <div className="ml-auto w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#003DA5' }} />}
          </button>

          <div className="pb-2 pt-4 px-3">
            <p className={`text-[10px] font-bold uppercase tracking-[0.15em] ${current === 'all' ? 'text-black' : 'text-white'}`}>Business Units</p>
          </div>
          {BU_KEYS.filter(k => k !== 'all').map(k => (
            <button
              key={k}
              onClick={() => { if (k === current) return; setCurrent(k); setSelectedLocation('All Locations'); startEntrance(true) }}
              className={`group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[12px] font-medium transition-all duration-200 ${
                current === k
                  ? (current === 'all' ? 'bg-black/8 text-black border border-black/10' : 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-white/10')
                  : (current === 'all' ? 'text-black hover:bg-black/5' : 'text-white hover:text-white hover:bg-white/10')
              }`}
            >
              {brandInfo[k].logo ? (
                <img src={brandInfo[k].logo} alt={BU_DATA[k].label} className="w-5 h-5 rounded-full object-cover flex-shrink-0" />
              ) : (
                <span className="w-5 h-5 rounded-full flex-shrink-0" style={{ background: BU_DATA[k].accent }} />
              )}
              <span>{BU_DATA[k].label}</span>
              {current === k && <div className="ml-auto w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: current === 'all' ? '#CC0000' : '#a78bfa' }} />}
            </button>
          ))}
        </nav>

        {/* User Info */}
        <div className={`px-4 py-4 border-t ${current === 'all' ? 'border-black/10' : 'border-white/10'}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden shadow-lg shadow-cyan-500/20">
              <img src="/logos/cfo.png" alt="CFO" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`font-medium text-xs truncate ${current === 'all' ? 'text-black' : 'text-white'}`}>Chief Financial Officer</p>
              <p className={`text-[11px] truncate ${current === 'all' ? 'text-black' : 'text-white'}`}>Select Cars Group</p>
            </div>
          </div>
          <a
            href={`${import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'}/?tab=client&loginType=cxo`}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200 ${current === 'all' ? 'text-black hover:text-rose-600 hover:bg-rose-50' : 'text-white hover:text-rose-400 hover:bg-rose-500/10'}`}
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
        <header className="border-b sticky top-0 z-30 shadow-sm transition-all duration-500 backdrop-blur-xl" style={{ background: `${BU_DATA[current].accent}dd`, borderColor: current === 'all' ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-4 px-4 lg:px-6 py-3 h-[72px]">
            <button
              onClick={() => setSidebarOpen(true)}
              className={`p-2 rounded-xl transition-all ${!headerUsesBlackText[current] ? 'text-white hover:text-white hover:bg-white/10' : 'text-black hover:text-black hover:bg-black/10'}`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {/* Left: Title + Brand Logo */}
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                <img src={brandInfo[current].logo} alt={BU_DATA[current].label} className="w-full h-full object-cover" />
              </div>
              <div>
                <h2 className={`text-2xl font-extrabold truncate transition-colors duration-300 ${!headerUsesBlackText[current] ? 'text-white' : 'text-black'}`}>
                  {current === 'all' ? 'Select Cars' : BU_DATA[current].label + ' — Cockpit'}
                </h2>
              </div>
            </div>

            {/* Right: Controls */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Period Dropdown */}
              <div className="relative hidden sm:block">
                <button
                  onClick={() => { setPeriodOpen(!periodOpen); setLocationOpen(false) }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${!headerUsesBlackText[current] ? 'bg-white/10 border border-white/10 text-white hover:bg-white/15' : 'bg-black/10 border border-black/10 text-black hover:bg-black/15'}`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  {selectedPeriod}
                  <span className={!headerUsesBlackText[current] ? 'text-white' : 'text-black'}>▾</span>
                </button>
                {periodOpen && (
                  <div className="absolute top-full right-0 mt-1 w-52 bg-white border border-black/10 rounded-xl shadow-xl z-50 py-1 overflow-hidden">
                    {periods.map(p => (
                      <button
                        key={p}
                        onClick={() => { setPeriodOpen(false); setSelectedPeriod(p) }}
                        className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors ${
                          selectedPeriod === p ? 'bg-red-50 text-red-700 font-bold' : 'text-black hover:bg-black/5'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {/* Location Dropdown */}
              <div className="relative hidden sm:block">
                <button
                  onClick={() => { setLocationOpen(!locationOpen); setPeriodOpen(false) }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${!headerUsesBlackText[current] ? 'bg-white/10 border border-white/10 text-white hover:bg-white/15' : 'bg-black/10 border border-black/10 text-black hover:bg-black/15'}`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {selectedLocation}
                  <span className={!headerUsesBlackText[current] ? 'text-white' : 'text-black'}>▾</span>
                </button>
                {locationOpen && (
                  <div className="absolute top-full right-0 mt-1 w-44 bg-white border border-black/10 rounded-xl shadow-xl z-50 py-1 overflow-hidden">
                    {availableLocations.map(loc => (
                      <button
                        key={loc}
                        onClick={() => { setLocationOpen(false); setSelectedLocation(loc) }}
                        className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors ${
                          selectedLocation === loc ? 'bg-red-50 text-red-700 font-bold' : 'text-black hover:bg-black/5'
                        }`}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className={`w-px h-6 mx-1 hidden sm:block ${!headerUsesBlackText[current] ? 'bg-white/10' : 'bg-black/10'}`} />
              <div className="w-9 h-9 rounded-xl overflow-hidden shadow-md">
                <img src="/logos/cfo.png" alt="CFO" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          {/* Brand Rail Tabs - Chrome style */}
          <div className="flex items-end px-4 lg:px-6 overflow-x-auto scrollbar-hide">
            {BU_KEYS.map(k => {
              const isActive = current === k
              const useBlack = headerUsesBlackText[current]
              return (
                <button
                  key={k}
                  onClick={() => { if (k === current) return; setCurrent(k); setSelectedLocation('All Locations'); startEntrance(true) }}
                  className={`relative flex-1 flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all duration-200 rounded-t-xl ${
                    isActive
                      ? (useBlack ? 'bg-black/15 text-black' : 'bg-white/15 text-white')
                      : (useBlack ? 'text-black/70 hover:text-black hover:bg-black/5' : 'text-white/70 hover:text-white hover:bg-white/5')
                  }`}
                  style={isActive ? { boxShadow: `inset 0 -3px 0 0 ${BU_DATA[k].accent}` } : {}}
                >
                  {brandInfo[k].logo ? (
                    <img src={brandInfo[k].logo} alt={BU_DATA[k].label} className="w-7 h-7 object-contain" />
                  ) : (
                    <span className="w-3 h-3 rounded-full" style={{ background: BU_DATA[k].accent }} />
                  )}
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
              <div className="w-9 h-9 rounded-full animate-spin" style={{ border: `3px solid ${BU_DATA[current].accent}22`, borderTopColor: BU_DATA[current].accent }} />
            </div>
          )}
          {/* KPI Strip */}
          <div style={sectionStyle(0)}>
          {(() => {
            const d = BU_DATA[current]
            const filteredLocs = d.locations.filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
            const locRatio = selectedLocation === 'All Locations' ? 1 : filteredLocs.reduce((s, l) => s + l.budget, 0) / d.locations.reduce((s, l) => s + l.budget, 0)
            const budget = Math.round(d.budget * mult * locRatio)
            const spend = Math.round(d.spend * mult * spendVar * locRatio)
            const committed = Math.round(d.committed * mult * locRatio)
            const variance = (spend - budget) / budget * 100
            const savings = -variance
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
                  <div key={i} className={`backdrop-blur-sm rounded-xl p-4 transition-all relative overflow-hidden ${current === 'all' ? 'bg-black/5 border border-black/10 hover:bg-black/8' : 'bg-white/5 border border-white/10 hover:bg-white/8'}`}>
                    <div className="absolute top-0 left-0 w-full h-0.5" style={{ background: d.accent }} />
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-base">{k.icon}</span>
                      <span className={`text-[10px] uppercase tracking-wider font-semibold ${current === 'all' ? 'text-black' : 'text-white'}`}>{k.label}</span>
                    </div>
                    <div className="text-xl font-bold font-mono" style={{ color: k.color || (current === 'all' ? '#000000' : '#ffffff') }}>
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
            const isAll = current === 'all'
            const barItems = isAll
              ? BU_KEYS.filter(k => k !== 'all').map(k => ({ name: BU_DATA[k].label, budget: Math.round(BU_DATA[k].budget * mult), spend: Math.round(BU_DATA[k].spend * mult * spendVar), color: BU_DATA[k].accent }))
              : d.locations
                  .filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
                  .map(l => ({ name: l.name, sub: l.type, budget: Math.round(l.budget * mult), spend: Math.round(l.spend * mult * spendVar), color: d.accent }))
            const maxBar = Math.max(...barItems.map(i => Math.max(i.budget, i.spend))) * 1.15

            return (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {/* Budget vs Spend */}
                <div className={`lg:col-span-3 backdrop-blur-sm rounded-xl p-5 ${current === 'all' ? 'bg-black/5 border border-black/10' : 'bg-white/5 border border-white/10'}`}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className={`text-sm font-bold ${current === 'all' ? 'text-black' : 'text-white'}`}>
                      {isAll ? 'Budget vs Spend by Business Unit' : `Budget vs Spend · ${d.label}`}
                    </h3>
                    <span className={`text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>{isAll ? 'All 5 business units' : 'Showrooms & workshops'} · ₹ in Lakh</span>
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
                            <div
                              className={`w-4 rounded-t-md border-2 border-dashed ${current === 'all' ? 'border-black/40' : 'border-white/50'}`}
                              style={{ height: `${bh}%` }}
                              title={`Budget: ${fmtCur(item.budget)}`}
                            />
                            <div
                              className="w-4 rounded-t-md"
                              style={{ height: `${sh}%`, background: item.color }}
                              title={`Spend: ${fmtCur(item.spend)}`}
                            />
                          </div>
                          <p className={`text-[10px] font-medium mt-2 text-center leading-tight ${current === 'all' ? 'text-black' : 'text-white'}`}>{item.name}</p>
                          {'sub' in item && <p className={`text-[9px] ${current === 'all' ? 'text-black' : 'text-white'}`}>{(item as any).sub}</p>}
                        </div>
                      )
                    })}
                  </div>
                  <div className={`flex gap-4 mt-3 text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>
                    <span className="flex items-center gap-1.5"><span className={`w-3 h-3 border-2 border-dashed rounded-sm ${current === 'all' ? 'border-black/40' : 'border-white/50'}`} />Budget</span>
                    <span className="flex items-center gap-1.5">⚠️ Over Budget</span>
                  </div>
                </div>

                {/* Category Split */}
                <div className={`lg:col-span-2 backdrop-blur-sm rounded-xl p-5 ${current === 'all' ? 'bg-black/5 border border-black/10' : 'bg-white/5 border border-white/10'}`}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className={`text-sm font-bold ${current === 'all' ? 'text-black' : 'text-white'}`}>Category Split</h3>
                    <span className={`text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>Share of spend</span>
                  </div>
                  {(() => {
                    // Shift category percentages significantly per period
                    const periodIdx = periods.indexOf(selectedPeriod)
                    const categories = d.categories.map((c, i) => {
                      const shift = ((periodIdx - 1) * (i % 2 === 0 ? 3.5 : -2.8) + (i % 3 === 0 ? periodIdx * 2 : -periodIdx * 1.5))
                      const newPct = Math.max(2, Math.round(c.pct + shift))
                      return { ...c, pct: newPct }
                    })
                    // Normalize to 100%
                    const total = categories.reduce((s, c) => s + c.pct, 0)
                    const normalized = categories.map(c => ({ ...c, pct: Math.round(c.pct / total * 100) }))
                    const colors = chartColors[current]
                    return (
                      <div className="flex items-center gap-4">
                        <svg width="120" height="120" viewBox="0 0 120 120" className="flex-shrink-0">
                          <circle cx="60" cy="60" r="53" fill="none" stroke={current === 'all' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.15)'} strokeWidth="1" />
                          {(() => {
                            const r = 45, cx = 60, cy = 60, circ = 2 * Math.PI * r
                            let offset = 0
                            return normalized.map((c, i) => {
                              const len = circ * (c.pct / 100)
                              const el = (
                                <circle
                                  key={i}
                                  cx={cx} cy={cy} r={r}
                                  fill="none"
                                  stroke={colors[i % colors.length]}
                                  strokeWidth="16"
                                  strokeDasharray={`${len} ${circ - len}`}
                                  strokeDashoffset={-offset}
                                  transform={`rotate(-90 ${cx} ${cy})`}
                                />
                              )
                              offset += len
                              return el
                            })
                          })()}
                          <circle cx="60" cy="60" r="29" fill={current === 'all' ? 'rgba(255,255,255,0.9)' : 'rgba(15,23,42,0.8)'} stroke={current === 'all' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.15)'} strokeWidth="1" />
                        </svg>
                        <div className="flex-1 space-y-1.5 max-h-[180px] overflow-y-auto">
                          {normalized.map((c, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px]">
                              <span className={`flex items-center gap-2 ${current === 'all' ? 'text-black' : 'text-white'}`}>
                                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: colors[i % colors.length] }} />
                                {c.name}
                              </span>
                              <span className={`font-mono ${current === 'all' ? 'text-black' : 'text-white'}`}>{c.pct}%</span>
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
            const filteredLocs = d.locations.filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
            const locRatio = selectedLocation === 'All Locations' ? 1 : filteredLocs.reduce((s, l) => s + l.budget, 0) / d.locations.reduce((s, l) => s + l.budget, 0)
            const stages = d.lifecycle.map(s => ({ ...s, count: Math.round(s.count * mult * locRatio) }))
            const maxDays = Math.max(...stages.map(s => s.days))
            return (
              <div className={`backdrop-blur-sm rounded-xl p-5 ${current === 'all' ? 'bg-black/5 border border-black/10' : 'bg-white/5 border border-white/10'}`}>
                <div className="flex items-baseline justify-between mb-5">
                  <h3 className={`text-sm font-bold ${current === 'all' ? 'text-black' : 'text-white'}`}>Order Fulfilment Lifecycle{current !== 'all' ? ` · ${d.label}` : ''}</h3>
                  <span className={`text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>Volume per stage · avg days · bottleneck flagged</span>
                </div>
                <div className="relative flex items-start justify-between px-4">
                  <div className={`absolute top-[22px] left-[60px] right-[60px] h-0.5 ${current === 'all' ? 'bg-black/10' : 'bg-white/10'}`} />
                  {stages.map((s, i) => {
                    const isBottleneck = s.days === maxDays
                    return (
                      <div key={i} className="relative flex flex-col items-center text-center flex-1">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center z-10 border-2 text-xs font-bold ${
                          isBottleneck
                            ? 'border-red-400 bg-red-500/20 text-red-400 shadow-md shadow-red-500/20'
                            : (current === 'all' ? 'border-black/20 bg-black/5 text-black' : 'border-white/20 bg-white/5 text-white')
                        }`}>
                          {isBottleneck ? '!' : (i + 1)}
                        </div>
                        <span className={`font-mono text-base font-bold mt-2 ${current === 'all' ? 'text-black' : 'text-white'}`}>{s.count}</span>
                        <span className={`text-[10px] mt-1 max-w-[80px] leading-tight ${current === 'all' ? 'text-black' : 'text-white'}`}>{s.stage}</span>
                        <span className={`text-[11px] font-mono mt-1.5 px-2 py-0.5 rounded-full ${
                          isBottleneck
                            ? 'bg-red-500/15 border border-red-500/30 text-red-400'
                            : (current === 'all' ? 'bg-black/5 border border-black/10 text-black' : 'bg-white/5 border border-white/10 text-white')
                        }`}>
                          {s.days.toFixed(1)}d
                        </span>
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
            const filteredLocations = d.locations.filter(l => selectedLocation === 'All Locations' || l.name === selectedLocation)
            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Branch Fulfilment Table */}
                <div className={`backdrop-blur-sm rounded-xl p-5 ${current === 'all' ? 'bg-black/5 border border-black/10' : 'bg-white/5 border border-white/10'}`}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className={`text-sm font-bold ${current === 'all' ? 'text-black' : 'text-white'}`}>
                      {current === 'all' ? 'Top Branches Across Group' : `Showroom & Workshop Fulfilment · ${d.label}`}
                    </h3>
                    <span className={`text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>Budget vs spend by branch</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className={`border-b ${current === 'all' ? 'border-black/10' : 'border-white/10'}`}>
                          <th className={`text-left py-2 px-2 text-[10px] uppercase tracking-wider font-semibold ${current === 'all' ? 'text-black' : 'text-white'}`}>Location</th>
                          <th className={`text-right py-2 px-2 text-[10px] uppercase tracking-wider font-semibold ${current === 'all' ? 'text-black' : 'text-white'}`}>Budget</th>
                          <th className={`text-right py-2 px-2 text-[10px] uppercase tracking-wider font-semibold ${current === 'all' ? 'text-black' : 'text-white'}`}>Spend</th>
                          <th className={`text-right py-2 px-2 text-[10px] uppercase tracking-wider font-semibold ${current === 'all' ? 'text-black' : 'text-white'}`}>Var.</th>
                          <th className={`text-right py-2 px-2 text-[10px] uppercase tracking-wider font-semibold ${current === 'all' ? 'text-black' : 'text-white'}`}>POs</th>
                          <th className="py-2 px-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLocations.map((loc, i) => {
                          const locBudget = Math.round(loc.budget * mult)
                          const locSpend = Math.round(loc.spend * mult * spendVar)
                          const v = (locSpend - locBudget) / locBudget * 100
                          return (
                            <tr key={i} className={`border-b transition-colors ${current === 'all' ? 'border-black/5 hover:bg-black/5' : 'border-white/5 hover:bg-white/5'}`}>
                              <td className="py-2.5 px-2">
                                <span className={`font-semibold ${current === 'all' ? 'text-black' : 'text-white'}`}>{loc.name}</span>
                                <span className={`block text-[10px] ${current === 'all' ? 'text-black' : 'text-white'}`}>{loc.type}</span>
                              </td>
                              <td className={`text-right py-2.5 px-2 font-mono ${current === 'all' ? 'text-black' : 'text-white'}`}>{fmtCur(locBudget)}</td>
                              <td className={`text-right py-2.5 px-2 font-mono ${current === 'all' ? 'text-black' : 'text-white'}`}>{fmtCur(locSpend)}</td>
                              <td className={`text-right py-2.5 px-2 font-mono font-semibold ${v > 0 ? 'text-red-400' : 'text-green-400'}`}>{fmtPct(v)}</td>
                              <td className={`text-right py-2.5 px-2 font-mono ${current === 'all' ? 'text-black' : 'text-white'}`}>{loc.po}</td>
                              <td className="py-2.5 px-2">
                                {loc.aging
                                  ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/15 text-red-400 border border-red-500/30">Aging</span>
                                  : <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-500/15 text-green-400 border border-green-500/30">On track</span>
                                }
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Risk & Alerts */}
                <div className={`backdrop-blur-sm rounded-xl p-5 ${current === 'all' ? 'bg-black/5 border border-black/10' : 'bg-white/5 border border-white/10'}`}>
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className={`text-sm font-bold ${current === 'all' ? 'text-black' : 'text-white'}`}>Risk & Approvals Watchlist</h3>
                    <span className={`text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>Actionable items</span>
                  </div>
                  <div className="space-y-2.5">
                    {d.alerts.length > 0 ? d.alerts.map((alert, i) => (
                      <div key={i} className={`flex gap-3 p-3 rounded-lg transition-colors ${current === 'all' ? 'bg-black/5 border border-black/10 hover:border-black/20' : 'bg-white/5 border border-white/10 hover:border-white/20'}`}>
                        <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          alert.sev === 'high' ? 'bg-red-500' : alert.sev === 'medium' ? 'bg-amber-500' : 'bg-green-500'
                        }`} />
                        <p className={`text-xs leading-relaxed ${current === 'all' ? 'text-black' : 'text-white'}`}>{alert.text}</p>
                      </div>
                    )) : (
                      <div className="flex gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                        <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0 bg-green-500" />
                        <p className="text-xs text-green-400 leading-relaxed">No open risk items for this business unit.</p>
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
            return (
              <div className={`mt-4 px-4 py-3 backdrop-blur-sm rounded-xl flex flex-col sm:flex-row justify-between items-center gap-1 ${current === 'all' ? 'bg-black/5 border border-black/10' : 'bg-white/5 border border-white/10'}`}>
                <span className={`text-[11px] flex items-center gap-1.5 ${current === 'all' ? 'text-black' : 'text-white'}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  Data as of {timeStr} · Refreshed hourly from TradeNXT™ Procure-to-Pay ledger
                </span>
                <span className={`text-[11px] font-medium ${current === 'all' ? 'text-black' : 'text-white'}`}>TradeNXT™ · Agentic Aggregator Platform for Multi-Brand Enterprise Procurement</span>
              </div>
            )
          })()}
          </div>
        </main>

        {/* Footer */}
        <footer className={`border-t backdrop-blur-sm ${current === 'all' ? 'border-black/10 bg-black/5' : 'border-white/10 bg-black/30'}`}>
          <div className="flex flex-col sm:flex-row justify-between items-center px-6 py-3 gap-2">
            <span className={`text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>
              © 2026 ProcurAI Technologies Pvt. Ltd.
            </span>
            <div className="flex items-center gap-4">
              <a href="/privacy-policy.pdf" target="_blank" rel="noopener noreferrer" className={`text-[11px] transition-colors ${current === 'all' ? 'text-black hover:text-red-600' : 'text-white hover:text-cyan-400'}`}>
                Privacy Policy
              </a>
              <a href="https://www.linkedin.com/company/procur-ai-poweredbyaws/posts/?feedView=all" target="_blank" rel="noopener noreferrer" className={`transition-colors ${current === 'all' ? 'text-black hover:text-red-600' : 'text-white hover:text-cyan-400'}`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
              <div className="flex items-center gap-1.5">
                <span className={`text-[11px] ${current === 'all' ? 'text-black' : 'text-white'}`}>Powered by</span>
                <img src={awsLogo} alt="AWS" className={`h-4 w-auto object-contain ${current === 'all' ? 'opacity-70' : 'opacity-40'}`} />
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
