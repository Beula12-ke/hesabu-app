import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Megaphone, X } from 'lucide-react';

export default function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);

  useEffect(() => {
    fetchAnnouncements();
    // Load dismissed from localStorage
    const saved = localStorage.getItem('dismissed_announcements');
    if (saved) setDismissed(JSON.parse(saved));
  }, []);

  const fetchAnnouncements = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;
    
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .eq('organization_id', memberData.organization_id)
      .order('created_at', { ascending: false })
      .limit(3);
      
    if (data) setAnnouncements(data);
  };

  const handleDismiss = (id: string) => {
    const newDismissed = [...dismissed, id];
    setDismissed(newDismissed);
    localStorage.setItem('dismissed_announcements', JSON.stringify(newDismissed));
  };

  const visible = announcements.filter(a => !dismissed.includes(a.id));

  if (visible.length === 0) return null;

  return (
    <div className="space-y-3 mb-6">
      {visible.map(a => (
        <div key={a.id} className={`p-4 rounded-xl flex items-start gap-3 ${
          a.priority === 'urgent' ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'
        }`}>
          <Megaphone className={a.priority === 'urgent' ? 'text-red-500 shrink-0 mt-0.5' : 'text-royal shrink-0 mt-0.5'} size={20} />
          <div className="flex-1">
            <h4 className={`font-bold text-sm ${a.priority === 'urgent' ? 'text-red-700' : 'text-navy'}`}>{a.title}</h4>
            <p className={`text-sm mt-1 ${a.priority === 'urgent' ? 'text-red-600' : 'text-gray-600'}`}>{a.content}</p>
            <p className="text-xs text-gray-400 mt-2">{new Date(a.created_at).toLocaleDateString()}</p>
          </div>
          <button onClick={() => handleDismiss(a.id)} className="text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}