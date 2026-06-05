import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileText, CheckCircle2, Clock, XCircle, Send } from 'lucide-react';
import Header from '@/components/Header';
import { invoiceService } from '@/services/invoiceService';
import InvoicePrintTemplate from '@/components/Invoice/InvoicePrintTemplate';
import companyConfig from '@/constants/companyConfig';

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
  const subtotal = (invoice as any).totals?.subtotal ?? items.reduce((s, i) => s + (i.unitPrice * i.quantity), 0);
  const totalGst = (invoice as any).totals?.gstTotal ?? items.reduce((s, i) => s + (i.gstAmount || 0), 0);
  const grandTotal = (invoice as any).totals?.grandTotal ?? invoice.amount;

  // Build billingAddress for print template
  const rawBa = (invoice as any).billingAddress;
  const billToEntity = rawBa?.addressLine1 ? null : (invoice.branchId || invoice.customerId);
  const resolvedBillingAddress = rawBa?.addressLine1
    ? { name: rawBa.gstTradeName || rawBa.branchName, street: rawBa.addressLine1, city: rawBa.city, state: rawBa.state, pincode: rawBa.pincode, country: rawBa.country || 'India', gstin: rawBa.gstin }
    : {
        name: (billToEntity as any)?.gstTradeName || (billToEntity as any)?.companyName || (billToEntity as any)?.name || '',
        street: ((billToEntity as any)?.billToAddress || (invoice.customerId as any)?.addresses?.billing)?.addressLine1 || ((billToEntity as any)?.billToAddress || (invoice.customerId as any)?.addresses?.billing)?.street || '',
        city: ((billToEntity as any)?.billToAddress || (invoice.customerId as any)?.addresses?.billing)?.city || '',
        state: ((billToEntity as any)?.billToAddress || (invoice.customerId as any)?.addresses?.billing)?.state || '',
        pincode: ((billToEntity as any)?.billToAddress || (invoice.customerId as any)?.addresses?.billing)?.pincode || '',
        country: 'India',
        gstin: (billToEntity as any)?.gstin || ''
      };

  const printInvoice = {
    ...(invoice as any),
    subject: (invoice as any).subject || '',
    placeOfSupply: (invoice as any).placeOfSupply || '',
    challanIds: ((invoice as any).challans || []).map((c: any) => c.challanNumber).filter(Boolean),
    billingAddress: resolvedBillingAddress,
    shippingAddress: null,
    items: items.map((item: any) => ({
      ...item,
      description: item.name,
      itemCode: item.sku || item.itemCode,
      sac: item.hsnCode || item.sac || '',
      rate: item.unitPrice ?? item.rate ?? 0,
      cgstRate: item.cgstRate ?? (item.gstRate != null ? item.gstRate / 2 : 9),
      cgstAmount: item.cgstAmount ?? ((item.unitPrice ?? 0) * item.quantity * ((item.gstRate ?? 18) / 2) / 100),
      sgstRate: item.sgstRate ?? (item.gstRate != null ? item.gstRate / 2 : 9),
      sgstAmount: item.sgstAmount ?? ((item.unitPrice ?? 0) * item.quantity * ((item.gstRate ?? 18) / 2) / 100),
      amount: item.totalAmount ?? item.amount ?? 0,
    })),
    subtotal,
    cgstTotal: totalGst / 2,
    sgstTotal: totalGst / 2,
    total: grandTotal,
    amountPaid: 0,
    rounding: 0,
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] print:bg-white">
      {/* Header — hidden on print */}
      <div className="print:hidden">
        <Header />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 print:p-0 print:max-w-none">
        {/* Action bar — hidden on print */}
        <div className="flex items-center justify-between mb-5 print:hidden">
          <button
            onClick={() => navigate('/invoices')}
            className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Invoices
          </button>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${cfg.badge}`}>
              <StatusIcon className="w-3.5 h-3.5" /> {cfg.label}
            </span>
            {invoice.orderId && (
              <button
                onClick={() => navigate(`/orders/${invoice.orderId!._id}`)}
                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all shadow-sm"
              >
                <FileText className="w-4 h-4" /> View Order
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

        {/* ── Invoice document — always visible on screen + print ── */}
        <div className="invoice-screen-preview shadow-xl rounded-2xl overflow-hidden border border-slate-200 print:shadow-none print:border-0 print:rounded-none">
          <InvoicePrintTemplate invoice={printInvoice} company={companyConfig} />
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 10mm 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
    </div>
  );
}
