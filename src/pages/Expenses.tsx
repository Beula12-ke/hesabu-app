import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Receipt, CheckCircle2, Clock, Search, X, AlertTriangle } from 'lucide-react';

export default function Expenses() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userRole, setUserRole] = useState('member');
  const [orgId, setOrgId] = useState('');
  
  // Form
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('operational');
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id, role').eq('user_id', user?.id).single();
    if (!memberData) return;
    
    setUserRole(memberData.role);
    setOrgId(memberData.organization_id);

    const { data } = await supabase
      .from('expenses')
      .select(`*, profiles!expenses_requested_by_fkey(full_name)`)
      .eq('organization_id', memberData.organization_id)
      .order('created_at', { ascending: false });
      
    if (data) setExpenses(data);
    setLoading(false);
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase.from('expenses').insert({
      organization_id: orgId,
      title,
      amount: parseFloat(amount),
      category,
      description,
      requested_by: user?.id
    });

    if (error) return alert(error.message);
    setIsModalOpen(false);
    fetchExpenses();
  };

  const handleApprove = async (id: string) => {
    if (!confirm("Approve this expense? Cash will be deducted from the SACCO's account.")) return;
    try {
      const { error } = await supabase.rpc('approve_expense', { p_expense_id: id });
      if (error) throw error;
      alert("Expense approved and posted to ledger.");
      fetchExpenses();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading expenses...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-navy">Expenses & Welfare</h2>
          <p className="text-gray-500">Record operational costs and welfare disbursements</p>
        </div>
        {(userRole === 'owner' || userRole === 'treasurer') && (
          <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
            <Plus size={18} /> Record Expense
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center bg-gray-50">
          <Search size={18} className="text-gray-400 mr-2" />
          <input type="text" placeholder="Search expenses..." className="bg-transparent border-none outline-none w-full text-sm" />
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Title</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Requested By</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-gray-500">{new Date(exp.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4 font-medium text-navy">
                    {exp.title}
                    {exp.description && <p className="text-xs text-gray-400 font-normal">{exp.description}</p>}
                  </td>
                  <td className="px-6 py-4 capitalize text-gray-600">{exp.category}</td>
                  <td className="px-6 py-4 text-gray-600">{exp.profiles?.full_name || 'System'}</td>
                  <td className="px-6 py-4 font-bold text-navy">KSh {exp.amount.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold capitalize flex items-center gap-1 w-fit ${
                      exp.status === 'approved' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {exp.status === 'approved' ? <CheckCircle2 size={12}/> : <Clock size={12}/>}
                      {exp.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {exp.status === 'pending_approval' && (userRole === 'owner' || userRole === 'treasurer') ? (
                      <button onClick={() => handleApprove(exp.id)} className="text-xs bg-royal text-white px-3 py-1 rounded hover:bg-blue-700">Approve</button>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><X size={20}/></button>
            <h2 className="text-2xl font-bold text-navy mb-6">Record New Expense</h2>
            <form onSubmit={handleCreateExpense} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expense Title</label>
                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. Office Stationery" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (KSh)</label>
                <input type="number" required value={amount} onChange={e => setAmount(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. 2500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
                  <option value="operational">Operational (Rent, Stationery, etc.)</option>
                  <option value="welfare">Welfare (Funerals, Weddings, etc.)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="Provide details..." />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition">Cancel</button>
                <button type="submit" className="flex-1 bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">Submit for Approval</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}