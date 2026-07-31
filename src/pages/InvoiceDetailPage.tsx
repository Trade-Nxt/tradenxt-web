import { useEffect, useState, Component } from 'react';
import type { ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileText, CheckCircle2, Clock, XCircle, Send, AlertCircle } from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import InvoicePrintTemplate from '@/components/Invoice/InvoicePrintTemplate';
import companyConfig from '@/constants/companyConfig';
import { useAuthStore } from '@/stores/authStore';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null };
  static getDerivedStateFromError(e: any) { return { error: e?.message || String(e) }; }
  render() {
    if (this.state.error) {
      return (
        <div className="p-8 text-center">
          <p className="text-sm font-semibold text-red-600 mb-2">Failed to render invoice</p>
          <p className="text-xs text-slate-500 font-mono">{this.state.error}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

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
  overdue:   { label: 'Overdue',   badge: 'bg-red-50 text-red-700 border-red-200',             icon: AlertCircle },
  pending:   { label: 'Pending',   badge: 'bg-amber-50 text-amber-700 border-amber-200',       icon: Clock },
  cancelled: { label: 'Cancelled', badge: 'bg-slate-100 text-slate-600 border-slate-200',      icon: XCircle },
};

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isBranchAdmin } = useAuthStore();
  const showPrice = !isBranchAdmin();
  const [invoice, setInvoice] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      invoiceService.getInvoiceById(id)
        .then(r => setInvoice(r.invoice))
        .catch(e => setFetchError(e?.message || 'Failed to load invoice'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 font-medium">Loading invoice…</p>
        </div>
      </div>
    );
  }

  if (fetchError || !invoice) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
          <h2 className="font-bold text-slate-900 mb-2">{fetchError || 'Invoice not found'}</h2>
          <button onClick={() => navigate('/invoices')} className="text-sm text-primary font-semibold hover:underline">
            Back to Invoices
          </button>
        </div>
      </div>
    );
  }

  const cfg = STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG['pending'];
  const StatusIcon = cfg.icon;

  // ── All invoice types — print template ────────────────────────────
  const items = invoice.items || [];
  const subtotal   = invoice.totals?.subtotal   ?? items.reduce((s: number, i: any) => s + (i.unitPrice * i.quantity), 0);
  const totalGst   = invoice.totals?.gstTotal   ?? items.reduce((s: number, i: any) => s + (i.gstAmount || 0), 0);
  const grandTotal = invoice.totals?.grandTotal ?? invoice.amount;

  const rawBa = invoice.billingAddress;
  const billToEntity = rawBa?.addressLine1 ? null : (invoice.branchId || invoice.customerId);
  const resolvedBillingAddress = rawBa?.addressLine1
    ? { name: rawBa.gstTradeName || rawBa.branchName, street: rawBa.addressLine1, city: rawBa.city, state: rawBa.state, pincode: rawBa.pincode, country: rawBa.country || 'India', gstin: rawBa.gstin }
    : {
        name: billToEntity?.gstTradeName || billToEntity?.companyName || billToEntity?.name || '',
        street: (billToEntity?.billToAddress || invoice.customerId?.addresses?.billing)?.addressLine1 || (billToEntity?.billToAddress || invoice.customerId?.addresses?.billing)?.street || '',
        city:    (billToEntity?.billToAddress || invoice.customerId?.addresses?.billing)?.city    || '',
        state:   (billToEntity?.billToAddress || invoice.customerId?.addresses?.billing)?.state   || '',
        pincode: (billToEntity?.billToAddress || invoice.customerId?.addresses?.billing)?.pincode || '',
        country: 'India',
        gstin: billToEntity?.gstin || ''
      };

  const rawSa = invoice.shippingAddress;
  const resolvedShippingAddress = rawSa?.addressLine1
    ? { name: '', street: rawSa.addressLine1, building: rawSa.addressLine2, city: rawSa.city, state: rawSa.state, pincode: rawSa.pincode, country: rawSa.country || 'India' }
    : null;

  const HIDDEN = '***';

  const printInvoice = {
    ...invoice,
    subject: invoice.subject || '',
    placeOfSupply: invoice.placeOfSupply || '',
    challanIds: (invoice.challans || []).map((c: any) => c.challanNumber).filter(Boolean),
    billingAddress: resolvedBillingAddress,
    shippingAddress: resolvedShippingAddress,
    items: items.map((item: any) => ({
      ...item,
      description: item.name,
      itemCode: item.sku || item.itemCode,
      sac: item.hsnCode || item.sac || '',
      rate:       showPrice ? (item.unitPrice ?? item.rate ?? 0) : HIDDEN,
      cgstRate:   item.cgstRate   ?? (item.gstRate != null ? item.gstRate / 2 : 9),
      cgstAmount: showPrice ? (item.cgstAmount ?? ((item.unitPrice ?? 0) * item.quantity * ((item.gstRate ?? 18) / 2) / 100)) : HIDDEN,
      sgstRate:   item.sgstRate   ?? (item.gstRate != null ? item.gstRate / 2 : 9),
      sgstAmount: showPrice ? (item.sgstAmount ?? ((item.unitPrice ?? 0) * item.quantity * ((item.gstRate ?? 18) / 2) / 100)) : HIDDEN,
      amount:     showPrice ? (item.totalAmount ?? item.amount ?? 0) : HIDDEN,
    })),
    subtotal:   showPrice ? subtotal   : HIDDEN,
    cgstTotal:  showPrice ? totalGst / 2 : HIDDEN,
    sgstTotal:  showPrice ? totalGst / 2 : HIDDEN,
    total:      showPrice ? grandTotal  : HIDDEN,
    amountPaid: 0,
    rounding:   0,
  };

  const handleDownloadPdf = () => {
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;border:none;opacity:0;';
    iframe.src = `/invoices/${id}/print`;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow?.print();
        setTimeout(() => document.body.removeChild(iframe), 2000);
      }, 500);
    };
  };

  return (
    <ErrorBoundary>
      <div className="py-6">
        <div className="flex items-center justify-between mb-5">
          <button onClick={() => navigate('/invoices')} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Invoices
          </button>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${cfg.badge}`}>
              <StatusIcon className="w-3.5 h-3.5" /> {cfg.label}
            </span>
            {invoice.forceClosedDueToSettingChange && (
              <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200">
                ⚡ Force Closed · Invoice Setting Change
              </span>
            )}
            {invoice.orderId && (
              <button
                onClick={() => navigate(`/orders/${invoice.orderId._id}`)}
                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all shadow-sm"
              >
                <FileText className="w-4 h-4" /> View Order
              </button>
            )}
            <button
              onClick={handleDownloadPdf}
              className="flex items-center gap-2 gradient-brand text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-brand hover:opacity-90 transition-all"
            >
              <Download className="w-4 h-4" /> Download Consolidated Invoice
            </button>
          </div>
        </div>
        <div className="invoice-screen-preview shadow-xl rounded-2xl overflow-hidden border border-slate-200">
          <InvoicePrintTemplate invoice={printInvoice} company={companyConfig} />
        </div>
      </div>
    </ErrorBoundary>
  );
}
