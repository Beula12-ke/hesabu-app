import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { CheckCircle2, Crown } from 'lucide-react';

export default function Billing() {
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const plans = [
    { name: 'Basic', price: 500, features: ['Access to core features', 'View reports', 'Email support'] },
    { name: 'Standard', price: 1000, features: ['All Basic features', 'SMS notifications', 'Priority support'], popular: true },
    { name: 'Premium', price: 2000, features: ['Advanced analytics', 'Export reports', 'Dedicated support'] },
    { name: 'Enterprise', price: 5000, features: ['All features + API', 'Custom reports', 'Dedicated manager'] },
  ];

  useEffect(() => {
    fetchSubscription();
  }, []);

  const fetchSubscription = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { data } = await supabase.from('subscriptions').select('*').eq('organization_id', memberData.organization_id).single();
    if (data) setSubscription(data);
    setLoading(false);
  };

  const handleUpgrade = async (planName: string, price: number) => {
    if (!confirm(`Are you sure you want to upgrade to the ${planName} plan for KSh ${price}/month?`)) return;
    
    const { error } = await supabase
      .from('subscriptions')
      .update({ plan_name: planName, price: price, status: 'active', renewal_date: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0] })
      .eq('id', subscription.id);

    if (error) alert(error.message);
    else {
      alert('Subscription upgraded successfully!');
      fetchSubscription();
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Billing...</div>;

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h2 className="text-3xl font-bold text-navy">Subscription & Billing</h2>
        <p className="text-gray-500">Manage your HESABU plan, billing cycle and payment methods</p>
      </div>

      {/* Current Plan Status Bar */}
      <div className="bg-navy rounded-2xl p-6 text-white flex flex-col md:flex-row justify-between items-center gap-4 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="bg-white/10 p-3 rounded-xl">
            <Crown className="text-amber" size={32} />
          </div>
          <div>
            <p className="text-blue-200 text-sm">Current Plan</p>
            <h3 className="text-2xl font-bold">{subscription?.plan_name || 'Basic'} Plan</h3>
          </div>
        </div>
        <div className="flex gap-8 text-center md:text-left">
          <div>
            <p className="text-blue-200 text-xs mb-1">Billing Cycle</p>
            <p className="font-bold">Monthly</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs mb-1">Renews On</p>
            <p className="font-bold">
              {subscription?.renewal_date 
                ? new Date(subscription.renewal_date).toLocaleDateString() 
                : 'Pending...'}
            </p>
          </div>
          <div>
            <p className="text-blue-200 text-xs mb-1">Status</p>
            <p className="font-bold text-teal flex items-center gap-1"><CheckCircle2 size={14} /> Active</p>
          </div>
        </div>
      </div>

      {/* Pricing Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => {
          const isCurrent = subscription?.plan_name === plan.name;
          return (
            <div key={plan.name} className={`relative bg-white rounded-2xl p-6 border ${plan.popular ? 'border-royal shadow-md' : 'border-gray-100 shadow-sm'}`}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-royal text-white text-xs font-bold px-3 py-1 rounded-full">
                  Most Popular
                </div>
              )}
              <h3 className="text-lg font-bold text-navy mb-2">{plan.name} Plan</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-3xl font-bold text-navy">KSh {plan.price.toLocaleString()}</span>
                <span className="text-gray-500 text-sm">/month</span>
              </div>
              <ul className="space-y-3 mb-8">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <CheckCircle2 size={16} className="text-teal shrink-0 mt-0.5" /> {f}
                  </li>
                ))}
              </ul>
              <button 
                onClick={() => handleUpgrade(plan.name, plan.price)}
                disabled={isCurrent}
                className={`w-full py-3 rounded-lg font-bold transition ${
                  isCurrent ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 
                  plan.popular ? 'bg-royal text-white hover:bg-blue-700' : 
                  'bg-white border border-royal text-royal hover:bg-blue-50'
                }`}
              >
                {isCurrent ? 'Current Plan' : 'Upgrade Plan'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Billing History */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h3 className="font-bold text-navy text-lg">Billing History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr className="hover:bg-gray-50 transition">
                <td className="px-6 py-4 text-gray-500">Dec 1, 2026</td>
                <td className="px-6 py-4 font-medium text-navy">{subscription?.plan_name} Plan (Monthly)</td>
                <td className="px-6 py-4 font-bold text-navy">KSh {(subscription?.price || 500).toLocaleString()}</td>
                <td className="px-6 py-4"><span className="bg-teal-100 text-teal-700 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><CheckCircle2 size={12}/> Paid</span></td>
                <td className="px-6 py-4"><button className="text-royal font-medium hover:underline">Receipt</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}