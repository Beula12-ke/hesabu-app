import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Calculator, FileText, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

export default function Loans() {
  // Calculator States
  const [calcAmount, setCalcAmount] = useState(100000);
  const [calcMonths, setCalcMonths] = useState(12);
  const [calcRate, setCalcRate] = useState(12);
  const [monthlyPayment, setMonthlyPayment] = useState(0);

  // Application States
  const [applyAmount, setApplyAmount] = useState('');
  const [applyMonths, setApplyMonths] = useState('12');
  const [applyReason, setApplyReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  
  // My Loans State
  const [myLoans, setMyLoans] = useState<any[]>([]);

  const fetchMyLoans = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('loans')
      .select('*')
      .eq('member_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setMyLoans(data);
  };

  useEffect(() => {
    fetchMyLoans();
  }, []);

  // 1. Calculate Amortization
  useEffect(() => {
    const principal = calcAmount;
    const monthlyRate = (calcRate / 100) / 12;
    const numPayments = calcMonths;
    let payment = 0;
    if (monthlyRate > 0) {
      payment = principal * monthlyRate * Math.pow(1 + monthlyRate, numPayments) / (Math.pow(1 + monthlyRate, numPayments) - 1);
    } else {
      payment = principal / numPayments;
    }
    setMonthlyPayment(payment);
  }, [calcAmount, calcMonths, calcRate]);

  // 2. Submit Application
  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
      
      if (!memberData) throw new Error("Organization not found");

      const { error } = await supabase.from('loans').insert({
        organization_id: memberData.organization_id,
        member_id: user?.id,
        amount: parseFloat(applyAmount),
        interest_rate: 12.00,
        duration_months: parseInt(applyMonths),
        status: 'pending'
      });

      if (error) throw error;

      setMessage('Loan application submitted successfully! Awaiting Treasurer approval.');
      setApplyAmount('');
      setApplyReason('');
      fetchMyLoans(); // Refresh list
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-navy">Loan Management</h2>
        <p className="text-gray-500">Calculate repayments and apply for loans</p>
      </div>

      {/* My Active Loans Section */}
      {myLoans.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h3 className="font-bold text-navy text-lg mb-4">My Loan History</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myLoans.map(loan => (
              <div key={loan.id} className="border border-gray-100 rounded-xl p-4 bg-gray-50">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-xs text-gray-500">Amount</p>
                    <p className="text-xl font-bold text-navy">KSh {loan.amount.toLocaleString()}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-bold capitalize ${
                    loan.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                    loan.status === 'disbursed' ? 'bg-blue-100 text-blue-700' :
                    'bg-teal-100 text-teal-700'
                  }`}>
                    {loan.status}
                  </span>
                </div>
                <div className="text-sm text-gray-600 flex justify-between mt-4">
                  <span>{loan.duration_months} Months</span>
                  <span>{loan.interest_rate}% Interest</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Loan Calculator */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 lg:col-span-1 h-fit">
          <div className="flex items-center gap-2 mb-6 border-b pb-4">
            <Calculator className="text-royal" />
            <h3 className="font-bold text-navy text-lg">Loan Calculator</h3>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loan Amount (KSh)</label>
              <input type="number" value={calcAmount} onChange={(e) => setCalcAmount(Number(e.target.value))} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Repayment Period (Months)</label>
              <select value={calcMonths} onChange={(e) => setCalcMonths(Number(e.target.value))} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
                <option value={6}>6 Months</option>
                <option value={12}>12 Months</option>
                <option value={24}>24 Months</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interest Rate (%)</label>
              <input type="number" value={calcRate} onChange={(e) => setCalcRate(Number(e.target.value))} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
            </div>
            <div className="bg-blue-50 p-4 rounded-xl mt-6 text-center border border-blue-100">
              <p className="text-sm text-gray-600 mb-1">Estimated Monthly Payment</p>
              <p className="text-3xl font-bold text-royal">KSh {monthlyPayment.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
            </div>
          </div>
        </div>

        {/* Apply for Loan */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 lg:col-span-2">
          <div className="flex items-center gap-2 mb-6 border-b pb-4">
            <FileText className="text-teal" />
            <h3 className="font-bold text-navy text-lg">Apply for a Loan</h3>
          </div>
          {message && (
            <div className={`p-4 mb-6 rounded-lg text-sm flex items-start gap-2 ${message.includes('Error') ? 'bg-red-50 text-red' : 'bg-teal-50 text-teal'}`}>
              {message.includes('Error') ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
              {message}
            </div>
          )}
          <form onSubmit={handleApply} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loan Amount (KSh)</label>
                <input type="number" required value={applyAmount} onChange={(e) => setApplyAmount(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. 50000" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
                <select value={applyMonths} onChange={(e) => setApplyMonths(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
                  <option value="6">6 Months</option>
                  <option value="12">12 Months</option>
                  <option value="24">24 Months</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purpose / Reason</label>
              <textarea required rows={3} value={applyReason} onChange={(e) => setApplyReason(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="Briefly explain what the loan is for..." />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">
              {loading ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}