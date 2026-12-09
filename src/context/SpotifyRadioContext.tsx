import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  SpotifyApiError,
  SpotifyDevice,
  SpotifyPlaybackState,
  SpotifyUserProfile,
  clearSpotifyApiCache,
  fetchAvailableDevices,
  fetchPlaybackState,
  fetchSpotifyProfile,
  isQuotaBlocked,
  pausePlayback,
  resetQuotaBlock,
  seekPlayback,
  setPlaybackVolume,
  skipToNext,
  skipToPrevious,
  startOrResumePlayback,
  transferPlayback,
} from '../utils/spotifyApi';
import {
  SpotifyConfigStatus,
  clearSpotifySession,
  consumePendingSameTabCallback,
  getSpotifyRedirectUri,
  hasStoredSpotifySession,
  resolveSpotifyConfig,
  startSpotifyPkcePopupAuth,
} from '../utils/spotifyAuth';

export type RadioUiStatus =
  | 'NOT_CONNECTED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'PLAYING'
  | 'PAUSED'
  | 'PREMIUM_REQUIRED'
  | 'NOT_AUTHORIZED'
  | 'USER_NOT_ALLOWED'
  | 'QUOTA_EXCEEDED'
  | 'SPOTIFY_UNAVAILABLE';

export interface RadioNotice {
  status: RadioUiStatus;
  title: string;
  message: string;
}

interface SpotifyRadioContextValue {
  config: SpotifyConfigStatus;
  uiStatus: RadioUiStatus;
  notice: RadioNotice | null;
  clearNotice: () => void;
  profile: SpotifyUserProfile | null;
  playback: SpotifyPlaybackState | null;
  liveProgressMs: number;
  devices: SpotifyDevice[];
  connectSpotify: () => Promise<void>;
  disconnectSpotify: () => void;
  refreshNow: (userInitiated?: boolean) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  playItem: (opts: { contextUri?: string; uris?: string[]; offsetPosition?: number }) => Promise<void>;
  nextTrack: () => Promise<void>;
  previousTrack: () => Promise<void>;
  seekTo: (positionMs: number) => Promise<void>;
  changeVolume: (volumePercent: number) => Promise<void>;
  selectDevice: (deviceId: string) => Promise<void>;
  handleApiError: (err: unknown) => void;
}

const SpotifyRadioContext = createContext<SpotifyRadioContextValue | null>(null);

export const SpotifyRadioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<SpotifyConfigStatus>({
    configured: false,
    clientId: '',
    redirectUri: typeof window !== 'undefined' ? getSpotifyRedirectUri() : '',
  });
  const [connecting, setConnecting] = useState(false);
  const [hasSession, setHasSession] = useState<boolean>(() =>
    typeof window !== 'undefined' ? hasStoredSpotifySession() : false
  );
  const [profile, setProfile] = useState<SpotifyUserProfile | null>(null);
  const [playback, setPlayback] = useState<SpotifyPlaybackState | null>(null);
  const [liveProgressMs, setLiveProgressMs] = useState<number>(0);
  const [devices, setDevices] = useState<SpotifyDevice[]>([]);
  const [notice, setNotice] = useState<RadioNotice | null>(null);
  const [terminalStatus, setTerminalStatus] = useState<RadioUiStatus | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleApiError = useCallback((err: unknown) => {
    if (!mountedRef.current) return;
    if (err instanceof SpotifyApiError) {
      if (err.kind === 'QUOTA_EXCEEDED') {
        setTerminalStatus('QUOTA_EXCEEDED');
        setNotice({
          status: 'QUOTA_EXCEEDED',
          title: 'Spotify API Quota Exceeded',
          message: err.detail,
        });
        return;
      }
      if (err.kind === 'NOT_AUTHORIZED') {
        setHasSession(false);
        setProfile(null);
        setPlayback(null);
        setTerminalStatus('NOT_AUTHORIZED');
        setNotice({
          status: 'NOT_AUTHORIZED',
          title: 'Authorization Needed',
          message: err.detail,
        });
        return;
      }
      if (err.kind === 'USER_NOT_ALLOWED') {
        setTerminalStatus('USER_NOT_ALLOWED');
        setNotice({
          status: 'USER_NOT_ALLOWED',
          title: 'Access Restricted (HTTP 403)',
          message: err.detail,
        });
        return;
      }
      if (err.kind === 'PREMIUM_REQUIRED') {
        setNotice({
          status: 'PREMIUM_REQUIRED',
          title: 'Spotify Premium Required for Playback Control',
          message: err.detail,
        });
        return;
      }
      if (err.kind === 'MISSING_SCOPE') {
        setNotice({
          status: 'NOT_AUTHORIZED',
          title: 'Permission Scope Needed',
          message: err.detail,
        });
        return;
      }
      if (err.kind === 'NO_ACTIVE_DEVICE') {
        setNotice({
          status: 'CONNECTED',
          title: 'No Active Spotify Device',
          message: err.detail,
        });
        return;
      }
      if (err.kind === 'UNAVAILABLE') {
        setTerminalStatus('SPOTIFY_UNAVAILABLE');
        setNotice({
          status: 'SPOTIFY_UNAVAILABLE',
          title: 'Spotify Temporarily Unavailable',
          message: err.detail,
        });
        return;
      }
      setNotice({
        status: 'CONNECTED',
        title: 'Spotify Notice',
        message: err.detail,
      });
      return;
    }

    setNotice({
      status: 'SPOTIFY_UNAVAILABLE',
      title: 'Spotify Connection Issue',
      message: 'Could not complete Spotify request. Your Everpages scrapbooks continue working normally.',
    });
  }, []);

  const syncAll = useCallback(
    async (loadProfileAndDevices = false) => {
      if (!hasStoredSpotifySession() || isQuotaBlocked()) return;
      try {
        const tasks: Promise<unknown>[] = [fetchPlaybackState()];
        if (loadProfileAndDevices) {
          tasks.push(fetchSpotifyProfile(), fetchAvailableDevices());
        }
        const results = await Promise.allSettled(tasks);

        if (!mountedRef.current) return;

        const pbRes = results[0];
        if (pbRes.status === 'fulfilled') {
          const pb = pbRes.value as SpotifyPlaybackState | null;
          setPlayback(pb);
          setLiveProgressMs(pb?.progress_ms ?? 0);
          setTerminalStatus(null);
        } else {
          handleApiError(pbRes.reason);
          return;
        }

        if (loadProfileAndDevices) {
          const profRes = results[1];
          const devRes = results[2];
          if (profRes?.status === 'fulfilled') {
            setProfile(profRes.value as SpotifyUserProfile);
          } else if (profRes?.status === 'rejected') {
            handleApiError(profRes.reason);
          }
          if (devRes?.status === 'fulfilled') {
            setDevices(((devRes.value as { devices: SpotifyDevice[] })?.devices) || []);
          }
        }
      } catch (err) {
        handleApiError(err);
      }
    },
    [handleApiError]
  );

  // Initial config + session hydration (NEVER auto-starts playback!)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cfg = await resolveSpotifyConfig();
      if (cancelled) return;
      setConfig(cfg);

      const cbRes = await consumePendingSameTabCallback();
      if (cancelled) return;
      if (cbRes.handled) {
        if (cbRes.ok) {
          setHasSession(true);
          setTerminalStatus(null);
          setNotice(null);
        } else {
          setNotice({
            status: 'NOT_AUTHORIZED',
            title: 'Spotify Authorization Incomplete',
            message: cbRes.error || 'Please try connecting Spotify again.',
          });
        }
      }

      if (hasStoredSpotifySession()) {
        setHasSession(true);
        await syncAll(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [syncAll]);

  // Bounded playback state polling while connected (paused if hidden or QUOTA_EXCEEDED)
  useEffect(() => {
    if (!hasSession || terminalStatus === 'QUOTA_EXCEEDED' || terminalStatus === 'NOT_AUTHORIZED') {
      return;
    }
    const intervalMs = playback?.is_playing ? 6000 : 18000;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isQuotaBlocked()) {
        syncAll(false);
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [hasSession, playback?.is_playing, terminalStatus, syncAll]);

  // Smooth local progress ticker ONLY when Spotify confirmed playback is active
  useEffect(() => {
    if (!playback?.is_playing || !playback.item) return;
    const duration = playback.item.duration_ms ?? 0;
    const id = window.setInterval(() => {
      setLiveProgressMs((prev) => {
        if (duration <= 0) return prev + 500;
        return Math.min(duration, prev + 500);
      });
    }, 500);
    return () => window.clearInterval(id);
  }, [playback?.is_playing, playback?.item]);

  const connectSpotify = useCallback(async () => {
    setNotice(null);
    setTerminalStatus(null);
    const cfg = await resolveSpotifyConfig();
    setConfig(cfg);

    if (!cfg.configured || !cfg.clientId) {
      setNotice({
        status: 'NOT_CONNECTED',
        title: 'Spotify Client ID Required',
        message:
          'Set VITE_SPOTIFY_CLIENT_ID (or SPOTIFY_CLIENT_ID) in AI Studio Secrets / environment variables, and add the exact Redirect URI in your Spotify Developer Dashboard.',
      });
      return;
    }

    setConnecting(true);
    try {
      const result = await startSpotifyPkcePopupAuth(cfg.clientId);
      if (!mountedRef.current) return;
      if (!result.ok) {
        setNotice({
          status: 'NOT_AUTHORIZED',
          title: 'Spotify Sign-In Incomplete',
          message: result.error,
        });
        return;
      }
      clearSpotifyApiCache();
      resetQuotaBlock();
      setHasSession(true);
      setTerminalStatus(null);
      await syncAll(true);
    } finally {
      if (mountedRef.current) setConnecting(false);
    }
  }, [syncAll]);

  const disconnectSpotify = useCallback(() => {
    clearSpotifySession();
    clearSpotifyApiCache();
    setHasSession(false);
    setProfile(null);
    setPlayback(null);
    setDevices([]);
    setLiveProgressMs(0);
    setTerminalStatus(null);
    setNotice(null);
  }, []);

  const refreshNow = useCallback(
    async (userInitiated = true) => {
      if (userInitiated) {
        clearSpotifyApiCache();
        if (terminalStatus === 'QUOTA_EXCEEDED' && !isQuotaBlocked()) {
          resetQuotaBlock();
          setTerminalStatus(null);
          setNotice(null);
        }
      }
      await syncAll(true);
    },
    [syncAll, terminalStatus]
  );

  const togglePlayPause = useCallback(async () => {
    if (!hasSession) {
      setNotice({
        status: 'NOT_CONNECTED',
        title: 'Connect Spotify First',
        message: 'Sign in with Spotify to read or control playback on your active Spotify device.',
      });
      return;
    }
    try {
      const targetDevice = playback?.device?.id || devices.find((d) => d.is_active)?.id || undefined;
      if (playback?.is_playing) {
        await pausePlayback(targetDevice);
      } else {
        await startOrResumePlayback({ deviceId: targetDevice });
      }
      setNotice(null);
      window.setTimeout(() => {
        syncAll(true);
      }, 450);
    } catch (err) {
      handleApiError(err);
    }
  }, [hasSession, playback, devices, syncAll, handleApiError]);

  const playItem = useCallback(
    async (opts: { contextUri?: string; uris?: string[]; offsetPosition?: number }) => {
      if (!hasSession) {
        setNotice({
          status: 'NOT_CONNECTED',
          title: 'Connect Spotify First',
          message: 'Connect your Spotify account to send music to your active Spotify device.',
        });
        return;
      }
      try {
        const activeDevice =
          playback?.device?.id ||
          devices.find((d) => d.is_active)?.id ||
          devices[0]?.id ||
          undefined;
        await startOrResumePlayback({
          ...opts,
          deviceId: activeDevice,
        });
        setNotice(null);
        window.setTimeout(() => {
          syncAll(true);
        }, 550);
      } catch (err) {
        handleApiError(err);
      }
    },
    [hasSession, playback, devices, syncAll, handleApiError]
  );

  const nextTrack = useCallback(async () => {
    try {
      const targetDevice = playback?.device?.id || undefined;
      await skipToNext(targetDevice);
      setNotice(null);
      window.setTimeout(() => syncAll(false), 450);
    } catch (err) {
      handleApiError(err);
    }
  }, [playback?.device?.id, syncAll, handleApiError]);

  const previousTrack = useCallback(async () => {
    try {
      const targetDevice = playback?.device?.id || undefined;
      await skipToPrevious(targetDevice);
      setNotice(null);
      window.setTimeout(() => syncAll(false), 450);
    } catch (err) {
      handleApiError(err);
    }
  }, [playback?.device?.id, syncAll, handleApiError]);

  const seekTo = useCallback(
    async (positionMs: number) => {
      try {
        const targetDevice = playback?.device?.id || undefined;
        await seekPlayback(positionMs, targetDevice);
        setLiveProgressMs(positionMs);
        setNotice(null);
        window.setTimeout(() => syncAll(false), 400);
      } catch (err) {
        handleApiError(err);
      }
    },
    [playback?.device?.id, syncAll, handleApiError]
  );

  const changeVolume = useCallback(
    async (volumePercent: number) => {
      try {
        const targetDevice = playback?.device?.id || undefined;
        await setPlaybackVolume(volumePercent, targetDevice);
        setNotice(null);
        setPlayback((prev) =>
          prev && prev.device
            ? { ...prev, device: { ...prev.device, volume_percent: volumePercent } }
            : prev
        );
      } catch (err) {
        handleApiError(err);
      }
    },
    [playback?.device?.id, handleApiError]
  );

  const selectDevice = useCallback(
    async (deviceId: string) => {
      try {
        await transferPlayback(deviceId, Boolean(playback?.is_playing));
        setNotice(null);
        window.setTimeout(() => syncAll(true), 600);
      } catch (err) {
        handleApiError(err);
      }
    },
    [playback?.is_playing, syncAll, handleApiError]
  );

  const uiStatus: RadioUiStatus = useMemo(() => {
    if (connecting) return 'CONNECTING';
    if (terminalStatus) return terminalStatus;
    if (!hasSession) return 'NOT_CONNECTED';
    if (playback?.is_playing) return 'PLAYING';
    if (playback?.item) return 'PAUSED';
    return 'CONNECTED';
  }, [connecting, terminalStatus, hasSession, playback?.is_playing, playback?.item]);

  const value = useMemo<SpotifyRadioContextValue>(
    () => ({
      config,
      uiStatus,
      notice,
      clearNotice: () => setNotice(null),
      profile,
      playback,
      liveProgressMs,
      devices,
      connectSpotify,
      disconnectSpotify,
      refreshNow,
      togglePlayPause,
      playItem,
      nextTrack,
      previousTrack,
      seekTo,
      changeVolume,
      selectDevice,
      handleApiError,
    }),
    [
      config,
      uiStatus,
      notice,
      profile,
      playback,
      liveProgressMs,
      devices,
      connectSpotify,
      disconnectSpotify,
      refreshNow,
      togglePlayPause,
      playItem,
      nextTrack,
      previousTrack,
      seekTo,
      changeVolume,
      selectDevice,
      handleApiError,
    ]
  );

  return (
    <SpotifyRadioContext.Provider value={value}>
      {children}
    </SpotifyRadioContext.Provider>
  );
};

export function useSpotifyRadio(): SpotifyRadioContextValue {
  const ctx = useContext(SpotifyRadioContext);
  if (!ctx) {
    throw new Error('useSpotifyRadio must be used inside SpotifyRadioProvider');
  }
  return ctx;
}
