import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, PiggyBank, HandCoins, FileText, User } from 'lucide-react';

export default function MobileNav() {
  const location = useLocation();

  const links = [
    { to: '/dashboard', icon: <LayoutDashboard size={22} />, label: 'Home' },
    { to: '/savings', icon: <PiggyBank size={22} />, label: 'Savings' },
    { to: '/loans', icon: <HandCoins size={22} />, label: 'Loans' },
    { to: '/reports', icon: <FileText size={22} />, label: 'Reports' },
    { to: '/profile', icon: <User size={22} />, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around items-center z-40 md:hidden print:hidden pb-safe">
      {links.map(link => {
        const isActive = location.pathname === link.to;
        return (
          <Link 
            key={link.to}
            to={link.to}
            className={`flex flex-col items-center justify-center py-2 px-2 flex-1 transition-colors ${
              isActive ? 'text-royal' : 'text-gray-400 hover:text-navy'
            }`}
          >
            {link.icon}
            <span className="text-[10px] font-medium mt-1">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}