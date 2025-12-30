import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-test-now-ms',
}

interface CreatePasteRequest {
  content: string;
  ttl_seconds?: number;
  max_views?: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  );

  const url = new URL(req.url);
  const pathParts = url.pathname.split('/').filter(Boolean);
  const pasteId = pathParts.length > 1 ? pathParts[pathParts.length - 1] : null;

  // Get current time (support x-test-now-ms for deterministic testing)
  const testNowMs = req.headers.get('x-test-now-ms');
  const now = testNowMs ? new Date(parseInt(testNowMs, 10)) : new Date();

  try {
    // GET /api/pastes/:id - Fetch a paste
    if (req.method === 'GET' && pasteId && pasteId !== 'pastes') {
      console.log(`Fetching paste: ${pasteId}`);
      
      const { data: paste, error } = await supabase
        .from('pastes')
        .select('*')
        .eq('id', pasteId)
        .maybeSingle();

      if (error) {
        console.error('Database error:', error);
        return new Response(
          JSON.stringify({ error: 'Database error' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!paste) {
        return new Response(
          JSON.stringify({ error: 'Paste not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if expired by time
      if (paste.expires_at && new Date(paste.expires_at) <= now) {
        return new Response(
          JSON.stringify({ error: 'Paste has expired' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if view limit exceeded
      if (paste.max_views !== null && paste.view_count >= paste.max_views) {
        return new Response(
          JSON.stringify({ error: 'View limit exceeded' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Increment view count
      const newViewCount = paste.view_count + 1;
      const { error: updateError } = await supabase
        .from('pastes')
        .update({ view_count: newViewCount })
        .eq('id', pasteId);

      if (updateError) {
        console.error('Failed to update view count:', updateError);
      }

      const remainingViews = paste.max_views !== null ? paste.max_views - newViewCount : null;

      return new Response(
        JSON.stringify({
          content: paste.content,
          remaining_views: remainingViews,
          expires_at: paste.expires_at
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // POST /api/pastes - Create a paste
    if (req.method === 'POST') {
      let body: CreatePasteRequest;
      
      try {
        body = await req.json();
      } catch {
        return new Response(
          JSON.stringify({ error: 'Invalid JSON body' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate content
      if (!body.content || typeof body.content !== 'string' || body.content.trim() === '') {
        return new Response(
          JSON.stringify({ error: 'content is required and must be a non-empty string' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate ttl_seconds
      if (body.ttl_seconds !== undefined) {
        if (!Number.isInteger(body.ttl_seconds) || body.ttl_seconds < 1) {
          return new Response(
            JSON.stringify({ error: 'ttl_seconds must be an integer >= 1' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // Validate max_views
      if (body.max_views !== undefined) {
        if (!Number.isInteger(body.max_views) || body.max_views < 1) {
          return new Response(
            JSON.stringify({ error: 'max_views must be an integer >= 1' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // Calculate expires_at if ttl_seconds provided
      let expiresAt: string | null = null;
      if (body.ttl_seconds) {
        const expiryDate = new Date(now.getTime() + body.ttl_seconds * 1000);
        expiresAt = expiryDate.toISOString();
      }

      console.log('Creating paste with:', { 
        contentLength: body.content.length, 
        ttl_seconds: body.ttl_seconds, 
        max_views: body.max_views,
        expires_at: expiresAt
      });

      const { data: paste, error } = await supabase
        .from('pastes')
        .insert({
          content: body.content,
          expires_at: expiresAt,
          max_views: body.max_views ?? null
        })
        .select('id')
        .single();

      if (error) {
        console.error('Failed to create paste:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to create paste' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Build the URL - use the origin from the request or fallback
      const origin = req.headers.get('origin') || `https://${req.headers.get('host')}`;
      const pasteUrl = `${origin}/p/${paste.id}`;

      return new Response(
        JSON.stringify({
          id: paste.id,
          url: pasteUrl
        }),
        { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
