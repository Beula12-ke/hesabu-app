import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ShieldCheck, Search, Clock, FileText, CheckCircle2, User } from 'lucide-react';

export default function AuditCentre() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const fetchAuditLogs = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    // We fetch journal entries and join the profiles table for the creator and approver names
    const { data } = await supabase
      .from('journal_entries')
      .select(`
        id, date, description, status, created_at,
        ledger_lines (debit, credit),
        creator:profiles!journal_entries_created_by_fkey (full_name),
        approver:profiles!journal_entries_approved_by_fkey (full_name)
      `)
      .eq('organization_id', memberData.organization_id)
      .order('created_at', { ascending: false });

    if (data) {
      const formatted = data.map((log: any) => {
        const amount = log.ledger_lines.reduce((sum: number, line: any) => sum + (line.debit || 0), 0);
        return {
          id: log.id,
          date: new Date(log.created_at).toLocaleString(),
          description: log.description,
          amount: amount,
          status: log.status,
          creator: Array.isArray(log.creator) ? log.creator[0]?.full_name : log.creator?.full_name || 'System',
          approver: Array.isArray(log.approver) ? log.approver[0]?.full_name : log.approver?.full_name || null
        };
      });
      setLogs(formatted);
    }
    setLoading(false);
  };

  const filteredLogs = logs.filter(log => 
    log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.creator.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-navy">Audit Centre</h2>
          <p className="text-gray-500">Immutable record of all financial and system activities</p>
        </div>
        <div className="bg-teal-50 border border-teal-100 px-4 py-2 rounded-lg flex items-center gap-2 text-teal text-sm font-bold">
          <ShieldCheck size={18} /> System Secure
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center bg-gray-50">
          <Search size={18} className="text-gray-400 mr-2" />
          <input 
            type="text" 
            placeholder="Search by action or user..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent border-none outline-none w-full text-sm"
          />
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Date & Time</th>
                <th className="px-6 py-4">Action / Description</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Initiated By</th>
                <th className="px-6 py-4">Approved By</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">Loading audit trail...</td></tr>
              ) : filteredLogs.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">No audit logs found.</td></tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-gray-500 flex items-center gap-2">
                      <Clock size={14} /> {log.date}
                    </td>
                    <td className="px-6 py-4 font-medium text-navy flex items-center gap-2">
                      <FileText size={14} className="text-gray-400" /> {log.description}
                    </td>
                    <td className="px-6 py-4 font-bold text-navy">
                      {log.amount > 0 ? `KSh ${log.amount.toLocaleString()}` : '-'}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      <span className="flex items-center gap-1"><User size={12} /> {log.creator}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {log.approver ? (
                        <span className="flex items-center gap-1 text-teal"><CheckCircle2 size={12} /> {log.approver}</span>
                      ) : (
                        <span className="text-gray-400 italic">Pending</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold capitalize ${
                        log.status === 'posted' ? 'bg-teal-100 text-teal-700' : 
                        log.status === 'pending_approval' ? 'bg-amber-100 text-amber-700' : 
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {log.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}