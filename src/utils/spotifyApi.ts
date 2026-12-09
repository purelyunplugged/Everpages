// Official Spotify Web API (Personal Tier OpenAPI specification) client
// Source of truth: https://developer.spotify.com/reference/web-api/open-api-schema-personal.yaml

import {
  clearSpotifySession,
  getValidSpotifyAccessToken,
  refreshSpotifyAccessToken,
} from './spotifyAuth';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

export type SpotifyErrorKind =
  | 'QUOTA_EXCEEDED'
  | 'RATE_LIMITED'
  | 'NOT_AUTHORIZED'
  | 'USER_NOT_ALLOWED'
  | 'PREMIUM_REQUIRED'
  | 'MISSING_SCOPE'
  | 'NO_ACTIVE_DEVICE'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'UNAVAILABLE';

export class SpotifyApiError extends Error {
  status: number;
  kind: SpotifyErrorKind;
  reason: string | null;
  retryAfter: number | null;
  detail: string;

  constructor(
    message: string,
    opts: {
      status: number;
      kind: SpotifyErrorKind;
      reason?: string | null;
      retryAfter?: number | null;
      detail?: string;
    }
  ) {
    super(message);
    this.name = 'SpotifyApiError';
    this.status = opts.status;
    this.kind = opts.kind;
    this.reason = opts.reason ?? null;
    this.retryAfter = opts.retryAfter ?? null;
    this.detail = opts.detail ?? message;
  }
}

export interface SpotifyImage {
  url: string;
  height?: number | null;
  width?: number | null;
}

export interface SpotifyExternalUrls {
  spotify: string;
}

export interface SpotifyUserProfile {
  account_id?: string;
  display_name: string | null;
  external_urls: SpotifyExternalUrls;
  href: string;
  id: string;
  images: SpotifyImage[];
  uri: string;
}

export interface SpotifyArtistSummary {
  id: string;
  name: string;
  uri: string;
  href: string;
  external_urls: SpotifyExternalUrls;
  images?: SpotifyImage[];
  genres?: string[];
}

export interface SpotifyAlbumSummary {
  id: string;
  name: string;
  album_type?: string;
  total_tracks?: number;
  release_date?: string;
  images: SpotifyImage[];
  uri: string;
  href: string;
  external_urls: SpotifyExternalUrls;
  artists: SpotifyArtistSummary[];
}

export interface SpotifyTrack {
  id: string;
  name: string;
  uri: string;
  href: string;
  duration_ms: number;
  explicit?: boolean;
  track_number?: number;
  disc_number?: number;
  external_urls: SpotifyExternalUrls;
  artists: SpotifyArtistSummary[];
  album?: SpotifyAlbumSummary;
}

export interface SpotifyEpisode {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  external_urls: SpotifyExternalUrls;
  images?: SpotifyImage[];
  show?: {
    id: string;
    name: string;
    publisher?: string;
    images?: SpotifyImage[];
    external_urls: SpotifyExternalUrls;
  };
}

export interface SpotifyDevice {
  id: string | null;
  is_active: boolean;
  is_private_session: boolean;
  is_restricted: boolean;
  name: string;
  type: string;
  volume_percent: number | null;
  supports_volume?: boolean;
}

export interface SpotifyPlaybackState {
  is_playing: boolean;
  progress_ms: number | null;
  timestamp?: number;
  shuffle_state?: boolean;
  repeat_state?: 'off' | 'track' | 'context';
  currently_playing_type?: string;
  device?: SpotifyDevice;
  context?: {
    type: string;
    uri: string;
    external_urls: SpotifyExternalUrls;
  } | null;
  item: (SpotifyTrack & Partial<SpotifyEpisode> & { type?: 'track' | 'episode' }) | null;
}

export interface SpotifyPlaylistSummary {
  id: string;
  name: string;
  description: string | null;
  collaborative: boolean;
  public: boolean | null;
  images: SpotifyImage[];
  uri: string;
  external_urls: SpotifyExternalUrls;
  owner: {
    id: string;
    display_name: string | null;
    external_urls?: SpotifyExternalUrls;
  };
  items?: {
    total: number;
    href?: string;
  };
}

// Personal Feb 2026 schema: playlist items live under `items`, each entry wraps `item`
export interface SpotifyPlaylistItemEntry {
  added_at: string | null;
  is_local: boolean;
  item: (SpotifyTrack & { type?: 'track' | 'episode' }) | null;
}

export interface SpotifyPaged<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  next: string | null;
}

export interface SpotifyPlayHistoryEntry {
  track: SpotifyTrack;
  played_at: string;
}

export interface SpotifySearchResult {
  tracks?: SpotifyPaged<SpotifyTrack>;
  albums?: SpotifyPaged<SpotifyAlbumSummary>;
  artists?: SpotifyPaged<SpotifyArtistSummary>;
  playlists?: SpotifyPaged<SpotifyPlaylistSummary>;
}

// In-memory short-lived read cache (never persisted as training/catalog store; cleared on disconnect)
const readCache = new Map<string, { expiresAt: number; data: unknown }>();
let quotaBlockedUntil = 0;

export function clearSpotifyApiCache(): void {
  readCache.clear();
  quotaBlockedUntil = 0;
}

export function isQuotaBlocked(): boolean {
  return Date.now() < quotaBlockedUntil;
}

export function resetQuotaBlock(): void {
  quotaBlockedUntil = 0;
}

function readRetryAfterSeconds(response: Response): number | null {
  const raw = response.headers.get('Retry-After');
  if (!raw) return null;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function classify403Error(
  message: string,
  reason: string | null,
  isPlaybackControl: boolean
): { kind: SpotifyErrorKind; detail: string } {
  const lower = `${message} ${reason ?? ''}`.toLowerCase();

  if (reason === 'PREMIUM_REQUIRED' || lower.includes('premium')) {
    return {
      kind: 'PREMIUM_REQUIRED',
      detail:
        'Playback controls (Play, Pause, Next, Previous, Seek, Volume) require a Spotify Premium account and an active Spotify device.',
    };
  }
  if (lower.includes('scope') || lower.includes('insufficient client scope')) {
    return {
      kind: 'MISSING_SCOPE',
      detail:
        'This action requires an additional Spotify permission scope. Disconnect and reconnect your Spotify account to grant updated permissions.',
    };
  }
  if (isPlaybackControl) {
    return {
      kind: 'PREMIUM_REQUIRED',
      detail:
        'Spotify returned HTTP 403 for playback control. Controlling playback requires Spotify Premium on your account, or ensure your account is allowlisted on this Personal app and the app owner holds Premium.',
    };
  }
  return {
    kind: 'USER_NOT_ALLOWED',
    detail:
      'Spotify returned HTTP 403. For a Personal-tier Spotify app, verify that the app owner has Spotify Premium and that your Spotify email is added in User Management (up to 5 users).',
  };
}

async function requestSpotify<T>(
  endpointPath: string,
  options: {
    method?: 'GET' | 'PUT' | 'POST';
    body?: unknown;
    cacheTtlMs?: number;
    isPlaybackControl?: boolean;
    allowEmpty204?: boolean;
  } = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    cacheTtlMs = 0,
    isPlaybackControl = false,
    allowEmpty204 = false,
  } = options;

  if (isQuotaBlocked()) {
    throw new SpotifyApiError('Spotify API quota exceeded', {
      status: 429,
      kind: 'QUOTA_EXCEEDED',
      reason: 'QUOTA_EXCEEDED',
      detail:
        'Spotify API quota for this developer account has been temporarily exceeded. Automatic requests have paused to respect Spotify limits.',
    });
  }

  const url = `${SPOTIFY_API_BASE}${endpointPath}`;
  if (method === 'GET' && cacheTtlMs > 0) {
    const hit = readCache.get(url);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data as T;
    }
  }

  let token = await getValidSpotifyAccessToken();
  if (!token) {
    throw new SpotifyApiError('Spotify session expired or not connected', {
      status: 401,
      kind: 'NOT_AUTHORIZED',
      detail: 'Please connect or reauthorize your Spotify account.',
    });
  }

  const maxRateLimitRetries = 2;
  let refreshedOn401 = false;

  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new SpotifyApiError('Unable to reach Spotify right now', {
        status: 0,
        kind: 'UNAVAILABLE',
        detail:
          'Could not connect to Spotify Web API. Check your internet connection; the rest of Everpages remains available.',
      });
    }

    if (response.status === 204 && allowEmpty204) {
      return null as T;
    }

    // Handle 401 once via forced refresh
    if (response.status === 401 && !refreshedOn401) {
      refreshedOn401 = true;
      const freshToken = await refreshSpotifyAccessToken(true);
      if (freshToken) {
        token = freshToken;
        continue;
      }
      clearSpotifySession();
      throw new SpotifyApiError('Spotify authorization expired', {
        status: 401,
        kind: 'NOT_AUTHORIZED',
        detail: 'Your Spotify session could not be refreshed. Please sign in with Spotify again.',
      });
    }

    // Handle 429 rate limits and QUOTA_EXCEEDED per July 2026 Personal docs
    if (response.status === 429) {
      const retryAfter = readRetryAfterSeconds(response);
      const errBody = (await response.json().catch(() => ({}))) as {
        error?: { reason?: string; message?: string };
      };
      const reason = errBody.error?.reason ?? null;

      if (reason === 'QUOTA_EXCEEDED') {
        quotaBlockedUntil = Date.now() + 5 * 60_000;
        throw new SpotifyApiError('Spotify API quota exceeded', {
          status: 429,
          kind: 'QUOTA_EXCEEDED',
          reason,
          retryAfter,
          detail:
            'Spotify reported QUOTA_EXCEEDED for this Personal developer account. Automatic retries have been stopped—please wait before retrying.',
        });
      }

      if (attempt >= maxRateLimitRetries) {
        throw new SpotifyApiError('Rate limited by Spotify', {
          status: 429,
          kind: 'RATE_LIMITED',
          reason,
          retryAfter,
          detail: retryAfter
            ? `Spotify rate limit reached. Please wait about ${retryAfter} seconds before trying again.`
            : 'Spotify rate limit reached. Please wait a moment before trying again.',
        });
      }

      const waitSeconds = Math.min(Math.max(retryAfter ?? 2, 1), 10);
      await new Promise((r) => setTimeout(r, waitSeconds * 1000));
      continue;
    }

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as {
        error?: { message?: string; reason?: string; status?: number };
      };
      const msg = errBody.error?.message || `Spotify error (${response.status})`;
      const reason = errBody.error?.reason ?? null;

      if (response.status === 401) {
        clearSpotifySession();
        throw new SpotifyApiError(msg, {
          status: 401,
          kind: 'NOT_AUTHORIZED',
          reason,
          detail: 'Please sign in with Spotify again to refresh authorization.',
        });
      }

      if (response.status === 403) {
        const classified = classify403Error(msg, reason, isPlaybackControl);
        throw new SpotifyApiError(msg, {
          status: 403,
          kind: classified.kind,
          reason,
          detail: classified.detail,
        });
      }

      if (response.status === 404) {
        const isNoDevice =
          isPlaybackControl ||
          reason === 'NO_ACTIVE_DEVICE' ||
          msg.toLowerCase().includes('no active device') ||
          msg.toLowerCase().includes('device not found');
        throw new SpotifyApiError(msg, {
          status: 404,
          kind: isNoDevice ? 'NO_ACTIVE_DEVICE' : 'NOT_FOUND',
          reason,
          detail: isNoDevice
            ? 'No active Spotify device found. Open Spotify on your phone, computer, or speaker first, then try again.'
            : 'This Spotify resource was not found or its contents are restricted under Personal tier.',
        });
      }

      if (response.status === 400) {
        throw new SpotifyApiError(msg, {
          status: 400,
          kind: 'BAD_REQUEST',
          reason,
          detail: `Spotify could not process that request: ${msg}`,
        });
      }

      throw new SpotifyApiError(msg, {
        status: response.status,
        kind: 'UNAVAILABLE',
        reason,
        detail: `Spotify temporarily returned an error (${response.status}). Your Everpages scrapbooks are unaffected.`,
      });
    }

    const text = await response.text();
    const data = text ? (JSON.parse(text) as T) : (null as T);

    if (method === 'GET' && cacheTtlMs > 0) {
      readCache.set(url, { expiresAt: Date.now() + cacheTtlMs, data });
    }
    return data;
  }
}

export function fetchSpotifyProfile(): Promise<SpotifyUserProfile> {
  return requestSpotify<SpotifyUserProfile>('/me', { cacheTtlMs: 120_000 });
}

export function fetchPlaybackState(): Promise<SpotifyPlaybackState | null> {
  return requestSpotify<SpotifyPlaybackState | null>(
    '/me/player?additional_types=track,episode',
    { allowEmpty204: true }
  );
}

export function fetchAvailableDevices(): Promise<{ devices: SpotifyDevice[] }> {
  return requestSpotify<{ devices: SpotifyDevice[] }>('/me/player/devices', {
    cacheTtlMs: 10_000,
  });
}

export async function startOrResumePlayback(opts?: {
  contextUri?: string;
  uris?: string[];
  offsetPosition?: number;
  positionMs?: number;
  deviceId?: string;
}): Promise<void> {
  const qs = opts?.deviceId ? `?device_id=${encodeURIComponent(opts.deviceId)}` : '';
  const body: Record<string, unknown> = {};
  if (opts?.contextUri) body.context_uri = opts.contextUri;
  if (opts?.uris) body.uris = opts.uris;
  if (typeof opts?.offsetPosition === 'number') body.offset = { position: opts.offsetPosition };
  if (typeof opts?.positionMs === 'number') body.position_ms = opts.positionMs;

  await requestSpotify<void>(`/me/player/play${qs}`, {
    method: 'PUT',
    body: Object.keys(body).length > 0 ? body : undefined,
    isPlaybackControl: true,
    allowEmpty204: true,
  });
}

export async function pausePlayback(deviceId?: string): Promise<void> {
  const qs = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
  await requestSpotify<void>(`/me/player/pause${qs}`, {
    method: 'PUT',
    isPlaybackControl: true,
    allowEmpty204: true,
  });
}

export async function skipToNext(deviceId?: string): Promise<void> {
  const qs = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
  await requestSpotify<void>(`/me/player/next${qs}`, {
    method: 'POST',
    isPlaybackControl: true,
    allowEmpty204: true,
  });
}

export async function skipToPrevious(deviceId?: string): Promise<void> {
  const qs = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
  await requestSpotify<void>(`/me/player/previous${qs}`, {
    method: 'POST',
    isPlaybackControl: true,
    allowEmpty204: true,
  });
}

export async function seekPlayback(positionMs: number, deviceId?: string): Promise<void> {
  const params = new URLSearchParams({
    position_ms: String(Math.max(0, Math.round(positionMs))),
  });
  if (deviceId) params.set('device_id', deviceId);
  await requestSpotify<void>(`/me/player/seek?${params.toString()}`, {
    method: 'PUT',
    isPlaybackControl: true,
    allowEmpty204: true,
  });
}

export async function setPlaybackVolume(volumePercent: number, deviceId?: string): Promise<void> {
  const clamped = Math.max(0, Math.min(100, Math.round(volumePercent)));
  const params = new URLSearchParams({ volume_percent: String(clamped) });
  if (deviceId) params.set('device_id', deviceId);
  await requestSpotify<void>(`/me/player/volume?${params.toString()}`, {
    method: 'PUT',
    isPlaybackControl: true,
    allowEmpty204: true,
  });
}

export async function transferPlayback(deviceId: string, play = false): Promise<void> {
  await requestSpotify<void>('/me/player', {
    method: 'PUT',
    body: { device_ids: [deviceId], play },
    isPlaybackControl: true,
    allowEmpty204: true,
  });
}

export function fetchUserPlaylists(
  limit = 20,
  offset = 0
): Promise<SpotifyPaged<SpotifyPlaylistSummary>> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<SpotifyPaged<SpotifyPlaylistSummary>>(
    `/me/playlists?limit=${safeLimit}&offset=${offset}`,
    { cacheTtlMs: 90_000 }
  );
}

export function fetchPlaylistItems(
  playlistId: string,
  limit = 25,
  offset = 0
): Promise<SpotifyPaged<SpotifyPlaylistItemEntry>> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<SpotifyPaged<SpotifyPlaylistItemEntry>>(
    `/playlists/${encodeURIComponent(playlistId)}/items?limit=${safeLimit}&offset=${offset}`,
    { cacheTtlMs: 90_000 }
  );
}

export function fetchSavedTracks(
  limit = 20,
  offset = 0
): Promise<SpotifyPaged<{ added_at: string; track: SpotifyTrack }>> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<SpotifyPaged<{ added_at: string; track: SpotifyTrack }>>(
    `/me/tracks?limit=${safeLimit}&offset=${offset}`,
    { cacheTtlMs: 90_000 }
  );
}

export function fetchSavedAlbums(
  limit = 20,
  offset = 0
): Promise<SpotifyPaged<{ added_at: string; album: SpotifyAlbumSummary }>> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<SpotifyPaged<{ added_at: string; album: SpotifyAlbumSummary }>>(
    `/me/albums?limit=${safeLimit}&offset=${offset}`,
    { cacheTtlMs: 90_000 }
  );
}

export function fetchRecentlyPlayed(
  limit = 20
): Promise<{ items: SpotifyPlayHistoryEntry[] }> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<{ items: SpotifyPlayHistoryEntry[] }>(
    `/me/player/recently-played?limit=${safeLimit}`,
    { cacheTtlMs: 45_000 }
  );
}

export function fetchFollowedArtists(
  limit = 20
): Promise<{ artists: { items: SpotifyArtistSummary[]; total: number } }> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<{ artists: { items: SpotifyArtistSummary[]; total: number } }>(
    `/me/following?type=artist&limit=${safeLimit}`,
    { cacheTtlMs: 120_000 }
  );
}

export function fetchAlbumTracks(
  albumId: string,
  limit = 25
): Promise<SpotifyPaged<SpotifyTrack>> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<SpotifyPaged<SpotifyTrack>>(
    `/albums/${encodeURIComponent(albumId)}/tracks?limit=${safeLimit}`,
    { cacheTtlMs: 120_000 }
  );
}

export function fetchArtistAlbums(
  artistId: string,
  limit = 10
): Promise<SpotifyPaged<SpotifyAlbumSummary>> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  return requestSpotify<SpotifyPaged<SpotifyAlbumSummary>>(
    `/artists/${encodeURIComponent(artistId)}/albums?limit=${safeLimit}`,
    { cacheTtlMs: 120_000 }
  );
}

export function fetchTrackDetails(trackId: string): Promise<SpotifyTrack> {
  return requestSpotify<SpotifyTrack>(`/tracks/${encodeURIComponent(trackId)}`, {
    cacheTtlMs: 120_000,
  });
}

// Personal OpenAPI spec enforces limit between 1 and 10
export function searchSpotifyCatalog(
  query: string,
  types: Array<'track' | 'album' | 'artist' | 'playlist'> = ['track', 'album', 'artist', 'playlist'],
  limit = 10
): Promise<SpotifySearchResult> {
  const safeLimit = Math.max(1, Math.min(10, limit));
  const params = new URLSearchParams({
    q: query.slice(0, 250),
    type: types.join(','),
    limit: String(safeLimit),
  });
  return requestSpotify<SpotifySearchResult>(`/search?${params.toString()}`, {
    cacheTtlMs: 60_000,
  });
}
