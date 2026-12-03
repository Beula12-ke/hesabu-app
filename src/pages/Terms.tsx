import { ArrowLeft, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Terms() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-royal font-medium mb-6 hover:underline">
          <ArrowLeft size={18} /> Back
        </button>
        <h1 className="text-3xl font-bold text-navy mb-2 flex items-center gap-3">
          <FileText className="text-royal" size={32} /> Terms of Service
        </h1>
        <p className="text-gray-500 mb-8">Last Updated: December 2026</p>
        
        <div className="space-y-6 text-gray-600 text-sm leading-relaxed">
          <h2 className="text-xl font-bold text-navy">1. Software as a Service</h2>
          <p>HESABU provides a software platform for SACCOs, Chamas, and Table Banking groups to record and manage their financial activities. HESABU is not a bank, SACCO, or payment service provider. We do not hold customer funds.</p>
          
          <h2 className="text-xl font-bold text-navy">2. Financial Integrity</h2>
          <p>All financial transactions recorded on HESABU are subject to the approval of authorized administrators (Maker-Checker workflow). Posted records are immutable and cannot be deleted to ensure auditability.</p>

          <h2 className="text-xl font-bold text-navy">3. User Responsibilities</h2>
          <p>You are responsible for maintaining the confidentiality of your login credentials. You agree to use the platform only for lawful purposes and in accordance with your group's constitution.</p>

          <h2 className="text-xl font-bold text-navy">4. Limitation of Liability</h2>
          <p>HESABU is provided "as is" without warranty of any kind. We are not liable for financial losses arising from the misuse of the platform or the default of loans within your SACCO.</p>
        </div>
      </div>
    </div>
  );
}