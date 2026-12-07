import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Users, Plus, RefreshCw, CheckCircle2, Calendar } from 'lucide-react';

export default function MerryGoRound() {
  const [rounds, setRounds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userRole, setUserRole] = useState('');
  
  // Form State
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const fetchRounds = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id, role').eq('user_id', user?.id).single();
    if (!memberData) return;
    setUserRole(memberData.role);

    const { data } = await supabase
      .from('merry_go_rounds')
      .select(`
        *,
        mgr_members (id, member_id, payout_position, has_received_payout, profiles(full_name))
      `)
      .eq('organization_id', memberData.organization_id);
      
    if (data) setRounds(data);
    setLoading(false);
  }, []);

  const fetchMembers = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    const { data: memberships } = await supabase.from('memberships').select('user_id').eq('organization_id', memberData.organization_id);
    if (memberships) {
      const ids = memberships.map(m => m.user_id);
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', ids);
      if (profiles) setMembers(profiles);
    }
  }, []);

  useEffect(() => {
    fetchRounds();
    fetchMembers();
  }, [fetchRounds, fetchMembers]);

  const handleCreateRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMembers.length < 2) return alert("Select at least 2 members");

    const { data: { user } } = await supabase.auth.getUser();
    const { data: memberData } = await supabase.from('memberships').select('organization_id').eq('user_id', user?.id).single();
    if (!memberData) return;

    // 1. Create Round
    const { data: roundData, error: roundError } = await supabase
      .from('merry_go_rounds')
      .insert({ organization_id: memberData.organization_id, name, contribution_amount: parseFloat(amount), frequency })
      .select().single();

    if (roundError || !roundData) return alert(roundError?.message);

    // 2. Add Members
    const memberInserts = selectedMembers.map((id, index) => ({
      round_id: roundData.id,
      member_id: id,
      payout_position: index + 1
    }));

    const { error: memberError } = await supabase.from('mgr_members').insert(memberInserts);
    if (memberError) return alert(memberError.message);

    setIsModalOpen(false);
    fetchRounds();
  };

  const handleRecordContribution = async (roundId: string, amount: number, nextMemberName: string) => {
    if (!confirm(`Process this cycle? This will record contributions from all members and pay out KSh ${amount.toLocaleString()} to ${nextMemberName}.`)) return;

    try {
      const { error } = await supabase.rpc('process_mgr_cycle', { p_round_id: roundId });
      if (error) throw error;
      alert("Cycle processed successfully! Funds disbursed.");
      fetchRounds(); // Refresh the list to show the member is now "Paid Out"
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Merry-Go-Rounds...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-navy">Merry-Go-Rounds</h2>
          <p className="text-gray-500">Manage rotating savings groups</p>
        </div>
        {(userRole === 'owner' || userRole === 'treasurer') && (
          <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
            <Plus size={18} /> Create Group
          </button>
        )}
      </div>

      {rounds.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-100">
          <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="text-royal" size={36} />
          </div>
          <h3 className="text-xl font-bold text-navy mb-2">No Merry-Go-Rounds Yet</h3>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">Create your first rotating savings group. Set the contribution amount, add members, and let HESABU handle the payout schedule automatically.</p>
          {(userRole === 'owner' || userRole === 'treasurer') && (
            <button onClick={() => setIsModalOpen(true)} className="bg-royal text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition inline-flex items-center gap-2">
              <Plus size={18} /> Create Your First Group
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {rounds.map((round) => (
            <div key={round.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-navy p-6 text-white flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-xl">{round.name}</h3>
                  <p className="text-blue-200 text-sm capitalize">{round.frequency} Contributions</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-blue-200 mb-1">Contribution</p>
                  <p className="font-bold text-xl">KSh {round.contribution_amount.toLocaleString()}</p>
                </div>
              </div>
              
              <div className="p-6">
                <h4 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><Users size={18} /> Payout Order</h4>
                <div className="space-y-3 mb-6">
                  {round.mgr_members.sort((a: any, b: any) => a.payout_position - b.payout_position).map((m: any, idx: number) => (
                    <div key={m.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg bg-gray-50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-royal text-white flex items-center justify-center font-bold text-xs">
                          {idx + 1}
                        </div>
                        <span className="font-medium text-navy">{m.profiles?.full_name || 'Unknown'}</span>
                      </div>
                      {m.has_received_payout ? (
                        <span className="text-xs font-bold text-teal flex items-center gap-1"><CheckCircle2 size={14}/> Paid Out</span>
                      ) : (
                        <span className="text-xs font-bold text-amber flex items-center gap-1"><Calendar size={14}/> Waiting</span>
                      )}
                    </div>
                  ))}
                </div>

                {(() => {
                  // Find the next member to be paid out
                  const nextMember = round.mgr_members
                    .filter((m: any) => !m.has_received_payout)
                    .sort((a: any, b: any) => a.payout_position - b.payout_position)[0];

                  if (!nextMember) {
                    return (
                      <div className="text-center p-3 text-sm font-bold text-teal bg-teal-50 rounded-lg border border-teal-100">
                        <CheckCircle2 className="inline mr-2" size={16} /> All payouts completed!
                      </div>
                    );
                  }

                  const totalPayout = round.contribution_amount * round.mgr_members.length;

                  return (
                    (userRole === 'owner' || userRole === 'treasurer') && (
                      <button 
                        onClick={() => handleRecordContribution(round.id, totalPayout, nextMember.profiles?.full_name)}
                        className="w-full bg-teal-50 text-teal border border-teal-100 py-3 rounded-lg font-bold hover:bg-teal-100 transition flex items-center justify-center gap-2"
                      >
                        <RefreshCw size={18} /> Pay Out KSh {totalPayout.toLocaleString()} to {nextMember.profiles?.full_name?.split(' ')[0]}
                      </button>
                    )
                  );
                })()}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h2 className="text-2xl font-bold text-navy mb-6">Create Merry-Go-Round</h2>
            <form onSubmit={handleCreateRound} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Group Name</label>
                <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. Upendo Circle" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contribution Amount (KSh)</label>
                <input type="number" required value={amount} onChange={e => setAmount(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none" placeholder="e.g. 5000" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
                <select value={frequency} onChange={e => setFrequency(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-royal outline-none bg-white">
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Members (Order = Payout Order)</label>
                <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-2 space-y-2">
                  {members.map(m => (
                    <label key={m.id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedMembers.includes(m.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedMembers([...selectedMembers, m.id]);
                          else setSelectedMembers(selectedMembers.filter(id => id !== m.id));
                        }}
                        className="w-4 h-4 text-royal rounded focus:ring-royal"
                      />
                      <span className="text-sm text-gray-700">{m.full_name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition">Cancel</button>
                <button type="submit" className="flex-1 bg-royal text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}