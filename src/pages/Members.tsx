import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { UserPlus, Search, CheckCircle2, MoreVertical, X, Share2 } from 'lucide-react';

export default function Members() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState('');

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { data: myMembership } = await supabase
      .from('memberships')
      .select('organization_id, role, organizations(join_code)')
      .eq('user_id', user?.id)
      .single();
      
    if (myMembership) {
      // @ts-ignore
      setJoinCode(myMembership.organizations.join_code);
      setCurrentUserRole(myMembership.role || '');
      
      // 1. Fetch memberships
      const { data: memberships } = await supabase
        .from('memberships')
        .select('id, role, status, joined_at, user_id')
        .eq('organization_id', myMembership.organization_id);
        
      if (memberships && memberships.length > 0) {
        const userIds = memberships.map(m => m.user_id);

        // 2. Fetch profiles
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, phone_number')
          .in('id', userIds);

        if (profiles) {
          // 3. Combine them
          const formattedMembers = memberships.map(m => {
            const profile = profiles.find(p => p.id === m.user_id);
            return {
              ...m,
              profiles: {
                full_name: profile?.full_name || 'Unknown',
                phone_number: profile?.phone_number || '-'
              }
            };
          });
          setMembers(formattedMembers);
        }
      }
    }
    setLoading(false);
  };

  const handleUpdateRole = async (membershipId: string, newRole: string) => {
    if (!confirm(`Are you sure you want to change this member's role to ${newRole}?`)) return;
    
    const { error } = await supabase
      .from('memberships')
      .update({ role: newRole })
      .eq('id', membershipId);

    if (error) alert(error.message);
    else {
      setRoleMenuOpen(null);
      fetchMembers(); // Refresh list
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading members...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-navy">Member Directory</h2>
          <p className="text-gray-500">Manage your SACCO members and invitations</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-blue-50 border border-blue-100 px-4 py-2 rounded-lg flex items-center gap-2">
            <span className="text-sm text-gray-600">Join Code:</span>
            <span className="font-bold text-royal tracking-widest">{joinCode}</span>
          </div>
          <button onClick={() => setIsInviteOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
            <UserPlus size={18} /> Invite Member
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center bg-gray-50">
          <Search size={18} className="text-gray-400 mr-2" />
          <input type="text" placeholder="Search by name or phone number..." className="bg-transparent border-none outline-none w-full text-sm" />
        </div>
        <table className="w-full text-left text-sm">
          <thead className="text-gray-500 font-medium border-b border-gray-100">
            <tr>
              <th className="px-6 py-4">Member Name</th>
              <th className="px-6 py-4">Phone Number</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Joined</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50 transition">
                <td className="px-6 py-4 font-medium text-navy flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-royal text-white flex items-center justify-center font-bold text-xs">
                    {m.profiles?.full_name?.charAt(0) || 'U'}
                  </div>
                  {m.profiles?.full_name || 'Unknown User'}
                </td>
                <td className="px-6 py-4 text-gray-500">{m.profiles?.phone_number || '-'}</td>
                <td className="px-6 py-4">
                  <span className="capitalize px-2 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-medium">
                    {m.role}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="flex items-center gap-1 text-xs font-medium text-teal capitalize">
                    <CheckCircle2 size={14} /> {m.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500">{new Date(m.joined_at).toLocaleDateString()}</td>
                <td className="px-6 py-4 text-right relative">
                  {currentUserRole === 'owner' && m.role !== 'owner' && (
                    <>
                      <button onClick={() => setRoleMenuOpen(roleMenuOpen === m.id ? null : m.id)} className="text-gray-400 hover:text-navy p-2">
                        <MoreVertical size={18} />
                      </button>
                      
                      {roleMenuOpen === m.id && (
                        <div className="absolute right-8 top-10 bg-white border border-gray-100 shadow-lg rounded-lg py-1 z-10 w-40 text-left">
                          <p className="text-xs font-bold text-gray-400 px-3 py-1 uppercase tracking-wider">Change Role</p>
                          {['treasurer', 'secretary', 'member', 'auditor'].map(role => (
                            <button 
                              key={role}
                              onClick={() => handleUpdateRole(m.id, role)}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 capitalize"
                            >
                              {role}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Invite Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
            <button onClick={() => setIsInviteOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700">
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold text-navy mb-2">Invite Members</h2>
            <p className="text-gray-500 text-sm mb-6">Share this code with your members so they can join your SACCO.</p>
            
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-center mb-6">
              <span className="text-sm text-gray-600 block mb-1">Your Join Code</span>
              <span className="text-3xl font-bold text-royal tracking-widest">{joinCode}</span>
            </div>

            <div className="space-y-3">
              <button 
                onClick={() => {
                  const message = `Join our SACCO on HESABU! Use the code: ${joinCode}. Sign up at: ${window.location.origin}`;
                  navigator.clipboard.writeText(message);
                  alert("Message copied to clipboard!");
                }}
                className="w-full bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition"
              >
                Copy Invite Message
              </button>
              <a 
                href={`https://wa.me/?text=Join%20our%20SACCO%20on%20HESABU!%20Use%20the%20code:%20${joinCode}%20Sign%20up%20at:%20${window.location.origin}`}
                target="_blank"
                rel="noreferrer"
                className="w-full bg-[#25D366] text-white py-3 rounded-lg font-bold hover:bg-[#1EBE5D] transition flex items-center justify-center gap-2"
              >
                <Share2 size={18} /> Share via WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}