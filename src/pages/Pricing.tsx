import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ShieldCheck, Crown } from 'lucide-react';

export default function Pricing() {
  const plans = [
    { name: 'Basic', price: 500, features: ['Core features', 'Member management', 'Basic reports', 'Email support'] },
    { name: 'Standard', price: 1000, features: ['All Basic features', 'SMS notifications', 'M-PESA reconciliation', 'Priority support'], popular: true },
    { name: 'Premium', price: 2000, features: ['All Standard features', 'Advanced analytics', 'Bulk contributions', 'Dedicated support'] },
    { name: 'Enterprise', price: 5000, features: ['All Premium features', 'Custom API access', 'Custom reports', 'Dedicated manager', 'White-label option'] },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="flex justify-between items-center p-6 max-w-7xl mx-auto">
        <Link to="/"><img src="/hesabu-logo.png" alt="HESABU" className="h-16 object-contain" /></Link>
        <div className="flex gap-4">
          <Link to="/login" className="px-6 py-2 rounded-lg font-bold text-navy hover:bg-white transition">Login</Link>
          <Link to="/login" className="px-6 py-2 rounded-lg font-bold bg-royal text-white hover:bg-blue-700 transition">Get Started</Link>
        </div>
      </nav>

      {/* Header */}
      <section className="text-center py-16 px-4">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-royal px-4 py-2 rounded-full font-bold text-sm mb-6">
          <ShieldCheck size={16} /> Transparent Pricing
        </div>
        <h1 className="text-5xl font-extrabold text-navy mb-4">Plans for every SACCO size</h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">Whether you're a small Chama or a registered SACCO, we have a plan that grows with you. No hidden fees. Cancel anytime.</p>
      </section>

      {/* Pricing Cards */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => (
            <div key={plan.name} className={`relative bg-white rounded-2xl p-6 border ${plan.popular ? 'border-royal shadow-xl scale-105 z-10' : 'border-gray-100 shadow-sm'}`}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-royal text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  <Crown size={12} /> Most Popular
                </div>
              )}
              <h3 className="text-xl font-bold text-navy mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-bold text-navy">KSh {plan.price.toLocaleString()}</span>
                <span className="text-gray-500 text-sm">/month</span>
              </div>
              <ul className="space-y-3 mb-8">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <CheckCircle2 size={16} className="text-teal shrink-0 mt-0.5" /> {f}
                  </li>
                ))}
              </ul>
              <Link 
                to="/login" 
                className={`w-full py-3 rounded-lg font-bold text-center block transition ${
                  plan.popular ? 'bg-royal text-white hover:bg-blue-700' : 'bg-white border border-royal text-royal hover:bg-blue-50'
                }`}
              >
                Get Started <ArrowRight size={16} className="inline ml-1" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-navy text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <FAQ q="Can I change plans later?" a="Absolutely! You can upgrade or downgrade your plan at any time from your Billing dashboard." />
            <FAQ q="How do I pay?" a="We accept M-PESA and bank transfers. You will be invoiced monthly and can pay directly from your SACCO's account." />
            <FAQ q="Is my data safe?" a="Yes. We use bank-grade encryption, double-entry accounting, and strict Role-Based Access Control. Your data is hosted on secure cloud infrastructure." />
            <FAQ q="Do you offer a free trial?" a="Yes! All new SACCOs start on our Basic plan and can try all features free for the first month." />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-10 text-center text-gray-500 text-sm bg-gray-50">
        <p className="mb-2">© {new Date().getFullYear()} HESABU. Plan • Save • Grow Together.</p>
        <div className="flex justify-center gap-6">
          <Link to="/terms" className="hover:text-royal">Terms of Service</Link>
          <Link to="/privacy" className="hover:text-royal">Privacy Policy</Link>
        </div>
      </footer>
    </div>
  );
}

function FAQ({ q, a }: { q: string, a: string }) {
  return (
    <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
      <h3 className="font-bold text-navy mb-2">{q}</h3>
      <p className="text-gray-600 text-sm">{a}</p>
    </div>
  );
}