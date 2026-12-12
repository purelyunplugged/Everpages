import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Edit3,
  Link2,
  Plus,
  Sparkles,
  Stars,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ConstellationGroup,
  ConstellationStar,
  DiaryEntry,
  FutureLetter,
  KeepsakeObject,
  LittleDetail,
  MemoryJarNote,
  ObservatoryLinkedType,
  ReadingRoomBook,
  ScrapbookBook,
  SpokenQuote,
  StarVisualStyle,
} from '../types/scrapbook';
import { PALETTE_ACCENT_SWATCHES } from '../data/scrapbookPalettes';

interface MemoryConstellationViewProps {
  constellations: ConstellationGroup[];
  stars: ConstellationStar[];
  books: ScrapbookBook[];
  keepsakes?: KeepsakeObject[];
  spokenQuotes?: SpokenQuote[];
  memoryJar?: MemoryJarNote[];
  futureLetters?: FutureLetter[];
  littleDetails?: LittleDetail[];
  readingBooks?: ReadingRoomBook[];
  diaryEntries?: DiaryEntry[];
  diaryLockEnabled?: boolean;
  onSaveConstellations: (groups: ConstellationGroup[], stars: ConstellationStar[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
  onNavigateSection?: (section: string) => void;
}

const CONSTELLATION_COLORS = PALETTE_ACCENT_SWATCHES.map((s) => s.value);

interface ArchiveCandidate {
  id: string;
  type: ObservatoryLinkedType;
  label: string;
  title: string;
  note: string;
  dateISO: string;
  person?: string;
  place?: string;
  photoSrc?: string;
  linkedBookId?: string;
  linkedPageId?: string;
}

const StarGlyph: React.FC<{
  styleType: StarVisualStyle;
  color: string;
  size: number;
  selected: boolean;
}> = ({ styleType, color, size, selected }) => {
  const glow = `0 0 18px ${color}, 0 0 6px #FBF4EC`;
  if (styleType === 'compass') {
    return (
      <svg
        width={size + 10}
        height={size + 10}
        viewBox="0 0 24 24"
        className={`transition-transform group-hover:scale-125 ${selected ? 'scale-125' : ''}`}
        style={{ filter: `drop-shadow(0 0 6px ${color})` }}
      >
        <path
          d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5L12 1Z"
          fill={color}
          stroke="#FBF4EC"
          strokeWidth="0.7"
        />
      </svg>
    );
  }
  if (styleType === 'spark') {
    return (
      <svg
        width={size + 8}
        height={size + 8}
        viewBox="0 0 24 24"
        className={`transition-transform group-hover:scale-125 ${selected ? 'scale-125' : ''}`}
        style={{ filter: `drop-shadow(0 0 7px ${color})` }}
      >
        <circle cx="12" cy="12" r="4.5" fill="#FBF4EC" />
        <path d="M12 2V7M12 17V22M2 12H7M17 12H22" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (styleType === 'halo') {
    return (
      <span
        className={`relative flex items-center justify-center rounded-full transition-transform group-hover:scale-125 ${
          selected ? 'scale-125' : ''
        }`}
        style={{
          width: size + 8,
          height: size + 8,
          border: `1.5px solid ${color}`,
          boxShadow: glow,
        }}
      >
        <span
          className="rounded-full"
          style={{
            width: Math.max(6, size - 4),
            height: Math.max(6, size - 4),
            backgroundColor: '#FBF4EC',
          }}
        />
      </span>
    );
  }
  return (
    <span
      className={`block rounded-full transition-transform group-hover:scale-125 ${
        selected ? 'ring-4 ring-[#EDA062]/45 scale-125' : ''
      }`}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        boxShadow: glow,
      }}
    />
  );
};

export const MemoryConstellationView: React.FC<MemoryConstellationViewProps> = ({
  constellations,
  stars,
  books,
  keepsakes = [],
  spokenQuotes = [],
  memoryJar = [],
  futureLetters = [],
  littleDetails = [],
  readingBooks = [],
  diaryEntries = [],
  diaryLockEnabled = false,
  onSaveConstellations,
  onOpenReader,
  onNavigateSection,
}) => {
  const [selectedConstellationId, setSelectedConstellationId] = useState<string>('All');
  const [selectedStarId, setSelectedStarId] = useState<string | null>(stars[0]?.id ?? null);
  const [connectFromStarId, setConnectFromStarId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const [showNewGroup, setShowNewGroup] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ConstellationGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupTheme, setGroupTheme] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupColor, setGroupColor] = useState(CONSTELLATION_COLORS[0]);

  const [showNewStar, setShowNewStar] = useState(false);
  const [starTitle, setStarTitle] = useState('');
  const [starNote, setStarNote] = useState('');
  const [starGroupId, setStarGroupId] = useState(constellations[0]?.id ?? '');
  const [starDate, setStarDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [starPerson, setStarPerson] = useState('');
  const [starPlace, setStarPlace] = useState('');
  const [starPhoto, setStarPhoto] = useState<string | undefined>(undefined);
  const [starBookId, setStarBookId] = useState('');
  const [starPageId, setStarPageId] = useState('');
  const [starLinkedType, setStarLinkedType] = useState<ObservatoryLinkedType | undefined>(undefined);
  const [starLinkedId, setStarLinkedId] = useState<string | undefined>(undefined);
  const [starStyle, setStarStyle] = useState<StarVisualStyle>('glow');
  const [starSize, setStarSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [pendingCoords, setPendingCoords] = useState<{ x: number; y: number } | null>(null);

  const [showUnexpectedDrawer, setShowUnexpectedDrawer] = useState(false);

  // Build real archive candidates from existing Everpages data (never invented)
  const archiveCandidates = useMemo<ArchiveCandidate[]>(() => {
    const list: ArchiveCandidate[] = [];

    books.forEach((b) => {
      b.pages.forEach((pg) => {
        const photoEl = pg.elements.find((el) => el.type === 'photo' && el.src);
        const textEl = pg.elements.find((el) => el.type === 'text' && el.content);
        list.push({
          id: `${b.id}::${pg.id}`,
          type: 'book-page',
          label: `Scrapbook · ${b.title}`,
          title: pg.title,
          note: textEl?.content?.slice(0, 140) || photoEl?.caption || `Page inside ${b.title}`,
          dateISO: pg.updatedAt.slice(0, 10),
          photoSrc: photoEl?.src || b.coverImage,
          linkedBookId: b.id,
          linkedPageId: pg.id,
        });
      });
    });

    keepsakes.forEach((k) => {
      list.push({
        id: k.id,
        type: 'keepsake',
        label: `Keepsake · ${k.category}`,
        title: k.title,
        note: k.description,
        dateISO: k.dateISO,
        person: k.person,
        place: k.location,
        photoSrc: k.photoSrc,
        linkedBookId: k.linkedBookId,
        linkedPageId: k.linkedPageId,
      });
    });

    spokenQuotes.forEach((q) => {
      list.push({
        id: q.id,
        type: 'quote',
        label: `Quote · ${q.speaker}`,
        title: `“${q.quote.slice(0, 48)}${q.quote.length > 48 ? '…' : ''}”`,
        note: q.context || q.quote,
        dateISO: q.dateISO,
        person: q.speaker,
        place: q.location,
        photoSrc: q.photoSrc,
        linkedBookId: q.linkedBookId,
        linkedPageId: q.linkedPageId,
      });
    });

    memoryJar.forEach((j) => {
      list.push({
        id: j.id,
        type: 'jar',
        label: `Memory Jar · ${j.category}`,
        title: j.text.slice(0, 46) + (j.text.length > 46 ? '…' : ''),
        note: j.text,
        dateISO: j.dateISO,
        person: j.person,
        photoSrc: j.photoSrc,
      });
    });

    littleDetails.forEach((d) => {
      list.push({
        id: d.id,
        type: 'ordinary-day',
        label: 'Ordinary Days',
        title: d.content.slice(0, 46) + (d.content.length > 46 ? '…' : ''),
        note: d.content,
        dateISO: d.dateISO,
        person: d.person,
        photoSrc: d.photoSrc,
      });
    });

    readingBooks.forEach((rb) => {
      list.push({
        id: rb.id,
        type: 'reading-book',
        label: 'Reading Room',
        title: rb.title,
        note: rb.journalThoughts || rb.description || `By ${rb.author}`,
        dateISO: rb.finishDate || rb.dateAdded,
        photoSrc: rb.coverImage,
      });
    });

    futureLetters.forEach((fl) => {
      list.push({
        id: fl.id,
        type: 'letter',
        label: 'Letter',
        title: fl.title,
        note: `Written to ${fl.recipientName}`,
        dateISO: fl.createdAt.slice(0, 10),
        person: fl.recipientName,
      });
    });

    if (!diaryLockEnabled) {
      diaryEntries.forEach((de) => {
        list.push({
          id: de.id,
          type: 'diary',
          label: 'Secret Diary',
          title: de.title,
          note: de.content.slice(0, 140),
          dateISO: de.dateISO,
          photoSrc: de.photos[0],
        });
      });
    }

    return list;
  }, [
    books,
    keepsakes,
    spokenQuotes,
    memoryJar,
    littleDetails,
    readingBooks,
    futureLetters,
    diaryEntries,
    diaryLockEnabled,
  ]);

  const visibleConstellations = useMemo(
    () =>
      selectedConstellationId === 'All'
        ? constellations
        : constellations.filter((c) => c.id === selectedConstellationId),
    [constellations, selectedConstellationId]
  );

  const visibleStars = useMemo(
    () =>
      selectedConstellationId === 'All'
        ? stars
        : stars.filter((s) => s.constellationId === selectedConstellationId),
    [stars, selectedConstellationId]
  );

  const selectedStar = stars.find((s) => s.id === selectedStarId) ?? null;

  // Connected stars to selectedStar (bidirectional lookup across all groups)
  const connectedStars = useMemo(() => {
    if (!selectedStar) return [];
    const connectedIds = new Set<string>();
    constellations.forEach((group) => {
      group.connections.forEach(([a, b]) => {
        if (a === selectedStar.id) connectedIds.add(b);
        if (b === selectedStar.id) connectedIds.add(a);
      });
    });
    return stars.filter((s) => connectedIds.has(s.id));
  }, [selectedStar, constellations, stars]);

  // Unexpected cross-year or cross-constellation connections derived from real star metadata
  const unexpectedConnections = useMemo(() => {
    const discoveries: Array<{
      id: string;
      starA: ConstellationStar;
      starB: ConstellationStar;
      reason: string;
      alreadyConnected: boolean;
    }> = [];

    const isConnected = (idA: string, idB: string) =>
      constellations.some((c) =>
        c.connections.some(([x, y]) => (x === idA && y === idB) || (x === idB && y === idA))
      );

    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const a = stars[i];
        const b = stars[j];
        const yearA = a.dateISO?.slice(0, 4);
        const yearB = b.dateISO?.slice(0, 4);
        const samePerson =
          a.person && b.person && a.person.trim().toLowerCase() === b.person.trim().toLowerCase();
        const samePlace =
          a.place && b.place && a.place.trim().toLowerCase() === b.place.trim().toLowerCase();
        const sameDayDiffYear =
          a.dateISO &&
          b.dateISO &&
          yearA !== yearB &&
          a.dateISO.slice(5, 10) === b.dateISO.slice(5, 10);

        let reason = '';
        if (samePerson && yearA !== yearB) {
          reason = `Both stars remember ${a.person} across ${yearA} & ${yearB}`;
        } else if (samePlace && yearA !== yearB) {
          reason = `Both occurred in ${a.place} in different years`;
        } else if (sameDayDiffYear) {
          reason = `Same calendar date (${a.dateISO.slice(5)}) in ${yearA} & ${yearB}`;
        } else if (samePerson && a.constellationId !== b.constellationId) {
          reason = `${a.person} appears in two different constellations`;
        }

        if (reason) {
          discoveries.push({
            id: `${a.id}__${b.id}`,
            starA: a,
            starB: b,
            reason,
            alreadyConnected: isConnected(a.id, b.id),
          });
        }
      }
    }

    return discoveries;
  }, [stars, constellations]);

  const handleSkyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!showNewStar) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(10, Math.min(90, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    setPendingCoords({ x, y });
  };

  const openGroupModalForCreate = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupTheme('');
    setGroupDesc('');
    setGroupColor(CONSTELLATION_COLORS[constellations.length % CONSTELLATION_COLORS.length]);
    setShowNewGroup(true);
  };

  const openGroupModalForEdit = (group: ConstellationGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupTheme(group.theme);
    setGroupDesc(group.description ?? '');
    setGroupColor(group.color);
    setShowNewGroup(true);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;

    if (editingGroup) {
      const updated = constellations.map((c) =>
        c.id === editingGroup.id
          ? {
              ...c,
              name: groupName.trim(),
              theme: groupTheme.trim() || c.theme,
              description: groupDesc.trim() || undefined,
              color: groupColor,
            }
          : c
      );
      onSaveConstellations(updated, stars);
    } else {
      const created: ConstellationGroup = {
        id: `con_${Date.now()}`,
        name: groupName.trim(),
        theme: groupTheme.trim() || 'Connected memories',
        description: groupDesc.trim() || undefined,
        color: groupColor,
        connections: [],
      };
      onSaveConstellations([...constellations, created], stars);
      setSelectedConstellationId(created.id);
      setStarGroupId(created.id);
    }
    setShowNewGroup(false);
    setEditingGroup(null);
  };

  const handlePickArchiveItem = (candId: string) => {
    const found = archiveCandidates.find((c) => c.id === candId);
    if (!found) return;
    setStarTitle(found.title);
    setStarNote(found.note);
    setStarDate(found.dateISO);
    setStarPerson(found.person ?? '');
    setStarPlace(found.place ?? '');
    setStarPhoto(found.photoSrc);
    setStarBookId(found.linkedBookId ?? '');
    setStarPageId(found.linkedPageId ?? '');
    setStarLinkedType(found.type);
    setStarLinkedId(found.id);
  };

  const handleCreateStar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!starTitle.trim() || !starGroupId) return;
    const coords = pendingCoords ?? {
      x: Math.round(16 + Math.random() * 68),
      y: Math.round(16 + Math.random() * 68),
    };
    const created: ConstellationStar = {
      id: `star_${Date.now()}`,
      constellationId: starGroupId,
      title: starTitle.trim(),
      note: starNote.trim(),
      dateISO: starDate,
      person: starPerson.trim() || undefined,
      place: starPlace.trim() || undefined,
      photoSrc: starPhoto,
      linkedBookId: starBookId || undefined,
      linkedPageId: starPageId || undefined,
      linkedItemType: starLinkedType,
      linkedItemId: starLinkedId,
      starStyle,
      x: coords.x,
      y: coords.y,
      size: starSize,
    };
    onSaveConstellations(constellations, [...stars, created]);
    setSelectedStarId(created.id);
    setStarTitle('');
    setStarNote('');
    setStarPerson('');
    setStarPlace('');
    setStarPhoto(undefined);
    setStarBookId('');
    setStarPageId('');
    setStarLinkedType(undefined);
    setStarLinkedId(undefined);
    setPendingCoords(null);
    setShowNewStar(false);
  };

  const connectTwoStars = (idA: string, idB: string) => {
    if (idA === idB) return;
    const starB = stars.find((s) => s.id === idB);
    const starA = stars.find((s) => s.id === idA);
    const targetGroupId = starA?.constellationId || starB?.constellationId;
    if (!targetGroupId) return;
    const updatedGroups = constellations.map((c) => {
      if (c.id !== targetGroupId) return c;
      const exists = c.connections.some(
        ([x, y]) => (x === idA && y === idB) || (x === idB && y === idA)
      );
      if (exists) return c;
      return { ...c, connections: [...c.connections, [idA, idB] as [string, string]] };
    });
    onSaveConstellations(updatedGroups, stars);
  };

  const disconnectTwoStars = (idA: string, idB: string) => {
    const updatedGroups = constellations.map((c) => ({
      ...c,
      connections: c.connections.filter(
        ([x, y]) => !((x === idA && y === idB) || (x === idB && y === idA))
      ),
    }));
    onSaveConstellations(updatedGroups, stars);
  };

  const handleStarClick = (star: ConstellationStar, e: React.MouseEvent) => {
    e.stopPropagation();
    if (connectFromStarId) {
      if (connectFromStarId !== star.id) {
        connectTwoStars(connectFromStarId, star.id);
      }
      setConnectFromStarId(null);
      setSelectedStarId(star.id);
      return;
    }
    setSelectedStarId(star.id);
  };

  const deleteStar = (starId: string) => {
    const nextStars = stars.filter((s) => s.id !== starId);
    const nextGroups = constellations.map((c) => ({
      ...c,
      connections: c.connections.filter(([a, b]) => a !== starId && b !== starId),
    }));
    onSaveConstellations(nextGroups, nextStars);
    if (selectedStarId === starId) setSelectedStarId(null);
  };

  const activeGroup =
    selectedConstellationId !== 'All'
      ? constellations.find((c) => c.id === selectedConstellationId) ?? null
      : null;

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full space-y-6">
      <header className="pb-5 border-b border-[#633F34]/15 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Celestial Memory Universe</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            The Memory Observatory
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2">
            Every saved memory shines as a star. Weave constellations across childhood, family, travels, and discover unexpected threads across years.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setShowUnexpectedDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer whitespace-nowrap transition-colors ${
              showUnexpectedDrawer
                ? 'bg-[#EDA062] text-[#5B0435] border-[#EDA062]'
                : 'bg-[#FBF4EC] text-[#5B0435] border-[#633F34]/20 hover:border-[#5B0435]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>Unexpected Connections ({unexpectedConnections.length})</span>
          </button>

          <button
            onClick={openGroupModalForCreate}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EEDCC5] text-[#633F34] border border-[#633F34]/15 hover:bg-[#E0AE7F]/50 cursor-pointer whitespace-nowrap"
          >
            + New Constellation
          </button>

          <button
            onClick={() => {
              setShowNewStar((v) => !v);
              setConnectFromStarId(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>{showNewStar ? 'Cancel Star' : 'Add Memory Star'}</span>
          </button>
        </div>
      </header>

      {/* Unexpected Connections Discovery Panel */}
      {showUnexpectedDrawer && (
        <section className="stationery-card rounded-2xl p-5 space-y-3 border border-[#EDA062]/50">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                Unexpected Threads Across Your Sky
              </h2>
              <p className="text-xs text-[#633F34]">
                Shared people, places, and calendar echoes detected solely from your real saved memories.
              </p>
            </div>
            <button
              onClick={() => setShowUnexpectedDrawer(false)}
              className="p-1 text-[#633F34] hover:text-[#5B0435] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {unexpectedConnections.length === 0 ? (
            <p className="text-xs italic text-[#633F34]/80 py-2">
              Add people, places, or dates across different years to uncover matching threads between stars.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {unexpectedConnections.map((disc) => (
                <div
                  key={disc.id}
                  className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5B0435] truncate">
                      {disc.starA.title} ↔ {disc.starB.title}
                    </p>
                    <p className="text-[11px] text-[#A4524C] mt-0.5">{disc.reason}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedStarId(disc.starA.id)}
                      className="px-2.5 py-1 rounded-md bg-[#EEDCC5] text-[11px] font-medium text-[#5B0435] cursor-pointer"
                    >
                      Inspect
                    </button>
                    {!disc.alreadyConnected && (
                      <button
                        type="button"
                        onClick={() => connectTwoStars(disc.starA.id, disc.starB.id)}
                        className="px-2.5 py-1 rounded-md bg-[#5B0435] text-[11px] font-medium text-[#FBF4EC] cursor-pointer"
                      >
                        Link Stars
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Filter & Zoom Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedConstellationId('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
              selectedConstellationId === 'All'
                ? 'bg-[#5B0435] text-[#FBF4EC]'
                : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
            }`}
          >
            All Sky ({stars.length})
          </button>
          {constellations.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedConstellationId(c.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                selectedConstellationId === c.id
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: c.color }} />
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {activeGroup && (
            <button
              type="button"
              onClick={() => openGroupModalForEdit(activeGroup)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs text-[#5B0435] cursor-pointer"
            >
              <Edit3 className="w-3 h-3 text-[#A4524C]" />
              <span>Edit “{activeGroup.name}”</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 text-xs text-[#633F34]">
            <button
              onClick={() => setZoom((z) => Math.max(0.85, Math.round((z - 0.15) * 100) / 100))}
              className="p-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/50 cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.15) * 100) / 100))}
              className="p-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/50 cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {activeGroup && (activeGroup.theme || activeGroup.description) && (
        <div className="px-4 py-2.5 rounded-xl bg-[#FBF4EC]/80 border border-[#633F34]/15 text-xs text-[#633F34] flex items-center justify-between gap-2">
          <span>
            <strong className="text-[#5B0435]">{activeGroup.name}:</strong>{' '}
            {activeGroup.description || activeGroup.theme}
          </span>
        </div>
      )}

      {connectFromStarId && (
        <div className="px-4 py-2.5 rounded-xl bg-[#EDA062]/25 border border-[#EDA062]/50 text-xs text-[#5B0435] flex items-center justify-between">
          <span>Click any second star on the sky to connect it with a delicate constellation line.</span>
          <button onClick={() => setConnectFromStarId(null)} className="underline cursor-pointer font-medium">
            Cancel
          </button>
        </div>
      )}

      {/* Interactive Sky + Star Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl overflow-auto border-2 border-[#EDA062]/35 bg-[#1C0613] shadow-2xl">
          <div
            onClick={handleSkyClick}
            className={`relative w-full h-[460px] sm:h-[560px] origin-center transition-transform duration-300 ${
              showNewStar ? 'cursor-crosshair' : ''
            }`}
            style={{
              transform: `scale(${zoom})`,
              backgroundImage:
                'radial-gradient(circle at 28% 25%, rgba(91,4,53,0.52), transparent 55%), radial-gradient(circle at 74% 72%, rgba(237,160,98,0.14), transparent 48%), radial-gradient(circle at 50% 50%, #2B081B 0%, #15050F 100%)',
            }}
          >
            {/* Subtle Antique Brass Astrolabe & Compass Rings */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <circle cx="50" cy="50" r="22" fill="none" stroke="#EDA062" strokeOpacity="0.12" strokeWidth="0.2" strokeDasharray="0.8 0.8" />
              <circle cx="50" cy="50" r="38" fill="none" stroke="#EDA062" strokeOpacity="0.14" strokeWidth="0.25" />
              <circle cx="50" cy="50" r="46" fill="none" stroke="#E0AE7F" strokeOpacity="0.09" strokeWidth="0.18" />
              <line x1="50" y1="2" x2="50" y2="98" stroke="#EDA062" strokeOpacity="0.08" strokeWidth="0.18" />
              <line x1="2" y1="50" x2="98" y2="50" stroke="#EDA062" strokeOpacity="0.08" strokeWidth="0.18" />
            </svg>

            {/* Ambient background star dust */}
            {Array.from({ length: 54 }).map((_, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-[#FBF4EC]/45 animate-pulse pointer-events-none"
                style={{
                  width: i % 4 === 0 ? 2.5 : 1.5,
                  height: i % 4 === 0 ? 2.5 : 1.5,
                  left: `${(i * 37) % 96 + 2}%`,
                  top: `${(i * 53) % 94 + 3}%`,
                  animationDuration: `${2.4 + (i % 5) * 0.7}s`,
                }}
              />
            ))}

            {/* Constellation Connection Lines (uses all stars when looking up endpoints so cross-constellation links render!) */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              {visibleConstellations.map((group) =>
                group.connections.map(([idA, idB], idx) => {
                  const sA = visibleStars.find((s) => s.id === idA);
                  const sB = visibleStars.find((s) => s.id === idB);
                  if (!sA || !sB) return null;
                  return (
                    <line
                      key={`${group.id}-${idx}`}
                      x1={sA.x}
                      y1={sA.y}
                      x2={sB.x}
                      y2={sB.y}
                      stroke={group.color}
                      strokeWidth="0.38"
                      strokeOpacity="0.78"
                      strokeDasharray="1.1 0.8"
                    />
                  );
                })
              )}
            </svg>

            {/* Memory Stars */}
            {visibleStars.map((star) => {
              const group = constellations.find((c) => c.id === star.constellationId);
              const isSelected = selectedStarId === star.id;
              const starSizePx = star.size === 'lg' ? 18 : star.size === 'md' ? 14 : 11;
              return (
                <button
                  key={star.id}
                  onClick={(e) => handleStarClick(star, e)}
                  style={{ left: `${star.x}%`, top: `${star.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none flex flex-col items-center"
                >
                  <StarGlyph
                    styleType={star.starStyle ?? 'glow'}
                    color={group?.color ?? '#EDA062'}
                    size={starSizePx}
                    selected={isSelected}
                  />
                  <span className="mt-1.5 block text-[10px] text-[#FBF4EC]/90 whitespace-nowrap bg-[#1C0613]/85 border border-[#EDA062]/25 px-1.5 py-0.5 rounded">
                    {star.title}
                  </span>
                </button>
              );
            })}

            {pendingCoords && (
              <span
                style={{ left: `${pendingCoords.x}%`, top: `${pendingCoords.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-[#EDA062] bg-[#EDA062]/40 pointer-events-none"
              />
            )}
          </div>
        </div>

        {/* Right Detail Panel or Add Star Form */}
        <aside className="lg:col-span-4 stationery-card rounded-2xl p-6 space-y-4">
          {showNewStar ? (
            <form onSubmit={handleCreateStar} className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-lg font-semibold text-[#5B0435]">Place a Memory Star</h2>
                <button type="button" onClick={() => setShowNewStar(false)} className="text-[#633F34] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[#633F34]/80">
                {pendingCoords
                  ? `Selected sky position (${pendingCoords.x}%, ${pendingCoords.y}%).`
                  : 'Click anywhere on the night sky or submit to auto-place.'}
              </p>

              {/* Turn an existing real saved memory into a star */}
              {archiveCandidates.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#F3E2CE]/70 border border-[#633F34]/18 space-y-1">
                  <label className="block text-[11px] font-semibold text-[#5B0435]">
                    Choose a Saved Memory (Optional)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => handlePickArchiveItem(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/20 rounded text-xs text-[#3D211B]"
                  >
                    <option value="">Pick from your Everpages archive...</option>
                    {archiveCandidates.map((cand) => (
                      <option key={`${cand.type}-${cand.id}`} value={cand.id}>
                        {cand.label} — {cand.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <input
                type="text"
                required
                value={starTitle}
                onChange={(e) => setStarTitle(e.target.value)}
                placeholder="Star memory title..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
              />
              <select
                value={starGroupId}
                onChange={(e) => setStarGroupId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              >
                {constellations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={starNote}
                onChange={(e) => setStarNote(e.target.value)}
                placeholder="Memory description..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={starDate}
                  onChange={(e) => setStarDate(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
                <input
                  type="text"
                  value={starPerson}
                  onChange={(e) => setStarPerson(e.target.value)}
                  placeholder="Person"
                  className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
              </div>
              <input
                type="text"
                value={starPlace}
                onChange={(e) => setStarPlace(e.target.value)}
                placeholder="Place (optional)"
                className="w-full px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-[#A4524C] mb-1">Star Style</label>
                  <select
                    value={starStyle}
                    onChange={(e) => setStarStyle(e.target.value as StarVisualStyle)}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                  >
                    <option value="glow">Soft Glow</option>
                    <option value="compass">North Star</option>
                    <option value="spark">Celestial Spark</option>
                    <option value="halo">Gilded Halo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-[#A4524C] mb-1">Brightness Size</label>
                  <select
                    value={starSize}
                    onChange={(e) => setStarSize(e.target.value as 'sm' | 'md' | 'lg')}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                  >
                    <option value="sm">Subtle</option>
                    <option value="md">Medium</option>
                    <option value="lg">Bright</option>
                  </select>
                </div>
              </div>

              <select
                value={starBookId}
                onChange={(e) => setStarBookId(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              >
                <option value="">Link to a scrapbook (optional)</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer hover:bg-[#49032B]"
              >
                Light Star in Sky
              </button>
            </form>
          ) : selectedStar ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs text-[#A4524C] font-medium">
                    {constellations.find((c) => c.id === selectedStar.constellationId)?.name}
                  </span>
                  <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435] mt-0.5">
                    {selectedStar.title}
                  </h2>
                  <p className="text-xs text-[#633F34]/80 tabular-nums mt-0.5">
                    {[selectedStar.dateISO, selectedStar.person, selectedStar.place].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <button
                  onClick={() => deleteStar(selectedStar.id)}
                  className="p-1.5 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] cursor-pointer"
                  title="Remove star"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {selectedStar.photoSrc && (
                <div className="bg-[#FFFDF9] p-2 pb-4 border border-[#633F34]/20 shadow-xs photo-gloss-sheen">
                  <img
                    src={selectedStar.photoSrc}
                    alt={selectedStar.title}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              )}

              <p className="text-sm text-[#633F34] leading-relaxed">{selectedStar.note}</p>

              {/* Star visual style quick switcher */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#633F34]/80">Star style</span>
                <div className="flex gap-1">
                  {(['glow', 'compass', 'spark', 'halo'] as StarVisualStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        onSaveConstellations(
                          constellations,
                          stars.map((s) => (s.id === selectedStar.id ? { ...s, starStyle: st } : s))
                        )
                      }
                      className={`px-2 py-0.5 rounded capitalize text-[11px] cursor-pointer border ${
                        (selectedStar.starStyle ?? 'glow') === st
                          ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                          : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/18'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Connected Stars Navigation */}
              {connectedStars.length > 0 && (
                <div className="pt-3 border-t border-[#633F34]/15 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B0435]">
                    <Stars className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Connected Stars ({connectedStars.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {connectedStars.map((cs) => (
                      <div
                        key={cs.id}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F3E2CE]/65 border border-[#633F34]/12 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedStarId(cs.id)}
                          className="text-left font-medium text-[#5B0435] hover:underline truncate cursor-pointer"
                        >
                          → {cs.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => disconnectTwoStars(selectedStar.id, cs.id)}
                          className="text-[10px] text-[#A4524C] hover:text-[#5B0435] cursor-pointer shrink-0 ml-2"
                        >
                          Unlink
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#633F34]/15">
                <button
                  onClick={() => setConnectFromStarId(selectedStar.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-xs font-medium text-[#633F34] hover:bg-[#E0AE7F]/50 cursor-pointer whitespace-nowrap"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Connect to Another Star</span>
                </button>
                {selectedStar.linkedBookId && (
                  <button
                    onClick={() => onOpenReader(selectedStar.linkedBookId!, 0)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-xs font-medium text-[#FBF4EC] cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#EDA062]" />
                    <span>Open Book</span>
                  </button>
                )}
                {!selectedStar.linkedBookId && selectedStar.linkedItemType && onNavigateSection && (
                  <button
                    onClick={() => {
                      const map: Record<ObservatoryLinkedType, string> = {
                        'book-page': 'books',
                        diary: 'diary',
                        quote: 'quotes',
                        keepsake: 'keepsakes',
                        letter: 'letters',
                        jar: 'jar',
                        'reading-book': 'readingroom',
                        'ordinary-day': 'details',
                      };
                      onNavigateSection(map[selectedStar.linkedItemType!]);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-xs font-medium text-[#FBF4EC] cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#EDA062]" />
                    <span>Open Memory</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 space-y-2">
              <Sparkles className="w-7 h-7 text-[#A4524C] mx-auto opacity-80" />
              <p className="font-serif-display text-lg text-[#5B0435]">Select any glowing star</p>
              <p className="text-xs text-[#633F34]/80">
                Click a star to read its memory, navigate along constellation lines, or add a memory from your archive.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Create / Edit Constellation Modal */}
      {showNewGroup && (
        <div
          onClick={() => setShowNewGroup(false)}
          className="fixed inset-0 z-50 bg-[#230916]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="stationery-card rounded-2xl max-w-md w-full p-6 shadow-2xl"
          >
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              {editingGroup ? `Edit “${editingGroup.name}”` : 'Create Constellation'}
            </h2>
            <form onSubmit={handleSaveGroup} className="space-y-3.5 mt-4 text-xs">
              <input
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g., Childhood, Friends, Special Years"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
              />
              <input
                type="text"
                value={groupTheme}
                onChange={(e) => setGroupTheme(e.target.value)}
                placeholder="Theme tagline"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <textarea
                rows={2}
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder="Longer constellation description (optional)"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <div className="space-y-1.5">
                <span className="text-[#633F34] block">Constellation Color:</span>
                <div className="flex flex-wrap gap-2 items-center">
                  {PALETTE_ACCENT_SWATCHES.map((swatch) => (
                    <button
                      type="button"
                      key={swatch.value}
                      title={swatch.label}
                      onClick={() => setGroupColor(swatch.value)}
                      style={{ backgroundColor: swatch.value }}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                        groupColor === swatch.value
                          ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                          : 'border-black/15 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewGroup(false)}
                  className="px-3 py-2 text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer"
                >
                  {editingGroup ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
