import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Download, Search, CheckCircle2, Clock, AlertCircle, FileText, Users } from 'lucide-react';
import ContributionModal from '../components/ContributionModal';
import BulkContributionModal from '../components/BulkContributionModal';
import ReceiptModal from '../components/ReceiptModal';

export default function Contributions() {
  const [contributions, setContributions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchContributions = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    // Fetch ledger lines specifically for the Member Savings account (code 2000)
    const { data } = await supabase
      .from('ledger_lines')
      .select(`
        id, credit, debit, member_id,
        journal_entries!inner (id, date, description, status),
        accounts!inner (code)
      `)
      .eq('organization_id', memberData.organization_id)
      .eq('accounts.code', '2000')
      .order('created_at', { ascending: false });

    if (data) {
      // Fetch profiles for names
      const memberIds = [...new Set(data.map(d => d.member_id).filter(Boolean))];
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', memberIds);

      const formatted = data.map((item: any) => ({
        id: item.id,
        journal_id: item.journal_entries.id,
        date: item.journal_entries.date,
        description: item.journal_entries.description,
        status: item.journal_entries.status,
        amount: item.credit > 0 ? item.credit : item.debit,
        member_name: profiles?.find(p => p.id === item.member_id)?.full_name || 'Unknown Member'
      }));

      setContributions(formatted);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchContributions();
  }, []);

  const filtered = contributions.filter(c => 
    c.member_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCollected = contributions.filter(c => c.status === 'posted').reduce((sum, c) => sum + c.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-navy">Contributions Ledger</h2>
          <p className="text-gray-500">Record, review and manage member contributions</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setIsBulkOpen(true)} className="bg-white border border-royal text-royal px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-50 transition">
            <Users size={18} /> Bulk Record
          </button>
          <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
            <Plus size={18} /> Single Record
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Total Posted Contributions</p>
          <h3 className="text-2xl font-bold text-navy">KSh {totalCollected.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Pending Approval</p>
          <h3 className="text-2xl font-bold text-amber">
            {contributions.filter(c => c.status === 'pending_approval').length} Records
          </h3>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Total Records</p>
          <h3 className="text-2xl font-bold text-navy">{contributions.length}</h3>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center bg-gray-50">
          <Search size={18} className="text-gray-400 mr-2" />
          <input 
            type="text" 
            placeholder="Search by member name or description..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent border-none outline-none w-full text-sm"
          />
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Member</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">Loading contributions...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">No contributions found.</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-gray-500">{new Date(c.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-medium text-navy">{c.member_name}</td>
                    <td className="px-6 py-4 text-gray-600">{c.description}</td>
                    <td className="px-6 py-4 font-bold text-navy">KSh {c.amount.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold capitalize flex items-center gap-1 w-fit ${
                        c.status === 'posted' ? 'bg-teal-100 text-teal-700' : 
                        c.status === 'pending_approval' ? 'bg-amber-100 text-amber-700' : 
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {c.status === 'posted' ? <CheckCircle2 size={12}/> : <Clock size={12}/>}
                        {c.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {c.status === 'posted' ? (
                        <button onClick={() => setReceiptId(c.journal_id)} className="text-royal hover:underline flex items-center gap-1 justify-end w-full font-medium">
                          <FileText size={16} /> View Receipt
                        </button>
                      ) : (
                        <span className="text-gray-400 text-xs">Pending</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ContributionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchContributions}
      />
      <BulkContributionModal 
        isOpen={isBulkOpen} 
        onClose={() => setIsBulkOpen(false)} 
        onSuccess={fetchContributions}
      />
      <ReceiptModal 
        isOpen={receiptId !== null} 
        onClose={() => setReceiptId(null)} 
        journalId={receiptId}
      />
    </div>
  );
}