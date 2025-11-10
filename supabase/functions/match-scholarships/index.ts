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

    const { scholarshipId } = await req.json();
    console.log('Matching scholarship:', scholarshipId);

    // Get the scholarship details
    const { data: scholarship, error: schError } = await supabaseClient
      .from('scholarships')
      .select('*')
      .eq('id', scholarshipId)
      .single();

    if (schError || !scholarship) {
      console.error('Error fetching scholarship:', schError);
      return new Response(JSON.stringify({ error: 'Scholarship not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get all user profiles
    const { data: profiles, error: profError } = await supabaseClient
      .from('profiles')
      .select('*');

    if (profError || !profiles) {
      console.error('Error fetching profiles:', profError);
      return new Response(JSON.stringify({ error: 'Could not fetch profiles' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Found ${profiles.length} profiles to match`);

    // Use AI to match scholarship with each profile
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const matchedUsers = [];

    for (const profile of profiles) {
      if (!profile.field_of_study || !profile.country || !profile.academic_level) {
        continue; // Skip incomplete profiles
      }

      const prompt = `Analyze if this scholarship matches the user's profile.
      
Scholarship:
- Title: ${scholarship.title}
- Fields: ${scholarship.field_of_study?.join(', ') || 'Any'}
- Countries: ${scholarship.country_eligibility?.join(', ') || 'Any'}
- Academic Levels: ${scholarship.academic_level?.join(', ') || 'Any'}

User Profile:
- Field of Study: ${profile.field_of_study}
- Country: ${profile.country}
- Academic Level: ${profile.academic_level}
- GPA: ${profile.gpa || 'Not specified'}

Does this scholarship match the user? Consider field of study, country eligibility, and academic level.
Respond with just "YES" or "NO".`;

      try {
        const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${LOVABLE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash',
            messages: [{ role: 'user', content: prompt }],
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          const answer = aiData.choices?.[0]?.message?.content?.trim().toUpperCase();
          
          if (answer?.includes('YES')) {
            matchedUsers.push(profile.id);
            console.log(`Matched user ${profile.id} with scholarship`);
          }
        }
      } catch (aiError) {
        console.error('AI matching error:', aiError);
      }
    }

    // Create notifications for matched users
    const notifications = matchedUsers.map(userId => ({
      user_id: userId,
      title: 'New Matching Scholarship!',
      message: `${scholarship.title} from ${scholarship.provider} matches your profile. Amount: ${scholarship.currency} ${scholarship.amount}`,
      type: 'match',
      scholarship_id: scholarshipId,
    }));

    if (notifications.length > 0) {
      const { error: notifError } = await supabaseClient
        .from('notifications')
        .insert(notifications);

      if (notifError) {
        console.error('Error creating notifications:', notifError);
      } else {
        console.log(`Created ${notifications.length} notifications`);
      }
    }

    return new Response(
      JSON.stringify({ 
        matched: matchedUsers.length,
        message: `Matched ${matchedUsers.length} users` 
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in match-scholarships:', error);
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