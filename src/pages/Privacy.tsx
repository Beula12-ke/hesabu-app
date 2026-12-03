import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Privacy() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-royal font-medium mb-6 hover:underline">
          <ArrowLeft size={18} /> Back
        </button>
        <h1 className="text-3xl font-bold text-navy mb-2 flex items-center gap-3">
          <ShieldCheck className="text-teal" size={32} /> Privacy Policy
        </h1>
        <p className="text-gray-500 mb-8">Last Updated: December 2026</p>
        
        <div className="space-y-6 text-gray-600 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-navy">1. Introduction</h2>
          <p>HESABU ("we", "our", "us") is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your personal data in compliance with the Kenya Data Protection Act, 2019.</p>
          
          <h2 className="text-xl font-bold text-navy">2. Information We Collect</h2>
          <p>We collect information you provide directly to us, such as your name, phone number, email address, and financial records (contributions, savings, loans) as part of using the HESABU platform.</p>

          <h2 className="text-xl font-bold text-navy">3. How We Use Your Information</h2>
          <p>We use your data to provide the SACCO management services, facilitate M-PESA reconciliation, and ensure the financial integrity of your group. We do not sell your personal data to third parties.</p>

          <h2 className="text-xl font-bold text-navy">4. Data Security</h2>
          <p>We implement bank-grade security, including encryption in transit and at rest, strict Role-Based Access Control (RBAC), and immutable financial ledgers to protect your data.</p>

          <h2 className="text-xl font-bold text-navy">5. Your Rights</h2>
          <p>Under the Data Protection Act, you have the right to access, correct, or request deletion of your personal data. You can do this through the "My Profile" page or by contacting your SACCO administrator.</p>
        </div>
      </div>
    </div>
  );
}