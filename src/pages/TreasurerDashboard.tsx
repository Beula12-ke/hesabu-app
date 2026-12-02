import { useState, useEffect } from 'react';
import { ArrowUpRight, Download, FileText, CheckCircle2, RefreshCw, AlertTriangle, Play, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { supabase } from '../lib/supabase';
import ContributionModal from '../components/ContributionModal';
import RepaymentModal from '../components/RepaymentModal';

export default function TreasurerDashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRepaymentOpen, setIsRepaymentOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Live Data States
  const [balances, setBalances] = useState({ savings: 0, cash: 0, loans: 0 });
  const [memberCount, setMemberCount] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [pendingLoans, setPendingLoans] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [barData, setBarData] = useState<any[]>([]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Get Org ID
      const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user.id).single();
      if (!memberData) return;

      // 1. Fetch Balances (Only calculates POSTED entries now)
      const [savingsRes, cashRes, loansRes, membersRes] = await Promise.all([
        supabase.rpc('get_account_balance', { p_org_id: memberData.organization_id, p_account_code: '2000' }),
        supabase.rpc('get_account_balance', { p_org_id: memberData.organization_id, p_account_code: '1000' }),
        supabase.rpc('get_account_balance', { p_org_id: memberData.organization_id, p_account_code: '1100' }),
        supabase.rpc('get_org_member_count', { p_org_id: memberData.organization_id })
      ]);

      setBalances({
        savings: savingsRes.data || 0,
        cash: cashRes.data || 0,
        loans: loansRes.data || 0
      });
      setMemberCount(membersRes.data || 0);

      // Fetch dynamic bar chart data (monthly summary)
      const { data: chartRes } = await supabase.rpc('get_org_monthly_summary', { p_org_id: memberData.organization_id });
      if (chartRes) {
        setBarData(chartRes.map((row: any) => ({
          name: row.month_label,
          contributions: row.contributions,
          savings: row.savings,
          loans: row.loans
        })));
      } else {
        setBarData([{ name: 'No Data', contributions: 0, savings: 0, loans: 0 }]);
      }

      // 2. Fetch POSTED Transactions ONLY for the main table
      const { data: recentJournals } = await supabase
        .from('journal_entries')
        .select(`
          id, date, description, status,
          ledger_lines (debit, credit)
        `)
        .eq('organization_id', memberData.organization_id)
        .eq('status', 'posted')
        .order('created_at', { ascending: false })
        .limit(5);

      if (recentJournals) setTransactions(recentJournals);

      // 3. Fetch PENDING APPROVALS
      const { data: pendingData } = await supabase
        .from('journal_entries')
        .select(`
          id, date, description, status,
          ledger_lines (debit, credit)
        `)
        .eq('organization_id', memberData.organization_id)
        .eq('status', 'pending_approval')
        .order('created_at', { ascending: false });
        
      if (pendingData) setPendingApprovals(pendingData);

      // 4. Fetch Pending Loans Safely
      const { data: loansData } = await supabase
        .from('loans')
        .select('*')
        .eq('status', 'pending')
        .eq('organization_id', memberData.organization_id);
        
      if (loansData && loansData.length > 0) {
        // Get the IDs of members who applied for a loan
        const memberIds = loansData.map(l => l.member_id);
        
        // Fetch their profiles separately
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', memberIds);

        // Combine them
        const formattedLoans = loansData.map(loan => {
          const profile = profilesData?.find(p => p.id === loan.member_id);
          return {
            ...loan,
            member_name: profile?.full_name || 'Unknown Member'
          };
        });
        setPendingLoans(formattedLoans);
      } else {
        setPendingLoans([]);
      }

    } catch (error) {
      console.error("Error fetching dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleContributionSuccess = () => {
    fetchDashboardData(); // Refresh numbers instantly
  };

  const handleApproveLoan = async (loanId: string) => {
    if (!confirm("Are you sure you want to approve and disburse this loan? This will deduct cash from the SACCO account.")) return;
    
    try {
      const { error } = await supabase.rpc('approve_and_disburse_loan', { p_loan_id: loanId });
      if (error) throw error;
      alert("Loan Disbursed Successfully!");
      fetchDashboardData(); // Refresh
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleApproveEntry = async (journalId: string) => {
    if (!confirm("Approve this contribution? It will be posted to the ledger.")) return;
    try {
      const { error } = await supabase.rpc('approve_journal_entry', { p_journal_id: journalId });
      if (error) throw error;
      alert("Approved and Posted!");
      fetchDashboardData(); // Refresh
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleExportCSV = () => {
    if (transactions.length === 0) {
      alert("No transactions to export.");
      return;
    }

    // 1. Create the CSV Headers
    const headers = ["Date", "Description", "Amount (KSh)", "Status"];
    
    // 2. Map through the transactions
    const csvData = transactions.map(tx => {
      const amount = tx.ledger_lines.reduce((sum: number, line: any) => sum + (line.debit || 0), 0);
      return [
        new Date(tx.date).toLocaleDateString(),
        `"${tx.description}"`, // Wrap in quotes to handle commas
        amount,
        tx.status
      ].join(",");
    });

    // 3. Combine headers and data
    const csvContent = [headers.join(","), ...csvData].join("\n");

    // 4. Create a Blob and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `HESABU_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center text-royal"><Loader2 className="animate-spin" size={40} /></div>;
  }

  // Dynamic Chart Data (from RPC: get_org_monthly_summary)

  const pieData = [
    { name: 'Savings', value: balances.savings, color: '#0D9488' },
    { name: 'Cash', value: balances.cash, color: '#2563EB' },
    { name: 'Loans', value: balances.loans, color: '#9333EA' },
  ];
  
  const totalAssets = balances.cash + balances.loans;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-navy">Treasurer's Financial Workspace</h2>
          <p className="text-gray-500">Manage finances, reconcile accounts and track all transactions</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm font-medium text-navy hover:bg-gray-50">
            Dec 1, 2026 – Dec 31, 2026
          </button>
          <button onClick={handleExportCSV} className="flex items-center gap-2 bg-royal text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
            <Download size={16} /> Export Report
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Cash on Hand" amount={`KSh ${balances.cash.toLocaleString()}`} change="+12.5%" />
        <StatCard title="Total Member Savings" amount={`KSh ${balances.savings.toLocaleString()}`} change="+10.2%" />
        <StatCard title="Loans Receivable" amount={`KSh ${balances.loans.toLocaleString()}`} change="+8.3%" />
        <StatCard title="Total Members" amount={memberCount.toString()} change="+5.0%" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-navy text-lg">Financial Overview</h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} tickFormatter={(val) => `${val / 1000}K`} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="contributions" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="savings" fill="#0D9488" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="loans" fill="#9333EA" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-navy text-lg mb-6">Account Breakdown</h3>
          <div className="h-48 relative flex justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-sm text-gray-500">KSh</span>
              <span className="text-xl font-bold text-navy">{(totalAssets / 1000).toFixed(1)}K</span>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {pieData.map((item) => (
              <div key={item.name} className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></span>
                  <span className="text-gray-600 font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-navy">{item.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Loans Section */}
      {pendingLoans.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h3 className="font-bold text-navy text-lg mb-4 flex items-center gap-2">
            <AlertTriangle className="text-amber-500" /> Pending Loan Approvals ({pendingLoans.length})
          </h3>
          <div className="space-y-4">
            {pendingLoans.map(loan => (
              <div key={loan.id} className="flex justify-between items-center p-4 border border-gray-100 rounded-xl bg-gray-50">
                <div>
                  <p className="font-bold text-navy">{loan.member_name}</p>
                  <p className="text-sm text-gray-500">Requested: <span className="font-bold text-royal">KSh {loan.amount.toLocaleString()}</span> for {loan.duration_months} months</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleApproveLoan(loan.id)}
                    className="bg-teal text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1 hover:bg-teal-700 transition"
                  >
                    <CheckCircle2 size={16} /> Approve & Disburse
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Approvals Section */}
      {pendingApprovals.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h3 className="font-bold text-navy text-lg mb-4 flex items-center gap-2">
            <AlertTriangle className="text-amber-500" /> Pending Approvals ({pendingApprovals.length})
          </h3>
          <div className="space-y-4">
            {pendingApprovals.map(entry => {
              // Calculate amount from debit line
              const amount = entry.ledger_lines.reduce((sum: number, line: any) => sum + (line.debit || 0), 0);
              return (
                <div key={entry.id} className="flex justify-between items-center p-4 border border-gray-100 rounded-xl bg-gray-50">
                  <div>
                    <p className="font-bold text-navy">{entry.description}</p>
                    <p className="text-sm text-gray-500">Amount: <span className="font-bold text-royal">KSh {amount.toLocaleString()}</span></p>
                  </div>
                  <button 
                    onClick={() => handleApproveEntry(entry.id)}
                    className="bg-teal text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1 hover:bg-teal-700 transition"
                  >
                    <CheckCircle2 size={16} /> Approve
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-bold text-navy text-lg">Recent Ledger Entries</h3>
            <a href="#" className="text-sm text-royal font-medium hover:underline">View All →</a>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transactions.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No transactions yet.</td></tr>
              ) : (
                transactions.map((tx) => {
                  // Calculate amount from the ledger lines (Debit side)
                  const amount = tx.ledger_lines.reduce((sum: number, line: any) => sum + (line.debit || 0), 0);
                  return (
                    <tr key={tx.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4 text-gray-500">{new Date(tx.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-medium text-navy">{tx.description}</td>
                      <td className="px-6 py-4 font-bold text-navy">KSh {amount.toLocaleString()}</td>
                      <td className="px-6 py-4">
                        <span className="flex items-center gap-1 text-xs font-medium text-teal capitalize">
                          <CheckCircle2 size={14} /> {tx.status}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Quick Actions & Reconciliation */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-navy text-lg mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <div onClick={() => setIsModalOpen(true)} className="cursor-pointer">
                <QuickAction icon={<FileText size={20} className="text-royal"/>} label="Record Contribution" bg="bg-blue-50" />
              </div>
              <div onClick={() => setIsRepaymentOpen(true)} className="cursor-pointer">
                <QuickAction icon={<RefreshCw size={20} className="text-teal"/>} label="Process Repayment" bg="bg-teal-50" />
              </div>
              <QuickAction icon={<Play size={20} className="text-purple-600"/>} label="Disburse Loan" bg="bg-purple-50" />
              <QuickAction icon={<Download size={20} className="text-amber"/>} label="Generate Report" bg="bg-amber-50" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
             <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-navy text-lg">M-PESA Reconciliation</h3>
                <CheckCircle2 className="text-teal" size={20} />
             </div>
             <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-500">Today's Transactions</span>
                <span className="font-bold text-navy">KSh 320,000</span>
             </div>
             <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                <div className="bg-teal h-2 rounded-full" style={{ width: '100%' }}></div>
             </div>
             <p className="text-xs text-right text-teal font-medium">100% Reconciled</p>
          </div>
          
          <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-start gap-3">
            <AlertTriangle className="text-red-500 shrink-0" size={20} />
            <div>
              <p className="text-sm font-bold text-red-700">Treasury Alerts</p>
              <p className="text-xs text-red-600 mt-1">System operating normally. Ledger is balanced.</p>
            </div>
          </div>
        </div>
      </div>

      <ContributionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={handleContributionSuccess}
      />
      <RepaymentModal 
        isOpen={isRepaymentOpen} 
        onClose={() => setIsRepaymentOpen(false)} 
        onSuccess={handleContributionSuccess}
      />
    </div>
  );
}

function StatCard({ title, amount, change }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
      <p className="text-gray-500 text-sm font-medium mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-navy mb-2">{amount}</h3>
      <p className="text-sm font-semibold flex items-center gap-1 text-teal">
        <ArrowUpRight size={16} /> {change}
      </p>
    </div>
  );
}

function QuickAction({ icon, label, bg }: any) {
  return (
    <button className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 hover:border-gray-300 transition bg-white gap-2 w-full h-full">
      <div className={`p-2 rounded-lg ${bg}`}>
        {icon}
      </div>
      <span className="text-xs font-medium text-navy text-center">{label}</span>
    </button>
  );
}