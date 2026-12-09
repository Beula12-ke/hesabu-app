import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { verify } from 'otplib';

export default function TwoFactorVerify() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    setError('');
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');

      const { data } = await supabase.from('profiles').select('totp_secret, totp_backup_codes').eq('id', user.id).single();
      if (!data?.totp_secret) throw new Error('2FA not set up');

      // Check TOTP
      const result = await verify({ secret: data.totp_secret, token: code });
      const isValid = result.valid;
      
      // OR check backup code
      const isBackupCode = data.totp_backup_codes?.includes(code.toUpperCase());

      if (isValid || isBackupCode) {
        // Mark session as 2FA-verified
        sessionStorage.setItem('hesabu_2fa_verified', 'true');
        navigate('/dashboard');
      } else {
        setError('Invalid code. Please try again.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-2xl">
        <div className="text-center mb-6">
          <div className="bg-teal-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="text-teal" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-navy">Two-Factor Verification</h2>
          <p className="text-gray-500 text-sm mt-2">Enter the 6-digit code from your authenticator app.</p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red rounded-lg text-sm flex items-center gap-2 mb-4">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <input 
          type="text" 
          value={code} 
          onChange={e => setCode(e.target.value.replace(/[^0-9A-Z]/gi, '').toUpperCase().slice(0, 9))}
          placeholder="123456"
          maxLength={9}
          className="w-full px-4 py-4 border rounded-lg focus:ring-2 focus:ring-royal outline-none text-center text-2xl tracking-widest font-mono mb-4" 
        />

        <button 
          onClick={handleVerify}
          disabled={loading || code.length < 6}
          className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition disabled:opacity-50"
        >
          {loading ? 'Verifying...' : 'Verify & Continue'}
        </button>

        <p className="text-xs text-gray-500 text-center mt-4">
          Lost your phone? Use one of your backup codes.
        </p>
      </div>
    </div>
  );
}
