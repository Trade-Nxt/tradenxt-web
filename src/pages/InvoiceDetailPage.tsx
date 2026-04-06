import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Download, FileText, CheckCircle2, Clock,
  XCircle, Send, Building2, Calendar, Hash, ChevronRight
} from 'lucide-react';
import Header from '@/components/Header';
import { invoiceService } from '@/services/invoiceService';
import tradenxtLogo from '@/assets/tradenxt-logo.svg';

interface Invoice {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  status: string;
  paymentTerms: string;
  notes: string;
  amount: number;
  items: Array<{
    name: string; sku: string; quantity: number;
    unitPrice: number; gstRate: number; gstAmount: number; totalAmount: number;
  }>;
  totals?: { subtotal: number; totalDiscount: number; taxableAmount: number; gstTotal: number; grandTotal: number };
  orderId?: { _id: string; orderNumber: string };
  customerId?: {
    companyName: string;
    billToAddress?: { addressLine1: string; addressLine2?: string; city: string; state: string; pincode: string };
    addresses?: { billing: { street: string; city: string; state: string; pincode: string } };
  };
  branchId?: {
    companyName?: string; name?: string; gstTradeName?: string;
    billToAddress?: { addressLine1: string; addressLine2?: string; city: string; state: string; pincode: string };
  };
}

const STATUS_CONFIG: Record<string, { label: string; badge: string; icon: any }> = {
  paid:      { label: 'Paid',      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  sent:      { label: 'Sent',      badge: 'bg-sky-50 text-sky-700 border-sky-200',             icon: Send },
  pending:   { label: 'Pending',   badge: 'bg-amber-50 text-amber-700 border-amber-200',       icon: Clock },
  cancelled: { label: 'Cancelled', badge: 'bg-slate-100 text-slate-600 border-slate-200',      icon: XCircle },
};

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      invoiceService.getInvoiceById(id)
        .then(r => setInvoice(r.invoice))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 font-medium">Loading invoice…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-slate-400" />
            </div>
            <h2 className="font-bold text-slate-900 mb-2">Invoice not found</h2>
            <button onClick={() => navigate('/invoices')} className="text-sm text-primary font-semibold hover:underline">
              Back to Invoices
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cfg = STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG['pending'];
  const StatusIcon = cfg.icon;
  const items = invoice.items || [];
  const isCombined = (invoice as any).invoiceType === 'combined';

  // Group items by challanNumber for combined invoices
  const groupedItems: Record<string, typeof items> = {};
  if (isCombined) {
    for (const item of items) {
      const key = (item as any).challanNumber || 'Other';
      if (!groupedItems[key]) groupedItems[key] = [];
      groupedItems[key].push(item);
    }
  }

  const getChallanDate = (challanNumber: string) => {
    const ref = (invoice as any).challans?.find((c: any) => c.challanNumber === challanNumber);
    return ref?.challanDate ? new Date(ref.challanDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  };

  const subtotal = (invoice as any).totals?.subtotal ?? items.reduce((s, i) => s + (i.unitPrice * i.quantity), 0);
  const totalGst = (invoice as any).totals?.gstTotal ?? items.reduce((s, i) => s + (i.gstAmount || 0), 0);
  const grandTotal = (invoice as any).totals?.grandTotal ?? invoice.amount;
  const isOverdue = invoice.status === 'pending' && new Date(invoice.dueDate) < new Date();

  // Resolve bill-to
  const billingAddress = (invoice as any).billingAddress;
  const billTo = billingAddress?.branchName ? null : (invoice.branchId || invoice.customerId);
  const billToName = billingAddress?.gstTradeName || billingAddress?.branchName
    || (billTo as any)?.gstTradeName || (billTo as any)?.companyName || (billTo as any)?.name || 'N/A';
  const billToAddr = billingAddress?.addressLine1 ? billingAddress
    : (billTo as any)?.billToAddress || (invoice.customerId as any)?.addresses?.billing;

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, hsl(220,45%,97%) 0%, hsl(267,30%,96%) 100%)' }}>
      <Header />

      {/* ── DARK HEADER ── */}
      <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(220,45%,10%) 0%, hsl(230,50%,8%) 60%, hsl(267,55%,16%) 100%)' }}>
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10 pointer-events-none" style={{ background: 'radial-gradient(circle, hsl(199,89%,50%) 0%, transparent 70%)', transform: 'translate(30%,-50%)' }} />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-14">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-white/40 mb-2">
                <span className="hover:text-white/70 cursor-pointer transition-colors" onClick={() => navigate('/home')}>Home</span>
                <ChevronRight className="w-3 h-3" />
                <span className="hover:text-white/70 cursor-pointer transition-colors" onClick={() => navigate('/invoices')}>Invoices</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-white/60">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white">{invoice.invoiceNumber}</h1>
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${cfg.badge}`}>
                  <StatusIcon className="w-3.5 h-3.5" /> {cfg.label}
                </span>
                {isCombined && (
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-400/20 text-purple-200 border border-purple-400/30">
                    Combined Invoice
                  </span>
                )}
                {isOverdue && (
                  <span className="text-xs font-bold text-red-400 bg-red-400/10 border border-red-400/20 px-2.5 py-1 rounded-full">Overdue</span>
                )}
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 gradient-brand text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-brand hover:opacity-90 transition-all"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10 pb-10">

        {/* ── INVOICE DOCUMENT ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden print:shadow-none print:border-0">

          {/* Invoice header */}
          <div className="px-8 pt-8 pb-6 border-b border-slate-100">
            <div className="flex items-start justify-between">
              {/* Brand */}
              <div>
                <img src={tradenxtLogo} alt="TradeNXT" className="h-8 w-auto object-contain mb-3" />
                <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
                  ProcurAI Technologies Pvt. Ltd.<br />
                  Easy Works Space, JMD Megapolis,<br />
                  Sohna Road, Sector 48, Gurgaon 122018
                </p>
              </div>
              {/* Invoice meta */}
              <div className="text-right">
                <div className="inline-flex items-center gap-2 gradient-brand text-white px-4 py-2 rounded-xl mb-3 shadow-brand">
                  <FileText className="w-4 h-4" />
                  <span className="font-bold text-sm">TAX INVOICE</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex items-center justify-end gap-2 text-slate-600">
                    <Hash className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-bold text-slate-900">{invoice.invoiceNumber}</span>
                  </div>
                  <div className="flex items-center justify-end gap-2 text-slate-600">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{new Date(invoice.invoiceDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  </div>
                  {invoice.orderId && (
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-slate-500 text-xs">Order:</span>
                      <button
                        onClick={() => navigate(`/orders/${invoice.orderId!._id}`)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        {invoice.orderId.orderNumber}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bill to + details row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 border-b border-slate-100">
            <div className="px-8 py-5 sm:border-r border-slate-100">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2">Bill To</p>
              <div className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-bold text-slate-900 text-sm">{billToName}</p>
                  {billToAddr ? (
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {billToAddr.addressLine1 || (billToAddr as any).street}<br />
                      {billToAddr.city}, {billToAddr.state}<br />
                      {billToAddr.pincode}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 italic mt-1">Address not available</p>
                  )}
                </div>
              </div>
            </div>
            <div className="px-8 py-5 sm:border-r border-slate-100 border-t sm:border-t-0">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-3">Invoice Details</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Date</span>
                  <span className="font-medium text-slate-900">{new Date(invoice.invoiceDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Due Date</span>
                  <span className={`font-medium ${isOverdue ? 'text-red-500' : 'text-slate-900'}`}>
                    {new Date(invoice.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Terms</span>
                  <span className="font-medium text-slate-900">{invoice.paymentTerms || 'Net 30'}</span>
                </div>
                {(invoice as any).deliveryChallanNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Challan No.</span>
                    <span className="font-medium text-slate-900">{(invoice as any).deliveryChallanNumber}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="px-8 py-5 border-t sm:border-t-0">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-3">Payment Status</p>
              <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-semibold ${cfg.badge}`}>
                <StatusIcon className="w-4 h-4" />
                {cfg.label}
              </div>
              {isOverdue && (
                <p className="text-xs text-red-500 font-semibold mt-2">⚠ Payment overdue</p>
              )}
            </div>
          </div>

          {/* Items table */}
          <div className="px-8 py-6">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-4">Line Items</p>

            {/* Combined invoice — challans covered summary */}
            {isCombined && (invoice as any).challans?.length > 0 && (
              <div className="mb-5 bg-purple-50 border border-purple-200 rounded-xl p-4">
                <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide mb-2">
                  Delivery Challans Covered ({(invoice as any).challans.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {(invoice as any).challans.map((c: any) => (
                    <span key={c.challanId} className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-purple-800">
                      {c.challanNumber}
                      {c.challanDate && <span className="font-normal text-purple-500">· {new Date(c.challanDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {isCombined ? (
              // Grouped by DC
              <div className="space-y-4">
                {Object.entries(groupedItems).map(([challanNum, dcItems]) => (
                  <div key={challanNum} className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">DC:</span>
                      <span className="font-mono font-bold text-sm text-slate-900">{challanNum}</span>
                      {getChallanDate(challanNum) && (
                        <span className="text-xs text-slate-400">({getChallanDate(challanNum)})</span>
                      )}
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                          <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Item / HSN</th>
                          <th className="text-right px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Qty</th>
                          <th className="text-right px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Unit Price</th>
                          <th className="text-right px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">GST</th>
                          <th className="text-right px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dcItems.map((item, i) => (
                          <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{item.name}</p>
                              {item.sku && <p className="text-xs text-slate-400 mt-0.5">HSN: {item.sku}</p>}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-700">{item.quantity}</td>
                            <td className="px-4 py-3 text-right text-slate-700">₹{(item.unitPrice || 0).toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 text-right">
                              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">{item.gstRate || 0}%</span>
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-slate-900">₹{(item.totalAmount || 0).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ) : (
              // Single invoice — flat table
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Item / SKU</th>
                      <th className="text-right px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Qty</th>
                      <th className="text-right px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Unit Price</th>
                      <th className="text-right px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">GST</th>
                      <th className="text-right px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-400 italic">No line items recorded</td>
                      </tr>
                    ) : items.map((item, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">{item.name}</p>
                          {item.sku && <p className="text-xs text-slate-400 mt-0.5">SKU: {item.sku}</p>}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-700">{item.quantity}</td>
                        <td className="px-4 py-3.5 text-right text-slate-700">₹{(item.unitPrice || 0).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3.5 text-right">
                          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">{item.gstRate || 0}%</span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-slate-900">₹{(item.totalAmount || 0).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Totals */}
            <div className="flex justify-end mt-5">
              <div className="w-72 space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600">
                  <span>GST</span>
                  <span className="font-medium text-slate-900">₹{totalGst.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900 pt-3 border-t-2 border-slate-200">
                  <span>Total Amount</span>
                  <span className="text-primary text-lg">₹{grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes + footer */}
          {invoice.notes && (
            <div className="px-8 py-5 border-t border-slate-100 bg-slate-50/50">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2">Notes</p>
              <p className="text-sm text-slate-600">{invoice.notes}</p>
            </div>
          )}

          <div className="px-8 py-5 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <button
              onClick={() => navigate('/invoices')}
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Invoices
            </button>
            <div className="flex gap-3">
              {invoice.orderId && (
                <button
                  onClick={() => navigate(`/orders/${invoice.orderId!._id}`)}
                  className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all shadow-sm"
                >
                  View Order
                </button>
              )}
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 gradient-brand text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-brand hover:opacity-90 transition-all"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
