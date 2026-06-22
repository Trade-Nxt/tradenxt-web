import { useState, useMemo, useRef } from 'react';
import { X, ClipboardList, AlertTriangle, CheckCircle, Info, ImagePlus, Trash2 } from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/stores/authStore';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

const UNITS = ['pcs', 'kg', 'box', 'litre', 'metre', 'set', 'pair', 'dozen', 'roll', 'sheet'];
const CARD_BORDER = 'hsl(220,20%,88%)';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

interface FormData {
  itemName: string;
  itemDescription: string;
  quantity: string;
  unit: string;
  targetPrice: string;
  justification: string;
  urgency: 'normal' | 'urgent';
}

interface FormErrors {
  itemName?: string;
  itemDescription?: string;
  quantity?: string;
  unit?: string;
  targetPrice?: string;
  justification?: string;
  image?: string;
}

export default function AdHocRequestModal({ onClose, onSuccess }: Props) {
  const { user } = useAuthStore();
  const isCentralAdmin = user?.role === 'central_admin' || user?.userType === 'central_admin';

  const [form, setForm] = useState<FormData>({
    itemName: '', itemDescription: '', quantity: '',
    unit: '', targetPrice: '', justification: '', urgency: 'normal',
  });
  const [errors, setErrors]         = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError]     = useState('');
  const [imageFile, setImageFile]   = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const targetTotal = useMemo(() => {
    const qty   = parseFloat(form.quantity);
    const price = parseFloat(form.targetPrice);
    if (!isNaN(qty) && !isNaN(price) && qty > 0 && price > 0) return qty * price;
    return null;
  }, [form.quantity, form.targetPrice]);

  const setField = (field: keyof FormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) setErrors(prev => ({ ...prev, [field]: undefined }));
    setApiError('');
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors(prev => ({ ...prev, image: 'Only image files are allowed (JPG, PNG)' }));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setErrors(prev => ({ ...prev, image: 'Image must be under 5MB' }));
      return;
    }
    setErrors(prev => ({ ...prev, image: undefined }));
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!form.itemName.trim())        e.itemName        = 'Item name is required';
    if (!form.itemDescription.trim()) e.itemDescription = 'Description is required';
    if (!form.quantity.trim())        e.quantity        = 'Quantity is required';
    else if (parseFloat(form.quantity) <= 0) e.quantity = 'Quantity must be greater than 0';
    if (!form.unit.trim())            e.unit            = 'Unit is required';
    if (isCentralAdmin) {
      if (!form.targetPrice.trim())   e.targetPrice     = 'Target price is required';
      else if (parseFloat(form.targetPrice) <= 0) e.targetPrice = 'Target price must be greater than 0';
    }
    if (!form.justification.trim())   e.justification   = 'Justification is required';
    else if (form.justification.trim().length < 20) e.justification = 'Justification must be at least 20 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError('');

    try {
      const adhocDetails: Record<string, any> = {
        itemName:        form.itemName.trim(),
        itemDescription: form.itemDescription.trim(),
        quantity:        parseFloat(form.quantity),
        unit:            form.unit,
        justification:   form.justification.trim(),
        urgency:         form.urgency,
      };
      if (isCentralAdmin && form.targetPrice) {
        adhocDetails.estimatedPrice = parseFloat(form.targetPrice);
      }

      if (imageFile) {
        // Submit as multipart/form-data when image is attached
        const fd = new FormData();
        fd.append('orderType', 'adhoc');
        fd.append('adhocDetails', JSON.stringify(adhocDetails));
        fd.append('referenceImage', imageFile);
        await api.post('/orders', fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        // Submit as JSON when no image
        await api.post('/orders', { orderType: 'adhoc', adhocDetails });
      }

      onSuccess();
    } catch (err: any) {
      setApiError(err.response?.data?.error || 'Failed to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (err?: string) =>
    `w-full rounded-xl border px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none transition-all ${
      err ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-200'
          : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-primary/20 focus:border-primary'
    }`;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
        style={{ border: `1px solid ${CARD_BORDER}` }}>

        {/* header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)' }}>
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Request Unlisted Item</p>
              <p className="text-xs text-slate-400">Submit a request for an item not in the catalogue</p>
            </div>
          </div>
          <button onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-5 space-y-4">

          {apiError && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{apiError}</p>
            </div>
          )}

          {/* Item Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
              Item Name <span className="text-red-400">*</span>
            </label>
            <input type="text" value={form.itemName}
              onChange={e => setField('itemName', e.target.value)}
              placeholder="e.g. Industrial Safety Gloves"
              className={inputClass(errors.itemName)} />
            {errors.itemName && <p className="text-xs text-red-500 mt-1">{errors.itemName}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
              Description <span className="text-red-400">*</span>
            </label>
            <textarea value={form.itemDescription}
              onChange={e => setField('itemDescription', e.target.value)}
              placeholder="Describe the item — specifications, brand preference, etc."
              rows={2} className={`${inputClass(errors.itemDescription)} resize-none`} />
            {errors.itemDescription && <p className="text-xs text-red-500 mt-1">{errors.itemDescription}</p>}
          </div>

          {/* Quantity + Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                Quantity <span className="text-red-400">*</span>
              </label>
              <input type="number" min="1" value={form.quantity}
                onChange={e => setField('quantity', e.target.value)}
                placeholder="0" className={inputClass(errors.quantity)} />
              {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                Unit <span className="text-red-400">*</span>
              </label>
              <select value={form.unit} onChange={e => setField('unit', e.target.value)}
                className={`${inputClass(errors.unit)} cursor-pointer`}>
                <option value="">Select unit</option>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
              {errors.unit && <p className="text-xs text-red-500 mt-1">{errors.unit}</p>}
            </div>
          </div>

          {/* Target Price — central_admin only */}
          {isCentralAdmin && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                Target Price / Unit (₹) <span className="text-red-400">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input type="number" min="0.01" step="0.01" value={form.targetPrice}
                    onChange={e => setField('targetPrice', e.target.value)}
                    placeholder="0.00" className={inputClass(errors.targetPrice)} />
                  {errors.targetPrice && <p className="text-xs text-red-500 mt-1">{errors.targetPrice}</p>}
                </div>
                <div className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 select-none flex items-center">
                  {targetTotal !== null
                    ? `₹${targetTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : <span className="text-slate-400 font-normal">Target Total</span>}
                </div>
              </div>
              <div className="flex items-start gap-1.5 mt-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                <Info className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-600">
                  This is your budget expectation. Final price will be confirmed by TradeNXT ™.
                </p>
              </div>
            </div>
          )}

          {/* Justification */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
              Justification <span className="text-red-400">*</span>
            </label>
            <textarea value={form.justification}
              onChange={e => setField('justification', e.target.value)}
              placeholder="Why is this item needed? Minimum 20 characters."
              rows={3} className={`${inputClass(errors.justification)} resize-none`} />
            <div className="flex items-center justify-between mt-1">
              {errors.justification
                ? <p className="text-xs text-red-500">{errors.justification}</p>
                : <span />}
              <span className={`text-xs ml-auto ${form.justification.length < 20 ? 'text-slate-400' : 'text-emerald-600'}`}>
                {form.justification.length}/20 min
              </span>
            </div>
          </div>

          {/* Urgency */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
              Urgency <span className="text-red-400">*</span>
            </label>
            <div className="flex gap-3">
              {(['normal', 'urgent'] as const).map(opt => (
                <button key={opt} type="button" onClick={() => setField('urgency', opt)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                    form.urgency === opt
                      ? opt === 'urgent'
                        ? 'bg-red-50 border-red-300 text-red-600'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                  }`}>
                  {opt === 'urgent' ? '🔴 Urgent' : '🟢 Normal'}
                </button>
              ))}
            </div>
          </div>

          {/* Reference Image — optional */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
              Reference Image <span className="text-slate-400 font-normal normal-case">(optional)</span>
            </label>

            {!imagePreview ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleImageSelect}
                  className="hidden"
                  id="adhoc-ref-image"
                />
                <label
                  htmlFor="adhoc-ref-image"
                  className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-xl p-5 cursor-pointer hover:border-amber-400 hover:bg-amber-50/30 transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                    <ImagePlus className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-slate-600">Click to upload a photo</p>
                    <p className="text-xs text-slate-400 mt-0.5">JPG, PNG · max 5MB</p>
                  </div>
                </label>
              </>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-slate-200">
                <img
                  src={imagePreview}
                  alt="Reference preview"
                  className="w-full max-h-48 object-contain bg-slate-50"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  className="absolute top-2 right-2 w-7 h-7 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors shadow-md"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <div className="px-3 py-2 bg-white border-t border-slate-100">
                  <p className="text-xs text-slate-500 truncate">{imageFile?.name}</p>
                </div>
              </div>
            )}

            {errors.image && <p className="text-xs text-red-500 mt-1">{errors.image}</p>}
          </div>

        </form>

        {/* footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-slate-100 flex-shrink-0">
          <button type="button" onClick={onClose} disabled={submitting}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={submitting}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)' }}>
            {submitting
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting…</>
              : <><CheckCircle className="w-4 h-4" /> Submit Request</>}
          </button>
        </div>
      </div>
    </div>
  );
}
