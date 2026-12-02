import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { PiggyBank, Plus, Search, ArrowUpRight, ArrowDownRight, CheckCircle2 } from 'lucide-react';
import ContributionModal from '../components/ContributionModal';

export default function Savings() {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [totalSavings, setTotalSavings] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [userRole, setUserRole] = useState('');

  const fetchSavings = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: memberData } = await supabase.from('memberships').select('organization_id, role').eq('user_id', user.id).single();
    if (!memberData) return;
    
    setUserRole(memberData.role);

    // Fetch deposits from the Member Savings account (2000)
    let query = supabase
      .from('ledger_lines')
      .select(`
        id, credit, debit, member_id,
        journal_entries!inner (date, description, status),
        accounts!inner (code)
      `)
      .eq('organization_id', memberData.organization_id)
      .eq('accounts.code', '2000')
      .eq('journal_entries.status', 'posted')
      .order('created_at', { ascending: false });

    // If the user is a regular member, only show THEIR savings
    if (memberData.role === 'member') {
      query = query.eq('member_id', user.id);
    }

    const { data } = await query;

    if (data) {
      const memberIds = [...new Set(data.map(d => d.member_id).filter(Boolean))];
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', memberIds);

      let total = 0;
      const formatted = data.map((item: any) => {
        const amount = item.credit > 0 ? item.credit : item.debit;
        total += (item.credit - item.debit); // Calculate net savings
        return {
          id: item.id,
          date: item.journal_entries.date,
          description: item.journal_entries.description,
          amount: amount,
          type: item.credit > 0 ? 'Deposit' : 'Withdrawal',
          member_name: profiles?.find(p => p.id === item.member_id)?.full_name || 'Unknown'
        };
      });

      setDeposits(formatted);
      setTotalSavings(total);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSavings();
  }, []);

  const filtered = deposits.filter(d => 
    d.member_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-navy">Savings Accounts</h2>
          <p className="text-gray-500">Manage member savings deposits and history</p>
        </div>
        
        {/* Only Treasurers/Owners can record savings */}
        {(userRole === 'owner' || userRole === 'treasurer') && (
          <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
            <Plus size={18} /> Record Deposit
          </button>
        )}
      </div>

      {/* Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-teal-500 to-teal-600 p-6 rounded-2xl shadow-sm text-white">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-teal-100 text-sm font-medium mb-1">Total Savings Balance</p>
              <h3 className="text-3xl font-bold">KSh {totalSavings.toLocaleString()}</h3>
            </div>
            <div className="bg-white/20 p-2 rounded-xl"><PiggyBank size={24} /></div>
          </div>
          <p className="text-sm text-teal-100 flex items-center gap-1"><ArrowUpRight size={16} /> Growing steadily</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Total Transactions</p>
          <h3 className="text-2xl font-bold text-navy">{deposits.length}</h3>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-sm font-medium mb-1">Account Status</p>
          <h3 className="text-2xl font-bold text-navy flex items-center gap-2">Active <CheckCircle2 className="text-teal" size={20} /></h3>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center bg-gray-50">
          <Search size={18} className="text-gray-400 mr-2" />
          <input 
            type="text" 
            placeholder="Search by name or description..." 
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
                {userRole !== 'member' && <th className="px-6 py-4">Member</th>}
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">Loading savings history...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No savings transactions found.</td></tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-gray-500">{new Date(d.date).toLocaleDateString()}</td>
                    {userRole !== 'member' && <td className="px-6 py-4 font-medium text-navy">{d.member_name}</td>}
                    <td className="px-6 py-4 text-gray-600">{d.description}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                        d.type === 'Deposit' ? 'bg-teal-100 text-teal-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {d.type}
                      </span>
                    </td>
                    <td className={`px-6 py-4 font-bold text-right ${d.type === 'Deposit' ? 'text-teal' : 'text-red-500'}`}>
                      {d.type === 'Deposit' ? '+' : '-'} KSh {d.amount.toLocaleString()}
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
        onSuccess={fetchSavings}
      />
    </div>
  );
}