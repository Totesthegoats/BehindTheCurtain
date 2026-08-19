// Cloudflare Worker - GitHub OAuth Proxy for Decap CMS
// Deploy this as a Cloudflare Worker
// Set these environment variables in Cloudflare:
//   GITHUB_CLIENT_ID     - from your GitHub OAuth App
//   GITHUB_CLIENT_SECRET - from your GitHub OAuth App
//
// SECURITY NOTES (read before changing):
// - Only these origins are trusted to receive the GitHub token at the end
//   of the flow. Without this check, ANY website could open a popup to
//   /auth, have a visitor authorize this app, and have the resulting
//   token handed straight back to the attacker's page via postMessage.
//   This is not hypothetical — it's exactly how an unauthorized user
//   previously reached the CMS. Never widen this to '*' or to a
//   dynamically-reflected e.origin.
// - The OAuth scope below is deliberately minimal: `public_repo` (write
//   access to public repos only — not the user's private repos) and
//   `read:user` (read-only profile info for the CMS's "logged in as"
//   display). If this repo is ever made private, this must change to
//   the full `repo` scope, and access must be restricted to actual
//   collaborators instead of "any authenticated GitHub user."
const ALLOWED_ORIGINS = [
  'https://behind-the-curtain.tech',
  'https://www.behind-the-curtain.tech',
  'https://behindthecurtain.pages.dev',
];

function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

function getCookie(request, name) {
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = corsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers });
    }

    // Route: /auth - Start GitHub OAuth flow
    if (url.pathname === '/auth') {
      // CSRF protection: bind this specific authorization attempt to a
      // random, single-use state value, verified again in /callback.
      const state = crypto.randomUUID();

      const githubAuthUrl = new URL('https://github.com/login/oauth/authorize');
      githubAuthUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
      githubAuthUrl.searchParams.set('scope', 'public_repo,read:user');
      githubAuthUrl.searchParams.set('state', state);

      return new Response(null, {
        status: 302,
        headers: {
          ...headers,
          Location: githubAuthUrl.toString(),
          'Set-Cookie': `oauth_state=${state}; Max-Age=600; Secure; HttpOnly; SameSite=Lax; Path=/`,
        },
      });
    }

    // Route: /callback - Handle GitHub OAuth callback
    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      const returnedState = url.searchParams.get('state');
      const expectedState = getCookie(request, 'oauth_state');

      if (!code) {
        return new Response('Missing code parameter', { status: 400, headers });
      }

      if (!expectedState || returnedState !== expectedState) {
        return new Response('Invalid or expired state parameter — please try logging in again.', {
          status: 400,
          headers,
        });
      }

      // Exchange code for access token
      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code: code,
        }),
      });

      const tokenData = await tokenResponse.json();

      if (tokenData.error) {
        return new Response(`OAuth Error: ${tokenData.error_description}`, {
          status: 400,
          headers,
        });
      }

      const token = tokenData.access_token;

      // Only ever hand the token to a known, trusted origin — never to
      // whatever origin happens to have opened this popup (see notes above).
      const html = `<!DOCTYPE html>
<html>
  <head><title>Authenticating...</title></head>
  <body>
    <p>Authenticating, please wait...</p>
    <script>
      (function() {
        const token = ${JSON.stringify(token)};
        const provider = 'github';
        const allowedOrigins = ${JSON.stringify(ALLOWED_ORIGINS)};
        const message = 'authorization:' + provider + ':success:' + JSON.stringify({ token, provider });

        function post(payload) {
          if (!window.opener) return;
          allowedOrigins.forEach(function (origin) {
            window.opener.postMessage(payload, origin);
          });
        }

        function receiveMessage(e) {
          if (allowedOrigins.indexOf(e.origin) === -1) return;
          post(message);
        }

        window.addEventListener('message', receiveMessage, false);
        post('authorizing:' + provider);
      })();
    </script>
  </body>
</html>`;

      return new Response(html, {
        headers: {
          ...headers,
          'Content-Type': 'text/html',
          'Set-Cookie': 'oauth_state=; Max-Age=0; Secure; HttpOnly; SameSite=Lax; Path=/',
        },
      });
    }

    return new Response('Not found', { status: 404, headers });
  },
};
