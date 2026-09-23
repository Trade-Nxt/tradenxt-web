import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft, FileText } from 'lucide-react';
import { deliveryChallanService } from '@/services/deliveryChallanService';
import { DeliveryChallan } from '@/types/deliveryChallan';
import tradenxtLogo from '@/assets/tradenxt-logo.svg';
import procuraiLogo from '@/assets/procurai-logo.png';
import signatureImg from '@/assets/signature.png';

export default function DeliveryChallanPage() {
  const { id, orderId } = useParams<{ id?: string; orderId?: string }>();
  const navigate = useNavigate();
  const [challan, setChallan] = useState<DeliveryChallan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        if (orderId) {
          setChallan(await deliveryChallanService.getChallanByOrder(orderId));
        } else if (id) {
          setChallan(await deliveryChallanService.getChallanById(id));
        }
      } catch {
        setError('Delivery challan not found. The order may not have been shipped yet.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id, orderId]);

  if (loading) return (
    <div>
<div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500">Loading delivery challan…</p>
        </div>
      </div>
    </div>
  );

  if (error || !challan) return (
    <div>
<div className="flex items-center justify-center py-32">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
          <h2 className="font-bold text-slate-900 mb-2">Challan Not Available</h2>
          <p className="text-slate-500 text-sm mb-4">{error}</p>
          <button onClick={() => navigate(-1)} className="text-sm text-primary font-semibold hover:underline">
            ← Go Back
          </button>
        </div>
      </div>
    </div>
  );

  const v = challan.brandingProfile?.useCustomBranding ? {
    companyName:  challan.brandingProfile.companyName,
    addressLine1: challan.brandingProfile.companyAddress,
    addressLine2: '',
    city: '', state: '', pincode: '', country: '',
    gstin:   challan.brandingProfile.gstin,
    phone:   challan.brandingProfile.phone,
    email:   challan.brandingProfile.email,
    website: challan.brandingProfile.website,
    logoUrl: challan.brandingProfile.logoUrl,
  } : challan.vendorDetails as any;
  const d = challan.deliverTo;
  const challanDate = new Date(challan.challanDate).toLocaleDateString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  });

  return (
    <div>
      <div className="print:hidden">
</div>

      {/* Action bar — hidden on print */}
      <div className="print:hidden px-4 py-4 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-md hover:opacity-90 transition-all"
          style={{ background: 'linear-gradient(135deg,hsl(220,45%,10%),hsl(267,55%,22%))' }}
        >
          <Printer className="w-4 h-4" /> Print / Download PDF
        </button>
      </div>

      {/* ── CHALLAN DOCUMENT ── */}
      <div
        id="challan-print"
        className="bg-white shadow-xl print:shadow-none print:max-w-none print:mx-0 mb-10 print:mb-0"
        style={{ fontFamily: 'Arial, sans-serif', fontSize: '13px' }}
      >
        {/* ── HEADER ROW ── */}
        <div className="flex items-start justify-between px-8 pt-8 pb-5 border-b-2 border-slate-800">
          <div className="flex items-center gap-3">
            {(v as any).logoUrl
              ? <img src={(v as any).logoUrl} alt={v.companyName} className="h-10 w-auto object-contain print:h-8" />
              : <img src={procuraiLogo} alt="ProcurAI" className="h-10 w-auto object-contain print:h-8" />
            }
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-slate-800 tracking-wide">Delivery Challan</p>
            <p className="text-xs text-slate-500 mt-0.5">Delivery Challan #</p>
            <p className="text-xl font-extrabold text-slate-900">{challan.challanNumber}</p>
          </div>
        </div>

        {/* ── VENDOR BLOCK ── */}
        <div className="px-8 py-5 border-b border-slate-200 bg-slate-50 print:bg-white">
          <p className="font-bold text-slate-900">{v.companyName}</p>
          {v.addressLine1 && <p className="text-slate-600 text-xs mt-0.5">{v.addressLine1}</p>}
          {v.addressLine2 && <p className="text-slate-600 text-xs">{v.addressLine2}</p>}
          {(v.city || v.state || v.pincode) && (
            <p className="text-slate-600 text-xs">{[v.city, v.state, v.pincode, v.country].filter(Boolean).join(' ')}</p>
          )}
          {v.gstin && <p className="text-slate-600 text-xs mt-1">GSTIN: <span className="font-semibold text-slate-800">{v.gstin}</span></p>}
          {v.phone && <p className="text-slate-600 text-xs">{v.phone}</p>}
          {v.email && <p className="text-slate-600 text-xs">{v.email}</p>}
          {v.website && <p className="text-slate-600 text-xs">{v.website}</p>}
        </div>

        {/* ── DELIVER TO + META ── */}
        <div className="grid grid-cols-2 border-b border-slate-200">
          {/* Deliver To */}
          <div className="px-8 py-5 border-r border-slate-200">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Deliver To</p>
            <p className="font-bold text-slate-900">
              {challan.deliveryRecipientName || d.gstTradeName || d.branchName}
            </p>
            {!challan.deliveryRecipientName && d.gstTradeName && d.gstTradeName !== d.branchName && (
              <p className="text-xs text-slate-500">{d.branchName}</p>
            )}
            {d.addressLine1 ? (
              <>
                <p className="text-xs text-slate-700 mt-1">{d.addressLine1}</p>
                {d.addressLine2 && <p className="text-xs text-slate-700">{d.addressLine2}</p>}
                <p className="text-xs text-slate-700">{[d.city, d.pincode].filter(Boolean).join(' - ')}{d.state ? `, ${d.state}` : ''}</p>
                {d.country && <p className="text-xs text-slate-700">{d.country}</p>}
              </>
            ) : (
              <p className="text-xs text-slate-400 italic mt-1">Address not available</p>
            )}
            {d.gstin && (
              <p className="text-xs text-slate-600 mt-1">GSTIN: <span className="font-semibold">{d.gstin}</span></p>
            )}
            {challan.placeOfSupply && (
              <p className="text-xs text-slate-600 mt-2">
                <span className="font-semibold">Place Of Supply:</span> {challan.placeOfSupply}
              </p>
            )}
          </div>

          {/* Meta */}
          <div className="px-8 py-5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Challan Details</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Challan Date</span>
                <span className="font-semibold text-slate-900">{challanDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Challan Type</span>
                <span className="font-semibold text-slate-900">{challan.challanType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order Ref</span>
                <span className="font-semibold text-slate-900">
                  {typeof challan.orderId === 'object' ? challan.orderId?.orderNumber : '—'}
                </span>
              </div>
              {challan.invoiceId && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Invoice</span>
                  <button
                    onClick={() => navigate(`/invoices/${typeof challan.invoiceId === 'object' ? challan.invoiceId._id : challan.invoiceId}`)}
                    className="print:hidden font-semibold text-primary hover:underline text-sm"
                  >
                    {typeof challan.invoiceId === 'object' ? challan.invoiceId.invoiceNumber : 'View Invoice'} →
                  </button>
                  <span className="hidden print:inline font-semibold text-slate-900 text-sm">
                    {typeof challan.invoiceId === 'object' ? challan.invoiceId.invoiceNumber : '—'}
                  </span>
                </div>
              )}
              {challan.status === 'cancelled' && (
                <div className="mt-2 bg-red-50 border border-red-200 rounded px-3 py-1.5">
                  <p className="text-xs font-bold text-red-600 uppercase tracking-wide">CANCELLED</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── ITEMS TABLE ── */}
        <div className="px-8 py-5">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="px-3 py-2.5 text-left text-xs font-semibold w-10">#</th>
                <th className="px-3 py-2.5 text-left text-xs font-semibold">Item &amp; Description</th>
                <th className="px-3 py-2.5 text-left text-xs font-semibold w-28">HSN/SAC</th>
                <th className="px-3 py-2.5 text-right text-xs font-semibold w-24">Qty</th>
              </tr>
            </thead>
            <tbody>
              {challan.items.map((item, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="px-3 py-3 text-slate-600 align-top">{item.srNo}</td>
                  <td className="px-3 py-3 align-top">
                    <p className="font-semibold text-slate-900">{item.itemName}</p>
                    {item.description && (
                      <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-slate-700 align-top font-mono text-xs">{item.hsnCode || '—'}</td>
                  <td className="px-3 py-3 text-right text-slate-900 font-semibold align-top">
                    {item.quantity} {item.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── FOOTER ── */}
        <div className="px-8 pb-8">
          {/* Items total */}
          <div className="border-t-2 border-slate-800 pt-3 mb-8">
            <div className="flex justify-between items-center">
              <p className="text-sm font-semibold text-slate-700">
                Items in Total: <span className="text-slate-900 font-bold">{challan.totalItemsCount}</span>
              </p>
            </div>
          </div>

          {/* Signature / disclaimer */}
          {challan.brandingProfile?.useCustomBranding ? (
            <div className="text-right">
              <p className="text-xs text-slate-500">For, {v.companyName}</p>
              <p className="text-[10px] text-slate-400 mt-1">This is a system generated Delivery Challan, Does not require Signature.</p>
            </div>
          ) : (
            <div className="flex justify-end">
              <div className="text-center w-52">
                <img src={signatureImg} alt="Signature" className="h-14 object-contain mx-auto mb-2" />
                <p className="font-semibold text-slate-900 text-sm">Authorized Signature</p>
                <p className="text-xs text-slate-500 mt-0.5">Director – Niladri Talukdar</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          #challan-print { page-break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}
