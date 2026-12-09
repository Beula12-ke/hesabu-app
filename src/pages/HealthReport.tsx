import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Printer, ShieldCheck, TrendingUp, AlertTriangle, Download, BarChart3 } from 'lucide-react';

export default function HealthReport() {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { data } = await supabase.rpc('get_sacco_health_report', { p_org_id: memberData.organization_id });
    if (data) setReport(data);
    setLoading(false);
  };

  const handlePrint = () => window.print();

  const getHealthScore = () => {
    if (!report) return 0;
    let score = 50;
    if (Number(report.ratios.liquidity) > 50) score += 15;
    if (Number(report.ratios.loan_to_savings) < 100) score += 15;
    if (Number(report.profit) > 0) score += 20;
    return Math.min(score, 100);
  };

  const getStatus = (score: number) => score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : 'Needs Attention';
  const getStatusColor = (score: number) => score >= 80 ? 'text-teal' : score >= 60 ? 'text-amber' : 'text-red';

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center print:hidden">
        <div>
          <h2 className="text-3xl font-bold text-navy">SACCO Health Report</h2>
          <p className="text-gray-500">Professional financial summary for auditors and AGM</p>
        </div>
        <div className="flex gap-2">
          {report && (
            <button onClick={handlePrint} className="bg-royal text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
              <Printer size={18} /> Print / PDF
            </button>
          )}
        </div>
      </div>

      {!report && (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-100">
          <BarChart3 className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-xl font-bold text-navy mb-2">Generate Your Health Report</h3>
          <p className="text-gray-500 mb-6">A comprehensive PDF summarizing your SACCO's financial health.</p>
          <button onClick={generateReport} disabled={loading} className="bg-royal text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition">
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      )}

      {report && (
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 print:shadow-none print:border-none">
          
          {/* Header */}
          <div className="border-b-2 border-navy pb-6 mb-6 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <img src="/hesabu-logo.png" alt="HESABU" className="h-12" />
              </div>
              <h1 className="text-2xl font-bold text-navy">{report.org_name}</h1>
              <p className="text-sm text-gray-500 capitalize">{report.org_type.replace('_', ' ')}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Report Generated</p>
              <p className="font-bold text-navy">{new Date(report.generated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>

          {/* Health Score Banner */}
          <div className="bg-navy text-white p-6 rounded-xl mb-8 flex justify-between items-center">
            <div>
              <p className="text-xs text-gray-300 uppercase mb-1">Overall Health Score</p>
              <p className={`text-4xl font-bold ${getStatusColor(getHealthScore())}`}>{getStatus(getHealthScore())}</p>
            </div>
            <div className="text-right">
              <p className="text-5xl font-bold">{getHealthScore()}</p>
              <p className="text-xs text-gray-300">out of 100</p>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <SummaryBox label="Total Savings" value={`KSh ${Number(report.savings).toLocaleString()}`} icon={<TrendingUp className="text-teal" />} />
            <SummaryBox label="Loans Receivable" value={`KSh ${Number(report.loans).toLocaleString()}`} icon={<BarChart3 className="text-royal" />} />
            <SummaryBox label="Cash on Hand" value={`KSh ${Number(report.cash).toLocaleString()}`} icon={<ShieldCheck className="text-amber" />} />
            <SummaryBox label="Active Members" value={report.members.toString()} icon={<ShieldCheck className="text-purple-600" />} />
          </div>

          {/* Income Statement */}
          <div className="mb-8">
            <h3 className="font-bold text-navy mb-3 pb-2 border-b border-gray-200">Income Statement (All Time)</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span className="text-gray-600">Total Income</span><span className="font-medium text-teal">KSh {Number(report.income).toLocaleString()}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600">Total Expenses</span><span className="font-medium text-red-500">KSh {Number(report.expenses).toLocaleString()}</span></div>
              <div className="flex justify-between text-sm border-t border-gray-200 pt-2 mt-2"><span className="font-bold text-navy">Net Profit / (Loss)</span><span className={`font-bold ${Number(report.profit) >= 0 ? 'text-teal' : 'text-red-500'}`}>KSh {Number(report.profit).toLocaleString()}</span></div>
            </div>
          </div>

          {/* Key Ratios */}
          <div className="mb-8">
            <h3 className="font-bold text-navy mb-3 pb-2 border-b border-gray-200">Key Financial Ratios</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <RatioBox label="Loan-to-Savings" value={`${report.ratios.loan_to_savings}%`} benchmark="< 80%" isHealthy={Number(report.ratios.loan_to_savings) < 80} />
              <RatioBox label="Liquidity Ratio" value={`${report.ratios.liquidity}%`} benchmark="> 30%" isHealthy={Number(report.ratios.liquidity) > 30} />
              <RatioBox label="Profit Margin" value={`${report.ratios.profit_margin}%`} benchmark="> 0%" isHealthy={Number(report.ratios.profit_margin) > 0} />
            </div>
          </div>

          {/* Audit Summary */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="font-bold text-navy mb-2 flex items-center gap-2"><ShieldCheck size={18} /> Audit Summary</h3>
            <p className="text-sm text-gray-600">
              This report was generated automatically from {report.members} active members with {report.active_loans} active loans. 
              All transactions have been validated through HESABU's double-entry ledger system. 
              For questions, contact the SACCO administrator.
            </p>
          </div>

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-gray-200 text-center text-xs text-gray-400">
            This is a computer-generated report. Generated by HESABU - Plan. Save. Grow Together.
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryBox({ label, value, icon }: any) {
  return (
    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
      <div className="flex items-center gap-2 mb-2">{icon}<span className="text-xs text-gray-500 font-medium">{label}</span></div>
      <p className="font-bold text-navy text-lg">{value}</p>
    </div>
  );
}

function RatioBox({ label, value, benchmark, isHealthy }: any) {
  return (
    <div className={`p-4 rounded-xl border ${isHealthy ? 'bg-teal-50 border-teal-200' : 'bg-amber-50 border-amber-200'}`}>
      <p className="text-xs text-gray-600 font-medium">{label}</p>
      <p className="text-2xl font-bold text-navy mt-1">{value}</p>
      <p className={`text-xs mt-2 ${isHealthy ? 'text-teal' : 'text-amber'}`}>
        {isHealthy ? '✓' : '⚠'} Benchmark: {benchmark}
      </p>
    </div>
  );
}