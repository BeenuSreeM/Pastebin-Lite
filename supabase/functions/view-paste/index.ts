import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-test-now-ms',
}

// HTML escape function to prevent XSS
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

function renderHtml(content: string, title: string = 'Paste'): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} - Pastebin Lite</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'JetBrains Mono', 'Fira Code', 'Monaco', monospace;
      background: #0a0a0f;
      color: #e4e4e7;
      min-height: 100vh;
      padding: 2rem;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    h1 {
      font-size: 1.25rem;
      color: #22d3ee;
      margin-bottom: 1.5rem;
      font-weight: 500;
    }
    .paste-content {
      background: #18181b;
      border: 1px solid #27272a;
      border-radius: 8px;
      padding: 1.5rem;
      white-space: pre-wrap;
      word-wrap: break-word;
      font-size: 0.875rem;
      line-height: 1.6;
      overflow-x: auto;
    }
    .error {
      text-align: center;
      padding: 4rem 2rem;
    }
    .error h1 {
      font-size: 2rem;
      color: #f43f5e;
      margin-bottom: 1rem;
    }
    .error p {
      color: #71717a;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Pastebin Lite</h1>
    <pre class="paste-content">${escapeHtml(content)}</pre>
  </div>
</body>
</html>`;
}

function renderErrorHtml(message: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Not Found - Pastebin Lite</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'JetBrains Mono', 'Fira Code', 'Monaco', monospace;
      background: #0a0a0f;
      color: #e4e4e7;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .error {
      text-align: center;
      padding: 4rem 2rem;
    }
    .error h1 {
      font-size: 4rem;
      color: #f43f5e;
      margin-bottom: 1rem;
    }
    .error p {
      color: #71717a;
      font-size: 1.125rem;
    }
    .error a {
      display: inline-block;
      margin-top: 2rem;
      color: #22d3ee;
      text-decoration: none;
    }
    .error a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="error">
    <h1>404</h1>
    <p>${escapeHtml(message)}</p>
    <a href="/">← Create a new paste</a>
  </div>
</body>
</html>`;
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
  const pasteId = pathParts[pathParts.length - 1];

  // Get current time (support x-test-now-ms for deterministic testing)
  const testNowMs = req.headers.get('x-test-now-ms');
  const now = testNowMs ? new Date(parseInt(testNowMs, 10)) : new Date();

  try {
    if (!pasteId || pasteId === 'view-paste') {
      return new Response(
        renderErrorHtml('Paste not found'),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    console.log(`Viewing paste HTML: ${pasteId}`);

    const { data: paste, error } = await supabase
      .from('pastes')
      .select('*')
      .eq('id', pasteId)
      .maybeSingle();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        renderErrorHtml('An error occurred'),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    if (!paste) {
      return new Response(
        renderErrorHtml('Paste not found'),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    // Check if expired by time
    if (paste.expires_at && new Date(paste.expires_at) <= now) {
      return new Response(
        renderErrorHtml('This paste has expired'),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }

    // Check if view limit exceeded
    if (paste.max_views !== null && paste.view_count >= paste.max_views) {
      return new Response(
        renderErrorHtml('This paste has reached its view limit'),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } }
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

    return new Response(
      renderHtml(paste.content),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      renderErrorHtml('An unexpected error occurred'),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
});
