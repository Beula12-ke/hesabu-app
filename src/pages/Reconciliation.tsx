import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Search, Download, RefreshCw } from 'lucide-react';
import MatchMpesaModal from '../components/MatchMpesaModal';
import MpesaImportModal from '../components/MpesaImportModal';

export default function Reconciliation() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unmatched' | 'matched'>('all');
  const [isMatchModalOpen, setIsMatchModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<any>(null);
  const [orgId, setOrgId] = useState('');
  const [isImportOpen, setIsImportOpen] = useState(false);

  const fetchTransactions = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;
    setOrgId(memberData.organization_id);

    const { data } = await supabase
      .from('mpesa_transactions')
      .select('*')
      .eq('organization_id', memberData.organization_id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (data) setTransactions(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const filteredTransactions = transactions.filter(tx => {
    if (filter === 'all') return true;
    if (filter === 'unmatched') return tx.status === 'unmatched';
    if (filter === 'matched') return tx.status === 'matched';
    return true;
  });

  if (loading) return <div className="p-8 text-center text-gray-500">Loading transactions...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-navy">M-PESA Reconciliation</h2>
          <p className="text-gray-500">Match incoming payments to member contributions</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm font-medium text-navy hover:bg-gray-50">
            <RefreshCw size={16} /> Refresh
          </button>
          <button className="flex items-center gap-2 bg-royal text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
            <Download size={16} /> Export
          </button>
          <button onClick={() => setIsImportOpen(true)} className="flex items-center gap-2 bg-teal text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-700 transition">
            <RefreshCw size={16} /> Import Statement
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Total Received</p>
          <p className="text-3xl font-bold text-navy">
            KSh {transactions.reduce((sum, t) => sum + (t.amount || 0), 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Unmatched</p>
          <p className="text-3xl font-bold text-amber-500">
            {transactions.filter(t => t.status === 'unmatched').length}
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Matched</p>
          <p className="text-3xl font-bold text-teal">
            {transactions.filter(t => t.status === 'matched').length}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-2 flex gap-2">
        {(['all', 'unmatched', 'matched'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === f ? 'bg-royal text-white' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center bg-gray-50">
          <Search size={18} className="text-gray-400 mr-2" />
          <input type="text" placeholder="Search by phone, name, or reference..." className="bg-transparent border-none outline-none w-full text-sm" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-gray-500 font-medium border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Phone</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">M-PESA Ref</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTransactions.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">No transactions found.</td></tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-gray-500">{new Date(tx.created_at).toLocaleString()}</td>
                    <td className="px-6 py-4 font-medium text-navy">{tx.phone_number}</td>
                    <td className="px-6 py-4 font-bold text-navy">KSh {tx.amount.toLocaleString()}</td>
                    <td className="px-6 py-4 font-mono text-sm text-gray-600">{tx.trans_id}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                        tx.status === 'matched' ? 'bg-teal-100 text-teal-700' :
                        tx.status === 'unmatched' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {tx.status === 'unmatched' ? (
                        <button 
                          onClick={() => { setSelectedTx(tx); setIsMatchModalOpen(true); }}
                          className="text-xs bg-royal text-white px-3 py-1 rounded hover:bg-blue-700"
                        >
                          Review
                        </button>
                      ) : (
                        <button className="text-xs text-royal font-medium hover:underline">View</button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <MatchMpesaModal 
        isOpen={isMatchModalOpen} 
        onClose={() => setIsMatchModalOpen(false)} 
        onSuccess={fetchTransactions}
        transaction={selectedTx}
      />
      <MpesaImportModal 
        isOpen={isImportOpen} 
        onClose={() => setIsImportOpen(false)} 
        onSuccess={fetchTransactions}
        orgId={orgId}
      />
    </div>
  );
}