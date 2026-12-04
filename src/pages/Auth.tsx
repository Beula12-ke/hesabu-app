import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function Auth() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    if (!isLogin && password !== confirmPassword) {
      setMessage('Error: Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/dashboard');
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, phone_number: phone } }
        });
        if (error) throw error;
        setMessage('Registration successful! You can now log in.');
        setIsLogin(true);
        await supabase.functions.invoke('welcome-email', {
          body: { email, fullName }
        });
      }
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email) return setMessage('Please enter your email address first.');
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/update-password`,
    });
    if (error) setMessage(`Error: ${error.message}`);
    else setMessage("Password reset link sent to your email!");
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy p-4">
      <div className="flex flex-col md:flex-row w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Left Side - Branding */}
        <div className="hidden md:flex w-1/2 bg-navy text-white p-12 flex-col justify-between relative">
          <div>
            <div className="bg-white p-4 rounded-xl inline-block w-fit shadow-lg mb-8">
              <img src="/hesabu-logo.png" alt="HESABU" className="h-20 object-contain" />
            </div>
            <h2 className="text-3xl font-bold mb-4 leading-tight">Your Trusted SACCO<br />Management Platform</h2>
            <p className="text-gray-300 mb-8 leading-relaxed">Secure, transparent and easy financial management for SACCOs, Chamas and Groups.</p>
          </div>
          <div className="flex flex-col gap-3 text-sm text-gray-200">
            <span className="flex items-center gap-2">✓ Bank-Level Security</span>
            <span className="flex items-center gap-2">✓ Trusted Platform</span>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
          
          <div className="text-center mb-8">
             <div className="md:hidden mb-6 flex justify-center">
              <img src="/hesabu-logo.png" alt="HESABU" className="h-16 object-contain" />
            </div>
            <h2 className="text-2xl font-bold text-navy">
              {isResetting ? 'Reset Password' : isLogin ? 'Welcome Back!' : 'Create Your Account'}
            </h2>
            <p className="text-gray-500 mt-2 text-sm">
              {isResetting ? "We'll send you a link to reset it." : isLogin ? 'Sign in to access your account' : 'Join HESABU and grow together'}
            </p>
          </div>

          {message && (
            <div className={`p-4 mb-6 rounded-lg text-sm font-medium ${message.includes('Error') ? 'bg-red-50 text-red' : 'bg-teal-50 text-teal'}`}>
              {message}
            </div>
          )}

          {isResetting ? (
            <div className="space-y-4">
              <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              <button onClick={handleReset} disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
              <button onClick={() => setIsResetting(false)} className="w-full text-royal text-sm font-medium hover:underline mt-2">Back to Login</button>
            </div>
          ) : (
            <form onSubmit={handleAuth} className="space-y-4">
              {!isLogin && (
                <>
                  <input type="text" placeholder="Full Name" value={fullName} onChange={e => setFullName(e.target.value)} required className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
                  <input type="tel" placeholder="Phone Number (e.g. 0712345678)" value={phone} onChange={e => setPhone(e.target.value)} required className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
                </>
              )}
              
              <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} required className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none pr-12" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {!isLogin && (
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} placeholder="Confirm Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none pr-12" />
                </div>
              )}

              {isLogin && (
                <div className="flex justify-end">
                  <button type="button" onClick={() => setIsResetting(true)} className="text-sm text-royal font-medium hover:underline">Forgot Password?</button>
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">
                {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Register Account')}
              </button>
            </form>
          )}

          {!isResetting && (
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <button onClick={() => { setIsLogin(!isLogin); setMessage(''); }} className="text-royal font-semibold hover:underline">
                  {isLogin ? 'Register Here' : 'Sign In'}
                </button>
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
             <Link to="/" className="text-sm text-gray-500 hover:text-royal font-medium">← Back to Home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}