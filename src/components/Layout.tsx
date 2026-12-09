import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Wallet, PiggyBank, HandCoins, 
  Users, Settings, LogOut, Bell, Search, RefreshCw, FileText, Calendar, Menu, X, LifeBuoy, CreditCard, ShieldCheck, User, Receipt, Megaphone, TrendingUp, BarChart3
} from 'lucide-react';
import ChatWidget from './ChatWidget';
import MobileNav from './MobileNav';

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation(); // <--- NEW: Tracks page changes
  const [orgName, setOrgName] = useState('Loading...');
  const [userName, setUserName] = useState('User');
  const [userRole, setUserRole] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [startX, setStartX] = useState(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const endX = e.changedTouches[0].clientX;
    if (startX - endX > 50) {
      setIsMobileMenuOpen(false);
    }
  };

  // NEW: Automatically close the mobile menu when the page changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserName(user.user_metadata?.full_name || 'Member');
        
        const { data } = await supabase
          .from('memberships')
          .select('role, organization_id, organizations(name)')
          .eq('user_id', user.id)
          .limit(1);
          
        if (data && data.length > 0) {
          setUserRole(data[0].role);
          // @ts-ignore
          if (data[0].organizations) setOrgName(data[0].organizations.name);

          // Fetch Notifications
          const { data: notifData } = await supabase
            .from('journal_entries')
            .select('description, created_at')
            .eq('organization_id', data[0].organization_id)
            .order('created_at', { ascending: false })
            .limit(3);
          
          if (notifData) setNotifications(notifData);
        } else {
          setOrgName('My Organisation');
        }
      }
    };
    fetchUserData();

    // Set up realtime listener for notifications
    const channel = supabase
      .channel('notifications')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'journal_entries' }, 
        (payload) => {
          setNotifications(prev => [payload.new, ...prev].slice(0, 5));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      
      {/* SIDEBAR */}
      <aside 
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-navy text-white flex flex-col transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} 
        md:relative md:translate-x-0 print:hidden
      `}>
        <div className="p-4 bg-white flex items-center justify-between border-b border-gray-200 cursor-pointer">
          <img src="/hesabu-logo.png" alt="HESABU" className="h-12 object-contain" onClick={() => navigate('/dashboard')} />
          <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-gray-400 hover:text-navy">
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {/* EVERYONE CAN SEE THESE */}
          <NavItem to="/dashboard" icon={<LayoutDashboard size={20} />} label="Dashboard" />
          <NavItem to="/profile" icon={<User size={20} />} label="My Profile" />
          <NavItem to="/savings" icon={<PiggyBank size={20} />} label="My Savings" />
          <NavItem to="/loans" icon={<HandCoins size={20} />} label="Loans" />
          <NavItem to="/reports" icon={<FileText size={20} />} label="My Statement" />
          
          {/* TREASURERS & OWNERS ONLY */}
          {(userRole === 'owner' || userRole === 'treasurer') && (
            <>
              <div className="pt-4 pb-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Treasury</div>
              <NavItem to="/treasurer" icon={<Wallet size={20} />} label="Treasurer Workspace" />
              <NavItem to="/contributions" icon={<Wallet size={20} />} label="Contributions" />
              <NavItem to="/expenses" icon={<Receipt size={20} />} label="Expenses & Welfare" />
              <NavItem to="/reconciliation" icon={<RefreshCw size={20} />} label="M-PESA Recon" />
            </>
          )}

          {/* GROUP OPERATIONS (Everyone can see their own, but only admins see full group lists) */}
          <div className="pt-4 pb-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Group</div>
          <NavItem to="/merry-go-round" icon={<RefreshCw size={20} />} label="Merry-Go-Round" />
          <NavItem to="/table-banking" icon={<Users size={20} />} label="Table Banking" />
          <NavItem to="/meetings" icon={<Calendar size={20} />} label="Meetings" />

          {/* ADMIN & GOVERNANCE ONLY */}
{(userRole === 'owner' || userRole === 'treasurer' || userRole === 'auditor') && (
  <>
    <div className="pt-4 pb-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Governance</div>
    <NavItem to="/members" icon={<Users size={20} />} label="Members" />
    <NavItem to="/audit" icon={<ShieldCheck size={20} />} label="Audit Centre" />
    <NavItem to="/billing" icon={<CreditCard size={20} />} label="Billing & Plans" />
    <NavItem to="/health-report" icon={<BarChart3 size={20} />} label="Health Report" />
  </>
)}
          {(userRole === 'owner' || userRole === 'treasurer') && (
            <NavItem to="/announcements" icon={<Megaphone size={20} />} label="Announcements" />
          )}

          {/* OWNER ONLY */}
          {userRole === 'owner' && (
            <NavItem to="/settings" icon={<Settings size={20} />} label="Settings" />
          )}
          {userRole === 'owner' && (
            <NavItem to="/dividends" icon={<TrendingUp size={20} />} label="Dividends" />
          )}

          {/* SUPPORT */}
          <div className="pt-4 pb-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Support</div>
          <NavItem to="/help" icon={<LifeBuoy size={20} />} label="Help & Support" />
        </nav>

        <div className="p-4 border-t border-navy-light">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-3 rounded-lg text-gray-300 hover:bg-navy-light hover:text-white transition-colors"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* OVERLAY (For mobile) */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden" 
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden w-full">
        
        {/* TOPBAR */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 print:hidden shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden text-gray-500 hover:text-navy p-1">
              <Menu size={24} />
            </button>
            
            <div className="hidden md:flex items-center bg-gray-100 rounded-lg px-4 py-2 w-96">
              <Search size={18} className="text-gray-400" />
              <input 
                type="text" 
                placeholder="Search features, transactions, or help..." 
                className="bg-transparent border-none outline-none ml-2 text-sm w-full"
              />
            </div>
          </div>

          <div className="flex items-center gap-4 md:gap-6">
            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={() => navigate('/notifications')} 
                className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-full transition"
              >
                <Bell size={22} />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-gray-100 z-50 overflow-hidden">
                  <div className="p-3 border-b border-gray-100 bg-gray-50 font-bold text-navy text-sm">
                    Recent Activity
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-gray-500">No new notifications</div>
                    ) : (
                      notifications.map((n, i) => (
                        <div key={i} className="p-3 border-b border-gray-50 hover:bg-gray-50">
                          <p className="text-sm font-medium text-navy">{n.description}</p>
                          <p className="text-xs text-gray-500 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 border-l pl-4 md:pl-6 border-gray-200">
              <div className="text-right hidden lg:block">
                <p className="text-sm font-bold text-navy">{orgName}</p>
                <p className="text-xs text-gray-500 capitalize">{userRole || 'Member'}</p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 bg-royal rounded-full flex items-center justify-center text-white font-bold cursor-pointer" onClick={() => navigate('/profile')}>
                {userName.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="flex-1 overflow-auto p-4 md:p-8 pb-24 md:pb-8">
          {children}
        </div>

      </main>
      <ChatWidget />
      <MobileNav />
    </div>
  );
}

function NavItem({ to, icon, label }: { to: string, icon: ReactNode, label: string }) {
  const location = useLocation();
  const isActive = location.pathname === to;
  
  return (
    <Link 
      to={to} 
      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${isActive ? 'bg-royal text-white' : 'text-gray-300 hover:bg-navy-light hover:text-white'}`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </Link>
  );
}