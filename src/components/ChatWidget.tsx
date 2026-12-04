import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { MessageSquare, Send, X, Users, User } from 'lucide-react';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [orgId, setOrgId] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [broadcast, setBroadcast] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initChat();
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchMessages();
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length]);

  const initChat = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setCurrentUser(user);
    
    const { data: memberData } = await supabase
      .from('memberships')
      .select('organization_id, role')
      .eq('user_id', user.id)
      .single();
      
    if (memberData) {
      setOrgId(memberData.organization_id);
      setIsAdmin(memberData.role === 'owner' || memberData.role === 'treasurer');
      
      // Fetch unread count
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', memberData.organization_id)
        .eq('is_read', false)
        .neq('sender_id', user.id);
      setUnreadCount(count || 0);
    }
  };

  const fetchMessages = async () => {
    if (!orgId || !currentUser) return;
    const { data } = await supabase
      .from('messages')
      .select(`*, profiles!messages_sender_id_fkey(full_name)`)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: true });

    if (data) setMessages(data);

    // Mark as read
    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('organization_id', orgId)
      .neq('sender_id', currentUser.id);
    setUnreadCount(0);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const { error } = await supabase.from('messages').insert({
      organization_id: orgId,
      sender_id: currentUser.id,
      receiver_id: broadcast ? null : null, // For broadcast, NULL. For direct DM, we'd pass a specific member.
      content: newMessage
    });

    if (error) alert(error.message);
    else {
      setNewMessage('');
      setBroadcast(false);
      fetchMessages();
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 bg-royal text-white p-4 rounded-full shadow-2xl hover:bg-blue-700 transition z-50"
      >
        <MessageSquare size={24} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-[380px] h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col z-50 overflow-hidden">
          
          {/* Header */}
          <div className="bg-navy p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="bg-white/20 p-1.5 rounded-lg"><MessageSquare size={18} /></div>
              <div>
                <h3 className="font-bold text-sm">SACCO Chat</h3>
                <p className="text-xs text-gray-300">Group conversation</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-gray-300 hover:text-white"><X size={20} /></button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto bg-gray-50 space-y-3">
            {messages.length === 0 ? (
              <p className="text-center text-sm text-gray-400 mt-10">No messages yet. Start the conversation!</p>
            ) : (
              messages.map((msg) => {
                const isMe = msg.sender_id === currentUser?.id;
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    {!isMe && (
                      <span className="text-xs text-gray-500 mb-1 ml-1">{msg.profiles?.full_name || 'Member'}</span>
                    )}
                    <div className={`max-w-[80%] p-3 rounded-xl text-sm ${
                      isMe ? 'bg-royal text-white rounded-br-none' : 'bg-white border border-gray-100 text-navy rounded-bl-none'
                    }`}>
                      {msg.content}
                    </div>
                    <span className="text-[10px] text-gray-400 mt-1">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-3 border-t border-gray-200 bg-white">
            {isAdmin && (
              <label className="flex items-center gap-2 mb-2 text-xs text-gray-600 cursor-pointer">
                <input type="checkbox" checked={broadcast} onChange={(e) => setBroadcast(e.target.checked)} className="rounded text-royal focus:ring-royal" />
                <Users size={12} /> Send as Broadcast to all members
              </label>
            )}
            <form onSubmit={handleSend} className="flex gap-2">
              <input 
                type="text" 
                value={newMessage} 
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..." 
                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-royal outline-none"
              />
              <button type="submit" className="bg-royal text-white p-2.5 rounded-lg hover:bg-blue-700 transition">
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}