import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookmarkPlus,
  Disc3,
  ExternalLink,
  Laptop,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Speaker,
  Volume2,
} from 'lucide-react';
import { RadioUiStatus, useSpotifyRadio } from '../context/SpotifyRadioContext';
import { SpotifyBrandMark } from './SpotifyBrandMark';

interface VintageTurntableProps {
  onSaveCurrentAsMemory?: () => void;
}

function formatMs(ms: number | null | undefined): string {
  if (!ms || ms < 0) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

const STATUS_BADGE_MAP: Record<RadioUiStatus, { label: string; dotClass: string }> = {
  NOT_CONNECTED: { label: 'Ready to connect Spotify', dotClass: 'bg-[#E0AE7F]' },
  CONNECTING: { label: 'Connecting Spotify…', dotClass: 'bg-[#EDA062]' },
  CONNECTED: { label: 'Connected · Waiting for active playback', dotClass: 'bg-[#1ED760]' },
  PLAYING: { label: 'Playing on Spotify Connect', dotClass: 'bg-[#1ED760]' },
  PAUSED: { label: 'Paused on Spotify', dotClass: 'bg-[#EDA062]' },
  PREMIUM_REQUIRED: { label: 'Spotify Premium required for playback', dotClass: 'bg-[#A4524C]' },
  NOT_AUTHORIZED: { label: 'Re-authorization needed', dotClass: 'bg-[#A4524C]' },
  USER_NOT_ALLOWED: { label: 'Allowlist / Owner Premium check needed', dotClass: 'bg-[#A4524C]' },
  QUOTA_EXCEEDED: { label: 'Spotify quota paused', dotClass: 'bg-[#A4524C]' },
  SPOTIFY_UNAVAILABLE: { label: 'Spotify temporarily unreachable', dotClass: 'bg-[#A4524C]' },
};

export const VintageTurntable: React.FC<VintageTurntableProps> = ({
  onSaveCurrentAsMemory,
}) => {
  const {
    config,
    uiStatus,
    notice,
    playback,
    liveProgressMs,
    devices,
    browserDeviceId,
    browserPlayerStatus,
    connectSpotify,
    refreshNow,
    refreshDevices,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seekTo,
    changeVolume,
    selectDevice,
  } = useSpotifyRadio();

  const [sleeveImgErr, setSleeveImgErr] = useState(false);

  const item = playback?.item ?? null;
  // Strictly animate ONLY when Spotify Web API confirms playback is active!
  const isActuallyPlaying = uiStatus === 'PLAYING' && Boolean(playback?.is_playing);
  const canControlPlayback =
    uiStatus === 'CONNECTED' || uiStatus === 'PLAYING' || uiStatus === 'PAUSED';

  const artworkUrl =
    item?.album?.images?.[0]?.url ||
    item?.images?.[0]?.url ||
    item?.show?.images?.[0]?.url ||
    undefined;

  useEffect(() => {
    setSleeveImgErr(false);
  }, [artworkUrl]);

  const trackTitle = item?.name || (uiStatus === 'NOT_CONNECTED' ? 'Your Vintage Record Corner' : 'Nothing playing right now');
  const artistName =
    item?.artists?.map((a) => a.name).join(', ') ||
    item?.show?.name ||
    (uiStatus === 'NOT_CONNECTED'
      ? 'Connect Spotify to spin your soundtrack'
      : 'Press Play to spin on this device, or choose a nearby speaker below');
  const albumName = item?.album?.name || item?.show?.publisher || 'Everpages Personal Archive';
  const releaseDate = item?.album?.release_date;
  const spotifyExternalUrl = item?.external_urls?.spotify;
  const durationMs = item?.duration_ms ?? 0;
  const clampedProgress = durationMs > 0 ? Math.min(durationMs, liveProgressMs) : 0;
  const progressPct = durationMs > 0 ? Math.min(100, (clampedProgress / durationMs) * 100) : 0;

  const speakerOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      name: string;
      type: string;
      isActive: boolean;
      isThisDevice: boolean;
    }> = [];

    if (browserDeviceId) {
      const apiMatch = devices.find((d) => d.id === browserDeviceId);
      seen.add(browserDeviceId);
      list.push({
        id: browserDeviceId,
        name: 'This Device (Everpages Browser)',
        type: 'Browser',
        isActive: Boolean(apiMatch?.is_active || playback?.device?.id === browserDeviceId),
        isThisDevice: true,
      });
    }

    for (const d of devices) {
      if (!d.id || seen.has(d.id)) continue;
      seen.add(d.id);
      list.push({
        id: d.id,
        name: d.name,
        type: d.type,
        isActive: Boolean(d.is_active || playback?.device?.id === d.id),
        isThisDevice: false,
      });
    }
    return list;
  }, [browserDeviceId, devices, playback?.device?.id]);

  const activeDevice =
    playback?.device ||
    devices.find((d) => d.is_active) ||
    (browserDeviceId ? devices.find((d) => d.id === browserDeviceId) : null) ||
    devices[0] ||
    null;
  const selectedSpeakerId =
    activeDevice?.id ||
    speakerOptions.find((s) => s.isActive)?.id ||
    browserDeviceId ||
    speakerOptions[0]?.id ||
    '';
  const volumePercent = activeDevice?.volume_percent ?? 75;
  const volumeSupported =
    canControlPlayback &&
    (Boolean(browserDeviceId && (!activeDevice || activeDevice.id === browserDeviceId)) ||
      Boolean(activeDevice && activeDevice.supports_volume !== false));

  const statusMeta = STATUS_BADGE_MAP[uiStatus];

  const grooveCircles = useMemo(
    () => [186, 174, 162, 150, 138, 126, 114, 102, 90, 78],
    []
  );

  return (
    <section
      aria-label="Everpages Vintage Record Player"
      className="turntable-walnut rounded-3xl border border-[#E0AE7F]/30 shadow-[0_26px_60px_-15px_rgba(91,4,53,0.45)] p-5 sm:p-8 text-[#FBF4EC] relative overflow-hidden"
    >
      {/* Subtle warm ambient corner glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#EDA062]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#5B0435]/40 blur-3xl"
      />

      {/* Top Cabinet Brass Plate & Official Spotify Attribution */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-[#E0AE7F]/20">
        <div className="flex items-center gap-3">
          <div className="px-3 py-1 rounded bg-[#E0AE7F]/18 border border-[#E0AE7F]/35 text-[#FBF4EC] font-serif-display text-xs tracking-wide">
            Everpages Turntable · Model 78
          </div>
          <div className="flex items-center gap-2 text-xs text-[#F5E6D4]/90">
            <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
            <span>{statusMeta.label}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#E0AE7F]">
          <span className="inline-flex items-center gap-1.5">
            <SpotifyBrandMark className="w-4 h-4" tone="green" />
            <span className="font-medium text-[#FBF4EC]">Spotify</span>
          </span>
          {canControlPlayback && (
            <button
              type="button"
              onClick={() => refreshNow(true)}
              title="Sync current playback from Spotify"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FBF4EC]/10 hover:bg-[#FBF4EC]/20 text-[#FBF4EC] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Physical Layout: Turntable Deck + Standing Album Sleeve */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Physical Turntable Platter, Grooved Vinyl & Counterweighted Tonearm */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="relative w-full max-w-[460px] aspect-[1.15/1] bg-[#2D1815]/85 rounded-2xl border border-[#E0AE7F]/25 shadow-[inset_0_2px_18px_rgba(0,0,0,0.6),0_18px_36px_rgba(0,0,0,0.45)] p-4 sm:p-6 flex items-center justify-between">
            {/* Brushed brass power & 33/45 RPM indicator corner */}
            <div className="absolute top-3.5 left-4 flex items-center gap-2 z-20">
              <span
                className={`w-2.5 h-2.5 rounded-full border border-black/40 ${
                  isActuallyPlaying
                    ? 'bg-[#EDA062] shadow-[0_0_8px_#EDA062]'
                    : 'bg-[#633F34]'
                }`}
              />
              <span className="font-typewriter text-[10px] tracking-widest text-[#E0AE7F]/80">
                33 RPM
              </span>
            </div>

            {/* Rotating Vinyl Platter — fixed full LP diameter whether empty or playing an album */}
            <div className="relative w-[78%] aspect-square shrink-0 flex items-center justify-center">
              {/* Outer machined aluminum strobe rim */}
              <div
                className="absolute inset-0 rounded-full border-[5px] border-dashed border-[#E0AE7F]/35 bg-[#1B1211] shadow-[0_14px_30px_rgba(0,0,0,0.75)]"
                aria-hidden="true"
              />

              {/* Spinning Vinyl Disc (ONLY rotates when Spotify playback is confirmed active) */}
              <div
                className="absolute inset-[3.5%] rounded-full overflow-hidden shadow-[0_6px_18px_rgba(0,0,0,0.8)] animate-vinyl-spin bg-[#120D0D]"
                style={{
                  animationPlayState: isActuallyPlaying ? 'running' : 'paused',
                }}
              >
                {/* Full-size Picture-Disc Album Art matching the full LP platter size */}
                {artworkUrl && !sleeveImgErr && (
                  <img
                    src={artworkUrl}
                    alt={`${trackTitle} vinyl LP`}
                    referrerPolicy="no-referrer"
                    onError={() => setSleeveImgErr(true)}
                    className="absolute inset-[2.5%] w-[95%] h-[95%] rounded-full object-cover"
                  />
                )}

                {/* Concentric Vinyl Micro-Grooves & Outer Lead-In Lip */}
                <svg viewBox="0 0 400 400" className="relative z-10 w-full h-full pointer-events-none">
                  <defs>
                    <radialGradient id="vinylBase" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#2A2220" />
                      <stop offset="65%" stopColor="#141010" />
                      <stop offset="100%" stopColor="#090707" />
                    </radialGradient>
                  </defs>
                  {!(artworkUrl && !sleeveImgErr) ? (
                    <circle cx="200" cy="200" r="198" fill="url(#vinylBase)" />
                  ) : (
                    <>
                      {/* Outer dark vinyl rim around picture-disc artwork */}
                      <circle
                        cx="200"
                        cy="200"
                        r="194"
                        fill="none"
                        stroke="#110C0C"
                        strokeWidth="12"
                      />
                      <circle
                        cx="200"
                        cy="200"
                        r="198"
                        fill="rgba(16, 10, 10, 0.14)"
                      />
                    </>
                  )}

                  {/* Concentric micro-grooves etched across full LP */}
                  {grooveCircles.map((r, i) => (
                    <circle
                      key={r}
                      cx="200"
                      cy="200"
                      r={r}
                      fill="none"
                      stroke={
                        artworkUrl && !sleeveImgErr
                          ? i % 2 === 0
                            ? 'rgba(255,255,255,0.16)'
                            : 'rgba(18,10,10,0.28)'
                          : i % 2 === 0
                            ? 'rgba(224,174,127,0.11)'
                            : 'rgba(255,255,255,0.06)'
                      }
                      strokeWidth="1"
                    />
                  ))}
                  {/* Lead-out groove ring */}
                  <circle
                    cx="200"
                    cy="200"
                    r="68"
                    fill="none"
                    stroke="rgba(237,160,98,0.34)"
                    strokeWidth="1.4"
                  />
                </svg>

                {/* Central Circular Record Label / Spindle Hub */}
                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                  {artworkUrl && !sleeveImgErr ? (
                    <div className="w-[22%] h-[22%] rounded-full bg-[#5B0435]/90 border-2 border-[#EDA062]/85 shadow-lg flex items-center justify-center relative">
                      <span className="font-serif-display text-[7px] font-semibold text-[#EDA062] tracking-widest uppercase">
                        LP
                      </span>
                      {/* Brass Spindle Center */}
                      <div className="absolute w-3.5 h-3.5 rounded-full bg-[#E0AE7F] border-2 border-[#2D1815] shadow" />
                    </div>
                  ) : (
                    <div className="w-[34%] h-[34%] rounded-full bg-[#5B0435] border-2 border-[#EDA062]/70 overflow-hidden shadow-inner flex items-center justify-center relative">
                      <div className="w-full h-full flex flex-col items-center justify-center bg-radial from-[#7C084A] to-[#5B0435] text-center p-1">
                        <span className="font-serif-display text-[9px] sm:text-[10px] font-semibold text-[#EDA062] tracking-wide">
                          EVERPAGES
                        </span>
                        <span className="font-typewriter text-[7px] text-[#FBF4EC]/80">
                          SIDE A
                        </span>
                      </div>
                      {/* Brass Spindle Center */}
                      <div className="absolute w-3.5 h-3.5 rounded-full bg-[#E0AE7F] border-2 border-[#2D1815] shadow" />
                    </div>
                  )}
                </div>
              </div>

              {/* Stationary Specular Light Sheen over the vinyl */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[3.5%] z-30 rounded-full"
                style={{
                  background:
                    'conic-gradient(from 25deg, transparent 0deg, rgba(251,244,236,0.12) 28deg, transparent 62deg, transparent 180deg, rgba(237,160,98,0.09) 210deg, transparent 245deg)',
                }}
              />
            </div>

            {/* Right: Counterweighted Articulated Tonearm */}
            <div className="relative w-[22%] h-full flex flex-col items-end justify-between py-2 pointer-events-none">
              {/* Tonearm Gimbal Base */}
              <div className="relative w-14 h-14 rounded-full bg-[#3E241E] border-2 border-[#E0AE7F]/55 shadow-lg flex items-center justify-center mr-1 mt-1">
                <div className="w-7 h-7 rounded-full bg-[#E0AE7F] border-2 border-[#633F34] shadow-inner" />

                {/* Swinging Arm Assembly: pivots onto vinyl ONLY when playing */}
                <div
                  className="absolute top-1/2 left-1/2 origin-[0%_0%]"
                  style={{
                    transform: isActuallyPlaying ? 'rotate(24deg)' : 'rotate(-4deg)',
                    transition: 'transform 650ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {/* Counterweight behind pivot */}
                  <div className="w-5 h-6 -ml-2.5 -mt-8 rounded bg-[#E0AE7F] border border-[#633F34] shadow" />
                  {/* Tonearm tube + headshell SVG */}
                  <svg
                    width="110"
                    height="210"
                    viewBox="0 0 110 210"
                    className="-ml-[88px] -mt-1 overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]"
                  >
                    <path
                      d="M 88 2 C 88 74, 86 118, 66 156 L 54 176"
                      fill="none"
                      stroke="#E0AE7F"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 88 2 C 88 74, 86 118, 66 156 L 54 176"
                      fill="none"
                      stroke="#FBF4EC"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    {/* Headshell & Crimson Cartridge */}
                    <g transform="translate(50,173) rotate(28)">
                      <rect
                        x="-7"
                        y="0"
                        width="14"
                        height="22"
                        rx="2"
                        fill="#5B0435"
                        stroke="#EDA062"
                        strokeWidth="1.2"
                      />
                      <circle cx="0" cy="22" r="2.2" fill="#EDA062" />
                    </g>
                  </svg>
                </div>
              </div>

              {/* Tonearm rest post */}
              <div className="w-5 h-5 rounded-full bg-[#633F34] border border-[#E0AE7F]/50 mr-4 mb-8 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-[#E0AE7F]" />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Physical Album Sleeve & Track Controls */}
        <div className="lg:col-span-5 space-y-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={item?.id || uiStatus}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-4 items-center sm:items-start lg:items-center xl:items-start"
            >
              {/* Standing LP Jacket Sleeve */}
              <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0 rounded-xl bg-[#2A1513] border border-[#E0AE7F]/35 shadow-[8px_12px_24px_rgba(0,0,0,0.5)] overflow-hidden">
                {/* Cardboard spine sheen */}
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-white/15 to-transparent z-10 pointer-events-none"
                />
                {artworkUrl && !sleeveImgErr ? (
                  <img
                    src={artworkUrl}
                    alt={`${trackTitle} album sleeve`}
                    referrerPolicy="no-referrer"
                    onError={() => setSleeveImgErr(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#5B0435] via-[#633F34] to-[#A4524C] flex flex-col items-center justify-center p-4 text-center">
                    <Disc3 className="w-9 h-9 text-[#EDA062] mb-2" />
                    <span className="font-serif-display text-xs text-[#FBF4EC] font-semibold leading-tight">
                      Everpages Radio
                    </span>
                    <span className="font-handwritten text-sm text-[#E0AE7F] mt-0.5">
                      Personal Turntable
                    </span>
                  </div>
                )}
              </div>

              {/* Sleeve Track Metadata */}
              <div className="min-w-0 flex-1 text-center sm:text-left lg:text-center xl:text-left space-y-1.5">
                <p className="text-[11px] font-medium text-[#EDA062] truncate">
                  {albumName}
                  {releaseDate ? ` · ${releaseDate.slice(0, 4)}` : ''}
                </p>
                <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#FBF4EC] leading-snug line-clamp-2">
                  {trackTitle}
                </h2>
                <p className="text-sm text-[#E0AE7F] truncate">{artistName}</p>

                <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start lg:justify-center xl:justify-start gap-2">
                  {spotifyExternalUrl && (
                    <a
                      href={spotifyExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FBF4EC]/12 hover:bg-[#FBF4EC]/22 text-xs font-medium text-[#FBF4EC] whitespace-nowrap"
                    >
                      <SpotifyBrandMark className="w-3.5 h-3.5" tone="green" />
                      <span>Open in Spotify</span>
                      <ExternalLink className="w-3 h-3 opacity-75" />
                    </a>
                  )}
                  {item && onSaveCurrentAsMemory && (
                    <button
                      type="button"
                      onClick={onSaveCurrentAsMemory}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDA062] hover:bg-[#E0AE7F] text-xs font-semibold text-[#5B0435] cursor-pointer whitespace-nowrap"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save Music Memory</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Progress Bar (Real Seek) */}
          <div className="space-y-1.5 pt-2">
            <input
              type="range"
              aria-label="Track playback position"
              min={0}
              max={durationMs > 0 ? durationMs : 100}
              value={durationMs > 0 ? clampedProgress : 0}
              disabled={!canControlPlayback || durationMs <= 0}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="w-full accent-[#EDA062] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            />
            <div className="flex items-center justify-between text-[11px] font-typewriter tabular-nums text-[#E0AE7F]">
              <span>{formatMs(clampedProgress)}</span>
              <span>
                {durationMs > 0 ? formatMs(durationMs) : '0:00'}
              </span>
            </div>
            <div className="h-0.5 w-full bg-[#FBF4EC]/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#EDA062] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Physical Transport Controls */}
          {uiStatus === 'NOT_CONNECTED' || uiStatus === 'NOT_AUTHORIZED' || uiStatus === 'CONNECTING' ? (
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={connectSpotify}
                disabled={uiStatus === 'CONNECTING'}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#EDA062] hover:bg-[#E0AE7F] text-[#5B0435] font-semibold text-sm shadow-md transition-colors cursor-pointer disabled:opacity-65 whitespace-nowrap"
              >
                <SpotifyBrandMark className="w-5 h-5" tone="dark" />
                <span>
                  {uiStatus === 'CONNECTING'
                    ? 'Connecting to Spotify…'
                    : uiStatus === 'NOT_AUTHORIZED'
                      ? 'Reauthorize Spotify'
                      : 'Connect Spotify'}
                </span>
              </button>
              {notice && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#2D1815]/90 border border-[#EDA062]/45 px-3.5 py-2.5 text-[11px] text-[#FBF4EC] space-y-1.5"
                >
                  <p className="font-semibold text-[#EDA062]">{notice.title}</p>
                  <p className="text-[#F5E6D4]/90 leading-relaxed">{notice.message}</p>
                  {config.appUrl && (
                    <a
                      href={config.appUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#EDA062] hover:underline font-medium"
                    >
                      <span>Open Everpages in Own Tab</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
              {!config.configured && (
                <p className="text-[11px] text-[#E0AE7F]/90 leading-relaxed">
                  Add <code className="text-[#FBF4EC]">SPOTIFY_CLIENT_ID</code> and{' '}
                  <code className="text-[#FBF4EC]">SPOTIFY_CLIENT_SECRET</code> in AI Studio{' '}
                  <strong>Settings &gt; Secrets</strong> and register{' '}
                  <code className="text-[#FBF4EC] break-all">{config.redirectUri}</code> in your
                  Spotify Developer Dashboard.
                </p>
              )}
            </div>
          ) : (
            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              {/* Previous / Play-Pause / Next */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={previousTrack}
                  disabled={!canControlPlayback}
                  title={
                    canControlPlayback
                      ? 'Previous track (requires Spotify Premium & active device)'
                      : 'Playback control currently unavailable'
                  }
                  className="w-11 h-11 rounded-full bg-[#FBF4EC]/12 hover:bg-[#FBF4EC]/22 border border-[#E0AE7F]/30 flex items-center justify-center text-[#FBF4EC] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={togglePlayPause}
                  disabled={!canControlPlayback}
                  title={
                    isActuallyPlaying
                      ? 'Pause playback on Spotify'
                      : 'Play / Resume playback on Spotify (requires Premium & active device)'
                  }
                  className="w-13 h-13 rounded-full bg-[#EDA062] hover:bg-[#E0AE7F] text-[#5B0435] border-2 border-[#FBF4EC]/40 shadow-lg flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isActuallyPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  disabled={!canControlPlayback}
                  title={
                    canControlPlayback
                      ? 'Next track (requires Spotify Premium & active device)'
                      : 'Playback control currently unavailable'
                  }
                  className="w-11 h-11 rounded-full bg-[#FBF4EC]/12 hover:bg-[#FBF4EC]/22 border border-[#E0AE7F]/30 flex items-center justify-center text-[#FBF4EC] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Volume Control */}
              <div className="flex items-center gap-2 bg-[#FBF4EC]/10 px-3 py-2 rounded-xl border border-[#E0AE7F]/20">
                <Volume2 className="w-4 h-4 text-[#EDA062] shrink-0" />
                <input
                  type="range"
                  aria-label="Spotify device volume"
                  min={0}
                  max={100}
                  value={volumePercent}
                  disabled={!volumeSupported}
                  title={
                    volumeSupported
                      ? `Volume: ${volumePercent}%`
                      : 'Volume control requires an active volume-enabled Spotify device and Premium'
                  }
                  onChange={(e) => changeVolume(Number(e.target.value))}
                  className="w-20 accent-[#EDA062] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                />
                <span className="text-[11px] font-typewriter tabular-nums text-[#E0AE7F] w-8 text-right">
                  {volumePercent}%
                </span>
              </div>
            </div>
          )}

          {/* Spotify Connect Device & Nearby Speakers Selector */}
          {canControlPlayback && (
            <div className="pt-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#E0AE7F]">
                <Speaker className="w-4 h-4 text-[#EDA062] shrink-0" />
                <select
                  aria-label="Choose playback device or nearby speaker"
                  value={selectedSpeakerId}
                  onChange={(e) => {
                    if (e.target.value) selectDevice(e.target.value);
                  }}
                  className="flex-1 min-w-[170px] bg-[#2D1815] border border-[#E0AE7F]/30 rounded-lg px-2.5 py-1.5 text-xs text-[#FBF4EC] focus:outline-none focus:border-[#EDA062]"
                >
                  {speakerOptions.length === 0 ? (
                    <option value="">No active speakers found — click Refresh</option>
                  ) : (
                    speakerOptions.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.isThisDevice
                          ? `${sp.name}${sp.isActive ? ' · Active' : ''}`
                          : `${sp.name} (${sp.type})${sp.isActive ? ' · Active' : ''}`}
                      </option>
                    ))
                  )}
                </select>
                {browserDeviceId && (
                  <button
                    type="button"
                    onClick={() => selectDevice(browserDeviceId)}
                    title="Play directly on this device"
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap border ${
                      selectedSpeakerId === browserDeviceId
                        ? 'bg-[#EDA062] text-[#5B0435] border-[#EDA062]'
                        : 'bg-[#FBF4EC]/10 hover:bg-[#FBF4EC]/20 text-[#FBF4EC] border-[#E0AE7F]/25'
                    }`}
                  >
                    <Laptop className="w-3 h-3" />
                    <span>This Device</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={refreshDevices}
                  title="Scan for nearby Spotify Connect speakers"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FBF4EC]/10 hover:bg-[#FBF4EC]/20 text-[#FBF4EC] text-[11px] cursor-pointer whitespace-nowrap border border-[#E0AE7F]/25"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Speakers</span>
                </button>
              </div>

              {browserPlayerStatus === 'needs_scope' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#2D1815]/90 border border-[#EDA062]/35 px-3 py-2 text-[11px]">
                  <span className="text-[#F5E6D4]/90">
                    Reconnect Spotify once to play music directly on this device.
                  </span>
                  <button
                    type="button"
                    onClick={connectSpotify}
                    className="px-2.5 py-1 rounded-md bg-[#EDA062] text-[#5B0435] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Enable This Device
                  </button>
                </div>
              )}

              {browserPlayerStatus === 'iframe_restricted' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#2D1815]/90 border border-[#E0AE7F]/25 px-3 py-2 text-[11px]">
                  <span className="text-[#F5E6D4]/85">
                    Browser audio is restricted inside preview frames — open in a tab to play on this device, or pick a nearby speaker above.
                  </span>
                  {config.appUrl && (
                    <a
                      href={config.appUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#EDA062] font-semibold hover:underline whitespace-nowrap"
                    >
                      <span>Open in Own Tab</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {browserPlayerStatus === 'ready' && (
                <p className="text-[11px] text-[#E0AE7F]/75">
                  Playing on This Device uses your computer/phone &amp; paired Bluetooth speakers, or pick any Wi-Fi Spotify speaker above.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
