import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Wallet, BarChart3, Smartphone, Users } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Navbar */}
      <nav className="flex justify-between items-center p-6 max-w-7xl mx-auto border-b border-gray-100">
        <img src="/hesabu-logo.png" alt="HESABU" className="h-16 object-contain" />
        <div className="flex gap-4 items-center">
          <Link to="/pricing" className="font-bold text-navy hover:text-royal transition hidden sm:block">Pricing</Link>
          <Link to="/contact" className="font-bold text-navy hover:text-royal transition hidden sm:block">Contact</Link>
          <Link to="/login" className="px-6 py-2 rounded-lg font-bold text-navy hover:bg-gray-50 transition">Login</Link>
          <Link to="/login" className="px-6 py-2 rounded-lg font-bold bg-royal text-white hover:bg-blue-700 transition shadow-lg shadow-royal/30">Get Started</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-32 flex flex-col md:flex-row items-center gap-12">
        <div className="flex-1 text-center md:text-left">
          <div className="inline-flex items-center gap-2 bg-blue-50 text-royal px-4 py-2 rounded-full font-bold text-sm mb-6">
            <ShieldCheck size={16} /> Trusted by SACCOs & Chamas
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold text-navy leading-tight mb-6">
            The modern way to manage your <span className="text-royal">SACCO</span>.
          </h1>
          <p className="text-lg text-gray-600 mb-8 max-w-lg mx-auto md:mx-0">
            HESABU brings bank-grade double-entry accounting, M-PESA reconciliation, and loan management to your Chama, Merry-Go-Round, or SACCO.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
            <Link to="/login" className="px-8 py-4 rounded-xl font-bold bg-royal text-white hover:bg-blue-700 transition shadow-xl shadow-royal/30 flex items-center justify-center gap-2 text-lg">
              Start Free Today <ArrowRight size={20} />
            </Link>
            <Link to="/pricing" className="px-8 py-4 rounded-xl font-bold bg-white border-2 border-royal text-royal hover:bg-blue-50 transition flex items-center justify-center gap-2 text-lg">
              View Pricing
            </Link>
            <Link to="/contact" className="px-8 py-4 rounded-xl font-bold bg-navy text-white hover:bg-gray-800 transition flex items-center justify-center gap-2 text-lg">
              Talk to Sales
            </Link>
          </div>
        </div>
        <div className="flex-1 relative">
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-100 to-teal-50 rounded-3xl transform rotate-3 scale-105 -z-10"></div>
          <img src="https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&q=80&w=800" alt="Team working" className="rounded-3xl shadow-2xl object-cover h-[400px] w-full" />
        </div>
      </section>

      {/* Features Grid */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-6 text-center mb-16">
          <h2 className="text-3xl font-bold text-navy mb-4">Everything your group needs to grow</h2>
          <p className="text-gray-500 max-w-2xl mx-auto">Stop using Excel sheets and WhatsApp messages. Move your entire financial operation to a secure, auditable platform.</p>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <FeatureCard icon={<Wallet />} title="Double-Entry Ledger" desc="Every transaction is recorded with debits and credits, ensuring your books always balance." />
          <FeatureCard icon={<Smartphone />} title="M-PESA Recon" desc="Automatically match M-PESA payments to member savings accounts." />
          <FeatureCard icon={<BarChart3 />} title="Instant Reports" desc="Generate Trial Balances, Cashbooks, and Member Statements with one click." />
          <FeatureCard icon={<Users />} title="Loans & MGR" desc="Manage loans, track repayments, and run Merry-Go-Round cycles effortlessly." />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-10 text-center text-gray-500 text-sm">
        <p className="mb-2">© {new Date().getFullYear()} HESABU. Plan • Save • Grow Together.</p>
        <div className="flex justify-center gap-6">
          <Link to="/terms" className="hover:text-royal">Terms of Service</Link>
          <Link to="/privacy" className="hover:text-royal">Privacy Policy</Link>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: any) {
  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
      <div className="w-12 h-12 bg-blue-50 text-royal rounded-xl flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-navy mb-3">{title}</h3>
      <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}