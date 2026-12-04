import { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Wallet, PiggyBank, HandCoins, Users, Loader2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import AnnouncementBanner from '../components/AnnouncementBanner';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  const [balances, setBalances] = useState({ savings: 0, loans: 0 });
  const [groupCash, setGroupCash] = useState(0);
  const [recentTx, setRecentTx] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);

  const [pullStart, setPullStart] = useState(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    setUserName(user.user_metadata?.full_name || 'Member');

    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user.id).single();
    if (!memberData) return;

    // 1. Fetch User's Personal Balances
    const { data: ledgerData } = await supabase
      .from('ledger_lines')
      .select(`
        debit, credit,
        accounts (code),
        journal_entries!inner (status)
      `)
      .eq('member_id', user.id)
      .eq('organization_id', memberData.organization_id)
      .eq('journal_entries.status', 'posted');

    if (ledgerData) {
      let savings = 0;
      let loans = 0;
      
      ledgerData.forEach((line: any) => {
        const accCode = line.accounts.code;
        if (accCode === '2000') savings += (line.credit - line.debit);
        else if (accCode === '1100') loans += (line.debit - line.credit);
      });
      
      setBalances({ savings, loans });
    }

    // Fetch Group Balance
    const { data: cashRes } = await supabase.rpc('get_group_cash', { p_org_id: memberData.organization_id });
    setGroupCash(cashRes || 0);

    // 2. Fetch Dynamic Chart Data (Monthly Contributions)
    const { data: chartRes } = await supabase.rpc('get_member_monthly_contributions', {
      p_org_id: memberData.organization_id,
      p_member_id: user.id
    });

    if (chartRes && chartRes.length > 0) {
      setChartData(chartRes.map((row: any) => ({
        name: row.month_label,
        amount: row.total_amount
      })));
    } else {
      // Fallback if no data yet
      setChartData([{ name: 'No Data', amount: 0 }]);
    }

    // 3. Fetch Recent Transactions (Excluding cash line)
    const { data: recent } = await supabase
      .from('ledger_lines')
      .select(`
        debit, credit,
        accounts!inner (code),
        journal_entries!inner (date, description, status)
      `)
      .eq('member_id', user.id)
      .eq('journal_entries.status', 'posted')
      .neq('accounts.code', '1000') // Hide cash line
      .order('created_at', { ascending: false })
      .limit(4);

    if (recent) {
      setRecentTx(recent.map((r: any) => ({
        date: new Date(r.journal_entries.date).toLocaleDateString(),
        desc: r.journal_entries.description,
        amount: r.credit > 0 ? r.credit : r.debit,
        type: r.credit > 0 ? 'Credit' : 'Debit'
      })));
    }

    setLoading(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0) setPullStart(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (pullStart === 0) return;
    const dist = e.touches[0].clientY - pullStart;
    if (dist > 0 && dist < 150) setPullDistance(dist);
  };

  const handleTouchEnd = async () => {
    if (pullDistance > 80) {
      setIsRefreshing(true);
      await fetchDashboardData();
      setIsRefreshing(false);
    }
    setPullStart(0);
    setPullDistance(0);
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-royal"><Loader2 className="animate-spin" size={40} /></div>;
  }

  return (
    <div 
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="space-y-6 relative"
    >
      {pullDistance > 0 && (
        <div className="absolute top-0 left-0 right-0 flex justify-center items-center" style={{ height: pullDistance }}>
          <div className={`w-8 h-8 border-4 border-royal border-t-transparent rounded-full ${isRefreshing ? 'animate-spin' : ''}`}></div>
        </div>
      )}
      <AnnouncementBanner />
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-royal to-blue-600 rounded-2xl p-8 text-white flex justify-between items-center shadow-lg">
        <div>
          <h2 className="text-3xl font-bold mb-2">Welcome back, {userName}!</h2>
          <p className="text-blue-100 text-lg">Together, we grow stronger.</p>
        </div>
        <div className="hidden md:block opacity-80">
          <Users size={80} />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Contributions" amount={`KSh ${balances.savings.toLocaleString()}`} change="+12%" isPositive icon={<Wallet className="text-royal" size={28} />} bg="bg-blue-50" />
        <StatCard title="Total Savings" amount={`KSh ${balances.savings.toLocaleString()}`} change="+8%" isPositive icon={<PiggyBank className="text-teal" size={28} />} bg="bg-teal-50" />
        <StatCard title="Active Loans" amount={`KSh ${balances.loans.toLocaleString()}`} change="+0%" isPositive icon={<HandCoins className="text-purple-600" size={28} />} bg="bg-purple-50" />
        <StatCard title="Group Balance" amount={`KSh ${groupCash.toLocaleString()}`} change="+10%" isPositive icon={<Users className="text-amber" size={28} />} bg="bg-amber-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart Section */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-navy text-lg">My Contribution Trend</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} tickFormatter={(val) => `${val / 1000}K`} />
                <Tooltip formatter={(value: any) => `KSh ${value.toLocaleString()}`} />
                <Line type="monotone" dataKey="amount" stroke="#2563EB" strokeWidth={3} dot={{r: 4, fill: '#2563EB'}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-navy text-lg mb-6">Recent Activity</h3>
          <div className="space-y-6">
            {recentTx.length === 0 ? (
              <p className="text-sm text-gray-500">No recent activity.</p>
            ) : (
              recentTx.map((tx, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="w-2 h-2 mt-2 rounded-full bg-royal shrink-0"></div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-400 mb-1">{tx.date}</p>
                    <p className="font-semibold text-navy text-sm">{tx.desc}</p>
                  </div>
                  <span className={`text-xs font-bold ${tx.type === 'Credit' ? 'text-teal' : 'text-red-500'}`}>
                    {tx.type === 'Credit' ? '+' : '-'} KSh {tx.amount.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, amount, change, isPositive, icon, bg }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
      <div>
        <p className="text-gray-500 text-sm font-medium mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-navy mb-2">{amount}</h3>
        <p className={`text-sm font-semibold flex items-center gap-1 ${isPositive ? 'text-teal' : 'text-red-500'}`}>
          {isPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
          {change}
        </p>
      </div>
      <div className={`p-3 rounded-xl ${bg}`}>
        {icon}
      </div>
    </div>
  );
}