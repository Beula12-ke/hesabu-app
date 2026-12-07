import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Printer, FileText, BarChart3, Database, FileSpreadsheet } from 'lucide-react';
import ExportModal from '../components/ExportModal';

export default function Reports() {
  const [activeTab, setActiveTab] = useState<'statement' | 'trial' | 'cashbook'>('statement');
  const [userRole, setUserRole] = useState('member');
  const [isExportOpen, setIsExportOpen] = useState(false);
  
  // Member Statement State
  const [transactions, setTransactions] = useState<any[]>([]);
  const [userName, setUserName] = useState('');
  const [orgName, setOrgName] = useState('');

  // Treasurer Reports State
  const [trialBalance, setTrialBalance] = useState<any[]>([]);
  const [cashbook, setCashbook] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    setUserName(user.user_metadata?.full_name || 'Member');

    const { data: memberData } = await supabase.from('memberships').select('organization_id, role, organizations(name)').eq('user_id', user.id).single();
    if (!memberData) return;
    
    setUserRole(memberData.role);
    // @ts-expect-error
    setOrgName(memberData.organizations.name);

    // 1. Fetch Member Statement
    const { data: stmtData } = await supabase
      .from('ledger_lines')
      .select(`debit, credit, accounts!inner (code), journal_entries!inner (date, description, status)`)
      .eq('member_id', user.id)
      .eq('organization_id', memberData.organization_id)
      .eq('journal_entries.status', 'posted')
      .neq('accounts.code', '1000')
      .order('created_at', { ascending: false });

    if (stmtData) {
      setTransactions(stmtData.map((line: any) => ({
        date: new Date(line.journal_entries.date).toLocaleDateString(),
        description: line.journal_entries.description,
        debit: line.debit,
        credit: line.credit
      })));
    }

    // 2. Fetch Trial Balance (If Treasurer)
    if (memberData.role === 'owner' || memberData.role === 'treasurer') {
      const { data: tbData } = await supabase.rpc('get_trial_balance', { p_org_id: memberData.organization_id });
      if (tbData) setTrialBalance(tbData);

      // 3. Fetch Cashbook (Account 1000)
      const { data: cbData } = await supabase
        .from('ledger_lines')
        .select(`debit, credit, journal_entries!inner (date, description, status)`)
        .eq('organization_id', memberData.organization_id)
        .eq('accounts.code', '1000') // Cash account
        .eq('journal_entries.status', 'posted')
        .order('created_at', { ascending: false });
        
      if (cbData) {
        setCashbook(cbData.map((line: any) => ({
          date: new Date(line.journal_entries.date).toLocaleDateString(),
          description: line.journal_entries.description,
          in: line.debit,
          out: line.credit
        })));
      }
    }
    
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePrint = () => window.print();

  if (loading) return <div className="p-8 text-center text-gray-500">Generating reports...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-navy">Financial Reports & Statements</h2>
          <p className="text-gray-500">Generate and download official financial records</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setIsExportOpen(true)} className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm font-medium text-navy hover:bg-gray-50">
            <FileSpreadsheet size={16} /> Export Data
          </button>
          <button onClick={handlePrint} className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm font-medium text-navy hover:bg-gray-50">
            <Printer size={16} /> Print / PDF
          </button>
        </div>
      </div>

      {/* Tabs (Only show extra tabs to Treasurers) */}
      <div className="flex border-b border-gray-200 print:hidden">
        <button 
          onClick={() => setActiveTab('statement')}
          className={`px-6 py-3 font-medium text-sm flex items-center gap-2 ${activeTab === 'statement' ? 'border-b-2 border-royal text-royal' : 'text-gray-500 hover:text-navy'}`}
        >
          <FileText size={18} /> My Statement
        </button>
        
        {(userRole === 'owner' || userRole === 'treasurer') && (
          <>
            <button 
              onClick={() => setActiveTab('trial')}
              className={`px-6 py-3 font-medium text-sm flex items-center gap-2 ${activeTab === 'trial' ? 'border-b-2 border-royal text-royal' : 'text-gray-500 hover:text-navy'}`}
            >
              <BarChart3 size={18} /> Trial Balance
            </button>
            <button 
              onClick={() => setActiveTab('cashbook')}
              className={`px-6 py-3 font-medium text-sm flex items-center gap-2 ${activeTab === 'cashbook' ? 'border-b-2 border-royal text-royal' : 'text-gray-500 hover:text-navy'}`}
            >
              <Database size={18} /> Cashbook
            </button>
          </>
        )}
      </div>

      {/* Report Document Area */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 print:shadow-none print:border-none">
        
        {/* Document Header */}
        <div className="border-b-2 border-navy pb-6 mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-1">HESABU</h1>
            <p className="text-gray-500 text-sm">{orgName}</p>
            <p className="font-bold text-navy mt-2">
              {activeTab === 'statement' ? 'Member Financial Statement' : 
               activeTab === 'trial' ? 'Trial Balance' : 'Cashbook (Cash Account)'}
            </p>
          </div>
          <div className="text-right">
            <p className="font-bold text-navy">{activeTab === 'statement' ? userName : 'For the SACCO'}</p>
            <p className="text-sm text-gray-500">Date: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        {/* --- TAB: MEMBER STATEMENT --- */}
        {activeTab === 'statement' && (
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
                {transactions.map((tx, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{tx.date}</td>
                    <td className="px-4 py-3 font-medium text-navy">{tx.description}</td>
                    <td className="px-4 py-3 text-right text-red-500 font-medium">{tx.debit > 0 ? `KSh ${tx.debit.toLocaleString()}` : '-'}</td>
                    <td className="px-4 py-3 text-right text-teal font-medium">{tx.credit > 0 ? `KSh ${tx.credit.toLocaleString()}` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --- TAB: TRIAL BALANCE --- */}
        {activeTab === 'trial' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600 font-bold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Account Name</th>
                  <th className="px-4 py-3 capitalize">Type</th>
                  <th className="px-4 py-3 text-right">Total Debit (KSh)</th>
                  <th className="px-4 py-3 text-right">Total Credit (KSh)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {trialBalance.map((acc, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-navy">{acc.account_name}</td>
                    <td className="px-4 py-3 text-gray-500 capitalize">{acc.account_type}</td>
                    <td className="px-4 py-3 text-right font-medium">{acc.total_debit > 0 ? acc.total_debit.toLocaleString() : '-'}</td>
                    <td className="px-4 py-3 text-right font-medium">{acc.total_credit > 0 ? acc.total_credit.toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 border-t-2 border-gray-300 font-bold text-navy">
                <tr>
                  <td colSpan={2} className="px-4 py-3">Totals</td>
                  <td className="px-4 py-3 text-right">{trialBalance.reduce((s, a) => s + Number(a.total_debit), 0).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">{trialBalance.reduce((s, a) => s + Number(a.total_credit), 0).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* --- TAB: CASHBOOK --- */}
        {activeTab === 'cashbook' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600 font-bold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Money In (Dr)</th>
                  <th className="px-4 py-3 text-right">Money Out (Cr)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {cashbook.map((tx, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{tx.date}</td>
                    <td className="px-4 py-3 font-medium text-navy">{tx.description}</td>
                    <td className="px-4 py-3 text-right text-teal font-medium">{tx.in > 0 ? `KSh ${tx.in.toLocaleString()}` : '-'}</td>
                    <td className="px-4 py-3 text-right text-red-500 font-medium">{tx.out > 0 ? `KSh ${tx.out.toLocaleString()}` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-gray-200 text-center text-xs text-gray-500">
          <p>This is a computer-generated report and does not require a signature.</p>
          <p>Powered by HESABU - Plan. Save. Grow Together.</p>
        </div>
      </div>
      <ExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </div>
  );
}