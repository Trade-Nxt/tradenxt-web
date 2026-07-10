import { useState, useEffect } from 'react';
import { CreditCard, CheckCircle, Clock, AlertCircle, IndianRupee, Wallet } from 'lucide-react';
import api from '@/services/api';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [stats, setStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [paying, setPaying] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => { fetchPayments() }, [filter]);
  useEffect(() => { fetchWalletBalance() }, []);

  const fetchWalletBalance = async () => {
    try {
      const res = await api.get('/wallet/my');
      setWalletBalance(res.data.data?.wallet?.balance || 0);
    } catch { /* silent */ }
  };

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 50 };
      if (filter) params.status = filter;
      const res = await api.get('/payments/my-payments', { params });
      setPayments(res.data.data || []);
      setStats(res.data.stats || []);
    } catch { /* silent */ }
    setLoading(false);
  };

  const handlePay = async (id: string) => {
    if (!confirm('Confirm payment for this order?')) return;
    setPaying(id);
    try {
      await api.post(`/payments/my-payments/${id}/pay`);
      fetchPayments();
    } catch (e: any) { alert(e.response?.data?.error || 'Payment failed'); }
    setPaying(null);
  };

  const getStat = (status: string) => stats.find((s: any) => s._id === status) || { total: 0, count: 0 };

  const totalDue = getStat('pending').total + getStat('invoiced').total + getStat('overdue').total;
  const totalPaid = getStat('paid').total;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
        <p className="text-slate-500 text-sm mt-1">View your payment obligations and history with TradeNXT.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div onClick={() => navigate('/wallet')} className="cursor-pointer hover:ring-2 hover:ring-primary/30 rounded-xl transition-all">
          <SummaryCard icon={Wallet} label="Wallet Balance" value={walletBalance ?? 0} color="from-indigo-500 to-purple-600" />
        </div>
        <SummaryCard icon={IndianRupee} label="Total Due" value={totalDue} color="from-amber-500 to-orange-500" />
        <SummaryCard icon={CheckCircle} label="Total Paid" value={totalPaid} color="from-emerald-500 to-green-500" />
        <SummaryCard icon={Clock} label="Pending" value={getStat('pending').total + getStat('invoiced').total} color="from-blue-500 to-indigo-500" />
        <SummaryCard icon={AlertCircle} label="Overdue" value={getStat('overdue').total} color="from-rose-500 to-red-500" />
      </div>

      {/* Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="invoiced">Invoiced</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : payments.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No payments yet</h3>
          <p className="text-slate-500 text-sm">Your payment records will appear here once orders are processed.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  {['Payment ID', 'Order', 'Placed By', 'Invoice', 'Amount', 'GST', 'Total Due', 'Due Date', 'Status', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map(p => (
                  <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-semibold text-primary">{p.paymentNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">{p.orderId?.orderNumber || '—'}</td>
                    <td className="px-4 py-3">
                      {p.orderId?.placedBy ? (
                        <div>
                          <p className="text-sm text-slate-900">{p.orderId.placedBy.firstName} {p.orderId.placedBy.lastName}</p>
                          <p className="text-[10px] text-slate-400 uppercase">{p.orderId.placedBy.userType?.replace('_', ' ')}</p>
                        </div>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">{p.invoiceId?.invoiceNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-slate-900">₹{p.tradeNxtPrice?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">₹{p.gstAmount?.toLocaleString() || '0'}</td>
                    <td className="px-4 py-3 text-sm font-bold text-slate-900">₹{p.totalDue?.toLocaleString()}</td>
                    <td className={`px-4 py-3 text-sm ${p.status === 'overdue' ? 'text-rose-600 font-medium' : 'text-slate-600'}`}>
                      {p.dueDate ? format(new Date(p.dueDate), 'dd MMM yyyy') : '—'}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {p.status !== 'paid' && (
                        <button
                          onClick={() => handlePay(p._id)}
                          disabled={paying === p._id}
                          className="px-3 py-1.5 text-xs font-medium bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-lg hover:from-emerald-600 hover:to-green-700 disabled:opacity-50 shadow-sm"
                        >
                          {paying === p._id ? '...' : 'Pay Now'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-xs text-slate-500">{label}</p>
          <p className="text-lg font-bold text-slate-900">₹{(value || 0).toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-slate-100 text-slate-700',
    invoiced: 'bg-blue-100 text-blue-800',
    paid: 'bg-emerald-100 text-emerald-800',
    overdue: 'bg-rose-100 text-rose-800',
  };
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-600'}`}>{status.toUpperCase()}</span>;
}
