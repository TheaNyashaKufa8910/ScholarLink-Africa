import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('Checking scholarship deadlines...');

    // Get current date and 7 days from now
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Get all saved scholarships with deadlines in the next 7 days
    const { data: savedScholarships, error: savedError } = await supabaseClient
      .from('saved_scholarships')
      .select(`
        *,
        scholarships (
          id,
          title,
          provider,
          deadline,
          amount,
          currency
        )
      `)
      .eq('status', 'saved');

    if (savedError) {
      console.error('Error fetching saved scholarships:', savedError);
      return new Response(JSON.stringify({ error: savedError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Found ${savedScholarships?.length || 0} saved scholarships`);

    // Check which scholarships have approaching deadlines
    const notifications = [];
    
    for (const saved of savedScholarships || []) {
      const scholarship = saved.scholarships;
      if (!scholarship || !scholarship.deadline) continue;

      const deadline = new Date(scholarship.deadline);
      const daysUntilDeadline = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      // Notify if deadline is within 7 days and hasn't passed
      if (daysUntilDeadline >= 0 && daysUntilDeadline <= 7) {
        // Check if we already sent a notification for this deadline
        const { data: existingNotif } = await supabaseClient
          .from('notifications')
          .select('id')
          .eq('user_id', saved.user_id)
          .eq('scholarship_id', scholarship.id)
          .eq('type', 'deadline')
          .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours
          .maybeSingle();

        if (!existingNotif) {
          notifications.push({
            user_id: saved.user_id,
            title: `Deadline Approaching: ${scholarship.title}`,
            message: `The deadline for ${scholarship.title} is in ${daysUntilDeadline} day${daysUntilDeadline !== 1 ? 's' : ''}! Don't miss out on this ${scholarship.currency} ${scholarship.amount} opportunity.`,
            type: 'deadline',
            scholarship_id: scholarship.id,
          });
        }
      }
    }

    // Insert all notifications
    if (notifications.length > 0) {
      const { error: notifError } = await supabaseClient
        .from('notifications')
        .insert(notifications);

      if (notifError) {
        console.error('Error creating notifications:', notifError);
      } else {
        console.log(`Created ${notifications.length} deadline notifications`);
      }
    }

    return new Response(
      JSON.stringify({ 
        checked: savedScholarships?.length || 0,
        notified: notifications.length,
        message: `Created ${notifications.length} deadline notifications` 
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in check-deadlines:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});