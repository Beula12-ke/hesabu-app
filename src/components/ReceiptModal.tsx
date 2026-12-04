import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, Printer, CheckCircle2, Download } from 'lucide-react';

export default function ReceiptModal({ isOpen, onClose, journalId }: { isOpen: boolean, onClose: () => void, journalId: string | null }) {
  const [receipt, setReceipt] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && journalId) {
      fetchReceipt();
    }
  }, [isOpen, journalId]);

  const fetchReceipt = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc('get_receipt_details', { p_journal_id: journalId });
    if (data) setReceipt(data);
    if (error) console.error(error);
    setLoading(false);
  };

  if (!isOpen) return null;

  const handlePrint = () => window.print();

  const receiptNumber = journalId ? journalId.split('-')[0].toUpperCase() : '';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 print:bg-white print:p-0">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl relative print:shadow-none print:max-w-full print:rounded-none">
        
        {/* Action Buttons (Hidden when printing) */}
        <div className="flex justify-between items-center p-4 border-b border-gray-100 print:hidden">
          <h3 className="font-bold text-navy">Official Receipt</h3>
          <div className="flex gap-2">
            <button onClick={handlePrint} className="flex items-center gap-1 text-sm bg-royal text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition">
              <Printer size={14} /> Print / PDF
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700 p-1">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Receipt Content */}
        <div className="p-6 print:p-8">
          {loading ? (
            <p className="text-center text-gray-500 py-8">Loading receipt...</p>
          ) : !receipt ? (
            <p className="text-center text-gray-500 py-8">Receipt not found.</p>
          ) : (
            <div className="relative">
              {/* Watermark Logo */}
              <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                <img src="/hesabu-logo.png" alt="" className="w-64" />
              </div>

              {/* Header */}
              <div className="text-center border-b-2 border-dashed border-navy pb-6 mb-6 relative">
                <img src="/hesabu-logo.png" alt="HESABU" className="h-16 mx-auto mb-2" />
                <h2 className="text-xl font-bold text-navy">{receipt.org_name || 'SACCO Name'}</h2>
                <p className="text-xs text-gray-500">{receipt.org_county || 'Kenya'} • {receipt.org_phone || 'N/A'}</p>
              </div>

              {/* Status Badge */}
              <div className="flex justify-center mb-6 relative">
                <div className="bg-teal-50 border border-teal-200 text-teal px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 size={16} /> OFFICIAL RECEIPT
                </div>
              </div>

              {/* Receipt Details */}
              <div className="space-y-3 mb-6 relative">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Receipt No:</span>
                  <span className="font-bold font-mono text-navy">{receiptNumber}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Date:</span>
                  <span className="font-medium text-navy">{new Date(receipt.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Member:</span>
                  <span className="font-medium text-navy">{receipt.member_name || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Phone:</span>
                  <span className="font-medium text-navy">{receipt.member_phone || 'N/A'}</span>
                </div>
              </div>

              {/* Amount Highlight */}
              <div className="bg-navy text-white p-6 rounded-xl mb-6 relative">
                <p className="text-xs text-gray-300 mb-1 text-center uppercase tracking-wider">Amount Paid</p>
                <p className="text-4xl font-bold text-center">KSh {Number(receipt.amount).toLocaleString()}</p>
                <p className="text-xs text-center text-gray-300 mt-2">{receipt.description}</p>
              </div>

              {/* Footer */}
              <div className="border-t border-dashed border-gray-200 pt-4 space-y-2 relative">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Status:</span>
                  <span className="font-bold text-teal uppercase">{receipt.status.replace('_', ' ')}</span>
                </div>
                {receipt.approved_by && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Approved By:</span>
                    <span className="font-medium text-navy">{receipt.approved_by}</span>
                  </div>
                )}
                <p className="text-[10px] text-center text-gray-400 mt-6">
                  This is a computer-generated receipt from HESABU. No signature required. Visit hesabu.ke for verification.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}