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
  disconnectSpotifySession,
  fetchSpotifyAuthStatus,
  fetchSpotifySdkToken,
  getSpotifyRedirectUri,
  startSpotifyPopupAuth,
} from '../utils/spotifyAuth';
import {
  SpotifyPlayerInstance,
  loadSpotifyWebPlaybackSdk,
} from '../utils/spotifyWebPlayer';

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

export type BrowserPlayerStatus =
  | 'idle'
  | 'initializing'
  | 'ready'
  | 'needs_scope'
  | 'iframe_restricted'
  | 'unavailable';

interface SpotifyRadioContextValue {
  config: SpotifyConfigStatus;
  uiStatus: RadioUiStatus;
  notice: RadioNotice | null;
  clearNotice: () => void;
  profile: SpotifyUserProfile | null;
  playback: SpotifyPlaybackState | null;
  liveProgressMs: number;
  devices: SpotifyDevice[];
  browserDeviceId: string | null;
  browserPlayerStatus: BrowserPlayerStatus;
  connectSpotify: () => Promise<void>;
  disconnectSpotify: () => Promise<void>;
  refreshNow: (userInitiated?: boolean) => Promise<void>;
  refreshDevices: () => Promise<void>;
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
    hasSecret: false,
    canStreamInBrowser: false,
    appUrl: typeof window !== 'undefined' ? window.location.origin : '',
    redirectUri: typeof window !== 'undefined' ? getSpotifyRedirectUri() : '',
  });
  const [connecting, setConnecting] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [profile, setProfile] = useState<SpotifyUserProfile | null>(null);
  const [playback, setPlayback] = useState<SpotifyPlaybackState | null>(null);
  const [liveProgressMs, setLiveProgressMs] = useState<number>(0);
  const [devices, setDevices] = useState<SpotifyDevice[]>([]);
  const [browserDeviceId, setBrowserDeviceId] = useState<string | null>(null);
  const [browserPlayerStatus, setBrowserPlayerStatus] = useState<BrowserPlayerStatus>('idle');
  const [preferredDeviceId, setPreferredDeviceId] = useState<string | null>(null);
  const [notice, setNotice] = useState<RadioNotice | null>(null);
  const [terminalStatus, setTerminalStatus] = useState<RadioUiStatus | null>(null);

  const playerRef = useRef<SpotifyPlayerInstance | null>(null);

  const mountedRef = useRef(true);
  const sessionRef = useRef(false);
  const consecutiveBgFailuresRef = useRef(0);
  sessionRef.current = hasSession;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const processApiError = useCallback((err: unknown, isBackgroundPoll: boolean) => {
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
      if (err.kind === 'UNAVAILABLE' || err.kind === 'RATE_LIMITED') {
        if (isBackgroundPoll && consecutiveBgFailuresRef.current < 3) {
          return;
        }
        setNotice({
          status: 'SPOTIFY_UNAVAILABLE',
          title:
            err.kind === 'RATE_LIMITED'
              ? 'Spotify Rate Limit Reached'
              : 'Spotify Temporarily Unavailable',
          message: err.detail,
        });
        return;
      }
      if (isBackgroundPoll) return;
      setNotice({
        status: 'CONNECTED',
        title: 'Spotify Notice',
        message: err.detail,
      });
      return;
    }

    console.warn('Unexpected Spotify request error:', err);
    if (isBackgroundPoll && consecutiveBgFailuresRef.current < 3) {
      return;
    }
    setNotice({
      status: 'SPOTIFY_UNAVAILABLE',
      title: 'Spotify Connection Issue',
      message: 'Could not complete Spotify request. Your Everpages scrapbooks continue working normally.',
    });
  }, []);

  const handleApiError = useCallback(
    (err: unknown) => {
      processApiError(err, false);
    },
    [processApiError]
  );

  const syncAll = useCallback(
    async (loadProfileAndDevices = false, isUserInitiated = false) => {
      if (!sessionRef.current || isQuotaBlocked()) return;
      try {
        const tasks: Promise<unknown>[] = [fetchPlaybackState()];
        if (loadProfileAndDevices) {
          tasks.push(fetchSpotifyProfile(), fetchAvailableDevices());
        }
        const results = await Promise.allSettled(tasks);

        if (!mountedRef.current) return;

        const pbRes = results[0];
        if (pbRes.status === 'fulfilled') {
          consecutiveBgFailuresRef.current = 0;
          const pb = pbRes.value as SpotifyPlaybackState | null;
          setPlayback(pb);
          setLiveProgressMs(pb?.progress_ms ?? 0);
          setTerminalStatus(null);
          setNotice((prev) => {
            if (!prev) return null;
            if (
              prev.status === 'SPOTIFY_UNAVAILABLE' ||
              prev.status === 'NOT_AUTHORIZED' ||
              (prev.status === 'CONNECTED' && pb?.is_playing)
            ) {
              return null;
            }
            return prev;
          });
        } else {
          consecutiveBgFailuresRef.current += 1;
          processApiError(pbRes.reason, !isUserInitiated);
          return;
        }

        if (loadProfileAndDevices) {
          const profRes = results[1];
          const devRes = results[2];
          if (profRes?.status === 'fulfilled' && profRes.value) {
            setProfile(profRes.value as SpotifyUserProfile);
          } else if (profRes?.status === 'rejected') {
            const reason = profRes.reason;
            if (
              reason instanceof SpotifyApiError &&
              (reason.kind === 'NOT_AUTHORIZED' ||
                reason.kind === 'QUOTA_EXCEEDED' ||
                reason.kind === 'USER_NOT_ALLOWED')
            ) {
              processApiError(reason, !isUserInitiated);
            }
          }
          if (devRes?.status === 'fulfilled' && devRes.value) {
            setDevices(((devRes.value as { devices?: SpotifyDevice[] })?.devices) || []);
          }
        }
      } catch (err) {
        consecutiveBgFailuresRef.current += 1;
        processApiError(err, !isUserInitiated);
      }
    },
    [processApiError]
  );

  // Initial config + session hydration from server HttpOnly cookie (NEVER auto-starts playback)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const authStatus = await fetchSpotifyAuthStatus();
      if (cancelled) return;
      setConfig({
        configured: authStatus.configured,
        hasSecret: authStatus.hasSecret,
        canStreamInBrowser: authStatus.canStreamInBrowser,
        appUrl: authStatus.appUrl,
        redirectUri: authStatus.redirectUri,
      });

      if (authStatus.connected) {
        sessionRef.current = true;
        setHasSession(true);
        await syncAll(true, false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [syncAll]);

  // Initialize official Spotify Web Playback SDK so the user's current browser/device
  // becomes a playable Spotify Connect device alongside nearby speakers.
  useEffect(() => {
    if (!hasSession) {
      playerRef.current?.disconnect();
      playerRef.current = null;
      setBrowserDeviceId(null);
      setBrowserPlayerStatus('idle');
      return;
    }

    if (!config.canStreamInBrowser) {
      setBrowserPlayerStatus('needs_scope');
      return;
    }

    let cancelled = false;
    let createdPlayer: SpotifyPlayerInstance | null = null;
    setBrowserPlayerStatus('initializing');

    (async () => {
      const loaded = await loadSpotifyWebPlaybackSdk();
      if (cancelled) return;
      if (!loaded || !window.Spotify?.Player) {
        setBrowserPlayerStatus('unavailable');
        return;
      }

      const player = new window.Spotify.Player({
        name: 'Everpages Turntable (This Device)',
        getOAuthToken: (cb) => {
          fetchSpotifySdkToken().then((token) => {
            if (token) cb(token);
          });
        },
        volume: 0.75,
      });
      createdPlayer = player;
      playerRef.current = player;

      player.addListener('ready', ({ device_id }) => {
        if (cancelled) return;
        setBrowserDeviceId(device_id);
        setBrowserPlayerStatus('ready');
        fetchAvailableDevices(true)
          .then((res) => {
            if (!cancelled) setDevices(res.devices || []);
          })
          .catch(() => {});
      });

      player.addListener('not_ready', ({ device_id }) => {
        if (cancelled) return;
        setBrowserDeviceId((prev) => (prev === device_id ? null : prev));
      });

      player.addListener('player_state_changed', (state) => {
        if (cancelled || !state) return;
        const t = state.track_window?.current_track;
        if (t) {
          setPlayback((prev) => ({
            is_playing: !state.paused,
            progress_ms: state.position,
            device: prev?.device,
            item: {
              id: t.id || prev?.item?.id || '',
              name: t.name,
              uri: t.uri,
              href: prev?.item?.href || '',
              duration_ms: state.duration || t.duration_ms,
              external_urls: prev?.item?.external_urls || { spotify: '' },
              artists: t.artists.map((a) => ({
                id: '',
                name: a.name,
                uri: a.uri,
                href: '',
                external_urls: { spotify: '' },
              })),
              album: {
                id: '',
                name: t.album.name,
                uri: t.album.uri,
                href: '',
                images: t.album.images,
                external_urls: { spotify: '' },
                artists: [],
              },
              type: 'track',
            },
          }));
          setLiveProgressMs(state.position);
        }
      });

      player.addListener('initialization_error', () => {
        if (cancelled) return;
        const inIframe = typeof window !== 'undefined' && window.self !== window.top;
        setBrowserPlayerStatus(inIframe ? 'iframe_restricted' : 'unavailable');
      });

      player.addListener('authentication_error', () => {
        if (cancelled) return;
        setBrowserPlayerStatus('needs_scope');
      });

      player.addListener('account_error', () => {
        if (cancelled) return;
        setBrowserPlayerStatus('unavailable');
        setNotice({
          status: 'PREMIUM_REQUIRED',
          title: 'Spotify Premium Required for In-Browser Playback',
          message:
            'Playing music directly on this device requires a Spotify Premium account.',
        });
      });

      await player.connect();
    })();

    return () => {
      cancelled = true;
      if (createdPlayer) {
        createdPlayer.disconnect();
      }
      if (playerRef.current === createdPlayer) {
        playerRef.current = null;
      }
    };
  }, [hasSession, config.canStreamInBrowser]);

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
    setConnecting(true);
    try {
      // Trigger popup synchronously before any await so browser user-activation is preserved
      const result = await startSpotifyPopupAuth();
      if (!mountedRef.current) return;

      const latestStatus = await fetchSpotifyAuthStatus();
      if (!mountedRef.current) return;
      setConfig({
        configured: latestStatus.configured,
        hasSecret: latestStatus.hasSecret,
        canStreamInBrowser: latestStatus.canStreamInBrowser,
        appUrl: latestStatus.appUrl,
        redirectUri: latestStatus.redirectUri,
      });

      if (!result.ok) {
        setNotice({
          status: latestStatus.configured ? 'NOT_AUTHORIZED' : 'NOT_CONNECTED',
          title: latestStatus.configured
            ? 'Spotify Sign-In Incomplete'
            : 'Spotify Credentials Required',
          message: result.error,
        });
        return;
      }

      clearSpotifyApiCache();
      resetQuotaBlock();
      consecutiveBgFailuresRef.current = 0;
      sessionRef.current = true;
      setHasSession(true);
      setTerminalStatus(null);
      setNotice(null);
      await syncAll(true, true);
    } finally {
      if (mountedRef.current) setConnecting(false);
    }
  }, [syncAll]);

  const disconnectSpotify = useCallback(async () => {
    playerRef.current?.disconnect();
    playerRef.current = null;
    await disconnectSpotifySession();
    clearSpotifyApiCache();
    consecutiveBgFailuresRef.current = 0;
    sessionRef.current = false;
    setHasSession(false);
    setBrowserDeviceId(null);
    setBrowserPlayerStatus('idle');
    setPreferredDeviceId(null);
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
        if (
          terminalStatus === 'SPOTIFY_UNAVAILABLE' ||
          (terminalStatus === 'QUOTA_EXCEEDED' && !isQuotaBlocked())
        ) {
          resetQuotaBlock();
          setTerminalStatus(null);
          setNotice(null);
        }
      }
      await syncAll(true, userInitiated);
    },
    [syncAll, terminalStatus]
  );

  const refreshDevices = useCallback(async () => {
    if (!sessionRef.current) return;
    try {
      const res = await fetchAvailableDevices(true);
      if (mountedRef.current) {
        setDevices(res.devices || []);
      }
    } catch (err) {
      handleApiError(err);
    }
  }, [handleApiError]);

  const resolveTargetDeviceId = useCallback((): string | undefined => {
    if (preferredDeviceId) {
      if (preferredDeviceId === browserDeviceId) return browserDeviceId;
      if (devices.some((d) => d.id === preferredDeviceId)) return preferredDeviceId;
    }
    return (
      playback?.device?.id ||
      devices.find((d) => d.is_active)?.id ||
      browserDeviceId ||
      devices[0]?.id ||
      undefined
    );
  }, [preferredDeviceId, browserDeviceId, playback?.device?.id, devices]);

  const togglePlayPause = useCallback(async () => {
    if (!hasSession) {
      setNotice({
        status: 'NOT_CONNECTED',
        title: 'Connect Spotify First',
        message: 'Sign in with Spotify to read or control playback on your active Spotify device.',
      });
      return;
    }
    playerRef.current?.activateElement().catch(() => {});
    const targetDevice = resolveTargetDeviceId();
    try {
      if (playback?.is_playing) {
        await pausePlayback(targetDevice);
      } else {
        try {
          await startOrResumePlayback({ deviceId: targetDevice });
        } catch (err) {
          if (err instanceof SpotifyApiError && err.kind === 'NO_ACTIVE_DEVICE' && targetDevice) {
            await transferPlayback(targetDevice, true);
          } else {
            throw err;
          }
        }
      }
      setNotice(null);
      window.setTimeout(() => {
        syncAll(true);
      }, 450);
    } catch (err) {
      handleApiError(err);
    }
  }, [hasSession, resolveTargetDeviceId, playback?.is_playing, syncAll, handleApiError]);

  const playItem = useCallback(
    async (opts: { contextUri?: string; uris?: string[]; offsetPosition?: number }) => {
      if (!hasSession) {
        setNotice({
          status: 'NOT_CONNECTED',
          title: 'Connect Spotify First',
          message: 'Connect your Spotify account to play music on this device or a nearby speaker.',
        });
        return;
      }
      playerRef.current?.activateElement().catch(() => {});
      const targetDevice = resolveTargetDeviceId();
      try {
        try {
          await startOrResumePlayback({
            ...opts,
            deviceId: targetDevice,
          });
        } catch (err) {
          if (err instanceof SpotifyApiError && err.kind === 'NO_ACTIVE_DEVICE' && targetDevice) {
            await transferPlayback(targetDevice, false);
            await new Promise((r) => setTimeout(r, 350));
            await startOrResumePlayback({
              ...opts,
              deviceId: targetDevice,
            });
          } else {
            throw err;
          }
        }
        setNotice(null);
        window.setTimeout(() => {
          syncAll(true);
        }, 550);
      } catch (err) {
        handleApiError(err);
      }
    },
    [hasSession, resolveTargetDeviceId, syncAll, handleApiError]
  );

  const nextTrack = useCallback(async () => {
    playerRef.current?.activateElement().catch(() => {});
    try {
      const targetDevice = resolveTargetDeviceId();
      await skipToNext(targetDevice);
      setNotice(null);
      window.setTimeout(() => syncAll(false), 450);
    } catch (err) {
      handleApiError(err);
    }
  }, [resolveTargetDeviceId, syncAll, handleApiError]);

  const previousTrack = useCallback(async () => {
    playerRef.current?.activateElement().catch(() => {});
    try {
      const targetDevice = resolveTargetDeviceId();
      await skipToPrevious(targetDevice);
      setNotice(null);
      window.setTimeout(() => syncAll(false), 450);
    } catch (err) {
      handleApiError(err);
    }
  }, [resolveTargetDeviceId, syncAll, handleApiError]);

  const seekTo = useCallback(
    async (positionMs: number) => {
      try {
        const targetDevice = resolveTargetDeviceId();
        await seekPlayback(positionMs, targetDevice);
        setLiveProgressMs(positionMs);
        setNotice(null);
        window.setTimeout(() => syncAll(false), 400);
      } catch (err) {
        handleApiError(err);
      }
    },
    [resolveTargetDeviceId, syncAll, handleApiError]
  );

  const changeVolume = useCallback(
    async (volumePercent: number) => {
      try {
        const targetDevice = resolveTargetDeviceId();
        if (targetDevice && targetDevice === browserDeviceId && playerRef.current) {
          try {
            await playerRef.current.setVolume(Math.max(0, Math.min(1, volumePercent / 100)));
          } catch {
            await setPlaybackVolume(volumePercent, targetDevice).catch(() => {});
          }
        } else {
          await setPlaybackVolume(volumePercent, targetDevice);
        }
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
    [resolveTargetDeviceId, browserDeviceId, handleApiError]
  );

  const selectDevice = useCallback(
    async (deviceId: string) => {
      if (deviceId === browserDeviceId) {
        playerRef.current?.activateElement().catch(() => {});
      }
      setPreferredDeviceId(deviceId);
      try {
        await transferPlayback(deviceId, Boolean(playback?.is_playing));
        setNotice(null);
        window.setTimeout(() => syncAll(true, false), 600);
      } catch (err) {
        handleApiError(err);
      }
    },
    [browserDeviceId, playback?.is_playing, syncAll, handleApiError]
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
      browserDeviceId,
      browserPlayerStatus,
      connectSpotify,
      disconnectSpotify,
      refreshNow,
      refreshDevices,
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
      browserDeviceId,
      browserPlayerStatus,
      connectSpotify,
      disconnectSpotify,
      refreshNow,
      refreshDevices,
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
