import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { generateSecret, verify, generateURI } from 'otplib';
import QRCode from 'qrcode';
import { ShieldCheck, Copy, CheckCircle2, AlertCircle, Key } from 'lucide-react';

export default function TwoFactorSetup() {
  const [step, setStep] = useState<'loading' | 'setup' | 'verify' | 'enabled'>('loading');
  const [secret, setSecret] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('profiles').select('totp_enabled, totp_secret').eq('id', user.id).single();
    if (data?.totp_enabled) {
      setStep('enabled');
    } else {
      generateSecretAndQr();
    }
  };

  const generateSecretAndQr = async () => {
    const newSecret = generateSecret();
    setSecret(newSecret);
    
    const { data: { user } } = await supabase.auth.getUser();
    const email = user?.email || 'user@hesabu.ke';
    
    const otpauth = generateURI({ secret: newSecret, label: email, issuer: 'HESABU' });
    const url = await QRCode.toDataURL(otpauth);
    setQrCodeUrl(url);
    setStep('setup');
  };

  const handleVerify = async () => {
    setError('');
    setLoading(true);
    
    try {
      const isValid = (await verify({ secret, token: verifyCode })).valid;
      
      if (!isValid) {
        setError('Invalid code. Please check the 6-digit code from your authenticator app.');
        setLoading(false);
        return;
      }

      // Generate 8 backup codes
      const codes = Array.from({ length: 8 }, () => 
        Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + 
        Math.random().toString(36).substring(2, 6).toUpperCase()
      );

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not found');

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ 
          totp_secret: secret, 
          totp_enabled: true,
          totp_backup_codes: codes
        })
        .eq('id', user.id);

      if (updateError) throw updateError;
      
      setBackupCodes(codes);
      setStep('enabled');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  if (step === 'loading') return <div className="p-8 text-center text-gray-500">Loading 2FA status...</div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-3xl font-bold text-navy flex items-center gap-2">
          <ShieldCheck className="text-teal" size={32} /> Two-Factor Authentication
        </h2>
        <p className="text-gray-500">Add an extra layer of security to your account</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-red rounded-lg text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* SETUP STEP */}
      {step === 'setup' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <div>
            <h3 className="font-bold text-navy text-lg mb-2">Step 1: Scan the QR Code</h3>
            <p className="text-sm text-gray-500 mb-4">Open <strong>Google Authenticator</strong>, <strong>Microsoft Authenticator</strong>, or <strong>Authy</strong> on your phone and scan this code:</p>
            {qrCodeUrl && (
              <div className="flex justify-center bg-white p-4 border border-gray-200 rounded-xl">
                <img src={qrCodeUrl} alt="QR Code" className="w-48 h-48" />
              </div>
            )}
          </div>

          <div>
            <h3 className="font-bold text-navy text-lg mb-2">Can't scan? Enter this code manually:</h3>
            <div className="flex items-center gap-2 bg-gray-50 p-3 rounded-lg border border-gray-200">
              <code className="flex-1 font-mono text-sm break-all">{secret}</code>
              <button onClick={() => copyToClipboard(secret)} className="text-royal hover:text-blue-700 p-2">
                <Copy size={18} />
              </button>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-navy text-lg mb-2">Step 2: Verify Setup</h3>
            <p className="text-sm text-gray-500 mb-3">Enter the 6-digit code shown in your authenticator app:</p>
            <input 
              type="text" 
              value={verifyCode} 
              onChange={e => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              maxLength={6}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none text-center text-2xl tracking-widest font-mono" 
            />
          </div>

          <button 
            onClick={handleVerify}
            disabled={loading || verifyCode.length !== 6}
            className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <ShieldCheck size={18} /> {loading ? 'Verifying...' : 'Enable 2FA'}
          </button>
        </div>
      )}

      {/* ENABLED STEP */}
      {step === 'enabled' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <div className="text-center">
            <div className="bg-teal-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="text-teal" size={40} />
            </div>
            <h3 className="font-bold text-navy text-xl">2FA is Active</h3>
            <p className="text-gray-500 text-sm mt-2">Your account is now protected with two-factor authentication.</p>
          </div>

          {backupCodes.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h4 className="font-bold text-amber-700 mb-2 flex items-center gap-2"><Key size={16} /> Save These Backup Codes</h4>
              <p className="text-xs text-amber-700 mb-3">Store these in a safe place. You will need them if you lose your phone.</p>
              <div className="grid grid-cols-2 gap-2">
                {backupCodes.map((code, i) => (
                  <div key={i} className="bg-white p-2 rounded border border-amber-200 font-mono text-sm text-center">
                    {code}
                  </div>
                ))}
              </div>
              <button 
                onClick={() => copyToClipboard(backupCodes.join('\n'))}
                className="mt-3 w-full bg-amber-500 text-white py-2 rounded font-bold text-sm hover:bg-amber-600 transition"
              >
                Copy All Backup Codes
              </button>
            </div>
          )}

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-sm text-gray-600">
            <p className="font-bold text-navy mb-1">Need to log in elsewhere?</p>
            <p>When logging in with 2FA enabled, you'll be asked for the 6-digit code from your authenticator app.</p>
          </div>
        </div>
      )}
    </div>
  );
}
