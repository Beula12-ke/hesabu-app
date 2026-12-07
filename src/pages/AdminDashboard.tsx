import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Shield, Users, Building2, CreditCard } from 'lucide-react';

export default function AdminDashboard() {
  const [orgs, setOrgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrgs();
  }, []);

  const fetchOrgs = async () => {
    const { data } = await supabase.from('admin_org_overview').select('*');
    if (data) setOrgs(data);
    setLoading(false);
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading platform data...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-navy">Platform Admin Dashboard</h2>
        <p className="text-gray-500">Manage all SACCOs on the HESABU platform</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <Building2 className="text-royal" size={24} />
            <p className="text-gray-500 text-sm font-medium">Total Organisations</p>
          </div>
          <h3 className="text-3xl font-bold text-navy">{orgs.length}</h3>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <Users className="text-teal" size={24} />
            <p className="text-gray-500 text-sm font-medium">Total Members</p>
          </div>
          <h3 className="text-3xl font-bold text-navy">{orgs.reduce((sum, o) => sum + (o.member_count || 0), 0)}</h3>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <CreditCard className="text-amber" size={24} />
            <p className="text-gray-500 text-sm font-medium">Monthly Revenue</p>
          </div>
          <h3 className="text-3xl font-bold text-navy">KSh {orgs.reduce((sum, o) => sum + (o.price || 0), 0).toLocaleString()}</h3>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-navy">All Organisations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-gray-500 font-medium border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Plan</th>
                <th className="px-6 py-4">Members</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orgs.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-navy">{o.name}</td>
                  <td className="px-6 py-4 capitalize text-gray-600">{o.type}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-blue-50 text-royal text-xs font-bold rounded">{o.plan_name}</span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{o.member_count}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      o.subscription_status === 'active' ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {o.subscription_status || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{new Date(o.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}