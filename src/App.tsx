import { useState, useEffect, Suspense, lazy } from 'react';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Layout & Critical Pages (Eager loaded)
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import Auth from './pages/Auth';
import NetworkStatus from './components/NetworkStatus';

// Lazy loaded pages (Split into separate chunks)
const Dashboard = lazy(() => import('./pages/Dashboard'));
const TreasurerDashboard = lazy(() => import('./pages/TreasurerDashboard'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));
const Members = lazy(() => import('./pages/Members'));
const Loans = lazy(() => import('./pages/Loans'));
const Reconciliation = lazy(() => import('./pages/Reconciliation'));
const MerryGoRound = lazy(() => import('./pages/MerryGoRound'));
const TableBanking = lazy(() => import('./pages/TableBanking'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));
const Contributions = lazy(() => import('./pages/Contributions'));
const Savings = lazy(() => import('./pages/Savings'));
const Meetings = lazy(() => import('./pages/Meetings'));
const AuditCentre = lazy(() => import('./pages/AuditCentre'));
const Expenses = lazy(() => import('./pages/Expenses'));
const Billing = lazy(() => import('./pages/Billing'));
const HelpCentre = lazy(() => import('./pages/HelpCentre'));
const Profile = lazy(() => import('./pages/Profile'));
const UpdatePassword = lazy(() => import('./pages/UpdatePassword'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Announcements = lazy(() => import('./pages/Announcements'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Contact = lazy(() => import('./pages/Contact'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Dividends = lazy(() => import('./pages/Dividends'));
const HealthReport = lazy(() => import('./pages/HealthReport'));
const TwoFactorSetup = lazy(() => import('./pages/TwoFactorSetup'));
const TwoFactorVerify = lazy(() => import('./pages/TwoFactorVerify'));
// Loading spinner shown while lazy chunks download
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-royal border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-navy font-medium">Loading HESABU...</p>
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasOrg, setHasOrg] = useState<boolean | null>(null);
  const [userRole, setUserRole] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [needs2FA, setNeeds2FA] = useState(false);
  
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
        setIsSuperAdmin(false);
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
    
    // Check super admin
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('totp_enabled, is_platform_admin').eq('id', user.id).single();
      if (profile?.is_platform_admin) setIsSuperAdmin(true);
      
      if (profile?.totp_enabled && !sessionStorage.getItem('hesabu_2fa_verified')) {
        setNeeds2FA(true);
      }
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

  if (needs2FA) {
    return <TwoFactorVerify />;
  }

  // --- PUBLIC ROUTES (Not Logged In) ---
  if (!session) {
    return (
      <BrowserRouter>
        <NetworkStatus />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/update-password" element={<UpdatePassword />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    );
  }

  // --- ONBOARDING ROUTE (Logged In, No Org) ---
  if (session && hasOrg === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <NetworkStatus />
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

  // --- PROTECTED DASHBOARD ROUTES ---
  return (
    <BrowserRouter>
      <NetworkStatus />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
          <Route path="/contributions" element={<Layout><Contributions /></Layout>} />
          <Route path="/savings" element={<Layout><Savings /></Layout>} />
          <Route path="/loans" element={<Layout><Loans /></Layout>} />
          <Route path="/merry-go-round" element={<Layout><MerryGoRound /></Layout>} />
          <Route path="/table-banking" element={<Layout><TableBanking /></Layout>} />
          <Route path="/meetings" element={<Layout><Meetings /></Layout>} />
          <Route path="/help" element={<Layout><HelpCentre /></Layout>} />
          <Route path="/profile" element={<Layout><Profile /></Layout>} />
          <Route path="/members" element={<Layout><Members /></Layout>} />
          <Route path="/reports" element={<Layout><Reports /></Layout>} />
          <Route path="/notifications" element={<Layout><Notifications /></Layout>} />

          {/* Admin-Only Routes */}
          <Route path="/treasurer" element={
            <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <TreasurerDashboard /> : <Navigate to="/dashboard" replace />}</Layout>
          } />
          <Route path="/reconciliation" element={
            <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Reconciliation /> : <Navigate to="/dashboard" replace />}</Layout>
          } />
          <Route path="/audit" element={
            <Layout>{(userRole === 'owner' || userRole === 'treasurer' || userRole === 'auditor') ? <AuditCentre /> : <Navigate to="/dashboard" replace />}</Layout>
          } />
          <Route path="/expenses" element={
            <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Expenses /> : <Navigate to="/dashboard" replace />}</Layout>
          } />
          <Route path="/billing" element={
            <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Billing /> : <Navigate to="/dashboard" replace />}</Layout>
          } />
          <Route path="/announcements" element={
            <Layout>{(userRole === 'owner' || userRole === 'treasurer') ? <Announcements /> : <Navigate to="/dashboard" replace />}</Layout>
          } />
<Route path="/settings" element={
  <Layout>{userRole === 'owner' ? <Settings /> : <Navigate to="/dashboard" replace />}</Layout>
} />
<Route path="/dividends" element={
  <Layout>{userRole === 'owner' ? <Dividends /> : <Navigate to="/dashboard" replace />}</Layout>
} />
<Route path="/health-report" element={
  <Layout>{(userRole === 'owner' || userRole === 'treasurer' || userRole === 'auditor') ? <HealthReport /> : <Navigate to="/dashboard" replace />}</Layout>
} />
<Route path="/2fa-verify" element={<TwoFactorVerify />} />
<Route path="/2fa-setup" element={<Layout><TwoFactorSetup /></Layout>} />
          
          {/* Super Admin Route */}
          <Route path="/admin" element={
            <Layout>{isSuperAdmin ? <AdminDashboard /> : <Navigate to="/dashboard" replace />}</Layout>
          } />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}