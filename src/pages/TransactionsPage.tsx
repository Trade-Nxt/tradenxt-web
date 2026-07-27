import { useState, useEffect } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Clock, Search } from 'lucide-react';
import api from '@/services/api';
import { format } from 'date-fns';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { fetchTransactions() }, [typeFilter]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/wallet/my', { params: { limit: 200 } });
      let txns = res.data.data?.transactions || [];
      if (typeFilter) txns = txns.filter((t: any) => t.type === typeFilter);
      setTransactions(txns);
    } catch { /* silent */ }
    setLoading(false);
  };

  const filtered = searchQuery
    ? transactions.filter(t => t.description?.toLowerCase().includes(searchQuery.toLowerCase()))
    : transactions;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Transaction History</h1>
        <p className="text-slate-500 text-sm mt-1">All your wallet transactions in one place.</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search transactions..." className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm">
          <option value="">All Types</option>
          <option value="credit">Credits</option>
          <option value="debit">Debits</option>
          <option value="withdrawal">Withdrawals</option>
        </select>
        <p className="text-xs text-slate-400">{filtered.length} transactions</p>
      </div>

      {/* Transactions */}
      {loading ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No transactions found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-500">Txn ID</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500">Date</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500">Description</th>
                <th className="px-4 py-3 text-center font-medium text-slate-500">Type</th>
                <th className="px-4 py-3 text-center font-medium text-slate-500">Status</th>
                <th className="px-4 py-3 text-right font-medium text-slate-500">Amount</th>
                <th className="px-4 py-3 text-right font-medium text-slate-500">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((txn: any) => (
                <tr key={txn._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs font-semibold text-primary whitespace-nowrap">{txn.transactionNumber || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs whitespace-nowrap">{format(new Date(txn.createdAt), 'dd MMM yyyy, hh:mm a')}</td>
                  <td className="px-4 py-3 text-slate-700 text-xs max-w-[300px]">
                    <p>{txn.description}</p>
                    {(() => {
                      const ref = txn.referenceId?.orderNumber || txn.referenceId?.invoiceNumber;
                      const p = txn.referenceId?.placedBy;
                      if (!ref) return null;
                      if (!p) return <p className="text-slate-400 mt-0.5">Reference: {ref}</p>;
                      const parts = [`${p.firstName} ${p.lastName}`];
                      const company = p.customerId?.companyName || p.branchId?.companyName;
                      const branch = p.branchId?.branchName;
                      const role = p.userType?.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
                      if (company) parts.push(company);
                      if (branch) parts.push(branch);
                      if (role) parts.push(role);
                      return <p className="text-slate-400 mt-0.5">This transaction was done for {ref} placed by {parts.join(' - ')}</p>;
                    })()}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      txn.type === 'credit' ? 'bg-emerald-100 text-emerald-800' :
                      txn.type === 'hold' ? 'bg-amber-100 text-amber-800' :
                      'bg-rose-100 text-rose-800'
                    }`}>
                      {txn.type === 'credit' ? <ArrowDownToLine className="w-3 h-3" /> :
                       txn.type === 'hold' ? <Clock className="w-3 h-3" /> :
                       <ArrowUpFromLine className="w-3 h-3" />}
                      {txn.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${txn.approvalStatus === 'approved' || txn.approvalStatus === 'auto_approved' ? 'bg-green-100 text-green-700' : txn.approvalStatus === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                      {txn.approvalStatus === 'auto_approved' ? 'COMPLETED' : txn.approvalStatus?.toUpperCase()}
                    </span>
                  </td>
                  <td className={`px-4 py-3 text-right font-bold ${txn.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {txn.type === 'credit' ? '+' : '-'}₹{txn.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-500 text-xs">₹{txn.balanceAfter?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
