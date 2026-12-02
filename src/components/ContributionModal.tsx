import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, CheckCircle2 } from 'lucide-react';

export default function ContributionModal({ isOpen, onClose, onSuccess }: { isOpen: boolean, onClose: () => void, onSuccess: () => void }) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('Monthly Contribution');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchMembers();
    }
  }, [isOpen]);

  const fetchMembers = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;
    
    setOrgId(memberData.organization_id);

    // 1. Get all user_ids in this organization
    const { data: memberships } = await supabase
      .from('memberships')
      .select('user_id')
      .eq('organization_id', memberData.organization_id);
      
    if (memberships && memberships.length > 0) {
      const userIds = memberships.map(m => m.user_id);

      // 2. Get the profiles for those user_ids
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds); // Fetch all profiles matching the IDs

      if (error) console.error("Error fetching profiles:", error);

      if (profiles) {
        // 3. Combine them so the dropdown has both the ID and the Name
        const formattedMembers = memberships.map(m => {
          const profile = profiles.find(p => p.id === m.user_id);
          return {
            user_id: m.user_id,
            profiles: { full_name: profile?.full_name || 'Unknown' }
          };
        });
        
        setMembers(formattedMembers);
        if (formattedMembers.length > 0) setSelectedMember(formattedMembers[0].user_id);
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!orgId || !selectedMember) throw new Error("Missing organization or member");

      const { error: rpcError } = await supabase.rpc('record_contribution', {
        p_org_id: orgId,
        p_member_id: selectedMember,
        p_amount: parseFloat(amount),
        p_date: date,
        p_description: description
      });

      if (rpcError) throw rpcError;

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setAmount('');
        onSuccess(); 
        onClose();
      }, 2000);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700">
          <X size={20} />
        </button>

        <h2 className="text-2xl font-bold text-navy mb-6">Record Contribution</h2>

        {success ? (
          <div className="flex flex-col items-center justify-center py-8 text-teal">
            <CheckCircle2 size={48} className="mb-2" />
            <p className="font-bold text-lg">Submitted for Approval</p>
            <p className="text-sm text-gray-500">It will reflect in the ledger once approved.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="p-3 bg-red-50 text-red text-sm rounded">{error}</div>}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Member</label>
              <select 
                value={selectedMember} 
                onChange={(e) => setSelectedMember(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white"
              >
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>{m.profiles?.full_name || 'Unknown'}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount (KES)</label>
              <input type="number" required value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. 5000" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input type="text" required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
            </div>

            <button type="submit" disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition mt-4">
              {loading ? 'Processing...' : 'Save Contribution'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}