import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User, Mail, Phone, Lock, Save, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState('');
  
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email || '');
        setFullName(user.user_metadata?.full_name || '');
        setPhone(user.user_metadata?.phone_number || '');
      }
      setLoading(false);
    };
    fetchProfile();
  }, []);

  const handleUpdateInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInfo(true);
    setMessage('');

    try {
      // Update Auth Metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: fullName, phone_number: phone }
      });
      if (authError) throw authError;

      // Update Public Profiles Table
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error: dbError } = await supabase
          .from('profiles')
          .update({ full_name: fullName, phone_number: phone })
          .eq('id', user.id);
        if (dbError) throw dbError;
      }

      setMessage('Profile updated successfully!');
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setSavingInfo(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) return setMessage('Password must be at least 6 characters.');
    
    setSavingPassword(true);
    setMessage('');

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setMessage('Password changed successfully!');
      setNewPassword('');
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading profile...</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold text-navy">My Profile</h2>
        <p className="text-gray-500">Manage your personal information and security settings</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg flex items-center gap-2 ${message.includes('Error') ? 'bg-red-50 text-red' : 'bg-teal-50 text-teal'}`}>
          {message.includes('Error') ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Personal Info */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 border-b pb-4 mb-4">
            <User className="text-royal" />
            <h3 className="font-bold text-navy text-lg">Personal Information</h3>
          </div>
          <form onSubmit={handleUpdateInfo} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <div className="relative">
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <div className="relative">
                <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address (Read Only)</label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="email" value={email} disabled className="w-full pl-10 pr-4 py-2 border rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed" />
              </div>
            </div>
            <button type="submit" disabled={savingInfo} className="w-full bg-royal text-white py-2.5 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2 mt-2">
              <Save size={18} /> {savingInfo ? 'Saving...' : 'Save Information'}
            </button>
          </form>
        </div>

        {/* Security */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 border-b pb-4 mb-4">
            <Lock className="text-teal" />
            <h3 className="font-bold text-navy text-lg">Security</h3>
          </div>
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="Enter new password" />
              </div>
              <p className="text-xs text-gray-500 mt-2">Password must be at least 6 characters long.</p>
            </div>
              <button type="submit" disabled={savingPassword} className="w-full bg-teal text-white py-2.5 rounded-lg font-bold hover:bg-teal-700 transition flex items-center justify-center gap-2 mt-2">
                <Lock size={18} /> {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
              <div className="bg-teal-50 p-4 rounded-lg border border-teal-100 mt-4">
                <p className="text-sm font-bold text-teal mb-1">Two-Factor Authentication</p>
                <p className="text-xs text-gray-600 mb-2">Add an extra layer of security to your account.</p>
                <a href="/2fa-setup" className="inline-block bg-teal text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-teal-700">
                  Configure 2FA
                </a>
              </div>
          </div>

      </div>
    </div>
  );
}