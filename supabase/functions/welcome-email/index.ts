import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { email, fullName } = await req.json();
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

    const emailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: "HESABU <noreply@hesabu.ke>",
        to: [email],
        subject: "Welcome to HESABU - Plan. Save. Grow Together.",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #102A43; padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0;">HESABU</h1>
              <p style="color: #B0C4DE; margin: 5px 0;">Plan • Save • Grow Together</p>
            </div>
            <div style="padding: 30px; background-color: #f9f9f9;">
              <h2 style="color: #102A43;">Hello ${fullName || 'Member'},</h2>
              <p>Welcome to HESABU! Your account has been successfully created.</p>
              <p>You can now start managing your SACCO, Chama, or Table Banking group with bank-grade double-entry accounting, M-PESA reconciliation, and loan management.</p>
              <a href="https://hesabu-app-wheat.vercel.app/login" style="display: inline-block; background-color: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin-top: 20px; font-weight: bold;">
                Open HESABU Dashboard
              </a>
              <p style="color: #666; font-size: 12px; margin-top: 40px;">If you did not create this account, please ignore this email.</p>
            </div>
            <div style="background-color: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666;">
              © ${new Date().getFullYear()} HESABU. Plan • Save • Grow Together.
            </div>
          </div>
        `
      })
    });

    const data = await emailRes.json();
    return new Response(JSON.stringify(data), {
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