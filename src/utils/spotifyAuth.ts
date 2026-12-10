// Spotify OAuth 2.0 Authorization Code client for AI Studio preview iframe
// Communicates strictly via same-origin server endpoints and HttpOnly SameSite=None cookies.

export interface SpotifyConfigStatus {
  configured: boolean;
  hasSecret: boolean;
  canStreamInBrowser: boolean;
  appUrl: string;
  redirectUri: string;
}

export interface SpotifyAuthStatus extends SpotifyConfigStatus {
  connected: boolean;
  scopes: string[];
}

export function getSpotifyRedirectUri(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/auth/callback`;
}

export function isTrustedOAuthOrigin(origin: string): boolean {
  return typeof window !== 'undefined' && origin === window.location.origin;
}

export async function fetchSpotifyAuthStatus(): Promise<SpotifyAuthStatus> {
  const fallbackOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const fallbackUri = getSpotifyRedirectUri();
  try {
    const res = await fetch('/api/auth/status', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        connected: false,
        configured: false,
        hasSecret: false,
        canStreamInBrowser: false,
        appUrl: fallbackOrigin,
        redirectUri: fallbackUri,
        scopes: [],
      };
    }
    const json = (await res.json()) as Partial<SpotifyAuthStatus>;
    return {
      connected: Boolean(json.connected),
      configured: Boolean(json.configured),
      hasSecret: Boolean(json.hasSecret),
      canStreamInBrowser: Boolean(json.canStreamInBrowser),
      appUrl: json.appUrl || fallbackOrigin,
      redirectUri: json.redirectUri || fallbackUri,
      scopes: Array.isArray(json.scopes) ? json.scopes : [],
    };
  } catch {
    return {
      connected: false,
      configured: false,
      hasSecret: false,
      canStreamInBrowser: false,
      appUrl: fallbackOrigin,
      redirectUri: fallbackUri,
      scopes: [],
    };
  }
}

export async function fetchSpotifySdkToken(): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/sdk-token', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { token?: string };
    return json.token || null;
  } catch {
    return null;
  }
}

export async function disconnectSpotifySession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Ignore transient logout network errors
  }
}

export async function startSpotifyPopupAuth(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  // Open popup synchronously inside the user's click gesture BEFORE awaiting /api/auth/url
  // so Safari, Firefox, and Chrome inside cross-origin iframes never block the popup.
  const popup = window.open(
    'about:blank',
    `everpages_spotify_oauth_${Date.now()}`,
    'width=560,height=720,menubar=no,toolbar=no,status=no'
  );

  if (!popup) {
    return {
      ok: false,
      error:
        'The Spotify sign-in popup was blocked by your browser. Please allow popups for this site and click Connect Spotify again.',
    };
  }

  let authorizeUrl = '';
  try {
    const res = await fetch('/api/auth/url', {
      credentials: 'include',
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !json.url) {
      try {
        popup.close();
      } catch {
        // Ignore close error
      }
      return {
        ok: false,
        error:
          json.error ||
          'Spotify is not configured yet. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in AI Studio Secrets.',
      };
    }
    authorizeUrl = json.url;
  } catch {
    try {
      popup.close();
    } catch {
      // Ignore close error
    }
    return {
      ok: false,
      error: 'Unable to reach the Everpages server to start Spotify sign-in.',
    };
  }

  try {
    popup.location.replace(authorizeUrl);
  } catch {
    popup.location.href = authorizeUrl;
  }

  return await new Promise((resolve) => {
    let settled = false;
    let closedCheck = 0;
    let timeoutId = 0;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedCheck);
      window.clearTimeout(timeoutId);
    };

    const onMessage = (event: MessageEvent) => {
      if (settled) return;
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (event.source !== popup) return;

      const data = event.data as { type?: string; error?: string } | undefined;
      if (!data) return;

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        settled = true;
        cleanup();
        resolve({ ok: true });
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        settled = true;
        cleanup();
        resolve({
          ok: false,
          error: data.error || 'Spotify authorization could not be completed.',
        });
      }
    };

    window.addEventListener('message', onMessage);

    // Poll popup.closed in case user closes manually or COOP severed window.opener
    closedCheck = window.setInterval(() => {
      if (settled) return;
      if (!popup.closed) return;

      window.clearInterval(closedCheck);
      // Give any in-flight postMessage or Set-Cookie commit a moment before resolving
      window.setTimeout(async () => {
        if (settled) return;
        const status = await fetchSpotifyAuthStatus();
        if (settled) return;
        settled = true;
        cleanup();
        if (status.connected) {
          resolve({ ok: true });
        } else {
          resolve({
            ok: false,
            error:
              'The Spotify authorization window closed before completing sign-in. Make sure your Callback URL is saved in your Spotify Developer Dashboard and third-party cookies are allowed (or open Everpages in its own tab).',
          });
        }
      }, 450);
    }, 500);

    timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        error: 'Spotify authorization timed out. Please try connecting again.',
      });
    }, 180_000);
  });
}
