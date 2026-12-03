import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { Eye, EyeOff } from 'lucide-react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import TreasurerDashboard from './pages/TreasurerDashboard';
import Members from './pages/Members';
import Loans from './pages/Loans';
import Reconciliation from './pages/Reconciliation';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import MerryGoRound from './pages/MerryGoRound';
import HelpCentre from './pages/HelpCentre';
import TableBanking from './pages/TableBanking';
import Billing from './pages/Billing';
import Profile from './pages/Profile';
import Contributions from './pages/Contributions';
import Savings from './pages/Savings';
import Meetings from './pages/Meetings';
import AuditCentre from './pages/AuditCentre';
import Expenses from './pages/Expenses';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasOrg, setHasOrg] = useState<boolean | null>(null);
  
  // Auth states
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Org states
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('sacco');
  const [isCreatingOrg, setIsCreatingOrg] = useState(true);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) checkOrg();
      else setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) checkOrg();
      else {
        setHasOrg(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkOrg = async () => {
    setLoading(true);
    const { data } = await supabase.from('memberships').select('organization_id, role').limit(1);
    if (data && data.length > 0) {
      setHasOrg(true);
      setUserRole(data[0].role); // Save role for routing
    } else {
      setHasOrg(false);
    }
    setLoading(false);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    // Password match check for registration
    if (!isLogin && password !== confirmPassword) {
      setMessage('Error: Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, phone_number: phone } }
        });
        if (error) throw error;
        setMessage('Registration successful! You can now log in.');
        setIsLogin(true); // Switch back to login after signup
      }
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const { error } = await supabase.rpc('create_organization', {
        org_name: orgName,
        org_type_text: orgType
      });
      if (error) throw error;
      setHasOrg(true);
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const { error } = await supabase.rpc('join_organization', {
        p_join_code: joinCodeInput
      });
      if (error) throw error;
      setHasOrg(true); // Successfully joined!
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-navy text-white text-xl font-bold animate-pulse">Loading HESABU...</div>;
  }

  // 1. NOT LOGGED IN
  if (!session) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={
            <div className="min-h-screen flex items-center justify-center bg-navy p-4">
              <div className="flex flex-col md:flex-row w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden">
                <div className="hidden md:flex w-1/2 bg-navy text-white p-12 flex-col justify-between">
                  <div className="bg-white p-4 rounded-xl inline-block w-fit shadow-lg">
                    <img src="/hesabu-logo.png" alt="HESABU" className="h-20 object-contain" />
                  </div>
                </div>
                <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                  <h2 className="text-2xl font-bold text-navy text-center mb-6">{isLogin ? 'Welcome Back!' : 'Create Account'}</h2>
                  {message && <div className={`p-3 mb-4 text-sm rounded ${message.includes('Error') ? 'bg-red-50 text-red' : 'bg-teal-50 text-teal'}`}>{message}</div>}
                  {isResetting ? (
                    <div className="space-y-4 text-center">
                      <h3 className="text-xl font-bold text-navy mb-2">Reset Your Password</h3>
                      <p className="text-sm text-gray-500 mb-4">Enter your email and we'll send you a reset link.</p>
                      <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
                      <button 
                        onClick={async () => {
                          const { error } = await supabase.auth.resetPasswordForEmail(email, {
                            redirectTo: `${window.location.origin}/update-password`,
                          });
                          if (error) alert(error.message);
                          else alert("Password reset link sent to your email!");
                        }}
                        className="w-full bg-royal text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
                      >
                        Send Reset Link
                      </button>
                      <button onClick={() => setIsResetting(false)} className="mt-4 text-sm text-royal font-medium hover:underline">Back to Login</button>
                    </div>
                  ) : (
                    <form onSubmit={handleAuth} className="space-y-4">
                      {!isLogin && (
                        <>
                          <input type="text" placeholder="Full Name" value={fullName} onChange={e => setFullName(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
                          <input type="tel" placeholder="Phone Number" value={phone} onChange={e => setPhone(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
                        </>
                      )}
                      <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />

                      {/* PASSWORD INPUT WITH EYE ICON */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-sm font-medium text-gray-700">Password</label>
                          {isLogin && (
                            <a href="#" onClick={(e) => { e.preventDefault(); setIsResetting(true); }} className="text-sm text-royal hover:underline font-medium">Forgot Password?</a>
                          )}
                        </div>
                        <div className="relative">
                          <input 
                            type={showPassword ? 'text' : 'password'} 
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            required 
                            className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-royal focus:border-royal outline-none transition-colors" 
                            placeholder="••••••••" 
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                          >
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                          </button>
                        </div>
                      </div>

                      {/* CONFIRM PASSWORD (Only shows on Registration) */}
                      {!isLogin && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                          <div className="relative">
                            <input 
                              type={showPassword ? 'text' : 'password'} 
                              value={confirmPassword} 
                              onChange={(e) => setConfirmPassword(e.target.value)} 
                              required 
                              className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-royal focus:border-royal outline-none transition-colors" 
                              placeholder="••••••••" 
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                            >
                              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                          </div>
                        </div>
                      )}

                      <button 
                        type="submit" 
                        disabled={loading} 
                        className="w-full bg-royal text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition duration-200 disabled:opacity-50 mt-2 shadow-lg shadow-royal/30"
                      >
                        {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Register Account')}
                      </button>
                    </form>
                  )}
                  <button onClick={() => { setIsLogin(!isLogin); setMessage(''); }} className="mt-4 text-sm text-royal text-center w-full font-medium hover:underline">
                    {isLogin ? "Don't have an account? Register Here" : "Already have an account? Sign In"}
                  </button>
                  {isLogin && !isResetting && (
                    <a href="#" onClick={(e) => { e.preventDefault(); setIsResetting(true); }} className="mt-3 text-sm text-royal hover:underline font-medium block text-center">Forgot Password?</a>
                  )}
                  
                  {/* Legal Links */}
                  <p className="text-xs text-gray-400 mt-8 text-center">
                    By signing in, you agree to our <a href="/terms" className="text-royal hover:underline">Terms of Service</a> and <a href="/privacy" className="text-royal hover:underline">Privacy Policy</a>.
                  </p>
                </div>
              </div>
            </div>
          } />
        </Routes>
      </BrowserRouter>
    );
  }

  // 2. LOGGED IN, NO ORGANIZATION
  if (session && hasOrg === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-lg bg-white p-8 rounded-2xl shadow-xl">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-navy">
              {isCreatingOrg ? 'Register Your Organisation' : 'Join an Organisation'}
            </h2>
            <p className="text-gray-500 text-sm mt-2">
              {isCreatingOrg ? "Let's set up your SACCO or Group." : "Enter the 6-character code provided by your SACCO admin."}
            </p>
          </div>

          {message && <div className="p-3 mb-4 text-sm bg-red-50 text-red rounded">{message}</div>}

          {isCreatingOrg ? (
            <form onSubmit={handleCreateOrg} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organisation Name</label>
                <input type="text" value={orgName} onChange={(e) => setOrgName(e.target.value)} required className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. Green Valley SACCO" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organisation Type</label>
                <select value={orgType} onChange={(e) => setOrgType(e.target.value)} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
                  <option value="sacco">Registered SACCO</option>
                  <option value="chama">Informal Chama</option>
                  <option value="merry_go_round">Merry-Go-Round</option>
                  <option value="table_banking">Table Banking</option>
                </select>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                {loading ? 'Creating...' : 'Complete Setup'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinOrg} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Join Code</label>
                <input type="text" value={joinCodeInput} onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())} required className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-royal outline-none tracking-widest font-bold uppercase" placeholder="e.g. HES-8X2B" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-teal text-white py-3 rounded-lg font-semibold hover:bg-teal-700 transition">
                {loading ? 'Joining...' : 'Join Organisation'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <button 
              onClick={() => { setIsCreatingOrg(!isCreatingOrg); setMessage(''); }} 
              className="text-sm text-royal font-medium hover:underline"
            >
              {isCreatingOrg ? "Already have an invite code? Join here." : "Don't have a code? Register a new organisation."}
            </button>
          </div>
          
          <button onClick={() => supabase.auth.signOut()} className="mt-6 text-sm text-gray-500 hover:text-red-500 w-full text-center">Log Out</button>
        </div>
      </div>
    );
  }

  // 3. FULLY SET UP (DASHBOARD)
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={
          <Layout>
            <Dashboard />
          </Layout>
        } />
        {/* ADD THIS NEW ROUTE */}
        <Route path="/treasurer" element={
          <Layout>
            {(userRole === 'owner' || userRole === 'treasurer') ? (
              <TreasurerDashboard />
            ) : (
              <Navigate to="/" replace /> // Redirect regular members
            )}
          </Layout>
        } />
        <Route path="/members" element={
          <Layout>
            <Members />
          </Layout>
        } />
        <Route path="/loans" element={
          <Layout>
            <Loans />
          </Layout>
        } />
        <Route path="/reconciliation" element={
          <Layout>
            <Reconciliation />
          </Layout>
        } />
        <Route path="/reports" element={
          <Layout>
            <Reports />
          </Layout>
        } />
        <Route path="/merry-go-round" element={
          <Layout>
            <MerryGoRound />
          </Layout>
        } />
        <Route path="/help" element={
          <Layout>
            <HelpCentre />
          </Layout>
        } />
        <Route path="/table-banking" element={
          <Layout>
            <TableBanking />
          </Layout>
        } />
        <Route path="/billing" element={
          <Layout>
            {(userRole === 'owner' || userRole === 'treasurer') ? (
              <Billing />
            ) : (
              <Navigate to="/" replace />
            )}
          </Layout>
        } />
        <Route path="/profile" element={
          <Layout>
            <Profile />
          </Layout>
        } />
        <Route path="/contributions" element={
          <Layout>
            <Contributions />
          </Layout>
        } />
        <Route path="/savings" element={
          <Layout>
            <Savings />
          </Layout>
        } />
        <Route path="/meetings" element={
          <Layout>
            <Meetings />
          </Layout>
        } />
        <Route path="/audit" element={
          <Layout>
            {(userRole === 'owner' || userRole === 'treasurer' || userRole === 'auditor') ? (
              <AuditCentre />
            ) : (
              <Navigate to="/" replace />
            )}
          </Layout>
        } />
        <Route path="/expenses" element={
          <Layout>
            {(userRole === 'owner' || userRole === 'treasurer') ? (
              <Expenses />
            ) : (
              <Navigate to="/" replace />
            )}
          </Layout>
        } />
        <Route path="/settings" element={
          <Layout>
            {(userRole === 'owner') ? (
              <Settings />
            ) : (
              <Navigate to="/" replace />
            )}
          </Layout>
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;