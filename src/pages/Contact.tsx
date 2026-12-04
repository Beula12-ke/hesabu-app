import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Send, CheckCircle2, AlertCircle, Phone, Mail, MapPin, ArrowLeft } from 'lucide-react';

export default function Contact() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgSize, setOrgSize] = useState('1-20');
  const [message, setMessage] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { error: insertError } = await supabase
        .from('contact_leads')
        .insert({
          full_name: fullName,
          email,
          phone,
          org_name: orgName,
          org_size: orgSize,
          message
        });

      if (insertError) throw insertError;
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-royal font-medium mb-8 hover:underline">
          <ArrowLeft size={18} /> Back to Home
        </Link>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden flex flex-col md:flex-row">
          
          {/* Left: Info */}
          <div className="md:w-1/3 bg-navy p-8 text-white flex flex-col justify-between">
            <div>
              <img src="/hesabu-logo.png" alt="HESABU" className="h-16 mb-8 bg-white p-2 rounded-lg" />
              <h2 className="text-2xl font-bold mb-4">Let's talk about your SACCO</h2>
              <p className="text-gray-300 text-sm mb-8">Our team is ready to help you digitize your SACCO, Chama, or Table Banking group. Reach out for a free demo or a custom quote.</p>
              
              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="text-teal shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="font-bold">Email</p>
                    <p className="text-gray-300">support@hesabu.ke</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="text-teal shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="font-bold">Phone / WhatsApp</p>
                    <p className="text-gray-300">+254 712 345 678</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="text-teal shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="font-bold">Office</p>
                    <p className="text-gray-300">Nairobi, Kenya</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Form */}
          <div className="md:w-2/3 p-8">
            {success ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="bg-teal-50 p-4 rounded-full mb-4">
                  <CheckCircle2 className="text-teal" size={48} />
                </div>
                <h2 className="text-2xl font-bold text-navy mb-2">Message Sent!</h2>
                <p className="text-gray-500 max-w-sm mb-6">Thank you for reaching out. Our team will get back to you within 24 hours.</p>
                <Link to="/" className="bg-royal text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition">Return to Home</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h2 className="text-2xl font-bold text-navy mb-2">Request a Demo</h2>
                <p className="text-gray-500 text-sm mb-6">Fill in your details and we will contact you shortly.</p>

                {error && (
                  <div className="p-3 bg-red-50 text-red rounded-lg text-sm flex items-center gap-2">
                    <AlertCircle size={16} /> {error}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="John Mwangi" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
                    <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="you@example.com" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="+254 712 345 678" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Organisation Name</label>
                    <input type="text" value={orgName} onChange={e => setOrgName(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. Green Valley SACCO" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Group Size</label>
                  <select value={orgSize} onChange={e => setOrgSize(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
                    <option value="1-20">1 - 20 members</option>
                    <option value="21-50">21 - 50 members</option>
                    <option value="51-100">51 - 100 members</option>
                    <option value="100+">100+ members</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">How can we help?</label>
                  <textarea rows={4} value={message} onChange={e => setMessage(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="Tell us a bit about your SACCO and what you're looking for..." />
                </div>

                <button type="submit" disabled={loading} className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2">
                  <Send size={18} /> {loading ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}