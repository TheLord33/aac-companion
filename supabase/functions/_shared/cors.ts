// Shared CORS handling for Edge Functions.
//
// The Supabase-hosted REST/Auth/Storage APIs send permissive CORS headers
// automatically, but Edge Functions are plain Deno HTTP handlers and get none
// by default. This app's functions perform authenticated, destructive actions
// (e.g. deleting an account), so we reflect the request's Origin only when it
// is on an explicit allowlist rather than sending `*`.
//
// Configure via the ALLOWED_ORIGINS secret, comma-separated, e.g.:
//   supabase secrets set ALLOWED_ORIGINS=https://aac-companion.app,http://localhost:8081

const configuredOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export function corsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get('origin') ?? '';
  const allowOrigin = configuredOrigins.includes(origin) ? origin : configuredOrigins[0] ?? '';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

export function handlePreflight(request: Request): Response | null {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(request) });
  }
  return null;
}
