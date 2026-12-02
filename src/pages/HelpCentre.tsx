import { useState } from 'react';
import { BookOpen, Video, MessageSquare, Download, ChevronDown, Mail, Phone, MapPin, LifeBuoy, Headphones } from 'lucide-react';

export default function HelpCentre() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    { q: "How do I reset my password?", a: "Go to the login screen and click 'Forgot Password?'. We will send a secure reset link to your email address." },
    { q: "How do I register my organisation?", a: "During signup, choose the 'Register Organisation' option. Enter your SACCO or Chama details, and you will be made the owner." },
    { q: "How can I record a contribution?", a: "Treasurers can go to the Treasurer Workspace, click 'Record Contribution', select the member, enter the amount, and submit it for approval." },
    { q: "How do I apply for a loan?", a: "Go to the Loans tab in your sidebar. Use the Loan Calculator to estimate your repayments, then fill out the application form." },
    { q: "How can I view my financial statement?", a: "Go to the Reports tab. You can view your entire transaction history and download a PDF statement." },
    { q: "Is my data safe and secure?", a: "Yes. HESABU uses bank-grade encryption, strict Role-Based Access Control (RBAC), and a double-entry ledger to ensure data integrity and privacy." },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h2 className="text-3xl font-bold text-navy">Help Centre & Customer Support</h2>
        <p className="text-gray-500">Find answers, get help and stay connected with our support team.</p>
      </div>

      {/* Quick Links Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer hover:border-royal transition">
          <div>
            <h4 className="font-bold text-navy">Help Articles</h4>
            <p className="text-xs text-gray-500">Find quick answers</p>
          </div>
          <div className="bg-blue-50 p-2 rounded-lg text-royal"><BookOpen size={20} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer hover:border-teal transition">
          <div>
            <h4 className="font-bold text-navy">Watch Tutorials</h4>
            <p className="text-xs text-gray-500">Learn with guides</p>
          </div>
          <div className="bg-teal-50 p-2 rounded-lg text-teal"><Video size={20} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer hover:border-amber-500 transition">
          <div>
            <h4 className="font-bold text-navy">Contact Support</h4>
            <p className="text-xs text-gray-500">Get direct assistance</p>
          </div>
          <div className="bg-amber-50 p-2 rounded-lg text-amber"><MessageSquare size={20} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer hover:border-purple-500 transition">
          <div>
            <h4 className="font-bold text-navy">User Guide</h4>
            <p className="text-xs text-gray-500">Get the manual</p>
          </div>
          <div className="bg-purple-50 p-2 rounded-lg text-purple-600"><Download size={20} /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* FAQs */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h3 className="font-bold text-navy text-lg flex items-center gap-2">
              <BookOpen className="text-royal" size={20} /> Frequently Asked Questions
            </h3>
            <a href="#" className="text-sm text-royal font-medium hover:underline">View All FAQs →</a>
          </div>
          
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div key={index} className="border border-gray-100 rounded-xl overflow-hidden">
                <button 
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition text-left"
                >
                  <span className="font-medium text-navy text-sm">{faq.q}</span>
                  <ChevronDown className={`text-gray-400 transition-transform ${openFaq === index ? 'rotate-180' : ''}`} size={18} />
                </button>
                {openFaq === index && (
                  <div className="p-4 bg-white text-sm text-gray-600 border-t border-gray-100">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Live Support & Channels */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="bg-navy p-4 flex justify-between items-center text-white">
              <h3 className="font-bold flex items-center gap-2"><Headphones size={18} /> Live Support</h3>
              <span className="bg-teal-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span> Online
              </span>
            </div>
            <div className="p-6 text-center">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <LifeBuoy className="text-royal" size={40} />
              </div>
              <h4 className="font-bold text-navy text-lg mb-2">Chat with us for instant help!</h4>
              <p className="text-sm text-gray-500 mb-6">Our support team is online and ready to assist you.</p>
              <button className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2">
                <MessageSquare size={18} /> Start Live Chat
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-navy text-lg mb-4">Contact Channels</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-50 p-2 rounded-lg text-green-600"><Phone size={18} /></div>
                <div>
                  <p className="text-xs text-gray-500">WhatsApp Support</p>
                  <p className="font-medium text-navy text-sm">+254 712 345 678</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-blue-50 p-2 rounded-lg text-royal"><Mail size={18} /></div>
                <div>
                  <p className="text-xs text-gray-500">Email Support</p>
                  <p className="font-medium text-navy text-sm">support@hesabu.ke</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-amber-50 p-2 rounded-lg text-amber"><MapPin size={18} /></div>
                <div>
                  <p className="text-xs text-gray-500">Visit Us</p>
                  <p className="font-medium text-navy text-sm">Nairobi, Kenya</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}