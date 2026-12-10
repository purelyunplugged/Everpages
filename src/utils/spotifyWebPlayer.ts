// Official Spotify Web Playback SDK loader and typed wrapper
// Allows Everpages itself (the user's browser/device) to act as a Spotify Connect playback device.

export interface SpotifyWebPlayerTrack {
  id: string | null;
  uri: string;
  name: string;
  duration_ms: number;
  artists: Array<{ name: string; uri: string }>;
  album: {
    name: string;
    uri: string;
    images: Array<{ url: string; width?: number; height?: number }>;
  };
}

export interface SpotifyWebPlayerState {
  paused: boolean;
  position: number;
  duration: number;
  track_window: {
    current_track: SpotifyWebPlayerTrack | null;
  };
}

export interface SpotifyPlayerInstance {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  activateElement: () => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  getCurrentState: () => Promise<SpotifyWebPlayerState | null>;
  addListener: {
    (event: 'ready', cb: (data: { device_id: string }) => void): void;
    (event: 'not_ready', cb: (data: { device_id: string }) => void): void;
    (event: 'player_state_changed', cb: (state: SpotifyWebPlayerState | null) => void): void;
    (
      event:
        | 'initialization_error'
        | 'authentication_error'
        | 'account_error'
        | 'playback_error',
      cb: (data: { message: string }) => void
    ): void;
  };
}

declare global {
  interface Window {
    Spotify?: {
      Player: new (opts: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => SpotifyPlayerInstance;
    };
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

const SDK_SCRIPT_SRC = 'https://sdk.scdn.co/spotify-player.js';

let sdkLoadPromise: Promise<boolean> | null = null;

export function loadSpotifyWebPlaybackSdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Spotify?.Player) return Promise.resolve(true);
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const prevCallback = window.onSpotifyWebPlaybackSDKReady;
    window.onSpotifyWebPlaybackSDKReady = () => {
      prevCallback?.();
      finish(Boolean(window.Spotify?.Player));
    };

    const existing = document.querySelector(`script[src="${SDK_SCRIPT_SRC}"]`);
    if (!existing) {
      const script = document.createElement('script');
      script.src = SDK_SCRIPT_SRC;
      script.async = true;
      script.onerror = () => {
        sdkLoadPromise = null;
        finish(false);
      };
      document.head.appendChild(script);
    }

    // Timeout safety so blocked scripts never hang initialization
    window.setTimeout(() => {
      if (!window.Spotify?.Player) {
        sdkLoadPromise = null;
        finish(false);
      }
    }, 10_000);
  });

  return sdkLoadPromise;
}
