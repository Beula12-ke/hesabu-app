import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Calendar, Users, Landmark, Plus, CheckCircle2 } from 'lucide-react';

export default function TableBanking() {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [pooledAmount, setPooledAmount] = useState('');

  const fetchMeetings = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { data } = await supabase
      .from('table_banking_meetings')
      .select('*')
      .eq('organization_id', memberData.organization_id)
      .order('meeting_date', { ascending: false });
      
    if (data) setMeetings(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { error } = await supabase.from('table_banking_meetings').insert({
      organization_id: memberData.organization_id,
      meeting_date: date,
      location: location,
      total_pooled: parseFloat(pooledAmount) || 0
    });

    if (error) return alert(error.message);
    setIsModalOpen(false);
    fetchMeetings();
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Table Banking...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-navy">Table Banking</h2>
          <p className="text-gray-500">Manage meeting-based pooled contributions and lending</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
          <Plus size={18} /> Record New Meeting
        </button>
      </div>

      {meetings.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-100">
          <Landmark className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-xl font-bold text-navy mb-2">No Meetings Recorded</h3>
          <p className="text-gray-500">Record your first table banking meeting to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {meetings.map((meeting) => (
            <div key={meeting.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-blue-50 p-3 rounded-xl text-royal">
                  <Calendar size={24} />
                </div>
                <span className="bg-teal-50 text-teal text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle2 size={12} /> Completed
                </span>
              </div>
              
              <h3 className="font-bold text-navy text-lg mb-1">{new Date(meeting.meeting_date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3>
              <p className="text-sm text-gray-500 mb-4 flex items-center gap-1"><Users size={14} /> {meeting.location || 'Main Meeting'}</p>
              
              <div className="mt-auto pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-1">Total Pooled</p>
                <p className="text-2xl font-bold text-navy">KSh {meeting.total_pooled.toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h2 className="text-2xl font-bold text-navy mb-6">Record Table Banking Meeting</h2>
            <form onSubmit={handleCreateMeeting} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Date</label>
                <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location / Name</label>
                <input type="text" value={location} onChange={e => setLocation(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. Chief's Camp" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Total Pooled Amount (KSh)</label>
                <input type="number" required value={pooledAmount} onChange={e => setPooledAmount(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. 50000" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition">Cancel</button>
                <button type="submit" className="flex-1 bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">Save Meeting</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}