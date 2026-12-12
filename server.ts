import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  type SpotifySessionEntry,
  consumeOAuthState,
  createOAuthState,
  deleteSessionEntry,
  generatePkcePair,
  getAppUrl,
  getRedirectUri,
  getSessionEntry,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSessionEntry,
} from './server/oauthHelpers.ts';
import { createGoogleDriveRouter } from './server/googleDriveRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SPOTIFY_AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'user-read-recently-played',
  'playlist-read-private',
  'user-library-read',
  'user-follow-read',
].join(' ');

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

function cleanEnvSecret(raw: string | undefined): string {
  return (raw || '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

function getSpotifyCredentials(): { clientId: string; clientSecret: string } {
  const clientId = cleanEnvSecret(
    process.env['SPOTIFY_CLIENT_ID'] || process.env['VITE_SPOTIFY_CLIENT_ID']
  );
  const clientSecret = cleanEnvSecret(process.env['SPOTIFY_CLIENT_SECRET']);
  return { clientId, clientSecret };
}

async function exchangeTokenWithSpotify(params: URLSearchParams): Promise<{
  ok: boolean;
  status: number;
  data: {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
    error_description?: string;
  };
}> {
  const { clientId } = getSpotifyCredentials();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/x-www-form-urlencoded',
  };

  // Use Server-Side PKCE (client_id in body, no Basic auth) so Spotify token exchange
  // & refresh succeed reliably without risking Invalid client secret errors.
  params.set('client_id', clientId);

  let resp: Response;
  try {
    resp = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers,
      body: params,
    });
  } catch {
    return {
      ok: false,
      status: 503,
      data: { error: 'network_error', error_description: 'Temporary network error contacting Spotify.' },
    };
  }

  const data = (await resp.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
    error_description?: string;
  };

  return { ok: resp.ok, status: resp.status, data };
}

async function ensureValidAccessToken(
  sessionId: string,
  entry: SpotifySessionEntry,
  forceRefresh = false
): Promise<string | null> {
  const marginMs = 60_000;
  if (!forceRefresh && entry.tokenExpiresAt - marginMs > Date.now()) {
    return entry.accessToken;
  }

  if (!entry.refreshToken) {
    deleteSessionEntry(sessionId);
    return null;
  }

  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: entry.refreshToken,
  });

  const exchanged = await exchangeTokenWithSpotify(params);
  if (!exchanged.ok || !exchanged.data.access_token) {
    // Only invalidate session when Spotify explicitly rejects the refresh token
    if (exchanged.status === 400 || exchanged.status === 401) {
      deleteSessionEntry(sessionId);
    }
    return null;
  }

  const expiresIn = exchanged.data.expires_in ?? 3600;
  saveSessionEntry(sessionId, {
    accessToken: exchanged.data.access_token,
    refreshToken: exchanged.data.refresh_token || entry.refreshToken,
    tokenExpiresAt: Date.now() + expiresIn * 1000,
    scope: exchanged.data.scope || entry.scope,
  });

  return exchanged.data.access_token;
}

async function startServer() {
  const app = express();
  const port = Number(process.env['PORT'] || 3000);

  // CRITICAL: Nginx terminates TLS upstream and forwards X-Forwarded-Proto: https.
  app.set('trust proxy', 1);

  // Mount Google Drive raw/chunked file routes BEFORE global express.json() so uploading
  // .json backups or binary files is never rejected by Express JSON limits (HTTP 413).
  app.use('/api/drive', createGoogleDriveRouter());

  app.use(express.json({ limit: '50mb' }));
  app.use(cookieParser());

  // 1. Return Spotify authorize URL and bind single-use CSRF state cookie
  app.get('/api/auth/url', (_req, res) => {
    const { clientId } = getSpotifyCredentials();
    if (!clientId) {
      res.status(500).json({
        error: 'SPOTIFY_CLIENT_ID is not configured in Settings > Secrets.',
      });
      return;
    }

    // Use Server-Side PKCE for Spotify so token exchange stays strictly server-side
    // without failing if SPOTIFY_CLIENT_SECRET was rotated or left blank.
    const pkce = generatePkcePair();
    const { state, nonce } = createOAuthState(pkce.codeVerifier);

    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_OPTIONS,
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getRedirectUri('/auth/callback'),
      response_type: 'code',
      scope: SPOTIFY_SCOPES,
      state,
      code_challenge_method: 'S256',
      code_challenge: pkce.codeChallenge,
    });

    res.json({ url: `${SPOTIFY_AUTHORIZE_URL}?${params.toString()}` });
  });

  // 2. OAuth callback handler (supports both /auth/callback and /auth/callback/)
  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_OPTIONS);

    const stateCheck = consumeOAuthState(state, stateNonce);
    if (error || !code || !stateCheck.valid) {
      let msg = 'Invalid or expired Spotify sign-in state.';
      if (error === 'access_denied') {
        msg = 'Spotify sign-in was cancelled before granting permission.';
      } else if (error) {
        msg = error;
      } else if (!stateCheck.valid) {
        if (stateCheck.reason === 'missing_cookie') {
          msg =
            'Your browser blocked the security cookie inside the preview iframe. Allow third-party cookies for this site, or click "Open Everpages in Own Tab" to connect Spotify.';
        } else if (stateCheck.reason === 'expired') {
          msg = 'Spotify sign-in timed out before completing. Please try connecting again.';
        }
      }
      res.status(400).type('html').send(renderOAuthCallbackHtml(false, msg));
      return;
    }

    try {
      const params = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      });
      if (stateCheck.codeVerifier) {
        params.set('code_verifier', stateCheck.codeVerifier);
      }

      const exchanged = await exchangeTokenWithSpotify(params);
      if (!exchanged.ok || !exchanged.data.access_token) {
        const errMsg =
          exchanged.data.error_description ||
          exchanged.data.error ||
          'Token exchange failed. Verify your Redirect URI and Spotify credentials.';
        res.status(400).type('html').send(renderOAuthCallbackHtml(false, errMsg));
        return;
      }

      const sessionId = crypto.randomBytes(32).toString('hex');
      const expiresIn = exchanged.data.expires_in ?? 3600;
      saveSessionEntry(sessionId, {
        accessToken: exchanged.data.access_token,
        refreshToken: exchanged.data.refresh_token,
        tokenExpiresAt: Date.now() + expiresIn * 1000,
        scope: exchanged.data.scope || SPOTIFY_SCOPES,
      });

      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...SESSION_COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error('Spotify OAuth callback error:', err);
      // Avoid 502/503/504 so AI Studio Nginx does not intercept with warmup.html
      res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Could not complete Spotify authorization.'));
    }
  });

  // 3. Connection & config status endpoint
  app.get('/api/auth/status', async (req, res) => {
    const { clientId, clientSecret } = getSpotifyCredentials();
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSessionEntry(sid);
    let connected = false;
    let scopes: string[] = [];

    if (sid && session) {
      const token = await ensureValidAccessToken(sid, session, false);
      connected = Boolean(token);
      if (connected) {
        scopes = session.scope.split(/\s+/).filter(Boolean);
      }
    }

    res.json({
      connected,
      configured: clientId.length > 0,
      hasSecret: clientSecret.length > 0,
      canStreamInBrowser: connected && scopes.includes('streaming'),
      appUrl: getAppUrl(),
      redirectUri: getRedirectUri('/auth/callback'),
      scopes,
    });
  });

  // 3b. On-demand short-lived token endpoint for Spotify Web Playback SDK (same-origin cookie auth)
  app.get('/api/auth/sdk-token', async (req, res) => {
    const secFetchSite = req.headers['sec-fetch-site'];
    if (
      typeof secFetchSite === 'string' &&
      secFetchSite !== 'same-origin' &&
      secFetchSite !== 'none'
    ) {
      res.status(403).json({ error: 'Forbidden cross-site token request' });
      return;
    }

    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSessionEntry(sid);
    if (!sid || !session) {
      res.status(401).json({ error: 'Spotify session is not connected.' });
      return;
    }

    const scopes = session.scope.split(/\s+/).filter(Boolean);
    if (!scopes.includes('streaming')) {
      res.status(403).json({
        error: 'MISSING_STREAMING_SCOPE',
        message: 'Reconnect Spotify to grant permission for playback on this device.',
      });
      return;
    }

    const token = await ensureValidAccessToken(sid, session, false);
    if (!token) {
      res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
      res.status(401).json({ error: 'Spotify authorization expired.' });
      return;
    }

    const updated = getSessionEntry(sid);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      token,
      expiresAt: updated?.tokenExpiresAt ?? Date.now() + 3000_000,
    });
  });

  // 4. Logout endpoint (Origin-validated for SameSite=None CSRF defense)
  app.post('/api/auth/logout', (req, res) => {
    if (!isAllowedRequestOrigin(req.headers.origin, req.get('host'), req.protocol)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    deleteSessionEntry(sid);
    res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
    res.json({ ok: true });
  });

  // 5. Server-side Spotify Web API proxy so tokens never leave HttpOnly cookies
  app.use('/api/spotify/v1', async (req, res) => {
    const isRead = req.method === 'GET' || req.method === 'HEAD';
    if (!isRead && !isAllowedRequestOrigin(req.headers.origin, req.get('host'), req.protocol)) {
      res.status(403).json({ error: { message: 'Forbidden origin' } });
      return;
    }

    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getSessionEntry(sid);
    if (!sid || !session) {
      res.status(401).json({
        error: { status: 401, message: 'Spotify session is not connected.' },
      });
      return;
    }

    // Strict relative-path confinement to fixed https://api.spotify.com/v1 host
    const subPath = req.url.startsWith('/') ? req.url : `/${req.url}`;
    const targetUrl = `${SPOTIFY_API_BASE}${subPath}`;

    let accessToken = await ensureValidAccessToken(sid, session, false);
    if (!accessToken) {
      res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
      res.status(401).json({
        error: { status: 401, message: 'Spotify authorization expired.' },
      });
      return;
    }

    const forwardOnce = async (token: string): Promise<Response> => {
      const hasBody =
        !isRead &&
        req.body !== null &&
        req.body !== undefined &&
        typeof req.body === 'object' &&
        Object.keys(req.body).length > 0;
      return fetch(targetUrl, {
        method: req.method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        },
        body: hasBody ? JSON.stringify(req.body) : undefined,
      });
    };

    try {
      let spotifyRes = await forwardOnce(accessToken);

      if (spotifyRes.status === 401) {
        const refreshed = await ensureValidAccessToken(sid, session, true);
        if (refreshed) {
          spotifyRes = await forwardOnce(refreshed);
        } else {
          res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
        }
      }

      const retryAfter = spotifyRes.headers.get('Retry-After');
      if (retryAfter) {
        res.setHeader('Retry-After', retryAfter);
      }

      if (spotifyRes.status === 204) {
        res.status(204).end();
        return;
      }

      const text = await spotifyRes.text();
      res.status(spotifyRes.status);
      if (text) {
        res.setHeader('Content-Type', spotifyRes.headers.get('content-type') || 'application/json');
        res.send(text);
      } else {
        res.end();
      }
    } catch (err) {
      console.error('Spotify proxy error:', err);
      res.status(500).json({
        error: { status: 500, message: 'Unable to reach Spotify Web API right now.' },
      });
    }
  });

  // Google Drive API routes are mounted earlier (before express.json) to support raw uploads.

  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Everpages server running at http://0.0.0.0:${port}`);
  });
}

startServer();
