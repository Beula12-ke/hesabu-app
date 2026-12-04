import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { X, Download, FileSpreadsheet, CheckCircle2 } from 'lucide-react';

export default function ExportModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const [exporting, setExporting] = useState<string | null>(null);
  const [exported, setExported] = useState<string | null>(null);

  if (!isOpen) return null;

  const convertToCSV = (data: any[], headers: string[]) => {
    const csvHeaders = headers.join(',');
    const csvRows = data.map(row => 
      headers.map(header => {
        const value = row[header] ?? '';
        return `"${String(value).replace(/"/g, '""')}"`;
      }).join(',')
    );
    return [csvHeaders, ...csvRows].join('\n');
  };

  const downloadCSV = (csv: string, filename: string) => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExport = async (type: 'members' | 'transactions' | 'loans') => {
    setExporting(type);
    setExported(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
      if (!memberData) throw new Error("Organization not found");

      if (type === 'members') {
        const { data } = await supabase.from('memberships').select(`
          status, role, joined_at, profiles(full_name, phone_number)
        `).eq('organization_id', memberData.organization_id);
        
        const formatted = ((data || []) as any[]).map(m => ({
          'Member Name': m.profiles?.full_name || 'Unknown',
          'Phone Number': m.profiles?.phone_number || '-',
          'Role': m.role,
          'Status': m.status,
          'Joined Date': new Date(m.joined_at).toLocaleDateString()
        }));
        
        downloadCSV(convertToCSV(formatted, ['Member Name', 'Phone Number', 'Role', 'Status', 'Joined Date']), `HESABU_Members_${new Date().toISOString().split('T')[0]}.csv`);
      }

      if (type === 'transactions') {
        const { data } = await supabase.from('ledger_lines').select(`
          debit, credit, journal_entries!inner(date, description, status),
          accounts!inner(name, code),
          profiles(full_name)
        `).eq('organization_id', memberData.organization_id).eq('journal_entries.status', 'posted');

        const formatted = ((data || []) as any[]).map(t => ({
          'Date': new Date(t.journal_entries.date).toLocaleDateString(),
          'Description': t.journal_entries.description,
          'Account': `${t.accounts.name} (${t.accounts.code})`,
          'Member': t.profiles?.full_name || '-',
          'Debit (KSh)': t.debit,
          'Credit (KSh)': t.credit
        }));

        downloadCSV(convertToCSV(formatted, ['Date', 'Description', 'Account', 'Member', 'Debit (KSh)', 'Credit (KSh)']), `HESABU_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
      }

      if (type === 'loans') {
        const { data } = await supabase.from('loans').select(`
          amount, interest_rate, duration_months, status, created_at, approved_at,
          profiles!loans_member_id_fkey(full_name, phone_number)
        `).eq('organization_id', memberData.organization_id);

        const formatted = ((data || []) as any[]).map(l => ({
          'Member': l.profiles?.full_name || 'Unknown',
          'Phone': l.profiles?.phone_number || '-',
          'Amount (KSh)': l.amount,
          'Interest (%)': l.interest_rate,
          'Duration (Months)': l.duration_months,
          'Status': l.status,
          'Applied On': new Date(l.created_at).toLocaleDateString(),
          'Approved On': l.approved_at ? new Date(l.approved_at).toLocaleDateString() : '-'
        }));

        downloadCSV(convertToCSV(formatted, ['Member', 'Phone', 'Amount (KSh)', 'Interest (%)', 'Duration (Months)', 'Status', 'Applied On', 'Approved On']), `HESABU_Loans_${new Date().toISOString().split('T')[0]}.csv`);
      }

      setExported(type);
    } catch (err: any) {
      alert(`Export failed: ${err.message}`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><X size={20} /></button>
        
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-teal-50 p-3 rounded-xl text-teal"><FileSpreadsheet size={24} /></div>
          <div>
            <h2 className="text-xl font-bold text-navy">Data Export</h2>
            <p className="text-xs text-gray-500">Download SACCO data as CSV (Excel compatible)</p>
          </div>
        </div>

        <div className="space-y-3">
          <ExportCard 
            title="Member Register" 
            desc="All members, roles, phones and join dates."
            isExporting={exporting === 'members'}
            isExported={exported === 'members'}
            onClick={() => handleExport('members')}
          />
          <ExportCard 
            title="Transactions Ledger" 
            desc="Every posted debit and credit. For auditors and KRA."
            isExporting={exporting === 'transactions'}
            isExported={exported === 'transactions'}
            onClick={() => handleExport('transactions')}
          />
          <ExportCard 
            title="Loan Book" 
            desc="All loans, amounts, interest rates, and repayment status."
            isExporting={exporting === 'loans'}
            isExported={exported === 'loans'}
            onClick={() => handleExport('loans')}
          />
        </div>

        <div className="bg-amber-50 p-3 rounded-lg border border-amber-100 text-xs text-amber-700 mt-6">
          <strong>Tip:</strong> CSV files can be opened directly in Microsoft Excel or Google Sheets.
        </div>
      </div>
    </div>
  );
}

function ExportCard({ title, desc, onClick, isExporting, isExported }: any) {
  return (
    <button 
      onClick={onClick} 
      disabled={isExporting}
      className="w-full flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition text-left disabled:opacity-50"
    >
      <div>
        <p className="font-bold text-navy">{title}</p>
        <p className="text-xs text-gray-500 mt-1">{desc}</p>
      </div>
      <div className="p-2 rounded-lg bg-white border border-gray-100 text-royal">
        {isExporting ? <div className="animate-spin w-5 h-5 border-2 border-royal border-t-transparent rounded-full"></div> : 
         isExported ? <CheckCircle2 size={20} className="text-teal" /> : 
         <Download size={20} />}
      </div>
    </button>
  );
}