import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Save, Shield, Building, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [orgId, setOrgId] = useState('');
  
  const [orgData, setOrgData] = useState({
    name: '',
    type: 'sacco',
    registration_number: '',
    county: '',
    contact_phone: '',
    contact_email: '',
    join_code: ''
  });

  // Financial Rules State
  const [interestRate, setInterestRate] = useState(12);
  const [penalty, setPenalty] = useState(5);

  const fetchSettings = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;
    
    setOrgId(memberData.organization_id);

    const { data } = await supabase.from('organizations').select('*').eq('id', memberData.organization_id).single();
    if (data) {
      setOrgData({
        name: data.name || '',
        type: data.type || 'sacco',
        registration_number: data.registration_number || '',
        county: data.county || '',
        contact_phone: data.contact_phone || '',
        contact_email: data.contact_email || '',
        join_code: data.join_code || ''
      });
      setInterestRate(data.loan_interest_rate || 12);
      setPenalty(data.late_penalty_percentage || 5);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          name: orgData.name,
          registration_number: orgData.registration_number,
          county: orgData.county,
          contact_phone: orgData.contact_phone,
          contact_email: orgData.contact_email,
          loan_interest_rate: interestRate,
          late_penalty_percentage: penalty
        })
        .eq('id', orgId);

      if (error) throw error;
      setMessage('Organisation settings updated successfully!');
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading settings...</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold text-navy">Organisation Settings</h2>
        <p className="text-gray-500">Manage your SACCO profile and preferences</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg flex items-center gap-2 ${message.includes('Error') ? 'bg-red-50 text-red' : 'bg-teal-50 text-teal'}`}>
          {message.includes('Error') ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Main Form */}
        <div className="md:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex items-center gap-2 border-b pb-4 mb-4">
              <Building className="text-royal" />
              <h3 className="font-bold text-navy text-lg">Organisation Profile</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organisation Name</label>
                <input type="text" value={orgData.name} onChange={e => setOrgData({...orgData, name: e.target.value})} required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Registration Number</label>
                <input type="text" value={orgData.registration_number} onChange={e => setOrgData({...orgData, registration_number: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">County</label>
                <input type="text" value={orgData.county} onChange={e => setOrgData({...orgData, county: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                <input type="text" value={orgData.contact_phone} onChange={e => setOrgData({...orgData, contact_phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                <input type="email" value={orgData.contact_email} onChange={e => setOrgData({...orgData, contact_email: e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
            </div>

            <button type="submit" disabled={saving} className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition flex justify-center items-center gap-2">
              <Save size={18} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          <div className="bg-navy p-6 rounded-2xl shadow-sm text-white">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="text-teal" />
              <h3 className="font-bold text-lg">Join Code</h3>
            </div>
            <p className="text-sm text-gray-300 mb-4">Share this code with members so they can join your SACCO.</p>
            <div className="bg-navy-light/50 border border-gray-600 rounded-lg p-4 text-center">
              <span className="text-3xl font-bold tracking-widest text-white">{orgData.join_code}</span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-navy text-lg mb-4">Financial Rules</h3>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Default Loan Interest (% p.a.)</label>
                <input type="number" step="0.1" value={interestRate} onChange={(e) => setInterestRate(Number(e.target.value))} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Late Payment Penalty (%)</label>
                <input type="number" step="0.1" value={penalty} onChange={(e) => setPenalty(Number(e.target.value))} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
            </div>

            <button onClick={handleSave} disabled={saving} className="w-full bg-navy text-white py-2.5 rounded-lg font-bold hover:bg-gray-800 transition">
              {saving ? 'Saving...' : 'Save Financial Rules'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}