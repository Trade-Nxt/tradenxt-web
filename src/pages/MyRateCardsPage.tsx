import { useEffect, useState } from 'react'
import { IndianRupee, Package, ChevronDown, ChevronUp, Search } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { clientRateCardService } from '@/services/clientRateCardService'
import Header from '@/components/Header'

interface RateCard {
  _id: string
  productId: { _id: string; name: string; sku: string; images?: Array<{ url: string }> }
  basePrice: number
  effectivePrice?: number
  unit: string
  gstRate: number
  hsnCode: string
  moq: number
  leadTimeDays: number
  branchPricing: Array<{ branchId: { _id: string; branchName: string; branchCode: string }; price: number }>
  bulkSlabs: Array<{ minQty: number; maxQty: number | null; price: number }>
  validFrom: string
  validTo: string
  isActive: boolean
}

export default function MyRateCardsPage() {
  const { isBranchAdmin } = useAuthStore()
  const [rateCards, setRateCards] = useState<RateCard[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchRateCards()
  }, [page])

  const fetchRateCards = async () => {
    try {
      setLoading(true)
      console.log('[MyRateCards] Fetching rate cards...')
      const res = await clientRateCardService.getMyRateCards({ page, limit: 20 })
      console.log('[MyRateCards] API response:', res.status, res.data)
      setRateCards(res.data?.data || [])
      setTotal(res.data?.pagination?.total || 0)
      setPages(res.data?.pagination?.pages || 0)
    } catch (err: any) {
      console.error('[MyRateCards] Error:', err.response?.status, err.response?.data || err.message)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  const filtered = search
    ? rateCards.filter(rc =>
        rc.productId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        rc.productId?.sku?.toLowerCase().includes(search.toLowerCase())
      )
    : rateCards

  const isBranch = isBranchAdmin()

  return (
    <>
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Rate Cards</h1>
            <p className="text-slate-500 text-sm mt-1">
              {isBranch ? 'Your branch pricing for available products' : 'Pricing assigned to your company'}
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none w-full"
            />
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className="bg-indigo-50 p-2.5 rounded-lg">
              <Package className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Products</p>
              <p className="text-xl font-bold text-slate-900">{total}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className="bg-green-50 p-2.5 rounded-lg">
              <IndianRupee className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Active Rate Cards</p>
              <p className="text-xl font-bold text-slate-900">{rateCards.filter(rc => rc.isActive).length}</p>
            </div>
          </div>
        </div>

        {/* Rate Cards List */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-indigo-600" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Package className="h-10 w-10 mx-auto mb-3 text-slate-300" />
              <p className="font-medium">No rate cards found</p>
              <p className="text-sm mt-1">No pricing has been assigned yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map(rc => {
                const isExpanded = expandedId === rc._id
                const displayPrice = isBranch && rc.effectivePrice != null ? rc.effectivePrice : rc.basePrice

                return (
                  <div key={rc._id}>
                    {/* Main row */}
                    <div
                      className="flex items-center gap-4 px-4 sm:px-6 py-4 hover:bg-slate-50 cursor-pointer transition-colors"
                      onClick={() => setExpandedId(isExpanded ? null : rc._id)}
                    >
                      {/* Product image */}
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {rc.productId?.images?.[0]?.url ? (
                          <img src={rc.productId.images[0].url} alt={rc.productId.name} className="w-full h-full object-contain p-1" />
                        ) : (
                          <Package className="w-5 h-5 text-slate-400" />
                        )}
                      </div>

                      {/* Product info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 truncate">{rc.productId?.name}</p>
                        <p className="text-xs text-slate-500">{rc.productId?.sku}</p>
                      </div>

                      {/* Price */}
                      <div className="text-right flex-shrink-0">
                        <p className="font-semibold text-slate-900">₹{displayPrice.toLocaleString()}<span className="text-xs font-normal text-slate-500">/{rc.unit}</span></p>
                        <p className="text-xs text-slate-500">+{rc.gstRate}% GST</p>
                      </div>

                      {/* Validity badge */}
                      <span className="hidden sm:inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-800 flex-shrink-0">
                        Active
                      </span>

                      {/* Expand icon */}
                      <div className="flex-shrink-0 text-slate-400">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="px-4 sm:px-6 pb-4 bg-slate-50 border-t border-slate-100">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4">
                          <div>
                            <p className="text-xs text-slate-500">Base Price</p>
                            <p className="text-sm font-medium text-slate-900">₹{rc.basePrice.toLocaleString()}/{rc.unit}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">HSN Code</p>
                            <p className="text-sm font-medium text-slate-900">{rc.hsnCode || '—'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Min Order Qty</p>
                            <p className="text-sm font-medium text-slate-900">{rc.moq}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Lead Time</p>
                            <p className="text-sm font-medium text-slate-900">{rc.leadTimeDays} days</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Valid From</p>
                            <p className="text-sm font-medium text-slate-900">{formatDate(rc.validFrom)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Valid To</p>
                            <p className="text-sm font-medium text-slate-900">{formatDate(rc.validTo)}</p>
                          </div>
                        </div>

                        {/* Branch pricing (visible to central admin) */}
                        {!isBranch && rc.branchPricing.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Branch Pricing</p>
                            <div className="flex flex-wrap gap-2">
                              {rc.branchPricing.map((bp, i) => (
                                <span key={i} className="inline-flex px-2.5 py-1 text-xs bg-blue-50 text-blue-700 rounded-lg">
                                  {bp.branchId?.branchName || bp.branchId?.branchCode}: ₹{bp.price.toLocaleString()}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Bulk slabs */}
                        {rc.bulkSlabs.length > 0 && (
                          <div className="mt-3">
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Quantity Slabs</p>
                            <div className="flex flex-wrap gap-2">
                              {rc.bulkSlabs.map((bs, i) => (
                                <span key={i} className="inline-flex px-2.5 py-1 text-xs bg-purple-50 text-purple-700 rounded-lg">
                                  {bs.minQty}{bs.maxQty ? `–${bs.maxQty}` : '+'} units: ₹{bs.price.toLocaleString()}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {pages > 1 && (
            <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between">
              <p className="text-sm text-slate-600">
                Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total}
              </p>
              <div className="flex gap-2">
                <button onClick={() => setPage(page - 1)} disabled={page === 1}
                  className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed">
                  Previous
                </button>
                <button onClick={() => setPage(page + 1)} disabled={page === pages}
                  className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed">
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
