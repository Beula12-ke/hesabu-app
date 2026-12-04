import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { X, Upload, CheckCircle2, AlertCircle, FileText } from 'lucide-react';

// Robust CSV parser that handles quotes
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') inQuotes = !inQuotes;
    else if (char === ',' && !inQuotes) { result.push(current); current = ''; }
    else current += char;
  }
  result.push(current);
  return result;
}

export default function MpesaImportModal({ isOpen, onClose, onSuccess, orgId }: any) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedCount, setParsedCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    setFile(selectedFile);
    setError('');
    setSuccess(false);
    setParsedCount(null);

    try {
      const text = await selectedFile.text();
      const lines = text.split(/\r?\n/);
      
      // Find header row
      let headerIndex = -1;
      let headers: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        const lower = lines[i].toLowerCase();
        if (lower.includes('receipt') && (lower.includes('details') || lower.includes('paid in'))) {
          headerIndex = i;
          headers = parseCSVLine(lines[i]).map(h => h.trim().toLowerCase());
          break;
        }
      }

      if (headerIndex === -1) throw new Error('Could not find M-PESA statement header. Please use the official Safaricom CSV.');

      const receiptIdx = headers.findIndex(h => h.includes('receipt'));
      const timeIdx = headers.findIndex(h => h.includes('completion') || h.includes('time'));
      const detailsIdx = headers.findIndex(h => h.includes('details'));
      const paidInIdx = headers.findIndex(h => h.includes('paid in'));

      if (receiptIdx === -1 || paidInIdx === -1) throw new Error('Missing required columns (Receipt, Paid In).');

      const rows: any[] = [];
      for (let i = headerIndex + 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length <= receiptIdx) continue;
        
        const receipt = values[receiptIdx]?.trim();
        const time = values[timeIdx]?.trim();
        const details = values[detailsIdx]?.trim() || '';
        const paidIn = parseFloat((values[paidInIdx] || '0').replace(/,/g, '')) || 0;
        
        if (!receipt || paidIn <= 0) continue; // Skip non-incoming transactions
        
        const phoneMatch = details.match(/(254|0)\d{9}/);
        const phone = phoneMatch ? phoneMatch[0] : '';

        // Try to parse the date, fallback to now
        let transTime = new Date().toISOString();
        if (time) {
          const parsed = new Date(time);
          if (!isNaN(parsed.getTime())) transTime = parsed.toISOString();
        }

        rows.push({
          organization_id: orgId,
          trans_id: receipt,
          phone_number: phone,
          amount: paidIn,
          trans_time: transTime,
          status: 'unmatched'
        });
      }

      if (rows.length === 0) throw new Error('No valid incoming transactions found in the file.');
      setParsedCount(rows.length);
      setFile({ ...selectedFile, text: async () => JSON.stringify(rows) } as any); // Store parsed data
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setError('');

    try {
      const rows = JSON.parse(await file.text());
      
      const { error: insertError } = await supabase
        .from('mpesa_transactions')
        .upsert(rows, { onConflict: 'trans_id', ignoreDuplicates: true });

      if (insertError) throw insertError;
      
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
        setFile(null);
        setSuccess(false);
        setParsedCount(null);
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><X size={20} /></button>
        
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-teal-50 p-3 rounded-xl text-teal"><Upload size={24} /></div>
          <div>
            <h2 className="text-xl font-bold text-navy">Import M-PESA Statement</h2>
            <p className="text-xs text-gray-500">Upload your Safaricom CSV file</p>
          </div>
        </div>

        {error && (
          <div className="p-3 mb-4 bg-red-50 text-red rounded-lg text-sm flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {success ? (
          <div className="text-center py-8 text-teal">
            <CheckCircle2 size={48} className="mx-auto mb-2" />
            <p className="font-bold text-lg">Import Successful!</p>
            <p className="text-sm text-gray-500">Transactions are ready for matching.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Safaricom CSV File</label>
              <input 
                type="file" 
                accept=".csv" 
                onChange={handleFileChange}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-royal file:text-white hover:file:bg-blue-700 file:cursor-pointer border border-gray-200 rounded-lg"
              />
            </div>

            {parsedCount !== null && (
              <div className="bg-teal-50 p-4 rounded-lg border border-teal-100 text-sm text-teal flex items-start gap-2">
                <FileText size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Ready to import!</p>
                  <p>Found <strong>{parsedCount}</strong> incoming transactions in the file.</p>
                </div>
              </div>
            )}

            <div className="bg-amber-50 p-3 rounded-lg border border-amber-100 text-xs text-amber-700">
              <strong>Note:</strong> Duplicate transactions (same M-PESA receipt) will be skipped automatically.
            </div>

            <button 
              onClick={handleImport} 
              disabled={loading || parsedCount === null}
              className="w-full bg-teal text-white py-3 rounded-lg font-bold hover:bg-teal-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Importing...' : 'Import Transactions'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}