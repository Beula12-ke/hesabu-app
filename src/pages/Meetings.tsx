import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Calendar, MapPin, Plus, FileText, CheckCircle2, Clock, X } from 'lucide-react';

export default function Meetings() {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<any>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [agenda, setAgenda] = useState('');

  const fetchMeetings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { data } = await supabase
      .from('meetings')
      .select('*')
      .eq('organization_id', memberData.organization_id)
      .order('meeting_date', { ascending: false });
      
    if (data) setMeetings(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { error } = await supabase.from('meetings').insert({
      organization_id: memberData.organization_id,
      title,
      meeting_date: date,
      location,
      agenda,
      status: 'upcoming'
    });

    if (error) return alert(error.message);
    setIsModalOpen(false);
    fetchMeetings();
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading meetings...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-navy">Meetings & Governance</h2>
          <p className="text-gray-500">Schedule meetings, record agendas and manage official minutes</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
          <Plus size={18} /> Schedule Meeting
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {meetings.length === 0 ? (
          <div className="col-span-full bg-white p-12 text-center rounded-2xl border border-gray-100">
            <Calendar className="mx-auto text-gray-300 mb-4" size={48} />
            <h3 className="text-xl font-bold text-navy mb-2">No meetings scheduled</h3>
            <p className="text-gray-500">Schedule your first meeting to get started.</p>
          </div>
        ) : (
          meetings.map((meeting) => (
            <div 
              key={meeting.id} 
              onClick={() => setSelectedMeeting(meeting)}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 cursor-pointer hover:border-royal transition flex flex-col"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="bg-blue-50 p-3 rounded-xl text-royal">
                  <Calendar size={24} />
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 ${
                  meeting.status === 'completed' ? 'bg-teal-50 text-teal' : 
                  meeting.status === 'cancelled' ? 'bg-red-50 text-red' : 
                  'bg-amber-50 text-amber-600'
                }`}>
                  {meeting.status === 'completed' ? <CheckCircle2 size={12}/> : <Clock size={12}/>}
                  {meeting.status.charAt(0).toUpperCase() + meeting.status.slice(1)}
                </span>
              </div>
              
              <h3 className="font-bold text-navy text-lg mb-2">{meeting.title}</h3>
              <p className="text-sm text-gray-500 mb-1 flex items-center gap-1">
                <Calendar size={14} /> {new Date(meeting.meeting_date).toLocaleDateString()}
              </p>
              <p className="text-sm text-gray-500 mb-4 flex items-center gap-1">
                <MapPin size={14} /> {meeting.location || 'TBA'}
              </p>
              
              <div className="mt-auto pt-4 border-t border-gray-100">
                <p className="text-xs text-royal font-medium flex items-center gap-1">
                  <FileText size={14} /> View Details & Agenda
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><X size={20}/></button>
            <h2 className="text-2xl font-bold text-navy mb-6">Schedule Meeting</h2>
            <form onSubmit={handleCreateMeeting} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Title</label>
                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. Annual General Meeting" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input type="text" value={location} onChange={e => setLocation(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. Community Hall" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Agenda</label>
                <textarea rows={3} value={agenda} onChange={e => setAgenda(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="What will be discussed?" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition">Cancel</button>
                <button type="submit" className="flex-1 bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {selectedMeeting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setSelectedMeeting(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><X size={20}/></button>
            <div className="mb-6">
              <span className="text-xs font-bold text-royal uppercase tracking-wider">Meeting Details</span>
              <h2 className="text-2xl font-bold text-navy mt-1">{selectedMeeting.title}</h2>
              <div className="flex gap-4 mt-2 text-sm text-gray-500">
                <span className="flex items-center gap-1"><Calendar size={14}/> {new Date(selectedMeeting.meeting_date).toLocaleDateString()}</span>
                <span className="flex items-center gap-1"><MapPin size={14}/> {selectedMeeting.location || 'TBA'}</span>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <h4 className="font-bold text-navy mb-2 text-sm flex items-center gap-2"><FileText size={16}/> Agenda</h4>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{selectedMeeting.agenda || 'No agenda provided.'}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <h4 className="font-bold text-navy mb-2 text-sm flex items-center gap-2"><FileText size={16}/> Minutes</h4>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{selectedMeeting.minutes || 'Minutes have not been recorded yet.'}</p>
              </div>
            </div>

            <button onClick={() => setSelectedMeeting(null)} className="w-full mt-6 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}