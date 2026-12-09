import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Calculator, DollarSign, CheckCircle2, TrendingUp, AlertCircle } from 'lucide-react';

export default function Dividends() {
  const [totalAmount, setTotalAmount] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleCalculate = async () => {
    if (!totalAmount || Number(totalAmount) <= 0) return setError('Please enter a valid amount');
    setLoading(true);
    setError('');
    setPreview(null);
    setSuccess('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
      if (!memberData) throw new Error("Organization not found");

      const { data, error: rpcError } = await supabase.rpc('calculate_dividends', {
        p_org_id: memberData.organization_id,
        p_total_amount: Number(totalAmount),
        p_year: year
      });

      if (rpcError) throw rpcError;
      setPreview(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDistribute = async () => {
    if (!confirm(`Distribute KSh ${Number(totalAmount).toLocaleString()} to all members? This will update all their savings balances.`)) return;
    setLoading(true);
    setError('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
      if (!memberData) throw new Error("Organization not found");

      const { error: rpcError } = await supabase.rpc('distribute_dividends', {
        p_org_id: memberData.organization_id,
        p_total_amount: Number(totalAmount),
        p_year: year
      });

      if (rpcError) throw rpcError;
      setSuccess(`Dividends distributed successfully for ${year}! All member savings have been updated.`);
      setPreview(null);
      setTotalAmount('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold text-navy">Dividend Distribution</h2>
        <p className="text-gray-500">Calculate and distribute SACCO surpluses to members proportionally</p>
      </div>

      {/* Form */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 border-b pb-4 mb-4">
          <Calculator className="text-royal" />
          <h3 className="font-bold text-navy text-lg">Dividend Calculator</h3>
        </div>

        {error && (
          <div className="p-3 mb-4 bg-red-50 text-red rounded-lg text-sm flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}
        {success && (
          <div className="p-3 mb-4 bg-teal-50 text-teal rounded-lg text-sm flex items-center gap-2">
            <CheckCircle2 size={16} /> {success}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Total Dividend Amount (KSh)</label>
            <input type="number" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. 500000" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Financial Year</label>
            <select value={year} onChange={e => setYear(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
              <option value={String(new Date().getFullYear())}>{new Date().getFullYear()}</option>
              <option value={String(new Date().getFullYear() - 1)}>{new Date().getFullYear() - 1}</option>
              <option value={String(new Date().getFullYear() - 2)}>{new Date().getFullYear() - 2}</option>
            </select>
          </div>
        </div>

        <button onClick={handleCalculate} disabled={loading || !totalAmount} className="w-full mt-4 bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2 disabled:opacity-50">
          <Calculator size={18} /> {loading ? 'Calculating...' : 'Calculate Distribution'}
        </button>
      </div>

      {/* Preview */}
      {preview && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 bg-navy text-white">
            <h3 className="font-bold text-lg mb-2">Distribution Preview</h3>
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div>
                <p className="text-xs text-gray-300">Total SACCO Savings</p>
                <p className="text-xl font-bold">KSh {Number(preview.total_savings).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-gray-300">Dividend Rate</p>
                <p className="text-xl font-bold text-teal">{preview.rate}%</p>
              </div>
              <div>
                <p className="text-xs text-gray-300">Total Distribution</p>
                <p className="text-xl font-bold text-amber">KSh {Number(preview.total_distribution).toLocaleString()}</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <h4 className="font-bold text-navy mb-4">Member Breakdown ({preview.members.length} members)</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3 text-right">Savings</th>
                    <th className="px-4 py-3 text-right">Dividend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {preview.members.map((m: any, i: number) => (
                    <tr key={m.member_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                      <td className="px-4 py-3 font-medium text-navy">{m.full_name}</td>
                      <td className="px-4 py-3 text-right text-gray-600">KSh {Number(m.savings).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-bold text-teal">KSh {Number(m.dividend).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button onClick={handleDistribute} disabled={loading} className="w-full mt-6 bg-teal text-white py-3 rounded-lg font-bold hover:bg-teal-700 transition flex items-center justify-center gap-2">
              <TrendingUp size={18} /> {loading ? 'Distributing...' : 'Confirm & Distribute Dividends'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}