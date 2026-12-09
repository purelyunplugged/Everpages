// Spotify OAuth 2.0 Authorization Code with PKCE for Personal Tier Web API
// Follows https://developer.spotify.com/personal/documentation/web-api/tutorials/user-authorization-with-pkce

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

// Minimal scopes strictly matched to implemented Personal-tier endpoints
export const SPOTIFY_SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'user-read-recently-played',
  'playlist-read-private',
  'user-library-read',
  'user-follow-read',
].join(' ');

const PKCE_KEY = 'everpages_spotify_pkce_v1';
const TOKENS_KEY = 'everpages_spotify_tokens_v1';
const PENDING_CALLBACK_KEY = 'everpages_spotify_pending_callback';
const EXPIRY_MARGIN_MS = 60_000;

export interface SpotifyConfigStatus {
  configured: boolean;
  clientId: string;
  redirectUri: string;
}

interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scope: string;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  scope?: string;
  expires_in: number;
  refresh_token?: string;
}

interface PkcePendingState {
  verifier: string;
  state: string;
  redirectUri: string;
  clientId: string;
}

let cachedClientId: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

function randomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function getSpotifyRedirectUri(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/spotify-callback`;
}

export async function resolveSpotifyConfig(): Promise<SpotifyConfigStatus> {
  const envClientId =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_SPOTIFY_CLIENT_ID?.trim() || '';

  if (envClientId) {
    cachedClientId = envClientId;
    return {
      configured: true,
      clientId: envClientId,
      redirectUri: getSpotifyRedirectUri(),
    };
  }

  try {
    const res = await fetch('/api/spotify/config', { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as { configured?: boolean; clientId?: string };
      const clientId = (json.clientId || '').trim();
      if (clientId) {
        cachedClientId = clientId;
        return {
          configured: true,
          clientId,
          redirectUri: getSpotifyRedirectUri(),
        };
      }
    }
  } catch {
    // Offline or standalone Vite preview without server route
  }

  return {
    configured: false,
    clientId: cachedClientId || '',
    redirectUri: getSpotifyRedirectUri(),
  };
}

function readStoredTokens(): StoredTokens | null {
  try {
    const raw = window.sessionStorage.getItem(TOKENS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTokens>;
    if (!parsed.accessToken || !parsed.refreshToken || typeof parsed.expiresAt !== 'number') {
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAt: parsed.expiresAt,
      scope: parsed.scope || '',
    };
  } catch {
    return null;
  }
}

function saveStoredTokens(resp: TokenResponse, fallbackRefreshToken: string): StoredTokens {
  const next: StoredTokens = {
    accessToken: resp.access_token,
    refreshToken: resp.refresh_token || fallbackRefreshToken,
    expiresAt: Date.now() + resp.expires_in * 1000,
    scope: resp.scope || SPOTIFY_SCOPES,
  };
  window.sessionStorage.setItem(TOKENS_KEY, JSON.stringify(next));
  return next;
}

export function clearSpotifySession(): void {
  try {
    window.sessionStorage.removeItem(TOKENS_KEY);
    window.sessionStorage.removeItem(PKCE_KEY);
    window.sessionStorage.removeItem(PENDING_CALLBACK_KEY);
  } catch {
    // ignore
  }
}

export function hasStoredSpotifySession(): boolean {
  return readStoredTokens() !== null;
}

export function getGrantedSpotifyScopes(): string[] {
  const tokens = readStoredTokens();
  if (!tokens?.scope) return [];
  return tokens.scope.split(/\s+/).filter(Boolean);
}

async function postTokenForm(body: Record<string, string>): Promise<Response> {
  return fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  });
}

export async function refreshSpotifyAccessToken(force = false): Promise<string | null> {
  const current = readStoredTokens();
  if (!current) return null;

  if (!force && current.expiresAt - EXPIRY_MARGIN_MS > Date.now()) {
    return current.accessToken;
  }

  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const cfg = await resolveSpotifyConfig();
      const clientId = cfg.clientId || cachedClientId;
      if (!clientId) {
        clearSpotifySession();
        return null;
      }

      const res = await postTokenForm({
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: current.refreshToken,
      });

      if (!res.ok) {
        clearSpotifySession();
        return null;
      }

      const json = (await res.json()) as TokenResponse;
      const saved = saveStoredTokens(json, current.refreshToken);
      return saved.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function getValidSpotifyAccessToken(): Promise<string | null> {
  return refreshSpotifyAccessToken(false);
}

export async function exchangeSpotifyCode(
  code: string,
  state: string | null
): Promise<{ ok: true } | { ok: false; error: string }> {
  let pending: PkcePendingState | null = null;
  try {
    const raw = window.sessionStorage.getItem(PKCE_KEY);
    if (raw) pending = JSON.parse(raw) as PkcePendingState;
  } catch {
    pending = null;
  }
  window.sessionStorage.removeItem(PKCE_KEY);

  if (!pending || !pending.verifier || !pending.state || state !== pending.state) {
    return {
      ok: false,
      error: 'Spotify sign-in state could not be verified. Please try connecting again.',
    };
  }

  try {
    const res = await postTokenForm({
      client_id: pending.clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: pending.redirectUri,
      code_verifier: pending.verifier,
    });

    if (!res.ok) {
      return {
        ok: false,
        error:
          'Could not complete Spotify authorization. Verify that the exact Redirect URI is saved in your Spotify Developer Dashboard.',
      };
    }

    const json = (await res.json()) as TokenResponse;
    if (!json.access_token || !json.refresh_token) {
      return {
        ok: false,
        error: 'Spotify did not return the expected session tokens.',
      };
    }

    saveStoredTokens(json, json.refresh_token);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Network error while exchanging Spotify authorization code.',
    };
  }
}

export async function startSpotifyPkcePopupAuth(
  clientId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const redirectUri = getSpotifyRedirectUri();
  const verifier = randomString(64);
  const state = randomString(24);
  const codeChallenge = await sha256Base64Url(verifier);

  const pending: PkcePendingState = {
    verifier,
    state,
    redirectUri,
    clientId,
  };
  window.sessionStorage.setItem(PKCE_KEY, JSON.stringify(pending));

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    state,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    scope: SPOTIFY_SCOPES,
  });

  const authUrl = `${AUTHORIZE_URL}?${params.toString()}`;
  const popup = window.open(
    authUrl,
    'everpages_spotify_oauth',
    'width=540,height=720,menubar=no,toolbar=no,status=no'
  );

  if (!popup) {
    window.sessionStorage.removeItem(PKCE_KEY);
    return {
      ok: false,
      error:
        'The Spotify sign-in popup was blocked by your browser. Please allow popups for Everpages and click Connect Spotify again.',
    };
  }

  return await new Promise((resolve) => {
    let settled = false;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedCheck);
      window.clearTimeout(timeoutId);
    };

    const onMessage = async (event: MessageEvent) => {
      if (settled) return;
      const origin = event.origin;
      const allowed =
        origin === window.location.origin ||
        origin.endsWith('.run.app') ||
        origin.includes('127.0.0.1');
      if (!allowed) return;
      const data = event.data as
        | { type?: string; code?: string | null; state?: string | null; error?: string | null }
        | undefined;
      if (!data || data.type !== 'EVERPAGES_SPOTIFY_CALLBACK') return;

      settled = true;
      cleanup();

      if (data.error) {
        window.sessionStorage.removeItem(PKCE_KEY);
        resolve({
          ok: false,
          error:
            data.error === 'access_denied'
              ? 'Spotify sign-in was cancelled before granting access.'
              : `Spotify returned an authorization error (${data.error}).`,
        });
        return;
      }

      if (!data.code) {
        window.sessionStorage.removeItem(PKCE_KEY);
        resolve({
          ok: false,
          error: 'Spotify did not return an authorization code.',
        });
        return;
      }

      const result = await exchangeSpotifyCode(data.code, data.state ?? null);
      resolve(result);
    };

    window.addEventListener('message', onMessage);

    const closedCheck = window.setInterval(() => {
      if (settled) return;
      if (popup.closed) {
        window.setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          window.sessionStorage.removeItem(PKCE_KEY);
          resolve({
            ok: false,
            error: 'The Spotify authorization window was closed before signing in.',
          });
        }, 450);
      }
    }, 500);

    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      window.sessionStorage.removeItem(PKCE_KEY);
      resolve({
        ok: false,
        error: 'Spotify authorization timed out. Please try connecting again.',
      });
    }, 180_000);
  });
}

export async function consumePendingSameTabCallback(): Promise<{
  handled: boolean;
  ok?: boolean;
  error?: string;
}> {
  try {
    const raw = window.sessionStorage.getItem(PENDING_CALLBACK_KEY);
    if (!raw) return { handled: false };
    window.sessionStorage.removeItem(PENDING_CALLBACK_KEY);
    const data = JSON.parse(raw) as {
      code?: string | null;
      state?: string | null;
      error?: string | null;
    };
    if (data.error || !data.code) {
      return {
        handled: true,
        ok: false,
        error: data.error
          ? `Spotify authorization declined (${data.error}).`
          : 'Missing Spotify authorization code.',
      };
    }
    const res = await exchangeSpotifyCode(data.code, data.state ?? null);
    return res.ok ? { handled: true, ok: true } : { handled: true, ok: false, error: res.error };
  } catch {
    return { handled: false };
  }
}
