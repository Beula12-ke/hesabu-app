import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, CheckCircle2, AlertCircle, Users } from 'lucide-react';

export default function BulkContributionModal({ isOpen, onClose, onSuccess }: any) {
  const [members, setMembers] = useState<any[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('Monthly Contribution');
  const [orgId, setOrgId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) fetchMembers();
  }, [isOpen]);

  const fetchMembers = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;
    setOrgId(memberData.organization_id);

    const { data: memberships } = await supabase
      .from('memberships')
      .select('user_id, role')
      .eq('organization_id', memberData.organization_id)
      .eq('status', 'active');
      
    if (memberships) {
      const ids = memberships.map(m => m.user_id);
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', ids);
      
      const formatted = memberships.map(m => ({
        id: m.user_id,
        name: profiles?.find(p => p.id === m.user_id)?.full_name || 'Unknown'
      }));
      setMembers(formatted);
      
      // Pre-fill all members with an empty string
      const initialAmounts: Record<string, string> = {};
      formatted.forEach(m => initialAmounts[m.id] = '');
      setAmounts(initialAmounts);
    }
  };

  const handleAmountChange = (id: string, value: string) => {
    setAmounts(prev => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Build the JSON array of contributions with a value
      const contributions = Object.entries(amounts)
        .filter(([_, value]) => value && !isNaN(Number(value)) && Number(value) > 0)
        .map(([member_id, amount]) => ({ member_id, amount: Number(amount) }));

      if (contributions.length === 0) throw new Error("Please enter at least one contribution amount.");

      const { error: rpcError } = await supabase.rpc('record_bulk_contributions', {
        p_org_id: orgId,
        p_date: date,
        p_description: description,
        p_contributions: contributions
      });

      if (rpcError) throw rpcError;
      
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onSuccess();
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = Object.values(amounts).reduce((sum, val) => sum + (Number(val) || 0), 0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl p-6 relative shadow-2xl max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><X size={20} /></button>
        
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-blue-50 p-3 rounded-xl text-royal"><Users size={24} /></div>
          <div>
            <h2 className="text-xl font-bold text-navy">Bulk Contribution Recording</h2>
            <p className="text-sm text-gray-500">Enter amounts for multiple members at once</p>
          </div>
        </div>

        {error && (
          <div className="p-3 mb-4 bg-red-50 text-red rounded-lg text-sm flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {success ? (
          <div className="text-center py-8 text-teal">
            <CheckCircle2 size={48} className="mx-auto mb-2" />
            <p className="font-bold text-lg">Batch Recorded!</p>
            <p className="text-sm text-gray-500">Pending approval from an admin.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" required value={description} onChange={e => setDescription(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden mb-4">
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 font-medium sticky top-0">
                    <tr>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3 text-right">Amount (KSh)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {members.map((m) => (
                      <tr key={m.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium text-navy">{m.name}</td>
                        <td className="px-4 py-2">
                          <input 
                            type="number" 
                            placeholder="0"
                            value={amounts[m.id] || ''}
                            onChange={(e) => handleAmountChange(m.id, e.target.value)}
                            className="w-full text-right px-3 py-1 border border-gray-200 rounded-lg focus:ring-2 focus:ring-royal outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg mb-4">
              <span className="font-medium text-navy">Total Batch:</span>
              <span className="text-xl font-bold text-royal">KSh {totalAmount.toLocaleString()}</span>
            </div>

            <button 
              type="submit" 
              disabled={loading || totalAmount === 0} 
              className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Recording Batch...' : `Record ${Object.values(amounts).filter(v => Number(v) > 0).length} Contributions`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}