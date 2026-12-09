import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

    // Fetch all active organizations
    const { data: orgs } = await supabase.from('organizations').select('*');
    const results = [];

    for (const org of orgs || []) {
      // Fetch all members of this org with emails
      const { data: memberships } = await supabase
        .from('memberships')
        .select('user_id, profiles(full_name, phone_number)')
        .eq('organization_id', org.id)
        .eq('status', 'active');

      for (const m of memberships || []) {
        // Get user email from auth
        const { data: { user } } = await supabase.auth.admin.getUserById(m.user_id);
        if (!user?.email) continue;

        // Fetch member's posted transactions this month
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        const { data: transactions } = await supabase
          .from('ledger_lines')
          .select(`debit, credit, journal_entries!inner(date, description, status)`)
          .eq('member_id', m.user_id)
          .eq('organization_id', org.id)
          .eq('journal_entries.status', 'posted')
          .gte('journal_entries.date', startOfMonth.toISOString().split('T')[0]);

        const totalSavings = (transactions || []).reduce((sum, t) => sum + (t.credit || 0) - (t.debit || 0), 0);
        // @ts-ignore
        const memberName = m.profiles?.full_name || 'Member';

        // Send email with statement summary
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: "HESABU <noreply@hesabu.ke>",
            to: [user.email],
            subject: `Your ${startOfMonth.toLocaleString('default', { month: 'long' })} HESABU Statement`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #102A43; color: white; padding: 30px; text-align: center;">
                  <h1 style="margin: 0;">HESABU</h1>
                  <p style="margin: 5px 0; color: #B0C4DE;">${org.name}</p>
                </div>
                <div style="padding: 30px; background: #f9f9f9;">
                  <h2 style="color: #102A43;">Hi ${memberName},</h2>
                  <p>Here is your monthly activity summary for <strong>${startOfMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</strong>.</p>
                  
                  <div style="background: white; padding: 20px; border-radius: 12px; margin: 20px 0; text-align: center;">
                    <p style="color: #666; font-size: 12px; margin: 0;">Net Savings This Month</p>
                    <p style="color: #0D9488; font-size: 36px; font-weight: bold; margin: 10px 0;">KSh ${totalSavings.toLocaleString()}</p>
                  </div>
                  
                  <p>To see your full statement, log into HESABU and visit the Reports page.</p>
                  
                  <a href="https://hesabu-app-wheat.vercel.app/login" style="display: inline-block; background: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 20px;">
                    View Full Statement
                  </a>
                </div>
                <div style="background: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666;">
                  © ${new Date().getFullYear()} HESABU. This is an automated email.
                </div>
              </div>
            `
          })
        });

        results.push({ email: user.email, org: org.name, total: totalSavings });
      }
    }

    return new Response(JSON.stringify({ sent: results.length, details: results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400
    });
  }
});