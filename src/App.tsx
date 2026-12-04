import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Layout & Pages
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import TreasurerDashboard from './pages/TreasurerDashboard';
import LandingPage from './pages/LandingPage';
import Auth from './pages/Auth';
import UpdatePassword from './pages/UpdatePassword';
import Pricing from './pages/Pricing';
import Contact from './pages/Contact';
import Announcements from './pages/Announcements';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Members from './pages/Members';
import Loans from './pages/Loans';
import Reconciliation from './pages/Reconciliation';
import MerryGoRound from './pages/MerryGoRound';
import TableBanking from './pages/TableBanking';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Contributions from './pages/Contributions';
import Savings from './pages/Savings';
import Meetings from './pages/Meetings';
import AuditCentre from './pages/AuditCentre';
import Expenses from './pages/Expenses';
import Billing from './pages/Billing';
import HelpCentre from './pages/HelpCentre';
import Profile from './pages/Profile';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasOrg, setHasOrg] = useState<boolean | null>(null);
  const [userRole, setUserRole] = useState('');
  
  // Org creation state
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('sacco');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isCreatingOrg, setIsCreatingOrg] = useState(true);
  const [message, setMessage] = useState('');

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
        setUserRole('');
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
      setUserRole(data[0].role);
    } else {
      setHasOrg(false);
    }
    setLoading(false);
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const { error } = await supabase.rpc('create_organization', { org_name: orgName, org_type_text: orgType });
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
      const { error } = await supabase.rpc('join_organization', { p_join_code: joinCodeInput });
      if (error) throw error;
      setHasOrg(true);
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-navy text-white text-xl font-bold animate-pulse">Loading HESABU...</div>;
  }

  // --- PUBLIC ROUTES (Not Logged In) ---
  if (!session) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/update-password" element={<UpdatePassword />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // --- ONBOARDING ROUTE (Logged In, No Org) ---
  if (session && hasOrg === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-lg bg-white p-8 rounded-2xl shadow-xl">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-navy">
              {isCreatingOrg ? 'Register Your Organisation' : 'Join an Organisation'}
            </h2>
            <p className="text-gray-500 text-sm mt-2">
              {isCreatingOrg ? "Let's set up your SACCO or Group." : "Enter the join code provided by your SACCO admin."}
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
            <button onClick={() => { setIsCreatingOrg(!isCreatingOrg); setMessage(''); }} className="text-sm text-royal font-medium hover:underline">
              {isCreatingOrg ? "Already have an invite code? Join here." : "Don't have a code? Register a new organisation."}
            </button>
          </div>
          <button onClick={() => supabase.auth.signOut()} className="mt-6 text-sm text-gray-500 hover:text-red-500 w-full text-center">Log Out</button>
        </div>
      </div>
    );
  }

  // --- PROTECTED DASHBOARD ROUTES (Logged In + Has Org) ---
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        {/* PUBLIC FOR ALL AUTHENTICATED USERS */}
        <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
        <Route path="/profile" element={<Layout><Profile /></Layout>} />
        <Route path="/help" element={<Layout><HelpCentre /></Layout>} />
        <Route path="/merry-go-round" element={<Layout><MerryGoRound /></Layout>} />
        <Route path="/table-banking" element={<Layout><TableBanking /></Layout>} />
        <Route path="/meetings" element={<Layout><Meetings /></Layout>} />

        {/* MEMBER-ONLY VIEWS (Everyone has a statement/loans/savings) */}
        <Route path="/reports" element={<Layout><Reports /></Layout>} />
        <Route path="/savings" element={<Layout><Savings /></Layout>} />
        <Route path="/loans" element={<Layout><Loans /></Layout>} />

        {/* TREASURER & OWNER ONLY */}
        <Route path="/treasurer" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <TreasurerDashboard /> : <Navigate to="/dashboard" replace />}</Layout>
        } />
        <Route path="/contributions" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Contributions /> : <Navigate to="/dashboard" replace />}</Layout>
        } />
        <Route path="/reconciliation" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Reconciliation /> : <Navigate to="/dashboard" replace />}</Layout>
        } />
        <Route path="/expenses" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Expenses /> : <Navigate to="/dashboard" replace />}</Layout>
        } />
        <Route path="/billing" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Billing /> : <Navigate to="/dashboard" replace />}</Layout>
        } />

        {/* AUDIT & GOVERNANCE (Owners, Treasurers, Auditors) */}
        <Route path="/audit" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer' || userRole === 'auditor') ? <AuditCentre /> : <Navigate to="/dashboard" replace />}</Layout>
        } />
        <Route path="/members" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer' || userRole === 'auditor') ? <Members /> : <Navigate to="/dashboard" replace />}</Layout>
        } />
        <Route path="/announcements" element={
          <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Announcements /> : <Navigate to="/dashboard" replace />}</Layout>
        } />

        {/* OWNER ONLY */}
        <Route path="/settings" element={
          <Layout>{userRole === 'owner' ? <Settings /> : <Navigate to="/dashboard" replace />}</Layout>
        } />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}