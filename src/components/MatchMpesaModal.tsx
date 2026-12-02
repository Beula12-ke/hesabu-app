import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, CheckCircle2, Link } from 'lucide-react';

export default function MatchMpesaModal({ 
  isOpen, 
  onClose, 
  onSuccess, 
  transaction 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSuccess: () => void, 
  transaction: any 
}) {
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && transaction) {
      fetchMembers();
    }
  }, [isOpen, transaction]);

  const fetchMembers = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    // Fetch memberships
    const { data: memberships } = await supabase
      .from('memberships')
      .select('user_id')
      .eq('organization_id', memberData.organization_id);
      
    if (memberships && memberships.length > 0) {
      const userIds = memberships.map(m => m.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, phone_number')
        .in('id', userIds);

      if (profiles) {
        setMembers(profiles);
        if (profiles.length > 0) setSelectedMember(profiles[0].id);
      }
    }
  };

  if (!isOpen || !transaction) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { error: rpcError } = await supabase.rpc('reconcile_mpesa_transaction', {
        p_mpesa_id: transaction.id,
        p_member_id: selectedMember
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

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700">
          <X size={20} />
        </button>

        <h2 className="text-2xl font-bold text-navy mb-2">Match M-PESA Payment</h2>
        <p className="text-gray-500 text-sm mb-6">Link this payment to a member and record their contribution.</p>

        {success ? (
          <div className="flex flex-col items-center justify-center py-8 text-teal">
            <CheckCircle2 size={48} className="mb-2" />
            <p className="font-bold text-lg">Payment Matched!</p>
            <p className="text-sm text-gray-500">Contribution recorded in ledger.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="p-3 bg-red-50 text-red text-sm rounded">{error}</div>}

            {/* Transaction Details Box */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Amount:</span>
                <span className="font-bold text-navy">KSh {transaction.amount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Phone:</span>
                <span className="font-medium text-navy">{transaction.phone_number}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Ref:</span>
                <span className="font-mono text-navy">{transaction.trans_id}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assign to Member</label>
              <select 
                value={selectedMember} 
                onChange={(e) => setSelectedMember(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name} ({m.phone_number || 'No phone'})</option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition mt-4 flex items-center justify-center gap-2">
              <Link size={18} />
              {loading ? 'Processing...' : 'Confirm Match & Record'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}