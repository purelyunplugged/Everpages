import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Edit3,
  Eye,
  Frame,
  ImagePlus,
  Landmark,
  Lock,
  MapPin,
  Plus,
  Settings2,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  KeepsakeObject,
  MuseumExhibit,
  MuseumRoom,
  MuseumRoomStyle,
  PrivacyLevel,
  ScrapbookBook,
  SpokenQuote,
} from '../types/scrapbook';
import {
  PALETTE_ACCENT_SWATCHES,
  PALETTE_PAPER_SWATCHES,
  isColorDark,
} from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface SecretMuseumViewProps {
  rooms: MuseumRoom[];
  books: ScrapbookBook[];
  keepsakes: KeepsakeObject[];
  quotes: SpokenQuote[];
  onSaveRooms: (rooms: MuseumRoom[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

const PRESET_ROOM_IDEAS = [
  'The Childhood Gallery',
  'The Friendship Room',
  'The Family Archives',
  'The Summer Exhibition',
  'The Things That Made Me Laugh',
  'The People Who Changed My Life',
  'The Little Things I Treasure',
];

const ROOM_STYLE_META: Record<
  MuseumRoomStyle,
  { label: string; defaultWall: string; defaultAccent: string; textureCss: string }
> = {
  'linen-gallery': {
    label: 'Sunlit Linen Gallery',
    defaultWall: '#FBF4EC',
    defaultAccent: '#A4524C',
    textureCss:
      'repeating-linear-gradient(90deg, rgba(99,63,52,0.03) 0 1px, transparent 1px 6px)',
  },
  'parchment-salon': {
    label: 'Parchment Salon',
    defaultWall: '#F3E2CE',
    defaultAccent: '#5B0435',
    textureCss:
      'radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.4), rgba(99,63,52,0.07) 100%)',
  },
  'walnut-cabinet': {
    label: 'Walnut Curiosity Cabinet',
    defaultWall: '#633F34',
    defaultAccent: '#EDA062',
    textureCss:
      'repeating-linear-gradient(90deg, rgba(251,244,236,0.035) 0 2px, transparent 2px 12px)',
  },
  'velvet-exhibition': {
    label: 'Crimson Velvet Wing',
    defaultWall: '#5B0435',
    defaultAccent: '#E0AE7F',
    textureCss:
      'radial-gradient(circle at 30% 25%, rgba(237,160,98,0.14), transparent 55%)',
  },
};

const EXHIBIT_CATEGORIES: MuseumExhibit['category'][] = [
  'Photograph',
  'Keepsake',
  'Letter',
  'Quote',
  'Artifact',
  'Story',
];

export const SecretMuseumView: React.FC<SecretMuseumViewProps> = ({
  rooms,
  books,
  keepsakes,
  quotes,
  onSaveRooms,
  onOpenReader,
}) => {
  const [viewMode, setViewMode] = useState<'owner' | 'shared-preview'>('owner');
  const [activeRoomId, setActiveRoomId] = useState<string>(rooms[0]?.id ?? '');
  const [inspectedExhibit, setInspectedExhibit] = useState<MuseumExhibit | null>(null);

  // Room Create / Edit modal
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomName, setRoomName] = useState(PRESET_ROOM_IDEAS[0]);
  const [roomDesc, setRoomDesc] = useState('');
  const [roomStyle, setRoomStyle] = useState<MuseumRoomStyle>('linen-gallery');
  const [roomWall, setRoomWall] = useState('#FBF4EC');
  const [roomAccent, setRoomAccent] = useState('#A4524C');
  const [roomPrivacy, setRoomPrivacy] = useState<PrivacyLevel>('private');

  // Exhibit Create / Edit modal
  const [exhibitModalOpen, setExhibitModalOpen] = useState(false);
  const [editingExhibitId, setEditingExhibitId] = useState<string | null>(null);
  const [exNumber, setExNumber] = useState('EX-005');
  const [exTitle, setExTitle] = useState('');
  const [exSubtitle, setExSubtitle] = useState('');
  const [exCategory, setExCategory] = useState<MuseumExhibit['category']>('Photograph');
  const [exStory, setExStory] = useState('');
  const [exDate, setExDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [exPeople, setExPeople] = useState('');
  const [exLocation, setExLocation] = useState('');
  const [exWhy, setExWhy] = useState('');
  const [exPhoto, setExPhoto] = useState<string | undefined>(undefined);
  const [exLinkedBookId, setExLinkedBookId] = useState<string>('');
  const [exLinkedPageIndex, setExLinkedPageIndex] = useState<number>(0);

  const visibleRooms = useMemo(() => {
    if (viewMode === 'shared-preview') {
      return rooms.filter((r) => r.privacy !== 'private');
    }
    return rooms;
  }, [rooms, viewMode]);

  const activeRoom = useMemo(
    () => visibleRooms.find((r) => r.id === activeRoomId) ?? visibleRooms[0] ?? null,
    [visibleRooms, activeRoomId]
  );

  const isDarkWall = activeRoom ? isColorDark(activeRoom.wallColor) : false;

  const openNewRoomModal = () => {
    setEditingRoomId(null);
    setRoomName('');
    setRoomDesc('');
    setRoomStyle('linen-gallery');
    setRoomWall('#FBF4EC');
    setRoomAccent('#A4524C');
    setRoomPrivacy('private');
    setRoomModalOpen(true);
  };

  const openEditRoomModal = (room: MuseumRoom) => {
    setEditingRoomId(room.id);
    setRoomName(room.name);
    setRoomDesc(room.description);
    setRoomStyle(room.themeStyle);
    setRoomWall(room.wallColor);
    setRoomAccent(room.accentColor);
    setRoomPrivacy(room.privacy);
    setRoomModalOpen(true);
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    const now = new Date().toISOString();
    if (editingRoomId) {
      onSaveRooms(
        rooms.map((r) =>
          r.id === editingRoomId
            ? {
                ...r,
                name: roomName.trim(),
                description: roomDesc.trim(),
                themeStyle: roomStyle,
                wallColor: roomWall,
                accentColor: roomAccent,
                privacy: roomPrivacy,
                updatedAt: now,
              }
            : r
        )
      );
    } else {
      const created: MuseumRoom = {
        id: `mroom_${Date.now()}`,
        name: roomName.trim(),
        description:
          roomDesc.trim() || 'A quiet gallery of collected objects, photographs, and stories.',
        themeStyle: roomStyle,
        wallColor: roomWall,
        accentColor: roomAccent,
        privacy: roomPrivacy,
        exhibits: [],
        createdAt: now,
        updatedAt: now,
      };
      onSaveRooms([...rooms, created]);
      setActiveRoomId(created.id);
    }
    setRoomModalOpen(false);
  };

  const handleDeleteRoom = (roomId: string) => {
    const next = rooms.filter((r) => r.id !== roomId);
    onSaveRooms(next);
    if (activeRoomId === roomId) {
      setActiveRoomId(next[0]?.id ?? '');
    }
  };

  const openNewExhibitModal = () => {
    if (!activeRoom) return;
    const totalCount = rooms.reduce((sum, r) => sum + r.exhibits.length, 0) + 1;
    setEditingExhibitId(null);
    setExNumber(`EX-${String(totalCount).padStart(3, '0')}`);
    setExTitle('');
    setExSubtitle('');
    setExCategory('Photograph');
    setExStory('');
    setExDate(new Date().toISOString().slice(0, 10));
    setExPeople('');
    setExLocation('');
    setExWhy('');
    setExPhoto(undefined);
    setExLinkedBookId('');
    setExLinkedPageIndex(0);
    setExhibitModalOpen(true);
  };

  const openEditExhibitModal = (ex: MuseumExhibit) => {
    setEditingExhibitId(ex.id);
    setExNumber(ex.exhibitNumber);
    setExTitle(ex.title);
    setExSubtitle(ex.subtitle || '');
    setExCategory(ex.category);
    setExStory(ex.story);
    setExDate(ex.dateISO);
    setExPeople(ex.people);
    setExLocation(ex.location || '');
    setExWhy(ex.whyItMatters);
    setExPhoto(ex.photoSrc);
    setExLinkedBookId(ex.linkedBookId || '');
    setExLinkedPageIndex(ex.linkedPageIndex ?? 0);
    setInspectedExhibit(null);
    setExhibitModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await readAndOptimizeImageFile(file, 960);
    setExPhoto(url);
    e.target.value = '';
  };

  const handlePrefillFromArchive = (kind: 'keepsake' | 'quote' | 'book-photo', id: string) => {
    if (kind === 'keepsake') {
      const k = keepsakes.find((item) => item.id === id);
      if (!k) return;
      setExTitle(k.title);
      setExSubtitle(k.category);
      setExCategory('Keepsake');
      setExStory(k.description);
      setExDate(k.dateISO || exDate);
      setExPeople(k.person || '');
      setExLocation(k.location || '');
      if (k.photoSrc) setExPhoto(k.photoSrc);
    } else if (kind === 'quote') {
      const q = quotes.find((item) => item.id === id);
      if (!q) return;
      setExTitle(`“${q.quote.slice(0, 48)}${q.quote.length > 48 ? '...' : ''}”`);
      setExSubtitle(`Spoken by ${q.speaker}`);
      setExCategory('Quote');
      setExStory(`${q.quote}${q.context ? `\n\nContext: ${q.context}` : ''}`);
      setExDate(q.dateISO || exDate);
      setExPeople(q.speaker);
      setExLocation(q.location || '');
      if (q.photoSrc) setExPhoto(q.photoSrc);
    } else if (kind === 'book-photo') {
      for (const b of books) {
        if (b.privacy === 'private') continue;
        for (let pIdx = 0; pIdx < b.pages.length; pIdx++) {
          const pg = b.pages[pIdx];
          const el = pg.elements.find((e) => e.id === id);
          if (el) {
            setExTitle(el.caption || pg.title || b.title);
            setExSubtitle(`From ${b.title}`);
            setExCategory('Photograph');
            setExStory(el.sideNote || el.caption || `Memory preserved inside ${b.title}.`);
            setExLocation(el.locationText || '');
            if (el.src) setExPhoto(el.src);
            setExLinkedBookId(b.id);
            setExLinkedPageIndex(pIdx);
            return;
          }
        }
      }
    }
  };

  const archivePhotoCandidates = useMemo(() => {
    const out: Array<{ id: string; label: string }> = [];
    books.forEach((b) => {
      if (b.privacy === 'private') return;
      b.pages.forEach((pg) => {
        pg.elements.forEach((el) => {
          if (el.type === 'photo' && el.src) {
            out.push({
              id: el.id,
              label: `${b.title}: ${el.caption || pg.title}`,
            });
          }
        });
      });
    });
    return out;
  }, [books]);

  const handleSaveExhibit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !exTitle.trim()) return;
    const now = new Date().toISOString();
    const payload: MuseumExhibit = {
      id: editingExhibitId || `mex_${Date.now()}`,
      exhibitNumber: exNumber.trim() || 'EX-001',
      title: exTitle.trim(),
      subtitle: exSubtitle.trim() || undefined,
      category: exCategory,
      story: exStory.trim() || 'A quiet artifact preserved inside this wing.',
      dateISO: exDate || now.slice(0, 10),
      people: exPeople.trim() || 'Personal archive',
      location: exLocation.trim() || undefined,
      whyItMatters: exWhy.trim() || 'A piece of life kept close so it never fades.',
      photoSrc: exPhoto,
      linkedBookId: exLinkedBookId || undefined,
      linkedPageIndex: exLinkedBookId ? exLinkedPageIndex : undefined,
      createdAt:
        editingExhibitId
          ? activeRoom.exhibits.find((x) => x.id === editingExhibitId)?.createdAt ?? now
          : now,
    };

    onSaveRooms(
      rooms.map((r) => {
        if (r.id !== activeRoom.id) return r;
        const nextExhibits = editingExhibitId
          ? r.exhibits.map((x) => (x.id === editingExhibitId ? payload : x))
          : [...r.exhibits, payload];
        return { ...r, exhibits: nextExhibits, updatedAt: now };
      })
    );
    setExhibitModalOpen(false);
  };

  const handleDeleteExhibit = (exhibitId: string) => {
    if (!activeRoom) return;
    const now = new Date().toISOString();
    onSaveRooms(
      rooms.map((r) =>
        r.id === activeRoom.id
          ? {
              ...r,
              exhibits: r.exhibits.filter((x) => x.id !== exhibitId),
              updatedAt: now,
            }
          : r
      )
    );
    if (inspectedExhibit?.id === exhibitId) setInspectedExhibit(null);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#633F34]/15">
        <div>
          <p className="text-xs font-medium text-[#A4524C]">Curated Personal Exhibitions</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            The Secret Museum
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2 max-w-2xl">
            Arrange objects, letters, quotes, and photographs inside custom museum wings—choosing which rooms stay private and which ones are open to friends and family.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-[#EEDCC5] p-1 border border-[#633F34]/15 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('owner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                viewMode === 'owner'
                  ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                  : 'text-[#633F34] hover:text-[#5B0435]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Curator View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('shared-preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                viewMode === 'shared-preview'
                  ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                  : 'text-[#633F34] hover:text-[#5B0435]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Visitor Preview</span>
            </button>
          </div>

          {viewMode === 'owner' && (
            <button
              type="button"
              onClick={openNewRoomModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold rounded-xl hover:bg-[#49032B] cursor-pointer shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#EDA062]" />
              <span>New Museum Room</span>
            </button>
          )}
        </div>
      </header>

      {/* Gallery Room Selector Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {visibleRooms.map((room) => {
          const active = activeRoom?.id === room.id;
          return (
            <button
              key={room.id}
              type="button"
              onClick={() => setActiveRoomId(room.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                active
                  ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435] shadow-sm'
                  : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/18 hover:border-[#A4524C]/50'
              }`}
            >
              {room.privacy === 'private' ? (
                <Lock className={`w-3.5 h-3.5 ${active ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
              ) : (
                <Landmark className={`w-3.5 h-3.5 ${active ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
              )}
              <span>{room.name}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] tabular-nums ${
                  active ? 'bg-[#EDA062] text-[#5B0435]' : 'bg-[#EEDCC5] text-[#633F34]'
                }`}
              >
                {room.exhibits.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Gallery Wing */}
      {!activeRoom ? (
        <div className="stationery-card rounded-2xl p-12 text-center max-w-lg mx-auto">
          <Landmark className="w-10 h-10 text-[#A4524C] mx-auto mb-3 opacity-80" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            A new little world is waiting to be created.
          </h2>
          <p className="text-sm text-[#633F34]/80 mt-2 mb-5">
            {viewMode === 'shared-preview'
              ? 'No museum rooms are currently marked as shared. Set a room’s permission to Shared to invite friends and family inside.'
              : 'Open your first museum gallery room to display cherished artifacts and photographs.'}
          </p>
          {viewMode === 'owner' && (
            <button
              type="button"
              onClick={openNewRoomModal}
              className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold rounded-xl cursor-pointer"
            >
              Open First Gallery Room
            </button>
          )}
        </div>
      ) : (
        <section
          className="rounded-3xl border border-[#633F34]/25 p-6 sm:p-8 shadow-lg space-y-7 relative overflow-hidden"
          style={{
            backgroundColor: activeRoom.wallColor,
            backgroundImage: ROOM_STYLE_META[activeRoom.themeStyle].textureCss,
          }}
        >
          {/* Room Header Plaque */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-current/15">
            <div className={isDarkWall ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}>
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] opacity-85">
                <span>{ROOM_STYLE_META[activeRoom.themeStyle].label}</span>
                <span>·</span>
                <span>
                  {activeRoom.privacy === 'private'
                    ? 'Private Wing (Curator Only)'
                    : 'Shared with Friends & Family'}
                </span>
              </div>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold mt-1">
                {activeRoom.name}
              </h2>
              <p
                className={`text-sm mt-1.5 max-w-2xl ${
                  isDarkWall ? 'text-[#EEDCC5]/90' : 'text-[#633F34]'
                }`}
              >
                {activeRoom.description}
              </p>
            </div>

            {viewMode === 'owner' && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditRoomModal(activeRoom)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FBF4EC] text-[#5B0435] border border-[#633F34]/20 text-xs font-medium cursor-pointer hover:bg-[#EEDCC5]"
                >
                  <Settings2 className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Customize Room</span>
                </button>
                <button
                  type="button"
                  onClick={openNewExhibitModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EDA062] text-[#5B0435] text-xs font-semibold cursor-pointer hover:bg-[#E0AE7F] shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Exhibit</span>
                </button>
              </div>
            )}
          </div>

          {/* Museum Display Cases Grid */}
          {activeRoom.exhibits.length === 0 ? (
            <div className="bg-[#FBF4EC]/92 rounded-2xl p-10 text-center max-w-md mx-auto border border-[#633F34]/20">
              <Frame className="w-9 h-9 text-[#A4524C] mx-auto mb-2.5 opacity-80" />
              <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                This gallery wing is freshly painted.
              </h3>
              <p className="text-xs text-[#633F34]/85 mt-1 mb-4">
                Place a photograph, letter, quote, or physical keepsake on display here.
              </p>
              {viewMode === 'owner' && (
                <button
                  type="button"
                  onClick={openNewExhibitModal}
                  className="px-4 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                >
                  Place First Exhibit
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {activeRoom.exhibits.map((ex) => (
                <article
                  key={ex.id}
                  onClick={() => setInspectedExhibit(ex)}
                  className="group cursor-pointer rounded-2xl bg-[#FBF4EC] border border-[#633F34]/22 p-5 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between gap-4 relative"
                >
                  {/* Brass Museum Plaque Top */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded font-typewriter text-[11px] font-bold tracking-wider border"
                        style={{
                          backgroundColor: '#EEDCC5',
                          color: '#5B0435',
                          borderColor: activeRoom.accentColor,
                        }}
                      >
                        {ex.exhibitNumber}
                      </span>
                      <span className="text-[11px] font-medium text-[#A4524C]">
                        {ex.category}
                      </span>
                    </div>

                    {ex.photoSrc && (
                      <div className="p-2 bg-white border-2 border-[#633F34]/20 shadow-inner rounded-sm">
                        <img
                          src={ex.photoSrc}
                          alt={ex.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-44 object-cover"
                        />
                      </div>
                    )}

                    {/* Museum Specimen Label */}
                    <div>
                      <h3 className="font-serif-display text-xl font-semibold text-[#5B0435] leading-snug">
                        {ex.title}
                      </h3>
                      {ex.subtitle && (
                        <p className="text-xs italic text-[#A4524C] mt-0.5">{ex.subtitle}</p>
                      )}
                      <p className="text-xs text-[#633F34] mt-2 line-clamp-3 leading-relaxed">
                        {ex.story}
                      </p>
                    </div>
                  </div>

                  {/* Archival Metadata Placard */}
                  <div className="pt-3 border-t border-[#633F34]/15 space-y-1.5 text-[11px] text-[#633F34]/85">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Users className="w-3 h-3 text-[#A4524C]" />
                        {ex.people}
                      </span>
                      <span className="tabular-nums font-typewriter text-[#5B0435] shrink-0">
                        {ex.dateISO}
                      </span>
                    </div>
                    <p className="font-handwritten text-base text-[#5B0435] leading-snug line-clamp-2">
                      “{ex.whyItMatters}”
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Inspect Exhibit Modal */}
      {inspectedExhibit && (
        <div
          onClick={() => setInspectedExhibit(null)}
          className="fixed inset-0 z-50 bg-[#230916]/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl stationery-card rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#633F34]/15 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded bg-[#5B0435] text-[#EDA062] font-typewriter font-bold">
                    {inspectedExhibit.exhibitNumber}
                  </span>
                  <span className="text-[#A4524C] font-medium">{inspectedExhibit.category}</span>
                </div>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435] mt-2">
                  {inspectedExhibit.title}
                </h2>
                {inspectedExhibit.subtitle && (
                  <p className="text-sm italic text-[#A4524C] mt-0.5">{inspectedExhibit.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setInspectedExhibit(null)}
                className="p-1.5 rounded-lg hover:bg-[#EEDCC5] text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inspectedExhibit.photoSrc && (
              <div className="bg-white p-3 border-2 border-[#633F34]/20 rounded-md shadow-sm max-w-md mx-auto">
                <img
                  src={inspectedExhibit.photoSrc}
                  alt={inspectedExhibit.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-72 object-cover"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-[#EEDCC5]/55 p-3.5 rounded-xl border border-[#633F34]/12">
              <div className="flex items-center gap-1.5 text-[#5B0435]">
                <Calendar className="w-3.5 h-3.5 text-[#A4524C]" />
                <span className="tabular-nums">{inspectedExhibit.dateISO}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#5B0435]">
                <Users className="w-3.5 h-3.5 text-[#A4524C]" />
                <span className="truncate">{inspectedExhibit.people}</span>
              </div>
              {inspectedExhibit.location && (
                <div className="flex items-center gap-1.5 text-[#5B0435]">
                  <MapPin className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span className="truncate">{inspectedExhibit.location}</span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-[#A4524C]">
                  Curator’s Story
                </p>
                <p className="text-sm text-[#633F34] mt-1 leading-relaxed whitespace-pre-line">
                  {inspectedExhibit.story}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white/85 border border-[#633F34]/15">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-[#A4524C]">
                  Why It Matters
                </p>
                <p className="font-handwritten text-2xl text-[#5B0435] mt-1 leading-snug">
                  {inspectedExhibit.whyItMatters}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#633F34]/15">
              {inspectedExhibit.linkedBookId ? (
                <button
                  type="button"
                  onClick={() => {
                    const bId = inspectedExhibit.linkedBookId!;
                    const pIdx = inspectedExhibit.linkedPageIndex ?? 0;
                    setInspectedExhibit(null);
                    onOpenReader(bId, pIdx);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEDCC5] text-[#5B0435] text-xs font-semibold cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Open Linked Scrapbook Page</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#633F34]/70 tabular-nums">
                  Cataloged {inspectedExhibit.createdAt.slice(0, 10)}
                </span>
              )}

              {viewMode === 'owner' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditExhibitModal(inspectedExhibit)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F5E6D4] text-[#5B0435] text-xs font-medium cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteExhibit(inspectedExhibit.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] text-xs font-medium cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Room Create / Customize Modal */}
      {roomModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRoom}
            className="w-full max-w-lg stationery-card rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#633F34]/15 pb-3">
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                {editingRoomId ? 'Customize Museum Room' : 'Open a New Museum Room'}
              </h2>
              <button
                type="button"
                onClick={() => setRoomModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[#EEDCC5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-[#5B0435] block mb-1">Room Name</label>
              <div className="flex flex-wrap gap-1 mb-2">
                {PRESET_ROOM_IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setRoomName(idea)}
                    className="px-2 py-0.5 rounded bg-[#EEDCC5] hover:bg-[#EDA062]/50 text-[11px] text-[#5B0435] cursor-pointer"
                  >
                    {idea}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. The Childhood Gallery"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#5B0435]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#5B0435] block mb-1">Curator’s Note</label>
              <textarea
                rows={2}
                value={roomDesc}
                onChange={(e) => setRoomDesc(e.target.value)}
                placeholder="What makes this wing special?"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs text-[#633F34]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#5B0435] block mb-1">Gallery Style</label>
                <select
                  value={roomStyle}
                  onChange={(e) => {
                    const next = e.target.value as MuseumRoomStyle;
                    setRoomStyle(next);
                    setRoomWall(ROOM_STYLE_META[next].defaultWall);
                    setRoomAccent(ROOM_STYLE_META[next].defaultAccent);
                  }}
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs"
                >
                  {Object.entries(ROOM_STYLE_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#5B0435] block mb-1">Room Access</label>
                <select
                  value={roomPrivacy}
                  onChange={(e) => setRoomPrivacy(e.target.value as PrivacyLevel)}
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs"
                >
                  <option value="private">Private (Only Me)</option>
                  <option value="shared">Shared (Friends & Family)</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-1 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-[#5B0435]">Wall Color</span>
                  <input
                    type="color"
                    aria-label="Custom wall color"
                    value={roomWall}
                    onChange={(e) => setRoomWall(e.target.value)}
                    className="w-7 h-6 rounded border border-[#633F34]/20 cursor-pointer"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PALETTE_PAPER_SWATCHES.map((sw) => (
                    <button
                      type="button"
                      key={sw.value}
                      title={sw.label}
                      onClick={() => setRoomWall(sw.value)}
                      style={{ backgroundColor: sw.value }}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        roomWall.toUpperCase() === sw.value
                          ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                          : 'border-black/15 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-[#5B0435]">Plaque Accent</span>
                  <input
                    type="color"
                    aria-label="Custom plaque accent"
                    value={roomAccent}
                    onChange={(e) => setRoomAccent(e.target.value)}
                    className="w-7 h-6 rounded border border-[#633F34]/20 cursor-pointer"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PALETTE_ACCENT_SWATCHES.map((sw) => (
                    <button
                      type="button"
                      key={sw.value}
                      title={sw.label}
                      onClick={() => setRoomAccent(sw.value)}
                      style={{ backgroundColor: sw.value }}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        roomAccent.toUpperCase() === sw.value
                          ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                          : 'border-black/15 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#633F34]/15">
              {editingRoomId && rooms.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteRoom(editingRoomId);
                    setRoomModalOpen(false);
                  }}
                  className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                >
                  Delete Room
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-xs text-[#633F34] hover:bg-[#EEDCC5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B0435] text-[#FBF4EC] cursor-pointer"
                >
                  Save Room
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Exhibit Create / Edit Modal */}
      {exhibitModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveExhibit}
            className="w-full max-w-xl stationery-card rounded-2xl p-6 space-y-3.5 max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#633F34]/15 pb-3">
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                {editingExhibitId ? 'Edit Museum Exhibit' : 'Place a New Exhibit'}
              </h2>
              <button
                type="button"
                onClick={() => setExhibitModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[#EEDCC5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Optional Import from Existing Archive */}
            {!editingExhibitId && (keepsakes.length > 0 || quotes.length > 0 || archivePhotoCandidates.length > 0) && (
              <div className="bg-[#EEDCC5]/65 rounded-xl p-3 space-y-2 border border-[#633F34]/12 text-xs">
                <p className="font-semibold text-[#5B0435] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Quick Import from Everpages Archive (optional)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {keepsakes.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => e.target.value && handlePrefillFromArchive('keepsake', e.target.value)}
                      className="px-2 py-1.5 rounded bg-white border border-[#633F34]/20"
                    >
                      <option value="">Import Keepsake...</option>
                      {keepsakes.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.title}
                        </option>
                      ))}
                    </select>
                  )}
                  {quotes.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => e.target.value && handlePrefillFromArchive('quote', e.target.value)}
                      className="px-2 py-1.5 rounded bg-white border border-[#633F34]/20"
                    >
                      <option value="">Import Quote...</option>
                      {quotes.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.speaker}: “{q.quote.slice(0, 26)}”
                        </option>
                      ))}
                    </select>
                  )}
                  {archivePhotoCandidates.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => e.target.value && handlePrefillFromArchive('book-photo', e.target.value)}
                      className="px-2 py-1.5 rounded bg-white border border-[#633F34]/20"
                    >
                      <option value="">Import Photo...</option>
                      {archivePhotoCandidates.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Exhibit No.
                </label>
                <input
                  type="text"
                  value={exNumber}
                  onChange={(e) => setExNumber(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs font-typewriter"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={exTitle}
                  onChange={(e) => setExTitle(e.target.value)}
                  placeholder="e.g. Yellow Ticket Stub from Vienna"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">Category</label>
                <select
                  value={exCategory}
                  onChange={(e) => setExCategory(e.target.value as MuseumExhibit['category'])}
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
                >
                  {EXHIBIT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">Date</label>
                <input
                  type="date"
                  value={exDate}
                  onChange={(e) => setExDate(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  People Involved
                </label>
                <input
                  type="text"
                  value={exPeople}
                  onChange={(e) => setExPeople(e.target.value)}
                  placeholder="e.g. Grandma & Me"
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Subtitle (optional)
                </label>
                <input
                  type="text"
                  value={exSubtitle}
                  onChange={(e) => setExSubtitle(e.target.value)}
                  placeholder="Short museum subheading"
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Location (optional)
                </label>
                <input
                  type="text"
                  value={exLocation}
                  onChange={(e) => setExLocation(e.target.value)}
                  placeholder="Where it belongs"
                  className="w-full px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                Exhibit Story
              </label>
              <textarea
                rows={3}
                value={exStory}
                onChange={(e) => setExStory(e.target.value)}
                placeholder="Tell the story behind this object, photograph, or letter..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                Why It Matters
              </label>
              <input
                type="text"
                value={exWhy}
                onChange={(e) => setExWhy(e.target.value)}
                placeholder="One line explaining why this stays in your museum"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-lg text-xs"
              />
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-xs font-medium text-[#5B0435] cursor-pointer hover:bg-[#EDA062]/50">
                  <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                  <span>{exPhoto ? 'Change Photograph' : 'Upload Photograph'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {exPhoto && (
                  <button
                    type="button"
                    onClick={() => setExPhoto(undefined)}
                    className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                  >
                    Remove photo
                  </button>
                )}
              </div>

              <AestheticPhotoPicker
                selected={exPhoto}
                onSelect={(src) => setExPhoto(src)}
                onClear={() => setExPhoto(undefined)}
                buttonLabel="Choose Aesthetic Picture"
                gridCols={4}
                maxHeightClass="max-h-44"
              />
            </div>

            {exPhoto && (
              <img
                src={exPhoto}
                alt="Preview"
                referrerPolicy="no-referrer"
                className="h-28 w-44 object-cover rounded-lg border border-[#633F34]/20"
              />
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#633F34]/15">
              <button
                type="button"
                onClick={() => setExhibitModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-[#633F34] hover:bg-[#EEDCC5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#5B0435] text-[#FBF4EC] cursor-pointer"
              >
                {editingExhibitId ? 'Save Changes' : 'Display Exhibit'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
