import crypto from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 5000;

export interface PendingStateEntry {
  nonceHash: string;
  codeVerifier?: string;
  expiresAt: number;
}

export interface SpotifySessionEntry {
  accessToken: string;
  refreshToken?: string;
  tokenExpiresAt: number;
  expiresAt: number;
  scope: string;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, SpotifySessionEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(
  originHeader: string | undefined,
  requestHost?: string,
  requestProtocol?: string
): boolean {
  if (!originHeader) return false;
  if (originHeader === getExpectedOrigin()) return true;
  if (requestHost) {
    const proto = requestProtocol === 'http' ? 'http' : 'https';
    if (originHeader === `${proto}://${requestHost}`) return true;
    if (requestHost.startsWith('localhost') || requestHost.startsWith('127.0.0.1')) {
      if (
        originHeader === `http://${requestHost}` ||
        originHeader === `https://${requestHost}`
      ) {
        return true;
      }
    }
  }
  return false;
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(48).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  return { codeVerifier, codeChallenge };
}

export function createOAuthState(codeVerifier?: string): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    codeVerifier,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export type ConsumeStateResult =
  | { valid: true; codeVerifier?: string }
  | {
      valid: false;
      reason: 'missing_params' | 'missing_cookie' | 'unknown_state' | 'expired' | 'nonce_mismatch';
    };

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): ConsumeStateResult {
  if (!incomingState) return { valid: false, reason: 'missing_params' };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false, reason: 'unknown_state' };
  if (!cookieNonce) {
    pendingStates.delete(incomingState);
    return { valid: false, reason: 'missing_cookie' };
  }
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return { valid: false, reason: 'expired' };

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  const match =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);

  return match
    ? { valid: true, codeVerifier: entry.codeVerifier }
    : { valid: false, reason: 'nonce_mismatch' };
}

export function saveSessionEntry(
  sessionId: string,
  data: Omit<SpotifySessionEntry, 'expiresAt'>
): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, {
    ...data,
    expiresAt: now + SESSION_TTL_MS,
  });
}

export function getSessionEntry(sessionId: string | undefined): SpotifySessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteSessionEntry(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Spotify connected! This window should close automatically.'
    : errorMessage ||
      'Spotify authorization could not be completed. You can close this window and try again.';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Everpages Radio — Spotify Authorization</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #FBF4EC;
        color: #633F34;
        font-family: Georgia, serif;
        text-align: center;
        padding: 24px;
      }
      .card {
        max-width: 420px;
        background: #F5E6D4;
        border: 1px solid rgba(99, 63, 52, 0.25);
        border-radius: 16px;
        padding: 28px 24px;
      }
      h1 {
        margin: 0 0 10px;
        font-size: 20px;
        color: #5B0435;
      }
      p {
        margin: 0 0 14px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 13px;
        line-height: 1.55;
      }
      a {
        display: inline-block;
        padding: 8px 14px;
        border-radius: 10px;
        background: #5B0435;
        color: #FBF4EC;
        text-decoration: none;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 12px;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Everpages Radio</h1>
      <p>${escapeHtml(statusText)}</p>
      ${!success ? '<a href="/">Return to Everpages</a>' : ''}
    </div>
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else if (msg.type === 'OAUTH_AUTH_SUCCESS') {
          window.location.href = '/';
        }
      })();
    </script>
  </body>
</html>`;
}
