import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookmarkPlus,
  ChevronRight,
  Clock,
  Copy,
  Disc3,
  ExternalLink,
  FolderHeart,
  Heart,
  Info,
  Library,
  ListMusic,
  LogOut,
  Music,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  MusicCollection,
  MusicCollectionEntry,
  MusicMemory,
  MusicRefType,
  PrivacyLevel,
  ScrapbookBook,
  ScrapbookElement,
} from '../types/scrapbook';
import {
  SpotifyAlbumSummary,
  SpotifyArtistSummary,
  SpotifyPlaybackState,
  SpotifyPlaylistItemEntry,
  SpotifyPlaylistSummary,
  SpotifySearchResult,
  SpotifyTrack,
  fetchAlbumTracks,
  fetchArtistAlbums,
  fetchFollowedArtists,
  fetchPlaylistItems,
  fetchRecentlyPlayed,
  fetchSavedAlbums,
  fetchSavedTracks,
  fetchUserPlaylists,
  searchSpotifyCatalog,
} from '../utils/spotifyApi';
import { useSpotifyRadio } from '../context/SpotifyRadioContext';
import { VintageTurntable } from './VintageTurntable';
import { SpotifyBrandMark } from './SpotifyBrandMark';
import { PrivacyIndicator } from './PrivacyBadge';

interface EverpagesRadioViewProps {
  books: ScrapbookBook[];
  musicMemories: MusicMemory[];
  musicCollections: MusicCollection[];
  onSaveMusicMemories: (items: MusicMemory[]) => void;
  onSaveMusicCollections: (cols: MusicCollection[]) => void;
  onPlaceMusicInBookPage: (
    bookId: string,
    pageIndex: number,
    el: Omit<ScrapbookElement, 'id' | 'zIndex'>
  ) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

type RadioMainTab = 'library' | 'memories' | 'collections' | 'guide';
type LibrarySubTab = 'playlists' | 'tracks' | 'albums' | 'recent' | 'artists' | 'search';

interface PickedMusicRef {
  spotifyType: MusicRefType;
  spotifyId: string;
  spotifyUri: string;
  spotifyUrl: string;
  title: string;
  subtitle: string;
  albumName?: string;
  artworkUrl?: string;
  releaseDate?: string;
  durationMs?: number;
}

const COLLECTION_COVER_SWATCHES = [
  { color: '#5B0435', accent: '#EDA062', label: 'Crimson Violet' },
  { color: '#3E0524', accent: '#F3E2CE', label: 'Deep Wine' },
  { color: '#74184A', accent: '#F7E9D7', label: 'Velvet Mulberry' },
  { color: '#A4524C', accent: '#FBF4EC', label: 'Terracotta Clay' },
  { color: '#843B37', accent: '#F3E2CE', label: 'Rust Garnet' },
  { color: '#B96452', accent: '#FBF4EC', label: 'Spiced Clay' },
  { color: '#C67C46', accent: '#FBF4EC', label: 'Burnished Copper' },
  { color: '#EDA062', accent: '#5B0435', label: 'Sandy Brown' },
  { color: '#D58648', accent: '#3D211B', label: 'Amber Ochre' },
  { color: '#E0AE7F', accent: '#472A22', label: 'Sandy Clay' },
  { color: '#633F34', accent: '#E0AE7F', label: 'Chocolate Plum' },
  { color: '#472A22', accent: '#E0AE7F', label: 'Roasted Espresso' },
  { color: '#F3E2CE', accent: '#5B0435', label: 'Antique Sand' },
];

export const EverpagesRadioView: React.FC<EverpagesRadioViewProps> = ({
  books,
  musicMemories,
  musicCollections,
  onSaveMusicMemories,
  onSaveMusicCollections,
  onPlaceMusicInBookPage,
  onOpenReader,
}) => {
  const {
    config,
    uiStatus,
    notice,
    clearNotice,
    profile,
    playback,
    connectSpotify,
    disconnectSpotify,
    refreshNow,
    playItem,
    handleApiError,
  } = useSpotifyRadio();

  const [mainTab, setMainTab] = useState<RadioMainTab>('library');
  const [libraryTab, setLibraryTab] = useState<LibrarySubTab>('playlists');
  const [copiedUri, setCopiedUri] = useState(false);

  // Library state (fetched on-demand, never fabricated)
  const [loadingLib, setLoadingLib] = useState(false);
  const [playlists, setPlaylists] = useState<SpotifyPlaylistSummary[]>([]);
  const [savedTracks, setSavedTracks] = useState<SpotifyTrack[]>([]);
  const [savedAlbums, setSavedAlbums] = useState<SpotifyAlbumSummary[]>([]);
  const [recentTracks, setRecentTracks] = useState<Array<{ track: SpotifyTrack; playedAt: string }>>([]);
  const [followedArtists, setFollowedArtists] = useState<SpotifyArtistSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<SpotifySearchResult | null>(null);

  // Drill-down drawers inside Library (Playlist items / Album tracks / Artist albums)
  const [selectedPlaylist, setSelectedPlaylist] = useState<SpotifyPlaylistSummary | null>(null);
  const [playlistEntries, setPlaylistEntries] = useState<SpotifyPlaylistItemEntry[]>([]);
  const [playlistItemsNotice, setPlaylistItemsNotice] = useState<string | null>(null);

  const [selectedAlbum, setSelectedAlbum] = useState<SpotifyAlbumSummary | null>(null);
  const [albumTracks, setAlbumTracks] = useState<SpotifyTrack[]>([]);

  const [selectedArtist, setSelectedArtist] = useState<SpotifyArtistSummary | null>(null);
  const [artistAlbums, setArtistAlbums] = useState<SpotifyAlbumSummary[]>([]);

  // Music Memory composer modal
  const [memoryDraft, setMemoryDraft] = useState<PickedMusicRef | null>(null);
  const [memoryStory, setMemoryStory] = useState('');
  const [memoryPerson, setMemoryPerson] = useState('');
  const [memoryYear, setMemoryYear] = useState(String(new Date().getFullYear()));
  const [memoryMood, setMemoryMood] = useState('Nostalgic');
  const [memoryPrivacy, setMemoryPrivacy] = useState<PrivacyLevel>('shared');

  // Place on Scrapbook Page modal
  const [placeMemory, setPlaceMemory] = useState<MusicMemory | null>(null);
  const [targetBookId, setTargetBookId] = useState<string>(books[0]?.id ?? '');
  const [targetPageIdx, setTargetPageIdx] = useState<number>(0);
  const [placedBanner, setPlacedBanner] = useState<string | null>(null);

  // Add to Music Collection modal
  const [collectionPickRef, setCollectionPickRef] = useState<PickedMusicRef | null>(null);
  const [newColOpen, setNewColOpen] = useState(false);
  const [newColTitle, setNewColTitle] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColColorIdx, setNewColColorIdx] = useState(0);
  const [newColBookIds, setNewColBookIds] = useState<string[]>([]);
  const [newColPrivacy, setNewColPrivacy] = useState<PrivacyLevel>('shared');
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    musicCollections[0]?.id ?? null
  );

  const isSignedIn =
    uiStatus === 'CONNECTED' ||
    uiStatus === 'PLAYING' ||
    uiStatus === 'PAUSED' ||
    uiStatus === 'PREMIUM_REQUIRED' ||
    (Boolean(profile) && uiStatus !== 'NOT_CONNECTED' && uiStatus !== 'NOT_AUTHORIZED');

  const loadLibraryTab = useCallback(
    async (tab: LibrarySubTab) => {
      if (!isSignedIn || tab === 'search') return;
      setLoadingLib(true);
      try {
        if (tab === 'playlists') {
          const res = await fetchUserPlaylists(20, 0);
          setPlaylists(
            (res?.items || []).filter(
              (pl): pl is SpotifyPlaylistSummary => Boolean(pl && pl.id && pl.uri)
            )
          );
        } else if (tab === 'tracks') {
          const res = await fetchSavedTracks(20, 0);
          setSavedTracks(
            (res?.items || [])
              .map((x) => x?.track)
              .filter((t): t is SpotifyTrack => Boolean(t && t.id && t.uri))
          );
        } else if (tab === 'albums') {
          const res = await fetchSavedAlbums(20, 0);
          setSavedAlbums(
            (res?.items || [])
              .map((x) => x?.album)
              .filter((a): a is SpotifyAlbumSummary => Boolean(a && a.id && a.uri))
          );
        } else if (tab === 'recent') {
          const res = await fetchRecentlyPlayed(20);
          setRecentTracks(
            (res?.items || [])
              .filter((x) => Boolean(x?.track && x.track.id && x.track.uri))
              .map((x) => ({ track: x.track, playedAt: x.played_at }))
          );
        } else if (tab === 'artists') {
          const res = await fetchFollowedArtists(20);
          setFollowedArtists(
            (res?.artists?.items || []).filter(
              (a): a is SpotifyArtistSummary => Boolean(a && a.id && a.uri)
            )
          );
        }
      } catch (err) {
        handleApiError(err);
      } finally {
        setLoadingLib(false);
      }
    },
    [isSignedIn, handleApiError]
  );

  useEffect(() => {
    if (isSignedIn && mainTab === 'library') {
      loadLibraryTab(libraryTab);
    }
  }, [isSignedIn, mainTab, libraryTab, loadLibraryTab]);

  const handleOpenPlaylist = async (pl: SpotifyPlaylistSummary) => {
    setSelectedPlaylist(pl);
    setSelectedAlbum(null);
    setSelectedArtist(null);
    setPlaylistItemsNotice(null);
    setPlaylistEntries([]);

    // Personal Feb 2026 spec: playlist items only return for playlists owned by the current user
    if (profile && pl.owner?.id && pl.owner.id !== profile.id) {
      setPlaylistItemsNotice(
        `Under Spotify’s Personal tier, track contents are only returned for playlists you own. You can still play or open “${pl.name}” directly in Spotify.`
      );
      return;
    }

    setLoadingLib(true);
    try {
      const res = await fetchPlaylistItems(pl.id, 25, 0);
      const normalized = (res?.items || [])
        .map((entry) => {
          if (!entry) return null;
          const legacyTrack = (entry as unknown as { track?: SpotifyTrack | null }).track;
          const resolvedItem = entry.item ?? legacyTrack ?? null;
          return { ...entry, item: resolvedItem };
        })
        .filter((entry): entry is SpotifyPlaylistItemEntry => Boolean(entry));
      setPlaylistEntries(normalized);
    } catch {
      setPlaylistItemsNotice(
        'Track items for this playlist could not be loaded under Personal tier. Try opening it directly in Spotify.'
      );
    } finally {
      setLoadingLib(false);
    }
  };

  const handleOpenAlbum = async (album: SpotifyAlbumSummary) => {
    setSelectedAlbum(album);
    setSelectedPlaylist(null);
    setSelectedArtist(null);
    setAlbumTracks([]);
    setLoadingLib(true);
    try {
      const res = await fetchAlbumTracks(album.id, 25);
      setAlbumTracks(
        (res?.items || []).filter((t): t is SpotifyTrack => Boolean(t && t.id && t.uri))
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingLib(false);
    }
  };

  const handleOpenArtist = async (artist: SpotifyArtistSummary) => {
    setSelectedArtist(artist);
    setSelectedPlaylist(null);
    setSelectedAlbum(null);
    setArtistAlbums([]);
    setLoadingLib(true);
    try {
      const res = await fetchArtistAlbums(artist.id, 10);
      setArtistAlbums(
        (res?.items || []).filter((a): a is SpotifyAlbumSummary => Boolean(a && a.id && a.uri))
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingLib(false);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q || !isSignedIn) return;
    setLoadingLib(true);
    setSelectedPlaylist(null);
    setSelectedAlbum(null);
    setSelectedArtist(null);
    try {
      const res = await searchSpotifyCatalog(q, ['track', 'album', 'artist', 'playlist'], 10);
      setSearchResult(res || null);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingLib(false);
    }
  };

  const openMemoryComposerFromRef = (ref: PickedMusicRef) => {
    setMemoryDraft(ref);
    setMemoryStory('');
    setMemoryPerson('');
    setMemoryYear(String(new Date().getFullYear()));
    setMemoryMood('Nostalgic');
    setMemoryPrivacy('shared');
  };

  const openMemoryComposerFromCurrentPlayback = (pb: SpotifyPlaybackState | null) => {
    const item = pb?.item;
    if (!item) return;
    openMemoryComposerFromRef({
      spotifyType: 'track',
      spotifyId: item.id,
      spotifyUri: item.uri,
      spotifyUrl: item.external_urls?.spotify || '',
      title: item.name,
      subtitle:
        item.artists?.map((a) => a.name).join(', ') || item.show?.name || 'Spotify',
      albumName: item.album?.name,
      artworkUrl: item.album?.images?.[0]?.url || item.images?.[0]?.url,
      releaseDate: item.album?.release_date,
      durationMs: item.duration_ms,
    });
  };

  const handleSaveMemoryDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memoryDraft) return;
    const created: MusicMemory = {
      id: `mm_${Date.now()}`,
      spotifyType: memoryDraft.spotifyType,
      spotifyId: memoryDraft.spotifyId,
      spotifyUri: memoryDraft.spotifyUri,
      spotifyUrl: memoryDraft.spotifyUrl,
      title: memoryDraft.title,
      subtitle: memoryDraft.subtitle,
      albumName: memoryDraft.albumName,
      artworkUrl: memoryDraft.artworkUrl,
      releaseDate: memoryDraft.releaseDate,
      durationMs: memoryDraft.durationMs,
      story: memoryStory.trim() || 'Saved to my Everpages soundtrack.',
      person: memoryPerson.trim() || undefined,
      year: memoryYear.trim() || undefined,
      mood: memoryMood.trim() || undefined,
      privacy: memoryPrivacy,
      createdAt: new Date().toISOString(),
    };
    onSaveMusicMemories([created, ...musicMemories]);
    setMemoryDraft(null);
    setMainTab('memories');
  };

  const handlePlaceMusicOnPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeMemory || !targetBookId) return;
    onPlaceMusicInBookPage(targetBookId, targetPageIdx, {
      type: 'music',
      x: 170,
      y: 230,
      width: 340,
      height: 155,
      rotation: -1.5,
      locked: false,
      opacity: 1,
      musicCard: {
        spotifyType: placeMemory.spotifyType,
        spotifyId: placeMemory.spotifyId,
        spotifyUri: placeMemory.spotifyUri,
        spotifyUrl: placeMemory.spotifyUrl,
        title: placeMemory.title,
        subtitle: placeMemory.subtitle,
        albumName: placeMemory.albumName,
        artworkUrl: placeMemory.artworkUrl,
        story: placeMemory.story,
        person: placeMemory.person,
        year: placeMemory.year,
        sourceMusicMemoryId: placeMemory.id,
      },
    });
    const book = books.find((b) => b.id === targetBookId);
    const updatedMemories = musicMemories.map((m) =>
      m.id === placeMemory.id
        ? {
            ...m,
            linkedBookId: targetBookId,
            linkedPageId: book?.pages[targetPageIdx]?.id,
          }
        : m
    );
    onSaveMusicMemories(updatedMemories);
    setPlacedBanner(
      `Placed “${placeMemory.title}” onto ${book?.title ?? 'your scrapbook'} (Page ${targetPageIdx + 1}).`
    );
    setPlaceMemory(null);
    setTimeout(() => setPlacedBanner(null), 4000);
  };

  const handleAddRefToCollection = (collectionId: string, ref: PickedMusicRef) => {
    const entry: MusicCollectionEntry = {
      id: `mce_${Date.now()}`,
      spotifyType: ref.spotifyType,
      spotifyId: ref.spotifyId,
      spotifyUri: ref.spotifyUri,
      spotifyUrl: ref.spotifyUrl,
      title: ref.title,
      subtitle: ref.subtitle,
      artworkUrl: ref.artworkUrl,
    };
    onSaveMusicCollections(
      musicCollections.map((col) =>
        col.id === collectionId
          ? {
              ...col,
              coverArtworkUrl: col.coverArtworkUrl || ref.artworkUrl,
              items: [entry, ...col.items],
            }
          : col
      )
    );
    setCollectionPickRef(null);
    setActiveCollectionId(collectionId);
    setMainTab('collections');
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    const swatch = COLLECTION_COVER_SWATCHES[newColColorIdx] ?? COLLECTION_COVER_SWATCHES[0];
    const created: MusicCollection = {
      id: `mcol_${Date.now()}`,
      title: newColTitle.trim(),
      description: newColDesc.trim() || 'Personal soundtrack collection.',
      coverColor: swatch.color,
      coverAccent: swatch.accent,
      linkedBookIds: newColBookIds,
      items: [],
      privacy: newColPrivacy,
      createdAt: new Date().toISOString(),
    };
    onSaveMusicCollections([created, ...musicCollections]);
    setActiveCollectionId(created.id);
    setNewColOpen(false);
    setNewColTitle('');
    setNewColDesc('');
    setNewColBookIds([]);
  };

  const activeCollection =
    musicCollections.find((c) => c.id === activeCollectionId) ?? musicCollections[0] ?? null;

  const trackToRef = (t: SpotifyTrack): PickedMusicRef => ({
    spotifyType: 'track',
    spotifyId: t.id,
    spotifyUri: t.uri,
    spotifyUrl: t.external_urls?.spotify || '',
    title: t.name,
    subtitle: t.artists?.map((a) => a.name).join(', ') || 'Unknown Artist',
    albumName: t.album?.name,
    artworkUrl: t.album?.images?.[0]?.url,
    releaseDate: t.album?.release_date,
    durationMs: t.duration_ms,
  });

  const renderTrackRow = (t: SpotifyTrack, keyPrefix: string, idx: number, extraSub?: string) => {
    const ref = trackToRef(t);
    return (
      <div
        key={`${keyPrefix}-${t.id}-${idx}`}
        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FBF4EC] border border-[#633F34]/15 hover:border-[#A4524C]/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#5B0435] shrink-0 flex items-center justify-center border border-[#633F34]/15">
            {ref.artworkUrl ? (
              <img
                src={ref.artworkUrl}
                alt={t.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Disc3 className="w-5 h-5 text-[#EDA062]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm text-[#5B0435] truncate">{t.name}</p>
            <p className="text-xs text-[#633F34] truncate">
              {ref.subtitle}
              {ref.albumName ? ` · ${ref.albumName}` : ''}
              {extraSub ? ` · ${extraSub}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => playItem({ uris: [t.uri] })}
            title="Play on active Spotify device (Premium required)"
            className="w-9 h-9 rounded-lg bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] flex items-center justify-center cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 ml-0.5" />
          </button>
          <button
            type="button"
            onClick={() => openMemoryComposerFromRef(ref)}
            title="Save as Music Memory"
            className="px-2.5 h-9 rounded-lg bg-[#F5E6D4] hover:bg-[#EDA062]/40 text-[#5B0435] text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Memory</span>
          </button>
          <button
            type="button"
            onClick={() => setCollectionPickRef(ref)}
            title="Add to Music Collection"
            className="w-9 h-9 rounded-lg bg-[#F5E6D4] hover:bg-[#E0AE7F]/45 text-[#633F34] flex items-center justify-center cursor-pointer"
          >
            <FolderHeart className="w-3.5 h-3.5" />
          </button>
          {ref.spotifyUrl && (
            <a
              href={ref.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open in Spotify"
              className="w-9 h-9 rounded-lg bg-white border border-[#633F34]/15 hover:border-[#5B0435] text-[#633F34] flex items-center justify-center"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-screen pb-28 md:pb-16 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full space-y-7">
      {/* Header */}
      <header className="pb-6 border-b border-[#633F34]/18 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">
            Personal Soundtrack Corner · Official Spotify Web API (Personal Tier)
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1 tracking-tight">
            Everpages Radio
          </h1>
          <p className="text-sm text-[#633F34] mt-2 leading-relaxed">
            Spin your Spotify soundtrack on a warm vintage turntable, explore your personal library, and weave favorite songs into Music Memories and scrapbook spreads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {profile ? (
            <div className="flex items-center gap-2.5 bg-[#FBF4EC] border border-[#633F34]/20 rounded-xl px-3.5 py-2">
              {profile.images?.[0]?.url ? (
                <img
                  src={profile.images[0].url}
                  alt={profile.display_name || 'Spotify profile'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <SpotifyBrandMark className="w-5 h-5" tone="green" />
              )}
              <div className="text-xs leading-tight">
                <p className="font-semibold text-[#5B0435]">
                  {profile.display_name || 'Spotify Listener'}
                </p>
                <p className="text-[#633F34]/80">Connected · Personal tier</p>
              </div>
              <button
                type="button"
                onClick={disconnectSpotify}
                className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5E6D4] hover:bg-[#A4524C] hover:text-[#FBF4EC] text-xs font-medium text-[#633F34] cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={connectSpotify}
              disabled={uiStatus === 'CONNECTING'}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold shadow-xs cursor-pointer whitespace-nowrap disabled:opacity-65"
            >
              <SpotifyBrandMark className="w-4 h-4" tone="green" />
              <span>
                {uiStatus === 'CONNECTING' ? 'Connecting…' : 'Connect Spotify'}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Placed feedback */}
      {placedBanner && (
        <div className="px-4 py-3 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium flex items-center justify-between gap-3">
          <span>{placedBanner}</span>
          <button
            type="button"
            onClick={() => setPlacedBanner(null)}
            className="text-[#EDA062] hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Connection / Error / Rate-Limit / Premium Notice Banner */}
      {notice && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBF4EC] border border-[#A4524C]/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#A4524C] shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-[#5B0435]">{notice.title}</p>
              <p className="text-[#633F34] leading-relaxed">{notice.message}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {config.appUrl && (
              <a
                href={config.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F5E6D4] hover:bg-[#EDA062]/45 text-[#5B0435] text-xs font-medium whitespace-nowrap"
              >
                <span>Open in Own Tab</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {!config.configured && (
              <button
                type="button"
                onClick={() => setMainTab('guide')}
                className="px-3 py-1.5 rounded-lg bg-[#EDA062] text-[#5B0435] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Setup & Callback URL
              </button>
            )}
            {(notice.status === 'NOT_AUTHORIZED' || notice.status === 'USER_NOT_ALLOWED') && (
              <button
                type="button"
                onClick={connectSpotify}
                className="px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                Reauthorize
              </button>
            )}
            {notice.status === 'QUOTA_EXCEEDED' && (
              <button
                type="button"
                onClick={() => refreshNow(true)}
                className="px-3 py-1.5 rounded-lg bg-[#EDA062] text-[#5B0435] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                Check Again
              </button>
            )}
            <button
              type="button"
              onClick={clearNotice}
              className="px-2.5 py-1.5 rounded-lg bg-[#F5E6D4] text-[#633F34] text-xs cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Hero Centerpiece: The Vintage Record Player */}
      <VintageTurntable
        onSaveCurrentAsMemory={
          playback?.item ? () => openMemoryComposerFromCurrentPlayback(playback) : undefined
        }
      />

      {/* Official Spotify Attribution & Developer Tier Transparency Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FBF4EC] border border-[#633F34]/15 text-xs text-[#633F34]">
        <div className="flex items-center gap-2">
          <SpotifyBrandMark className="w-4 h-4 shrink-0" tone="green" />
          <span>
            Spotify content & metadata provided via the official Spotify Web API. Everpages is an independent scrapbook app, not an official Spotify product.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMainTab('guide')}
          className="text-[#5B0435] font-semibold hover:underline cursor-pointer whitespace-nowrap"
        >
          Personal Tier & Premium Rules →
        </button>
      </div>

      {/* Main Navigation Tabs within Everpages Radio */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#633F34]/15 pb-3">
        {(
          [
            { id: 'library', label: 'Spotify Library', Icon: Library },
            { id: 'memories', label: `Music Memories (${musicMemories.length})`, Icon: Sparkles },
            { id: 'collections', label: `Music Collections (${musicCollections.length})`, Icon: FolderHeart },
            { id: 'guide', label: 'Setup & Spotify Requirements', Icon: Info },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = mainTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMainTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                  : 'bg-[#FBF4EC] text-[#633F34] border border-[#633F34]/18 hover:border-[#5B0435]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SPOTIFY MUSIC LIBRARY */}
      {mainTab === 'library' && (
        <section className="space-y-5">
          {!isSignedIn ? (
            <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#5B0435] text-[#EDA062] flex items-center justify-center mx-auto">
                <Music className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                  Open Your Spotify Library
                </h2>
                <p className="text-sm text-[#633F34] leading-relaxed">
                  Connect your Spotify account to browse your playlists, saved songs, albums, recently played tracks, followed artists, and catalog search.
                </p>
              </div>
              <button
                type="button"
                onClick={connectSpotify}
                disabled={uiStatus === 'CONNECTING'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-65"
              >
                <SpotifyBrandMark className="w-4 h-4" tone="green" />
                <span>{uiStatus === 'CONNECTING' ? 'Connecting…' : 'Connect Spotify'}</span>
              </button>
              {notice && (
                <div className="max-w-lg mx-auto rounded-xl bg-[#F5E6D4] border border-[#A4524C]/35 p-3 text-xs text-[#633F34] text-left space-y-1">
                  <p className="font-semibold text-[#5B0435]">{notice.title}</p>
                  <p className="leading-relaxed">{notice.message}</p>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Library Sub-Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'playlists', label: 'Playlists', Icon: ListMusic },
                      { id: 'tracks', label: 'Saved Tracks', Icon: Heart },
                      { id: 'albums', label: 'Albums', Icon: Disc3 },
                      { id: 'recent', label: 'Recently Played', Icon: Clock },
                      { id: 'artists', label: 'Artists', Icon: UserCheck },
                      { id: 'search', label: 'Search Spotify', Icon: Search },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setLibraryTab(id);
                        setSelectedPlaylist(null);
                        setSelectedAlbum(null);
                        setSelectedArtist(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                        libraryTab === id
                          ? 'bg-[#A4524C] text-[#FBF4EC]'
                          : 'bg-[#F5E6D4] text-[#633F34] hover:bg-[#E0AE7F]/45'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {libraryTab !== 'search' && (
                  <button
                    type="button"
                    onClick={() => loadLibraryTab(libraryTab)}
                    className="text-xs font-medium text-[#5B0435] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Refresh list
                  </button>
                )}
              </div>

              {/* Search Bar */}
              {libraryTab === 'search' && (
                <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-[#633F34]/65 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search tracks, albums, artists, or playlists on Spotify..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FBF4EC] border border-[#633F34]/25 text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Search Catalog
                  </button>
                </form>
              )}

              {loadingLib && (
                <div className="py-10 text-center text-sm text-[#633F34]">
                  Loading from Spotify…
                </div>
              )}

              {/* Drill-down: Playlist Items */}
              {!loadingLib && selectedPlaylist && (
                <div className="bg-[#F5E6D4] border border-[#633F34]/20 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedPlaylist(null)}
                        className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] text-xs font-medium text-[#5B0435] cursor-pointer"
                      >
                        ← All Playlists
                      </button>
                      <div>
                        <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                          {selectedPlaylist.name}
                        </h3>
                        <p className="text-xs text-[#633F34]">
                          By {selectedPlaylist.owner?.display_name || 'Spotify User'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playItem({ contextUri: selectedPlaylist.uri })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Play Playlist</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openMemoryComposerFromRef({
                            spotifyType: 'playlist',
                            spotifyId: selectedPlaylist.id,
                            spotifyUri: selectedPlaylist.uri,
                            spotifyUrl: selectedPlaylist.external_urls?.spotify || '',
                            title: selectedPlaylist.name,
                            subtitle: selectedPlaylist.owner?.display_name || 'Playlist',
                            artworkUrl: selectedPlaylist.images?.[0]?.url,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FBF4EC] text-[#5B0435] text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save Playlist Memory</span>
                      </button>
                    </div>
                  </div>

                  {playlistItemsNotice && (
                    <div className="p-3.5 rounded-xl bg-[#FBF4EC] border border-[#A4524C]/30 text-xs text-[#633F34] flex flex-wrap items-center justify-between gap-2">
                      <span>{playlistItemsNotice}</span>
                      {selectedPlaylist.external_urls?.spotify && (
                        <a
                          href={selectedPlaylist.external_urls.spotify}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#5B0435] hover:underline"
                        >
                          Open in Spotify →
                        </a>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    {playlistEntries
                      .filter((entry) => entry.item && entry.item.type !== 'episode')
                      .map((entry, idx) =>
                        entry.item ? renderTrackRow(entry.item, selectedPlaylist.id, idx) : null
                      )}
                  </div>
                </div>
              )}

              {/* Drill-down: Album Tracks */}
              {!loadingLib && selectedAlbum && (
                <div className="bg-[#F5E6D4] border border-[#633F34]/20 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedAlbum(null)}
                        className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] text-xs font-medium text-[#5B0435] cursor-pointer"
                      >
                        ← Back
                      </button>
                      <div>
                        <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                          {selectedAlbum.name}
                        </h3>
                        <p className="text-xs text-[#633F34]">
                          {selectedAlbum.artists?.map((a) => a.name).join(', ')}
                          {selectedAlbum.release_date ? ` · ${selectedAlbum.release_date}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => playItem({ contextUri: selectedAlbum.uri })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Play Album</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {albumTracks.map((t, idx) =>
                      renderTrackRow(
                        { ...t, album: t.album || selectedAlbum },
                        selectedAlbum.id,
                        idx
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Drill-down: Artist Albums */}
              {!loadingLib && selectedArtist && (
                <div className="bg-[#F5E6D4] border border-[#633F34]/20 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedArtist(null)}
                        className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] text-xs font-medium text-[#5B0435] cursor-pointer"
                      >
                        ← Artists
                      </button>
                      <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                        {selectedArtist.name} — Albums
                      </h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {artistAlbums.map((alb) => (
                      <button
                        key={alb.id}
                        type="button"
                        onClick={() => handleOpenAlbum(alb)}
                        className="text-left bg-[#FBF4EC] border border-[#633F34]/18 rounded-xl p-3 hover:border-[#5B0435] transition-colors cursor-pointer space-y-2"
                      >
                        <div className="aspect-square rounded-lg overflow-hidden bg-[#5B0435]">
                          {alb.images?.[0]?.url ? (
                            <img
                              src={alb.images[0].url}
                              alt={alb.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Disc3 className="w-8 h-8 text-[#EDA062]" />
                            </div>
                          )}
                        </div>
                        <p className="font-medium text-xs text-[#5B0435] truncate">{alb.name}</p>
                        <p className="text-[11px] text-[#633F34] truncate">
                          {alb.release_date?.slice(0, 4) || 'Album'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Top-Level Library Grids */}
              {!loadingLib && !selectedPlaylist && !selectedAlbum && !selectedArtist && (
                <>
                  {libraryTab === 'playlists' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {playlists.map((pl) => (
                        <article
                          key={pl.id}
                          className="bg-[#FBF4EC] border border-[#633F34]/18 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-[#5B0435]/50 transition-colors"
                        >
                          <div className="space-y-3">
                            <div className="aspect-square rounded-xl overflow-hidden bg-[#5B0435] relative">
                              {pl.images?.[0]?.url ? (
                                <img
                                  src={pl.images[0].url}
                                  alt={pl.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <ListMusic className="w-10 h-10 text-[#EDA062]" />
                                </div>
                              )}
                            </div>
                            <div>
                              <h3 className="font-serif-display text-base font-semibold text-[#5B0435] truncate">
                                {pl.name}
                              </h3>
                              <p className="text-xs text-[#633F34] truncate">
                                By {pl.owner?.display_name || 'You'}
                                {typeof pl.items?.total === 'number'
                                  ? ` · ${pl.items.total} items`
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#633F34]/12">
                            <button
                              type="button"
                              onClick={() => handleOpenPlaylist(pl)}
                              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#F5E6D4] hover:bg-[#E0AE7F]/45 text-xs font-medium text-[#5B0435] cursor-pointer whitespace-nowrap"
                            >
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() => playItem({ contextUri: pl.uri })}
                              title="Play playlist on Spotify"
                              className="w-8 h-8 rounded-lg bg-[#5B0435] text-[#FBF4EC] flex items-center justify-center cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 ml-0.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openMemoryComposerFromRef({
                                  spotifyType: 'playlist',
                                  spotifyId: pl.id,
                                  spotifyUri: pl.uri,
                                  spotifyUrl: pl.external_urls?.spotify || '',
                                  title: pl.name,
                                  subtitle: pl.owner?.display_name || 'Playlist',
                                  artworkUrl: pl.images?.[0]?.url,
                                })
                              }
                              title="Save Playlist as Music Memory"
                              className="w-8 h-8 rounded-lg bg-[#F5E6D4] text-[#5B0435] flex items-center justify-center cursor-pointer"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </article>
                      ))}
                      {playlists.length === 0 && (
                        <p className="col-span-full text-sm text-[#633F34] py-6">
                          No playlists returned yet.
                        </p>
                      )}
                    </div>
                  )}

                  {libraryTab === 'tracks' && (
                    <div className="space-y-2.5">
                      {savedTracks.map((t, i) => renderTrackRow(t, 'saved', i))}
                      {savedTracks.length === 0 && (
                        <p className="text-sm text-[#633F34] py-6">No saved tracks found.</p>
                      )}
                    </div>
                  )}

                  {libraryTab === 'albums' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                      {savedAlbums.map((alb) => (
                        <article
                          key={alb.id}
                          className="bg-[#FBF4EC] border border-[#633F34]/18 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenAlbum(alb)}
                            className="text-left space-y-2 cursor-pointer"
                          >
                            <div className="aspect-square rounded-xl overflow-hidden bg-[#5B0435]">
                              {alb.images?.[0]?.url ? (
                                <img
                                  src={alb.images[0].url}
                                  alt={alb.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Disc3 className="w-9 h-9 text-[#EDA062]" />
                                </div>
                              )}
                            </div>
                            <h3 className="font-serif-display text-sm font-semibold text-[#5B0435] truncate">
                              {alb.name}
                            </h3>
                            <p className="text-xs text-[#633F34] truncate">
                              {alb.artists?.map((a) => a.name).join(', ')}
                            </p>
                          </button>

                          <div className="flex items-center gap-1.5 pt-1 border-t border-[#633F34]/10">
                            <button
                              type="button"
                              onClick={() => playItem({ contextUri: alb.uri })}
                              className="flex-1 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                            >
                              Play
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openMemoryComposerFromRef({
                                  spotifyType: 'album',
                                  spotifyId: alb.id,
                                  spotifyUri: alb.uri,
                                  spotifyUrl: alb.external_urls?.spotify || '',
                                  title: alb.name,
                                  subtitle: alb.artists?.map((a) => a.name).join(', ') || 'Album',
                                  artworkUrl: alb.images?.[0]?.url,
                                  releaseDate: alb.release_date,
                                })
                              }
                              className="p-1.5 rounded-lg bg-[#F5E6D4] text-[#5B0435] cursor-pointer"
                              title="Save Album Memory"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  {libraryTab === 'recent' && (
                    <div className="space-y-2.5">
                      {recentTracks.map((entry, idx) =>
                        renderTrackRow(
                          entry.track,
                          'recent',
                          idx,
                          new Date(entry.playedAt).toLocaleDateString()
                        )
                      )}
                      {recentTracks.length === 0 && (
                        <p className="text-sm text-[#633F34] py-6">
                          No recently played tracks returned.
                        </p>
                      )}
                    </div>
                  )}

                  {libraryTab === 'artists' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                      {followedArtists.map((art) => (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => handleOpenArtist(art)}
                          className="bg-[#FBF4EC] border border-[#633F34]/18 rounded-2xl p-4 text-center hover:border-[#5B0435] cursor-pointer space-y-2.5"
                        >
                          <div className="w-24 h-24 rounded-full overflow-hidden mx-auto bg-[#5B0435]">
                            {art.images?.[0]?.url ? (
                              <img
                                src={art.images[0].url}
                                alt={art.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <UserCheck className="w-8 h-8 text-[#EDA062]" />
                              </div>
                            )}
                          </div>
                          <p className="font-serif-display text-sm font-semibold text-[#5B0435] truncate">
                            {art.name}
                          </p>
                          <p className="text-[11px] text-[#A4524C]">View albums →</p>
                        </button>
                      ))}
                    </div>
                  )}

                  {libraryTab === 'search' && searchResult && (
                    <div className="space-y-6">
                      {searchResult.tracks?.items && searchResult.tracks.items.filter(Boolean).length > 0 && (
                        <div className="space-y-2">
                          <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                            Tracks
                          </h3>
                          {searchResult.tracks.items
                            .filter((t): t is SpotifyTrack => Boolean(t && t.id && t.uri))
                            .map((t, i) => renderTrackRow(t, 'search', i))}
                        </div>
                      )}
                      {searchResult.albums?.items && searchResult.albums.items.filter(Boolean).length > 0 && (
                        <div className="space-y-2">
                          <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                            Albums
                          </h3>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                            {searchResult.albums.items
                              .filter((alb): alb is SpotifyAlbumSummary => Boolean(alb && alb.id && alb.uri))
                              .map((alb) => (
                                <button
                                  key={alb.id}
                                  type="button"
                                  onClick={() => handleOpenAlbum(alb)}
                                  className="text-left bg-[#FBF4EC] border border-[#633F34]/18 rounded-xl p-3 cursor-pointer space-y-2"
                                >
                                  <div className="aspect-square rounded-lg overflow-hidden bg-[#5B0435]">
                                    {alb.images?.[0]?.url && (
                                      <img
                                        src={alb.images[0].url}
                                        alt={alb.name}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    )}
                                  </div>
                                  <p className="text-xs font-semibold text-[#5B0435] truncate">
                                    {alb.name}
                                  </p>
                                  <p className="text-[11px] text-[#633F34] truncate">
                                    {alb.artists?.map((a) => a.name).join(', ')}
                                  </p>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </section>
      )}

      {/* TAB 2: MUSIC MEMORIES */}
      {mainTab === 'memories' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                Music Memories
              </h2>
              <p className="text-xs text-[#633F34] mt-0.5">
                Keep personal stories tied to the songs, albums, and playlists that shaped a chapter of your life, and place them onto scrapbook pages.
              </p>
            </div>
            {playback?.item && (
              <button
                type="button"
                onClick={() => openMemoryComposerFromCurrentPlayback(playback)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span>Save Currently Playing Track</span>
              </button>
            )}
          </div>

          {musicMemories.length === 0 ? (
            <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-8 text-center space-y-3">
              <Disc3 className="w-10 h-10 text-[#A4524C] mx-auto" />
              <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                No Music Memories Saved Yet
              </h3>
              <p className="text-sm text-[#633F34] max-w-md mx-auto">
                Click <strong>Save Music Memory</strong> on the turntable or next to any song, album, or playlist in your Spotify Library to preserve why it matters.
              </p>
              <button
                type="button"
                onClick={() => setMainTab('library')}
                className="px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
              >
                Browse Spotify Library
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {musicMemories.map((mm) => {
                const linkedBook = mm.linkedBookId
                  ? books.find((b) => b.id === mm.linkedBookId)
                  : null;
                return (
                  <article
                    key={mm.id}
                    className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#5B0435] shrink-0 shadow-xs">
                          {mm.artworkUrl ? (
                            <img
                              src={mm.artworkUrl}
                              alt={mm.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Disc3 className="w-7 h-7 text-[#EDA062]" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#A4524C]">
                              {mm.spotifyType}
                              {mm.year ? ` · ${mm.year}` : ''}
                            </span>
                            <PrivacyIndicator privacy={mm.privacy} />
                          </div>
                          <h3 className="font-serif-display text-lg font-semibold text-[#5B0435] truncate mt-0.5">
                            {mm.title}
                          </h3>
                          <p className="text-xs text-[#633F34] truncate">{mm.subtitle}</p>
                        </div>
                      </div>

                      <p className="font-handwritten text-xl text-[#5B0435] leading-snug">
                        “{mm.story}”
                      </p>

                      {(mm.person || mm.mood || linkedBook) && (
                        <div className="text-xs text-[#633F34]/85 space-y-1">
                          {(mm.person || mm.mood) && (
                            <p>
                              {[mm.person ? `With ${mm.person}` : '', mm.mood]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                          {linkedBook && (
                            <button
                              type="button"
                              onClick={() => onOpenReader(linkedBook.id, 0)}
                              className="text-[#5B0435] font-medium hover:underline cursor-pointer"
                            >
                              Placed in {linkedBook.title} →
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#633F34]/12 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            playItem(
                              mm.spotifyType === 'track'
                                ? { uris: [mm.spotifyUri] }
                                : { contextUri: mm.spotifyUri }
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Play</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPlaceMemory(mm);
                            setTargetBookId(books[0]?.id ?? '');
                            setTargetPageIdx(0);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EDA062]/45 hover:bg-[#EDA062]/70 text-[#5B0435] text-xs font-medium cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Place on Page</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {mm.spotifyUrl && (
                          <a
                            href={mm.spotifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-[#F5E6D4] text-[#633F34]"
                            title="Open in Spotify"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onSaveMusicMemories(musicMemories.filter((x) => x.id !== mm.id))
                          }
                          className="p-1.5 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] cursor-pointer"
                          title="Delete Music Memory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PERSONAL MUSIC COLLECTIONS */}
      {mainTab === 'collections' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                Music Collections
              </h2>
              <p className="text-xs text-[#633F34] mt-0.5">
                Curate personal soundtracks tied to specific scrapbooks, rainy afternoons, and chapters of your life.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewColOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>New Music Collection</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Album-Sleeve Collection Cards */}
            <div className="lg:col-span-5 space-y-3">
              {musicCollections.map((col) => {
                const selected = activeCollection?.id === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setActiveCollectionId(col.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-4 cursor-pointer ${
                      selected
                        ? 'bg-[#FBF4EC] border-[#5B0435] ring-1 ring-[#5B0435] shadow-sm'
                        : 'bg-[#F5E6D4]/85 border-[#633F34]/18 hover:bg-[#FBF4EC]'
                    }`}
                  >
                    <div
                      className="w-16 h-16 rounded-xl shrink-0 flex items-center justify-center overflow-hidden shadow-xs relative"
                      style={{ backgroundColor: col.coverColor, color: col.coverAccent }}
                    >
                      {col.coverArtworkUrl ? (
                        <img
                          src={col.coverArtworkUrl}
                          alt={col.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Disc3 className="w-7 h-7" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif-display text-base font-semibold text-[#5B0435] truncate">
                        {col.title}
                      </h3>
                      <p className="text-xs text-[#633F34] line-clamp-1 mt-0.5">
                        {col.description}
                      </p>
                      <p className="text-[11px] text-[#A4524C] mt-1 tabular-nums">
                        {col.items.length} saved · {col.linkedBookIds.length} linked book
                        {col.linkedBookIds.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#633F34]/60 shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Selected Collection Detail */}
            {activeCollection && (
              <div className="lg:col-span-7 bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#633F34]/15">
                  <div>
                    <PrivacyIndicator privacy={activeCollection.privacy} />
                    <h3 className="font-serif-display text-2xl font-semibold text-[#5B0435] mt-1">
                      {activeCollection.title}
                    </h3>
                    <p className="text-sm text-[#633F34] mt-1">{activeCollection.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveMusicCollections(
                        musicCollections.filter((c) => c.id !== activeCollection.id)
                      )
                    }
                    className="p-2 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] cursor-pointer"
                    title="Delete collection"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Linked Scrapbooks */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#5B0435]">Linked Scrapbook Books</p>
                  <div className="flex flex-wrap gap-2">
                    {books.map((bk) => {
                      const linked = activeCollection.linkedBookIds.includes(bk.id);
                      return (
                        <button
                          key={bk.id}
                          type="button"
                          onClick={() => {
                            const nextIds = linked
                              ? activeCollection.linkedBookIds.filter((id) => id !== bk.id)
                              : [...activeCollection.linkedBookIds, bk.id];
                            onSaveMusicCollections(
                              musicCollections.map((c) =>
                                c.id === activeCollection.id ? { ...c, linkedBookIds: nextIds } : c
                              )
                            );
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            linked
                              ? 'bg-[#5B0435] text-[#FBF4EC]'
                              : 'bg-[#F5E6D4] text-[#633F34] hover:bg-[#E0AE7F]/45'
                          }`}
                        >
                          {bk.title}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Saved Spotify Entries inside this Collection */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#5B0435]">
                      Soundtrack Pieces ({activeCollection.items.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => setMainTab('library')}
                      className="text-xs font-medium text-[#A4524C] hover:underline cursor-pointer"
                    >
                      + Add from Spotify Library
                    </button>
                  </div>

                  {activeCollection.items.length === 0 ? (
                    <div className="p-5 rounded-xl bg-[#F5E6D4]/75 text-xs text-[#633F34]">
                      This collection has no tracks yet. Open your Spotify Library tab and click the folder-heart icon on any song to add it here.
                    </div>
                  ) : (
                    activeCollection.items.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F5E6D4]/70 border border-[#633F34]/15"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#5B0435] shrink-0">
                            {entry.artworkUrl ? (
                              <img
                                src={entry.artworkUrl}
                                alt={entry.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Disc3 className="w-5 h-5 text-[#EDA062]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#5B0435] truncate">
                              {entry.title}
                            </p>
                            <p className="text-xs text-[#633F34] truncate">{entry.subtitle}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              playItem(
                                entry.spotifyType === 'track'
                                  ? { uris: [entry.spotifyUri] }
                                  : { contextUri: entry.spotifyUri }
                              )
                            }
                            className="w-8 h-8 rounded-lg bg-[#5B0435] text-[#FBF4EC] flex items-center justify-center cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          </button>
                          {entry.spotifyUrl && (
                            <a
                              href={entry.spotifyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-8 h-8 rounded-lg bg-[#FBF4EC] text-[#633F34] flex items-center justify-center"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onSaveMusicCollections(
                                musicCollections.map((c) =>
                                  c.id === activeCollection.id
                                    ? { ...c, items: c.items.filter((i) => i.id !== entry.id) }
                                    : c
                                )
                              )
                            }
                            className="w-8 h-8 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: PERSONAL TIER, REDIRECT URI & PREMIUM GUIDE */}
      {mainTab === 'guide' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-6 space-y-3">
            <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              Spotify Personal Tier Requirements
            </h3>
            <ul className="space-y-2 text-xs text-[#633F34] leading-relaxed list-disc pl-4">
              <li>
                <strong>App Owner Premium:</strong> The owner of the Personal-tier Spotify app must hold an active Spotify Premium subscription, otherwise API calls return HTTP 403.
              </li>
              <li>
                <strong>5-User Allowlist:</strong> Up to 5 additional users can be added under <em>User Management</em> in the Spotify Developer Dashboard. Unlisted users receive HTTP 403.
              </li>
              <li>
                <strong>Playback vs. Browsing:</strong> Allowlisted non-Premium users can browse playlists, saved tracks, albums, and search results, whereas playback controls (Play, Pause, Next, Previous, Seek, Volume) require <strong>Spotify Premium</strong> and an active Spotify device.
              </li>
              <li>
                <strong>Commercial / Public Use:</strong> To expand beyond Personal tier later, apply at{' '}
                <a
                  href="https://developer.spotify.com/business/apply"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#5B0435] font-semibold underline"
                >
                  developer.spotify.com/business/apply
                </a>
                .
              </li>
            </ul>
          </div>

          <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-6 space-y-3">
            <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              Dashboard Redirect URI &amp; Secrets
            </h3>
            <p className="text-xs text-[#633F34] leading-relaxed">
              Open{' '}
              <a
                href="https://developer.spotify.com/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#5B0435] font-semibold underline"
              >
                Spotify Developer Dashboard
              </a>
              , save both your Development &amp; Shared <code>/auth/callback</code> Redirect URIs below, and set <code>SPOTIFY_CLIENT_ID</code> and <code>SPOTIFY_CLIENT_SECRET</code> inside AI Studio <strong>Settings &gt; Secrets</strong>:
            </p>
            <div className="flex items-center gap-2 bg-[#F5E6D4] border border-[#633F34]/20 rounded-xl p-2.5">
              <code className="text-xs text-[#5B0435] flex-1 truncate">{config.redirectUri}</code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(config.redirectUri);
                  setCopiedUri(true);
                  setTimeout(() => setCopiedUri(false), 1800);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs cursor-pointer shrink-0"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedUri ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="text-[11px] text-[#633F34]/85 space-y-1">
              <p>
                <strong>SPOTIFY_CLIENT_ID:</strong> {config.configured ? 'Configured' : 'Not yet set in Secrets'}
              </p>
              <p>
                <strong>SPOTIFY_CLIENT_SECRET:</strong>{' '}
                Optional (Server-side PKCE authorization active)
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Save Music Memory Modal */}
      {memoryDraft && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMemoryDraft}
            className="w-full max-w-lg bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                Save Music Memory
              </h3>
              <button
                type="button"
                onClick={() => setMemoryDraft(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5E6D4] text-[#633F34] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F5E6D4]">
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#5B0435] shrink-0">
                {memoryDraft.artworkUrl ? (
                  <img
                    src={memoryDraft.artworkUrl}
                    alt={memoryDraft.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Disc3 className="w-6 h-6 text-[#EDA062] m-3" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#5B0435] truncate">{memoryDraft.title}</p>
                <p className="text-xs text-[#633F34] truncate">{memoryDraft.subtitle}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5B0435] mb-1">
                Why is this music special?
              </label>
              <textarea
                rows={3}
                required
                value={memoryStory}
                onChange={(e) => setMemoryStory(e.target.value)}
                placeholder="Write the memory, drive, holiday, or feeling tied to this piece..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/25 text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#633F34] mb-1">Person</label>
                <input
                  type="text"
                  value={memoryPerson}
                  onChange={(e) => setMemoryPerson(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#633F34] mb-1">Year</label>
                <input
                  type="text"
                  value={memoryYear}
                  onChange={(e) => setMemoryYear(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#633F34] mb-1">Privacy</label>
                <select
                  value={memoryPrivacy}
                  onChange={(e) => setMemoryPrivacy(e.target.value as PrivacyLevel)}
                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                >
                  <option value="private">Private</option>
                  <option value="shared">Shared</option>
                  <option value="collaborative">Collaborative</option>
                  <option value="public">Public</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMemoryDraft(null)}
                className="px-4 py-2 rounded-lg bg-[#F5E6D4] text-xs font-medium text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#5B0435] text-xs font-semibold text-[#FBF4EC] cursor-pointer"
              >
                Save Memory
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Place Music Memory onto Scrapbook Page Modal */}
      {placeMemory && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handlePlaceMusicOnPage}
            className="w-full max-w-md bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                Attach to Scrapbook Page
              </h3>
              <button
                type="button"
                onClick={() => setPlaceMemory(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5E6D4] text-[#633F34] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#5B0435] mb-1">Choose Scrapbook</label>
                <select
                  value={targetBookId}
                  onChange={(e) => {
                    setTargetBookId(e.target.value);
                    setTargetPageIdx(0);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20"
                >
                  {books.map((bk) => (
                    <option key={bk.id} value={bk.id}>
                      {bk.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#5B0435] mb-1">Choose Page</label>
                <select
                  value={targetPageIdx}
                  onChange={(e) => setTargetPageIdx(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20"
                >
                  {(books.find((b) => b.id === targetBookId)?.pages || []).map((pg, idx) => (
                    <option key={pg.id} value={idx}>
                      Page {idx + 1}: {pg.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlaceMemory(null)}
                className="px-4 py-2 rounded-lg bg-[#F5E6D4] text-xs font-medium text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#5B0435] text-xs font-semibold text-[#FBF4EC] cursor-pointer"
              >
                Place Music Card
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pick Collection Modal */}
      {collectionPickRef && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                Add to Music Collection
              </h3>
              <button
                type="button"
                onClick={() => setCollectionPickRef(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5E6D4] text-[#633F34] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#633F34]">
              Choose where to file <strong>{collectionPickRef.title}</strong>:
            </p>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {musicCollections.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => handleAddRefToCollection(col.id, collectionPickRef)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#F5E6D4] hover:bg-[#EDA062]/45 text-xs font-semibold text-[#5B0435] flex items-center justify-between cursor-pointer"
                >
                  <span>{col.title}</span>
                  <span className="text-[#633F34] font-normal">{col.items.length} saved</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* New Music Collection Modal */}
      {newColOpen && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCollection}
            className="w-full max-w-md bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                New Music Collection
              </h3>
              <button
                type="button"
                onClick={() => setNewColOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F5E6D4] text-[#633F34] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#5B0435] mb-1">Collection Title</label>
                <input
                  type="text"
                  required
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                  placeholder="e.g., Sunday Kitchen Jazz"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5B0435] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                  placeholder="What mood or season does this collection belong to?"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5B0435] mb-1.5">Sleeve Color</label>
                <div className="flex flex-wrap gap-2">
                  {COLLECTION_COVER_SWATCHES.map((sw, idx) => (
                    <button
                      type="button"
                      key={sw.label}
                      title={sw.label}
                      onClick={() => setNewColColorIdx(idx)}
                      style={{ backgroundColor: sw.color }}
                      className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                        newColColorIdx === idx
                          ? 'ring-2 ring-offset-2 ring-[#5B0435] scale-110'
                          : 'border-black/20 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-medium text-[#5B0435] mb-1">Privacy</label>
                <select
                  value={newColPrivacy}
                  onChange={(e) => setNewColPrivacy(e.target.value as PrivacyLevel)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20"
                >
                  <option value="private">Private</option>
                  <option value="shared">Shared</option>
                  <option value="collaborative">Collaborative</option>
                  <option value="public">Public</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewColOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#F5E6D4] text-xs font-medium text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#5B0435] text-xs font-semibold text-[#FBF4EC] cursor-pointer"
              >
                Create Collection
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
