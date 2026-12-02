import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, CheckCircle2 } from 'lucide-react';

export default function RepaymentModal({ isOpen, onClose, onSuccess }: { isOpen: boolean, onClose: () => void, onSuccess: () => void }) {
  const [amount, setAmount] = useState('');
  const [activeLoans, setActiveLoans] = useState<any[]>([]);
  const [selectedLoan, setSelectedLoan] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchActiveLoans();
    }
  }, [isOpen]);

  const fetchActiveLoans = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;
    
    setOrgId(memberData.organization_id);

    const { data } = await supabase
      .from('loans')
      .select('id, amount, member_id, status')
      .eq('organization_id', memberData.organization_id)
      .in('status', ['disbursed', 'repaid']);
      
    if (data) {
      // Fetch names safely
      const memberIds = data.map(d => d.member_id);
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', memberIds);
      
      const formatted = data.map(loan => ({
        ...loan,
        member_name: profiles?.find(p => p.id === loan.member_id)?.full_name || 'Unknown'
      }));
      
      setActiveLoans(formatted);
      if (formatted.length > 0) setSelectedLoan(formatted[0].id);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!orgId || !selectedLoan) throw new Error("Missing organization or loan");

      const { error: rpcError } = await supabase.rpc('record_loan_repayment', {
        p_org_id: orgId,
        p_loan_id: selectedLoan,
        p_amount: parseFloat(amount)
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

        <h2 className="text-2xl font-bold text-navy mb-6">Process Loan Repayment</h2>

        {success ? (
          <div className="flex flex-col items-center justify-center py-8 text-teal">
            <CheckCircle2 size={48} className="mb-2" />
            <p className="font-bold text-lg">Repayment Recorded!</p>
            <p className="text-sm text-gray-500">Cash and Loan balances updated.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="p-3 bg-red-50 text-red text-sm rounded">{error}</div>}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Member's Active Loan</label>
              <select 
                value={selectedLoan} 
                onChange={(e) => setSelectedLoan(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white"
              >
                {activeLoans.length === 0 && <option value="">No active loans</option>}
                {activeLoans.map((loan) => (
                  <option key={loan.id} value={loan.id}>
                    {loan.member_name} - KSh {loan.amount.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Repayment Amount (KES)</label>
              <input type="number" required value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. 5000" />
            </div>

            <button type="submit" disabled={loading || activeLoans.length === 0} className="w-full bg-teal text-white py-3 rounded-lg font-bold hover:bg-teal-700 transition mt-4 disabled:opacity-50">
              {loading ? 'Processing...' : 'Save Repayment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}