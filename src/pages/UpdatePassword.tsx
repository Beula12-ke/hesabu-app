import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function UpdatePassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isRecovery, setIsRecovery] = useState(false);

  useEffect(() => {
    // Check if the user arrived from a valid recovery link
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setIsRecovery(true);
      } else {
        setMessage('Invalid or expired reset link. Please request a new one.');
      }
    };
    
    // Listen for the PASSWORD_RECOVERY event
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setIsRecovery(true);
    });

    checkSession();
    return () => subscription.unsubscribe();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) return setMessage('Passwords do not match.');
    if (password.length < 6) return setMessage('Password must be at least 6 characters.');

    setLoading(true);
    setMessage('');
    const { error } = await supabase.auth.updateUser({ password });
    
    if (error) {
      setMessage(`Error: ${error.message}`);
    } else {
      setMessage('Password updated successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-2xl">
        <div className="text-center mb-8">
          <div className="bg-blue-50 p-4 rounded-full inline-block mb-4">
            <Lock className="text-royal" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-navy">Set New Password</h2>
          <p className="text-gray-500 text-sm mt-2">Enter a strong new password for your account.</p>
        </div>

        {message && (
          <div className={`p-4 mb-6 rounded-lg text-sm flex items-center gap-2 ${message.includes('Error') || message.includes('Invalid') ? 'bg-red-50 text-red' : 'bg-teal-50 text-teal'}`}>
            {message.includes('Error') || message.includes('Invalid') ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            {message}
          </div>
        )}

        {isRecovery && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="••••••••" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
              <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}