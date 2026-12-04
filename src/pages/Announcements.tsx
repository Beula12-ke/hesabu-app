import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Megaphone, Trash2, X, AlertTriangle } from 'lucide-react';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState('normal');

  const fetchAnnouncements = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { data } = await supabase
      .from('announcements')
      .select(`*, profiles(full_name)`)
      .eq('organization_id', memberData.organization_id)
      .order('created_at', { ascending: false });
      
    if (data) setAnnouncements(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { error } = await supabase.from('announcements').insert({
      organization_id: memberData.organization_id,
      title, content, priority,
      created_by: user?.id
    });

    if (error) return alert(error.message);
    setIsModalOpen(false);
    setTitle(''); setContent(''); setPriority('normal');
    fetchAnnouncements();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this announcement?")) return;
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) alert(error.message);
    else fetchAnnouncements();
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading announcements...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-navy">Announcements</h2>
          <p className="text-gray-500">Broadcast messages to all SACCO members</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
          <Plus size={18} /> New Announcement
        </button>
      </div>

      {announcements.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-100">
          <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Megaphone className="text-royal" size={36} />
          </div>
          <h3 className="text-xl font-bold text-navy mb-2">No announcements yet</h3>
          <p className="text-gray-500 mb-6">Create your first announcement to communicate with members.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map(a => (
            <div key={a.id} className={`bg-white p-6 rounded-2xl border-l-4 shadow-sm ${
              a.priority === 'urgent' ? 'border-l-red-500' : 'border-l-royal'
            }`}>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-bold text-navy text-lg">{a.title}</h3>
                    {a.priority === 'urgent' && (
                      <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded flex items-center gap-1">
                        <AlertTriangle size={12} /> Urgent
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 mb-4">{a.content}</p>
                  <p className="text-xs text-gray-500">
                    By {a.profiles?.full_name || 'Admin'} · {new Date(a.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button onClick={() => handleDelete(a.id)} className="text-gray-400 hover:text-red-500 p-2">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><X size={20}/></button>
            <h2 className="text-2xl font-bold text-navy mb-6">New Announcement</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. AGM Notice" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select value={priority} onChange={e => setPriority(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <textarea rows={4} required value={content} onChange={e => setContent(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="Type your message to all members..." />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold">Cancel</button>
                <button type="submit" className="flex-1 bg-royal text-white py-3 rounded-lg font-bold">Publish</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}