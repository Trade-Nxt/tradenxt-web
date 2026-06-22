import { useState, useEffect } from 'react';
import { Send, CheckCircle2, HelpCircle, Mail, Phone, MapPin, X } from 'lucide-react';
import tradenxtLogo from '@/assets/tradenxt-logo.svg';

interface FormData {
  name: string;
  contact: string;
  email: string;
  organization: string;
  address: string;
  issue: string;
}

const EMPTY: FormData = { name: '', contact: '', email: '', organization: '', address: '', issue: '' };

interface HelpSupportModalProps {
  open: boolean;
  onClose: () => void;
}

export default function HelpSupportModal({ open, onClose }: HelpSupportModalProps) {
  const [form, setForm] = useState<FormData>(EMPTY);
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setForm(EMPTY);
      setErrors({});
      setSubmitted(false);
    }
  }, [open]);

  if (!open) return null;

  const validate = () => {
    const e: Partial<FormData> = {};
    if (!form.name.trim())         e.name         = 'Name is required';
    if (!form.contact.trim())      e.contact      = 'Contact number is required';
    else if (!/^\+?[\d\s\-]{7,15}$/.test(form.contact.trim())) e.contact = 'Enter a valid contact number';
    if (!form.email.trim())        e.email        = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (!form.organization.trim()) e.organization = 'Organization is required';
    if (!form.issue.trim())        e.issue        = 'Please describe your issue';
    else if (form.issue.trim().length < 20) e.issue = 'Please provide at least 20 characters';
    return e;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1000));
    setSubmitting(false);
    setSubmitted(true);
  };

  const fields: { key: keyof FormData; label: string; placeholder: string; type?: string; multiline?: boolean }[] = [
    { key: 'name',         label: 'Full Name',          placeholder: 'Enter your full name' },
    { key: 'contact',      label: 'Contact Number',     placeholder: '+91 98765 43210', type: 'tel' },
    { key: 'email',        label: 'Email Address',      placeholder: 'you@company.com', type: 'email' },
    { key: 'organization', label: 'Organization',       placeholder: 'Your company or organization name' },
    { key: 'address',      label: 'Address',            placeholder: 'Your office / billing address' },
    { key: 'issue',        label: 'Describe Your Issue', placeholder: 'Please describe your issue in detail (min 20 characters)…', multiline: true },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-2xl mx-4"
        style={{ background: 'linear-gradient(160deg, hsl(220,45%,8%) 0%, hsl(230,50%,6%) 50%, hsl(267,45%,12%) 100%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <header className="sticky top-0 z-10 border-b border-white/10 bg-inherit rounded-t-2xl">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={tradenxtLogo} alt="TradeNXT ™" className="h-7 w-auto object-contain" />
              <div className="hidden sm:block h-4 w-px bg-white/20" />
              <span className="hidden sm:block text-[11px] font-semibold text-white/40 uppercase tracking-widest">Help & Support</span>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="px-6 sm:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

            {/* Left Info Panel */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-white/70 text-[11px] font-semibold px-3 py-1.5 rounded-full mb-4">
                  <HelpCircle className="w-3 h-3" /> Support Center
                </div>
                <h1 className="text-2xl lg:text-3xl font-bold text-white leading-snug mb-2">
                  How can we help you?
                </h1>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Fill in the form and our support team will get back to you within 24 business hours.
                </p>
              </div>

              {/* Contact info cards */}
              <div className="space-y-3">
                {[
                  { icon: Mail,    label: 'Email Us',      value: 'hello@procurai.tech',    href: 'mailto:hello@procurai.tech' },
                  { icon: Phone,   label: 'Call Us',       value: '+91-8884020208',          href: 'tel:+918884020208' },
                  { icon: MapPin,  label: 'Visit Us',      value: 'JMD Megapolis, Sohna Road, Sector 48, Gurgaon 122018', href: undefined },
                ].map(({ icon: Icon, label, value, href }) => (
                  <div key={label} className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-4">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Icon className="w-4 h-4 text-white/60" />
                    </div>
                    <div>
                      <p className="text-[11px] text-white/35 uppercase tracking-widest font-semibold mb-0.5">{label}</p>
                      {href
                        ? <a href={href} className="text-sm text-white/70 hover:text-white transition-colors">{value}</a>
                        : <p className="text-sm text-white/70 leading-relaxed">{value}</p>
                      }
                    </div>
                  </div>
                ))}
              </div>

              {/* Response time badge */}
              <div className="flex items-center gap-2 bg-emerald-400/10 border border-emerald-400/20 rounded-xl px-4 py-3">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                <p className="text-xs text-emerald-300 font-medium">Typical response time: within 24 business hours</p>
              </div>
            </div>

            {/* Form Panel */}
            <div className="lg:col-span-3">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">

                {submitted ? (
                  <div className="flex flex-col items-center text-center py-10">
                    <div className="w-16 h-16 rounded-full bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center mb-5">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                    </div>
                    <h2 className="text-xl font-bold text-white mb-2">Request Submitted!</h2>
                    <p className="text-slate-400 text-sm max-w-sm mb-6">
                      Thank you, <span className="text-white font-medium">{form.name}</span>. Our support team will reach out to <span className="text-white font-medium">{form.email}</span> within 24 business hours.
                    </p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => { setForm(EMPTY); setSubmitted(false); }}
                        className="px-5 py-2 bg-white/10 border border-white/20 text-white text-sm font-semibold rounded-xl hover:bg-white/15 transition-all"
                      >
                        Submit Another
                      </button>
                      <button
                        onClick={onClose}
                        className="px-5 py-2 text-sm font-semibold rounded-xl text-white transition-all"
                        style={{ background: 'linear-gradient(135deg,hsl(199,89%,48%),hsl(267,55%,55%))' }}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <h2 className="text-lg font-bold text-white mb-1">Submit a Support Request</h2>
                    <p className="text-xs text-white/40 mb-6">All fields marked with * are required</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {fields.map(({ key, label, placeholder, type, multiline }) => (
                        <div key={key} className={multiline ? 'sm:col-span-2' : ''}>
                          <label className="block text-xs font-semibold text-white/60 mb-1.5 uppercase tracking-wider">
                            {label} {key !== 'address' && <span className="text-rose-400">*</span>}
                          </label>
                          {multiline ? (
                            <textarea
                              name={key}
                              value={form[key]}
                              onChange={handleChange}
                              placeholder={placeholder}
                              rows={5}
                              className={`w-full bg-white/8 border rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 outline-none resize-none transition-all focus:bg-white/12 ${
                                errors[key]
                                  ? 'border-rose-400/60 focus:border-rose-400'
                                  : 'border-white/15 focus:border-white/40'
                              }`}
                            />
                          ) : (
                            <input
                              name={key}
                              type={type || 'text'}
                              value={form[key]}
                              onChange={handleChange}
                              placeholder={placeholder}
                              className={`w-full bg-white/8 border rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition-all focus:bg-white/12 ${
                                errors[key]
                                  ? 'border-rose-400/60 focus:border-rose-400'
                                  : 'border-white/15 focus:border-white/40'
                              }`}
                            />
                          )}
                          {errors[key] && (
                            <p className="text-xs text-rose-400 mt-1">{errors[key]}</p>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-6 w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg,hsl(199,89%,48%),hsl(267,55%,55%))' }}
                    >
                      {submitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Submitting…
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" /> Submit Request
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
