import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Download, Printer, Search, FileText } from 'lucide-react';

export default function Reports() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  const [orgName, setOrgName] = useState('');

  useEffect(() => {
    fetchStatement();
  }, []);

  const fetchStatement = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    setUserName(user.user_metadata?.full_name || 'Member');

    const { data: memberData } = await supabase.from('memberships').select('organization_id, organizations(name)').eq('user_id', user.id).single();
    if (!memberData) return;
    
    // @ts-ignore
    setOrgName(memberData.organizations.name);

    // Fetch ALL posted transactions for this specific member (excluding the Cash side)
    const { data } = await supabase
      .from('ledger_lines')
      .select(`
        debit, credit,
        accounts!inner (code),
        journal_entries!inner (date, description, status)
      `)
      .eq('member_id', user.id)
      .eq('organization_id', memberData.organization_id)
      .eq('journal_entries.status', 'posted')
      .neq('accounts.code', '1000') // <--- THIS HIDES THE CASH LINE
      .order('created_at', { ascending: false });

    if (data) {
      // Group by Journal Entry to show a clean ledger
      const formatted = data.map((line: any) => ({
        date: new Date(line.journal_entries.date).toLocaleDateString(),
        description: line.journal_entries.description,
        debit: line.debit,
        credit: line.credit,
        type: line.debit > 0 ? 'Debit' : 'Credit'
      }));
      setTransactions(formatted);
    }
    setLoading(false);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading statement...</div>;

  return (
    <div className="space-y-6">
      {/* Header - Hidden on Print */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-navy">My Financial Statement</h2>
          <p className="text-gray-500">View and download your transaction history</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handlePrint} className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm font-medium text-navy hover:bg-gray-50">
            <Printer size={16} /> Print
          </button>
          <button onClick={handlePrint} className="flex items-center gap-2 bg-royal text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
            <Download size={16} /> Download PDF
          </button>
        </div>
      </div>

      {/* Statement Document Area */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 print:shadow-none print:border-none">
        
        {/* Statement Header */}
        <div className="border-b-2 border-navy pb-6 mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-1">HESABU</h1>
            <p className="text-gray-500 text-sm">{orgName}</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-navy">{userName}</p>
            <p className="text-sm text-gray-500">Statement Date: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        {/* Statement Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600 font-bold border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Debit (Dr)</th>
                <th className="px-4 py-3 text-right">Credit (Cr)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transactions.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No posted transactions found.</td></tr>
              ) : (
                transactions.map((tx, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{tx.date}</td>
                    <td className="px-4 py-3 font-medium text-navy">{tx.description}</td>
                    <td className="px-4 py-3 text-right text-red-500 font-medium">{tx.debit > 0 ? `KSh ${tx.debit.toLocaleString()}` : '-'}</td>
                    <td className="px-4 py-3 text-right text-teal font-medium">{tx.credit > 0 ? `KSh ${tx.credit.toLocaleString()}` : '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-gray-200 text-center text-xs text-gray-500">
          <p>This is a computer-generated statement and does not require a signature.</p>
          <p>Powered by HESABU - Plan. Save. Grow Together.</p>
        </div>
      </div>
    </div>
  );
}