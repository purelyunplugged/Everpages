import React, { useState } from 'react';
import {
  Disc3,
  ExternalLink,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import { useSpotifyRadio } from '../context/SpotifyRadioContext';
import { SpotifyBrandMark } from './SpotifyBrandMark';

interface MiniRecordPlayerProps {
  isEditingScrapbook: boolean;
  isOnRadioPage: boolean;
  onExpandToRadio: () => void;
}

export const MiniRecordPlayer: React.FC<MiniRecordPlayerProps> = ({
  isEditingScrapbook,
  isOnRadioPage,
  onExpandToRadio,
}) => {
  const {
    config,
    uiStatus,
    notice,
    clearNotice,
    playback,
    connectSpotify,
    togglePlayPause,
    nextTrack,
  } = useSpotifyRadio();

  const [collapsed, setCollapsed] = useState(false);

  // When already viewing full Everpages Radio turntable, avoid duplicating player on screen
  if (isOnRadioPage) return null;

  const item = playback?.item ?? null;
  const isActuallyPlaying = uiStatus === 'PLAYING' && Boolean(playback?.is_playing);
  const canControl =
    uiStatus === 'CONNECTED' || uiStatus === 'PLAYING' || uiStatus === 'PAUSED';

  const artworkUrl =
    item?.album?.images?.[0]?.url ||
    item?.images?.[0]?.url ||
    item?.show?.images?.[0]?.url ||
    undefined;

  const title =
    item?.name ||
    (uiStatus === 'NOT_CONNECTED'
      ? 'Everpages Radio'
      : uiStatus === 'QUOTA_EXCEEDED'
        ? 'Spotify quota paused'
        : 'Ready on Spotify');

  const artist =
    item?.artists?.map((a) => a.name).join(', ') ||
    item?.show?.name ||
    (uiStatus === 'NOT_CONNECTED' ? 'Connect Spotify' : 'Personal turntable');

  // Inside ScrapbookEditor or when minimized, keep ultra-compact so it never obstructs the canvas
  if (isEditingScrapbook || collapsed) {
    return (
      <div className="fixed bottom-20 md:bottom-4 right-4 z-30 no-print flex items-center gap-1.5 bg-[#5B0435] text-[#FBF4EC] border border-[#EDA062]/40 rounded-full pl-2 pr-2.5 py-1.5 shadow-lg">
        <button
          type="button"
          onClick={onExpandToRadio}
          className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer"
          title="Open Everpages Radio"
        >
          <span
            className={`w-6 h-6 rounded-full bg-[#241312] border border-[#EDA062]/70 flex items-center justify-center shrink-0 ${
              isActuallyPlaying ? 'animate-vinyl-spin' : ''
            }`}
          >
            <Disc3 className="w-3.5 h-3.5 text-[#EDA062]" />
          </span>
          <span className="max-w-[110px] truncate">{title}</span>
        </button>

        {canControl && (
          <button
            type="button"
            onClick={togglePlayPause}
            title={isActuallyPlaying ? 'Pause' : 'Play'}
            className="w-6 h-6 rounded-full bg-[#EDA062] text-[#5B0435] flex items-center justify-center cursor-pointer"
          >
            {isActuallyPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
          </button>
        )}

        {!isEditingScrapbook && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand mini player"
            className="p-1 text-[#E0AE7F] hover:text-white cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <aside
      aria-label="Everpages Mini Record Player"
      className="fixed bottom-20 md:bottom-5 right-4 z-30 no-print w-[310px] sm:w-[340px] bg-[#5B0435] text-[#FBF4EC] border border-[#EDA062]/35 rounded-2xl p-3 shadow-[0_18px_36px_-10px_rgba(59,20,24,0.55)] flex items-center gap-3"
    >
      {/* Artwork + Spinning Mini Vinyl */}
      <div className="relative w-12 h-12 shrink-0 flex items-center">
        <div
          className={`w-11 h-11 rounded-full bg-[#1C1211] border border-[#EDA062]/55 overflow-hidden flex items-center justify-center shadow ${
            isActuallyPlaying ? 'animate-vinyl-spin' : ''
          }`}
        >
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <Disc3 className="w-5 h-5 text-[#EDA062]" />
          )}
        </div>
      </div>

      {/* Track & Artist */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <SpotifyBrandMark className="w-3 h-3 shrink-0" tone="green" />
          <p className="text-xs font-semibold text-[#FBF4EC] truncate">{title}</p>
        </div>
        <p className="text-[11px] text-[#E0AE7F] truncate mt-0.5">{artist}</p>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1 shrink-0">
        {uiStatus === 'NOT_CONNECTED' || uiStatus === 'NOT_AUTHORIZED' ? (
          <button
            type="button"
            onClick={connectSpotify}
            className="px-2.5 py-1.5 rounded-lg bg-[#EDA062] hover:bg-[#E0AE7F] text-[#5B0435] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
          >
            Connect
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={togglePlayPause}
              disabled={!canControl}
              title={isActuallyPlaying ? 'Pause' : 'Play (Premium & active device required)'}
              className="w-8 h-8 rounded-full bg-[#EDA062] hover:bg-[#E0AE7F] text-[#5B0435] flex items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isActuallyPlaying ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={nextTrack}
              disabled={!canControl}
              title="Next track"
              className="w-7 h-7 rounded-full bg-[#FBF4EC]/12 hover:bg-[#FBF4EC]/22 text-[#FBF4EC] flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onExpandToRadio}
          title="Open Everpages Radio turntable"
          className="w-7 h-7 rounded-lg hover:bg-[#FBF4EC]/15 text-[#E0AE7F] hover:text-white flex items-center justify-center cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Minimize mini player"
          className="w-6 h-7 rounded-lg hover:bg-[#FBF4EC]/15 text-[#E0AE7F]/80 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <Minimize2 className="w-3 h-3" />
        </button>
      </div>

      {notice && (
        <div
          role="alert"
          className="fixed bottom-40 md:bottom-24 right-4 z-30 no-print w-[310px] sm:w-[340px] rounded-2xl bg-[#FBF4EC] border border-[#A4524C]/45 p-3.5 shadow-xl text-xs text-[#633F34] space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-[#5B0435]">{notice.title}</p>
            <button
              type="button"
              onClick={clearNotice}
              className="p-0.5 text-[#633F34]/70 hover:text-[#5B0435] cursor-pointer"
              aria-label="Dismiss Spotify notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="leading-relaxed text-[11px]">{notice.message}</p>
          {config.appUrl && (
            <a
              href={config.appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B0435] hover:underline"
            >
              <span>Open Everpages in Own Tab</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
    </aside>
  );
};
