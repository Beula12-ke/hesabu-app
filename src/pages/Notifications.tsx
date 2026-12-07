import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, AlertTriangle, Wallet, Users, Megaphone, ShieldCheck, ArrowRight } from 'lucide-react';

export default function Notifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('organization_id', memberData.organization_id)
      .order('created_at', { ascending: false });
      
    if (data) setNotifications(data);
    setLoading(false);
  };

  const handleMarkAllRead = async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
    fetchNotifications();
  };

  const handleMarkRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    fetchNotifications();
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'contribution': return <Wallet className="text-royal" size={20} />;
      case 'loan': return <AlertTriangle className="text-amber" size={20} />;
      case 'mpesa': return <CheckCircle2 className="text-teal" size={20} />;
      case 'member': return <Users className="text-purple-600" size={20} />;
      case 'announcement': return <Megaphone className="text-red-500" size={20} />;
      default: return <ShieldCheck className="text-gray-500" size={20} />;
    }
  };

  const filtered = filter === 'all' 
    ? notifications 
    : filter === 'unread' 
      ? notifications.filter(n => !n.is_read)
      : notifications.filter(n => n.type === filter);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-navy flex items-center gap-2">
            <Bell /> Notifications
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-sm px-2 py-0.5 rounded-full">{unreadCount}</span>
            )}
          </h2>
          <p className="text-gray-500">Your complete activity feed</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={handleMarkAllRead} className="text-sm bg-white border border-gray-200 px-4 py-2 rounded-lg font-medium text-navy hover:bg-gray-50">
            Mark all as read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap border-b border-gray-200 pb-2">
        {['all', 'unread', 'contribution', 'loan', 'mpesa', 'member', 'announcement'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition ${
              filter === f ? 'bg-royal text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Notification List */}
      <div className="space-y-3">
        {loading ? (
          <p className="text-center text-gray-500 py-8">Loading notifications...</p>
        ) : filtered.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-gray-100">
            <Bell className="text-gray-300 mx-auto mb-4" size={48} />
            <h3 className="font-bold text-navy mb-2">No notifications</h3>
            <p className="text-gray-500">You're all caught up!</p>
          </div>
        ) : (
          filtered.map(n => (
            <Link 
              key={n.id} 
              to={n.link || '#'} 
              onClick={() => !n.is_read && handleMarkRead(n.id)}
              className={`block p-4 rounded-2xl border transition hover:border-royal ${
                n.is_read ? 'bg-white border-gray-100' : 'bg-blue-50/50 border-blue-100'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-2 rounded-lg ${n.is_read ? 'bg-gray-100' : 'bg-white'}`}>
                  {getIcon(n.type)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className={`font-bold ${n.is_read ? 'text-gray-600' : 'text-navy'}`}>{n.title}</h3>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-royal"></span>}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-2">{new Date(n.created_at).toLocaleString()}</p>
                </div>
                {n.link && (
                  <ArrowRight className="text-gray-300 shrink-0" size={20} />
                )}
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}