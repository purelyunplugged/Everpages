import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Cake,
  Copy,
  Disc3,
  Edit3,
  Eye,
  FolderPlus,
  ImagePlus,
  Mail,
  MessageCircleHeart,
  MoreHorizontal,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BookTheme,
  FamilyMember,
  FutureLetter,
  KeepsakeObject,
  LittleDetail,
  MemoryJarNote,
  PrivacyLevel,
  SavedDesignPreset,
  ScrapbookBook,
  ScrapbookPalette,
  SeasonName,
  SpokenQuote,
} from '../types/scrapbook';
import { PRIVACY_META, PrivacyIndicator } from './PrivacyBadge';
import { readAndOptimizeImageFile } from '../utils/storage';
import { getDaysUntilBirthday } from './FamilyTreeView';
import { NavSection } from './Sidebar';
import { SEASONAL_PACKS, detectCalendarSeason } from '../data/stickersAndWashi';
import { useSpotifyRadio } from '../context/SpotifyRadioContext';
import { SpotifyBrandMark } from './SpotifyBrandMark';
import {
  BOOK_THEME_PRESETS,
  CURATED_SCRAPBOOK_PALETTES,
  isColorDark,
} from '../data/scrapbookPalettes';
import { ColorStudioPicker } from './ColorStudioPicker';

interface BookshelfViewProps {
  books: ScrapbookBook[];
  customPalettes?: ScrapbookPalette[];
  savedDesigns?: SavedDesignPreset[];
  memoryJar?: MemoryJarNote[];
  littleDetails?: LittleDetail[];
  spokenQuotes?: SpokenQuote[];
  keepsakes?: KeepsakeObject[];
  futureLetters?: FutureLetter[];
  familyMembers?: FamilyMember[];
  subtleSurprisesEnabled?: boolean;
  todaysCornerEnabled?: boolean;
  activeSeason?: SeasonName | null;
  seasonalSuggestionEnabled?: boolean;
  onChangeSeason?: (season: SeasonName) => void;
  mode: 'home' | 'books';
  ownerName: string;
  onOpenEditor: (bookId: string) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
  onCreateBook: (book: Omit<ScrapbookBook, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateBook: (bookId: string, patch: Partial<ScrapbookBook>) => void;
  onDuplicateBook: (bookId: string) => void;
  onDeleteBook: (bookId: string) => void;
  onNavigate?: (section: NavSection) => void;
}

interface CornerDiscovery {
  id: string;
  kind:
    | 'photo'
    | 'on-this-day'
    | 'quote'
    | 'jar'
    | 'unfinished'
    | 'keepsake'
    | 'letter'
    | 'detail';
  label: string;
  title: string;
  body: string;
  dateISO?: string;
  photoSrc?: string;
  actionLabel: string;
  onAction: () => void;
  paperColor: string;
}

const DAILY_MEMORY_PROMPTS = [
  'What small sound or scent made today feel grounded?',
  'Write down one ordinary sentence someone said that made you smile.',
  'Which photograph in your camera roll deserves a handwritten note?',
  'Describe a cozy corner or table you sat at recently.',
  'What would you want your future self next December to remember about this week?',
  'Recall an unexpected kindness you noticed lately.',
  'What song or season feels closest to how this month feels?',
];

const COVER_SWATCHES = [
  { name: 'Dusty Rose', color: '#C97B84', accent: '#FDF7F5' },
  { name: 'Coastal Slate', color: '#2B5B78', accent: '#E7F3F7' },
  { name: 'Botanical Moss', color: '#4E6B4F', accent: '#F3F7EE' },
  { name: 'Warm Parchment', color: '#F5E6D4', accent: '#4A372B' },
  { name: 'Midnight Indigo', color: '#1B2238', accent: '#F2D7A6' },
  { name: 'Sunbaked Terracotta', color: '#A4524C', accent: '#FBF4EC' },
  { name: 'Lavender Mist', color: '#8A73AC', accent: '#FBF9FE' },
  { name: 'Noir Charcoal', color: '#1F1F21', accent: '#EAEAEA' },
];

const PRESET_COVERS = [
  { label: 'Journal Desk', src: '/src/assets/images/cover_my_life_1796823739038.jpg' },
  { label: 'Coastal Picnic', src: '/src/assets/images/cover_summer_memories_1796823738279.jpg' },
  { label: 'Kitchen Stories', src: '/src/assets/images/cover_family_stories_1796823739386.jpg' },
  { label: 'Sunlit Cafe', src: '/src/assets/images/photo_little_moments_1796823740245.jpg' },
  { label: 'Twilight Sea', src: '/src/assets/images/photo_seaside_walk_1796823740000.jpg' },
  { label: 'Pressed Lavender', src: '/src/assets/images/photo_pressed_botanicals_1796823739241.jpg' },
];

export const BookshelfView: React.FC<BookshelfViewProps> = ({
  books,
  customPalettes = [],
  savedDesigns = [],
  memoryJar = [],
  littleDetails = [],
  spokenQuotes = [],
  keepsakes = [],
  futureLetters = [],
  familyMembers = [],
  subtleSurprisesEnabled = true,
  todaysCornerEnabled = true,
  activeSeason,
  seasonalSuggestionEnabled = true,
  onChangeSeason,
  mode,
  ownerName,
  onOpenEditor,
  onOpenReader,
  onCreateBook,
  onUpdateBook,
  onDuplicateBook,
  onDeleteBook,
  onNavigate,
}) => {
  const [selectedCollection, setSelectedCollection] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpenBookId, setMenuOpenBookId] = useState<string | null>(null);
  const [confirmDeleteBook, setConfirmDeleteBook] = useState<ScrapbookBook | null>(null);
  const [cornerRotationOffset, setCornerRotationOffset] = useState(0);
  const { uiStatus, playback, connectSpotify } = useSpotifyRadio();

  const [randomMemoryModal, setRandomMemoryModal] = useState<{
    source: string;
    dateISO: string;
    text: string;
    photoSrc?: string;
    bookId?: string;
    pageIndex?: number;
  } | null>(null);

  const dailyPrompt = useMemo(() => {
    const now = new Date();
    const dayOfYear = Math.floor(
      (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
    );
    return DAILY_MEMORY_PROMPTS[dayOfYear % DAILY_MEMORY_PROMPTS.length];
  }, []);

  const upcomingBirthday = useMemo(() => {
    const candidates = familyMembers
      .map((m) => ({ member: m, days: getDaysUntilBirthday(m.birthdayISO) }))
      .filter((x): x is { member: FamilyMember; days: number } => x.days !== null && x.days <= 30)
      .sort((a, b) => a.days - b.days);
    return candidates[0] ?? null;
  }, [familyMembers]);

  // Build real discovery pool for Today's Little Corner (never fabricates, never exposes private diary content)
  const cornerPool = useMemo<CornerDiscovery[]>(() => {
    const todayISO = new Date().toISOString().slice(0, 10);
    const curYear = todayISO.slice(0, 4);
    const mmdd = todayISO.slice(5, 10);
    const items: CornerDiscovery[] = [];

    // 1. Photos from non-private scrapbooks
    books
      .filter((b) => b.privacy !== 'private')
      .forEach((book) => {
        book.pages
          .filter((pg) => pg.privacy !== 'private')
          .forEach((pg, pageIdx) => {
            const photoEl = pg.elements.find((el) => el.type === 'photo' && el.src);
            if (photoEl && photoEl.src) {
              items.push({
                id: `photo-${pg.id}`,
                kind: 'photo',
                label: 'From Your Scrapbook',
                title: `${book.title} · ${pg.title}`,
                body: photoEl.caption || 'A snapshot waiting to be revisited in Reading Mode.',
                dateISO: photoEl.dateText || pg.updatedAt.slice(0, 10),
                photoSrc: photoEl.src,
                actionLabel: 'Open Spread',
                onAction: () => onOpenReader(book.id, pageIdx),
                paperColor: '#FBF4EC',
              });
            }

            if (pg.elements.length <= 2) {
              items.push({
                id: `unfinished-${pg.id}`,
                kind: 'unfinished',
                label: 'Unfinished Page',
                title: `${book.title} — ${pg.title}`,
                body: `This spread currently has ${pg.elements.length} ${
                  pg.elements.length === 1 ? 'element' : 'elements'
                }. Ready for another photo or note?`,
                dateISO: pg.updatedAt.slice(0, 10),
                actionLabel: 'Continue Page',
                onAction: () => onOpenEditor(book.id),
                paperColor: '#F5E6D4',
              });
            }
          });
      });

    // 2. On this day in a previous year (jar, quotes, keepsakes, little details)
    memoryJar
      .filter((n) => !n.dateISO.startsWith(curYear) && n.dateISO.slice(5, 10) === mmdd)
      .forEach((n) => {
        items.push({
          id: `otd-jar-${n.id}`,
          kind: 'on-this-day',
          label: `${Number(curYear) - Number(n.dateISO.slice(0, 4))} Year Ago Today`,
          title: `Memory Jar · ${n.category}`,
          body: n.text,
          dateISO: n.dateISO,
          photoSrc: n.photoSrc,
          actionLabel: 'Open Memory Jar',
          onAction: () => onNavigate?.('jar'),
          paperColor: '#FBE5CF',
        });
      });

    // 3. Spoken quotes (non-private)
    spokenQuotes
      .filter((q) => q.privacy !== 'private')
      .forEach((q) => {
        items.push({
          id: `quote-${q.id}`,
          kind: 'quote',
          label: 'Things People Said',
          title: `— ${q.speaker}`,
          body: `“${q.quote}”`,
          dateISO: q.dateISO,
          photoSrc: q.photoSrc,
          actionLabel: 'Visit Quotes',
          onAction: () => onNavigate?.('quotes'),
          paperColor: q.paperColor || '#FBF4EC',
        });
      });

    // 4. Memory jar slips
    memoryJar.forEach((n) => {
      items.push({
        id: `jar-${n.id}`,
        kind: 'jar',
        label: `Memory Jar · ${n.category}`,
        title: n.person ? `With ${n.person}` : 'Folded Jar Slip',
        body: n.text,
        dateISO: n.dateISO,
        photoSrc: n.photoSrc,
        actionLabel: 'Pick from Jar',
        onAction: () => onNavigate?.('jar'),
        paperColor: '#F5E6D4',
      });
    });

    // 5. Keepsakes (non-private)
    keepsakes
      .filter((k) => k.privacy !== 'private')
      .forEach((k) => {
        items.push({
          id: `keepsake-${k.id}`,
          kind: 'keepsake',
          label: `Keepsake · ${k.category}`,
          title: k.title,
          body: k.description || `Saved in ${k.compartment}`,
          dateISO: k.dateISO,
          photoSrc: k.photoSrc,
          actionLabel: 'Open Drawer',
          onAction: () => onNavigate?.('keepsakes'),
          paperColor: '#EDD2B5',
        });
      });

    // 6. Ready-to-open Future Letters
    futureLetters
      .filter((l) => l.openDateISO <= todayISO && !l.openedAt)
      .forEach((l) => {
        items.push({
          id: `letter-${l.id}`,
          kind: 'letter',
          label: 'Ready to Unseal',
          title: l.title,
          body: `Addressed to ${l.recipientName}. Its opening date (${l.openDateISO}) has arrived.`,
          dateISO: l.openDateISO,
          actionLabel: 'Open Envelope',
          onAction: () => onNavigate?.('letters'),
          paperColor: '#F2DCDA',
        });
      });

    // 7. Little details
    littleDetails.forEach((d) => {
      items.push({
        id: `detail-${d.id}`,
        kind: 'detail',
        label: 'Little Detail',
        title: d.person ? `Remembering ${d.person}` : 'A Small Note',
        body: d.content,
        dateISO: d.dateISO,
        actionLabel: 'View Details',
        onAction: () => onNavigate?.('details'),
        paperColor: '#FBF4EC',
      });
    });

    return items;
  }, [books, memoryJar, spokenQuotes, keepsakes, futureLetters, littleDetails, onOpenReader, onOpenEditor, onNavigate]);

  // Select up to 3 varied cards from cornerPool using cornerRotationOffset
  const visibleCornerCards = useMemo(() => {
    if (cornerPool.length === 0) return [];
    const selected: CornerDiscovery[] = [];
    const seenKinds = new Set<string>();
    const total = cornerPool.length;
    const startIdx = (cornerRotationOffset * 3) % total;

    // First pass: diversify kinds
    for (let i = 0; i < total && selected.length < 3; i++) {
      const candidate = cornerPool[(startIdx + i) % total];
      if (!seenKinds.has(candidate.kind)) {
        seenKinds.add(candidate.kind);
        selected.push(candidate);
      }
    }
    // Fill remaining up to 3 if fewer than 3 unique kinds
    for (let i = 0; i < total && selected.length < 3; i++) {
      const candidate = cornerPool[(startIdx + i) % total];
      if (!selected.some((s) => s.id === candidate.id)) {
        selected.push(candidate);
      }
    }
    return selected;
  }, [cornerPool, cornerRotationOffset]);

  const handleOpenRandomMemory = () => {
    const pool: Array<{
      source: string;
      dateISO: string;
      text: string;
      photoSrc?: string;
      bookId?: string;
      pageIndex?: number;
    }> = [
      ...memoryJar.map((n) => ({
        source: `Memory Jar · ${n.category}`,
        dateISO: n.dateISO,
        text: n.text,
        photoSrc: n.photoSrc,
      })),
      ...littleDetails.map((d) => ({
        source: 'Little Detail',
        dateISO: d.dateISO,
        text: d.content,
      })),
      ...spokenQuotes
        .filter((q) => q.privacy !== 'private')
        .map((q) => ({
          source: `Things People Said · ${q.speaker}`,
          dateISO: q.dateISO,
          text: `“${q.quote}”`,
          photoSrc: q.photoSrc,
        })),
      ...books
        .filter((b) => b.privacy !== 'private')
        .flatMap((b) =>
          b.pages
            .filter((pg) => pg.privacy !== 'private')
            .map((pg, idx) => ({
              source: `${b.title} — ${pg.title}`,
              dateISO: pg.createdAt.slice(0, 10),
              text:
                pg.elements.find((e) => e.type === 'text' && e.content)?.content ||
                `Open "${pg.title}" to revisit this spread.`,
              photoSrc: pg.elements.find((e) => e.type === 'photo' && e.src)?.src,
              bookId: b.id,
              pageIndex: idx,
            }))
        ),
    ];
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setRandomMemoryModal(pick);
  };

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<ScrapbookBook | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [collection, setCollection] = useState('Personal Journals');
  const [coverColor, setCoverColor] = useState(COVER_SWATCHES[0].color);
  const [coverAccent, setCoverAccent] = useState(COVER_SWATCHES[0].accent);
  const [coverPattern, setCoverPattern] = useState<ScrapbookBook['coverPattern']>('linen');
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [privacy, setPrivacy] = useState<PrivacyLevel>('private');
  const [selectedTheme, setSelectedTheme] = useState<BookTheme | undefined>(undefined);
  const [showCustomCoverPicker, setShowCustomCoverPicker] = useState(false);

  const collections = useMemo(() => {
    const unique = Array.from(new Set(books.map((b) => b.collection).filter(Boolean)));
    return ['All', ...unique];
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      const matchesCollection = selectedCollection === 'All' || b.collection === selectedCollection;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.subtitle ?? '').toLowerCase().includes(q) ||
        b.collection.toLowerCase().includes(q);
      return matchesCollection && matchesQuery;
    });
  }, [books, selectedCollection, searchQuery]);

  const openCreateModal = () => {
    setEditingBook(null);
    setTitle('');
    setSubtitle('');
    setCollection('Personal Journals');
    setCoverColor(COVER_SWATCHES[0].color);
    setCoverAccent(COVER_SWATCHES[0].accent);
    setCoverPattern('linen');
    setCoverImage(undefined);
    setPrivacy('private');
    setSelectedTheme(undefined);
    setShowCustomCoverPicker(false);
    setModalOpen(true);
  };

  const openEditModal = (book: ScrapbookBook) => {
    setEditingBook(book);
    setTitle(book.title);
    setSubtitle(book.subtitle ?? '');
    setCollection(book.collection);
    setCoverColor(book.coverColor);
    setCoverAccent(book.coverAccent);
    setCoverPattern(book.coverPattern);
    setCoverImage(book.coverImage);
    setPrivacy(book.privacy);
    setSelectedTheme(book.theme);
    setShowCustomCoverPicker(false);
    setMenuOpenBookId(null);
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const optimized = await readAndOptimizeImageFile(file, 1000);
    setCoverImage(optimized);
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || 'Untitled Memory Book';
    if (editingBook) {
      onUpdateBook(editingBook.id, {
        title: cleanTitle,
        subtitle: subtitle.trim() || undefined,
        collection: collection.trim() || 'Personal Journals',
        coverColor,
        coverAccent,
        coverPattern,
        coverImage,
        theme: selectedTheme,
        privacy,
        contributionsEnabled: privacy === 'collaborative' ? true : editingBook.contributionsEnabled,
      });
    } else {
      const now = new Date().toISOString();
      const firstPaperStyle = selectedTheme?.defaultPaperStyle || 'cream';
      const headingInk = selectedTheme?.defaultHeadingColor || '#3A2E26';
      const bodyInk = selectedTheme?.defaultTextColor || '#4D3F35';
      const firstFont = selectedTheme?.defaultFontFamily || 'serif';

      onCreateBook({
        title: cleanTitle,
        subtitle: subtitle.trim() || undefined,
        collection: collection.trim() || 'Personal Journals',
        coverColor,
        coverAccent,
        coverPattern,
        coverImage,
        theme: selectedTheme,
        privacy,
        contributionsEnabled: privacy === 'collaborative',
        sharedWith: [],
        pages: [
          {
            id: `page_${Date.now()}`,
            title: 'First Page',
            paperStyle: firstPaperStyle,
            paperColor: selectedTheme?.defaultPaperColor,
            backgroundColor: selectedTheme?.defaultBackgroundColor,
            textureIntensity: selectedTheme?.defaultTextureIntensity ?? 82,
            paletteId: selectedTheme?.defaultPaletteId,
            headingColor: selectedTheme?.defaultHeadingColor,
            textColor: selectedTheme?.defaultTextColor,
            defaultFontFamily: selectedTheme?.defaultFontFamily,
            defaultFrameStyle: selectedTheme?.defaultFrameStyle,
            decorativeColors: selectedTheme?.decorativeColors,
            privacy,
            createdAt: now,
            updatedAt: now,
            elements: [
              {
                id: `el_${Date.now()}`,
                type: 'text',
                x: 110,
                y: 90,
                width: 560,
                height: 85,
                rotation: 0,
                zIndex: 1,
                locked: false,
                opacity: 1,
                content: cleanTitle,
                textVariant: 'heading',
                fontFamily: firstFont,
                fontSize: 40,
                textColor: headingInk,
                textAlign: 'center',
              },
              {
                id: `el_${Date.now() + 1}`,
                type: 'text',
                x: 150,
                y: 195,
                width: 480,
                height: 70,
                rotation: 0,
                zIndex: 2,
                locked: false,
                opacity: 1,
                content: subtitle.trim() || 'Click to begin writing your story...',
                textVariant: 'handwritten',
                fontFamily: 'handwritten',
                fontSize: 28,
                textColor: bodyInk,
                textAlign: 'center',
              },
            ],
          },
        ],
      });
    }
    setModalOpen(false);
  };

  const formatShortDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full">
      {/* Editorial Masthead */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-[#633F34]/20">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A4524C]">
            {mode === 'home' ? `Welcome back, ${ownerName}` : 'All Scrapbooks & Memory Books'}
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#5B0435] mt-1.5 tracking-tight leading-[1.08] text-balance">
            {mode === 'home' ? 'Your Bookshelf' : 'My Books'}
          </h1>
          <p className="text-sm sm:text-base text-[#633F34] mt-2 leading-relaxed">
            Open any journal to arrange photographs, paper pockets, washi tape, pressed botanicals, and handwritten stories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A4524C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find a book..."
              className="pl-9 pr-4 py-2 text-sm bg-[#FBF4EC] border border-[#633F34]/25 rounded-lg text-[#633F34] placeholder:text-[#633F34]/55 focus:outline-none focus:border-[#5B0435] w-48 sm:w-56 shadow-[inset_0_1px_2px_rgba(99,63,52,0.06)]"
            />
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-lg hover:bg-[#720A45] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_12px_rgba(91,4,53,0.22)] border border-[#EDA062]/25"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>New Book</span>
          </button>
        </div>
      </header>

      {/* Today's Little Corner — Art-Directed Stationery Tabletop */}
      {mode === 'home' && todaysCornerEnabled && (
        <section
          aria-label="Today's Little Corner"
          className="relative mt-7 rounded-2xl bg-[#E8C9AA]/55 paper-fiber-overlay border border-[#633F34]/22 p-5 sm:p-7 shadow-[0_12px_30px_rgba(99,63,52,0.09),inset_0_1px_0_rgba(255,255,255,0.45)] space-y-5 overflow-hidden"
        >
          {/* Subtle Stitched Inner Frame */}
          <div
            aria-hidden="true"
            className="absolute inset-2.5 rounded-xl border border-dashed border-[#A4524C]/25 pointer-events-none"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.1em] text-[#A4524C]">
                  <Sparkles className="w-3.5 h-3.5 text-[#5B0435]" />
                  <span>Today’s Little Corner</span>
                </span>
                {upcomingBirthday && (
                  <>
                    <span className="text-[#633F34]/45" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#5B0435] font-medium">
                      <Cake className="w-3.5 h-3.5 text-[#A4524C]" />
                      <span>
                        {upcomingBirthday.days === 0
                          ? `${upcomingBirthday.member.name}’s birthday is today!`
                          : `${upcomingBirthday.member.name}’s birthday in ${upcomingBirthday.days}d`}
                      </span>
                    </span>
                  </>
                )}
              </div>
              {subtleSurprisesEnabled && (
                <p className="font-handwritten text-[26px] text-[#5B0435] leading-snug">
                  {dailyPrompt}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {cornerPool.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCornerRotationOffset((v) => v + 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FBF4EC] hover:bg-white border border-[#633F34]/22 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shadow-xs transition-colors"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Show me another little moment</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenRandomMemory}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#5B0435]/8 hover:bg-[#5B0435]/15 border border-[#5B0435]/20 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#A4524C]" />
                <span>Surprise Memory</span>
              </button>
            </div>
          </div>

          {visibleCornerCards.length > 0 && (
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch pt-1">
              {visibleCornerCards.map((card, idx) => {
                const tilt = idx === 0 ? '-rotate-[0.9deg]' : idx === 2 ? 'rotate-[0.9deg]' : 'rotate-[0.2deg]';
                const tapeBg =
                  idx === 0
                    ? 'linear-gradient(135deg, rgba(237,160,98,0.84) 0%, rgba(224,174,127,0.88) 100%)'
                    : idx === 1
                      ? 'repeating-linear-gradient(45deg, rgba(164,82,76,0.78), rgba(164,82,76,0.78) 6px, rgba(243,226,206,0.8) 6px, rgba(243,226,206,0.8) 12px)'
                      : 'linear-gradient(135deg, rgba(91,4,53,0.72) 0%, rgba(164,82,76,0.78) 100%)';

                return (
                  <div
                    key={card.id}
                    className={`relative rounded-lg border border-[#633F34]/22 p-4 pt-5 paper-fiber-overlay paper-sheet-shadow hover:shadow-[0_14px_28px_rgba(99,63,52,0.18)] transition-all duration-200 flex flex-col justify-between gap-3 ${tilt} hover:rotate-0`}
                    style={{ backgroundColor: card.paperColor }}
                  >
                    {/* Torn-End Textured Washi Tape Strip */}
                    <div
                      aria-hidden="true"
                      className="washi-edge absolute -top-2.5 left-6 w-16 h-4 opacity-90 border-y border-[#633F34]/15 pointer-events-none shadow-xs"
                      style={{
                        background: tapeBg,
                        transform: idx % 2 === 0 ? 'rotate(-3.5deg)' : 'rotate(2.5deg)',
                      }}
                    />

                    {/* Subtle Antique Corner Trim */}
                    <div
                      aria-hidden="true"
                      className="absolute top-2 right-2 w-3.5 h-3.5 border-t border-r border-[#A4524C]/35 pointer-events-none"
                    />

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#A4524C]">
                        <span className="inline-flex items-center gap-1.5">
                          {card.kind === 'quote' && <MessageCircleHeart className="w-3.5 h-3.5" />}
                          {card.kind === 'keepsake' && <Archive className="w-3.5 h-3.5" />}
                          {card.kind === 'letter' && <Mail className="w-3.5 h-3.5" />}
                          <span>{card.label}</span>
                        </span>
                        {card.dateISO && (
                          <span className="tabular-nums text-[#633F34]/75">{card.dateISO}</span>
                        )}
                      </div>

                      {card.photoSrc && (
                        <div className="bg-[#FFFDF8] p-1.5 pb-3 border border-[#633F34]/18 shadow-[0_3px_10px_rgba(99,63,52,0.14)] rounded-[2px] relative overflow-hidden">
                          <div className="relative overflow-hidden">
                            <img
                              src={card.photoSrc}
                              alt={card.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-32 object-cover"
                            />
                            <div className="photo-gloss-sheen" aria-hidden="true" />
                          </div>
                        </div>
                      )}

                      <h3 className="font-serif-display text-base font-semibold text-[#5B0435] leading-snug">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#633F34] leading-relaxed line-clamp-3">
                        {card.body}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#633F34]/14 flex justify-end">
                      <button
                        type="button"
                        onClick={card.onAction}
                        className="text-xs font-semibold text-[#5B0435] hover:text-[#A4524C] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {card.actionLabel} →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Living Seasons Shelf Switcher */}
          {seasonalSuggestionEnabled && (() => {
            const currentSeason = activeSeason ?? detectCalendarSeason();
            const pack = SEASONAL_PACKS[currentSeason];
            return (
              <div
                className="relative z-10 rounded-xl border border-[#633F34]/18 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 paper-fiber-overlay"
                style={{ backgroundColor: pack.paperTint }}
              >
                <div className="text-xs text-[#633F34]">
                  <span className="font-semibold text-[#5B0435]">Living Seasons · {pack.label} Collection:</span>{' '}
                  <span>{pack.tagline} — switch anytime inside any scrapbook editor.</span>
                </div>
                {onChangeSeason && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['spring', 'summer', 'autumn', 'winter'] as SeasonName[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onChangeSeason(s)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer border whitespace-nowrap transition-colors ${
                          currentSeason === s
                            ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                            : 'bg-[#FBF4EC]/85 text-[#633F34] border-[#633F34]/20 hover:bg-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </section>
      )}

      {/* Today's Soundtrack — Crimson Velvet & Vinyl Sleeve Banner */}
      {mode === 'home' && (() => {
        const currentItem = playback?.item ?? null;
        const soundtrackArt =
          currentItem?.album?.images?.[0]?.url ||
          currentItem?.images?.[0]?.url ||
          currentItem?.show?.images?.[0]?.url;
        const soundtrackTitle = currentItem?.name;
        const soundtrackArtist =
          currentItem?.artists?.map((a) => a.name).join(', ') || currentItem?.show?.name;
        const isConnected =
          uiStatus === 'CONNECTED' ||
          uiStatus === 'PLAYING' ||
          uiStatus === 'PAUSED' ||
          uiStatus === 'PREMIUM_REQUIRED';

        return (
          <section
            aria-label="Today's Soundtrack"
            className="mt-5 relative rounded-2xl bg-gradient-to-br from-[#5B0435] via-[#4D052D] to-[#3B0A1F] text-[#FBF4EC] border border-[#EDA062]/35 p-5 shadow-[0_12px_28px_rgba(91,4,53,0.22)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden"
          >
            {/* Subtle Gold Hairline Trim */}
            <div
              aria-hidden="true"
              className="absolute inset-1.5 rounded-xl border border-[#EDA062]/18 pointer-events-none"
            />

            <div className="relative z-10 flex items-center gap-4 min-w-0">
              {/* Vinyl Peeking Sleeve */}
              <div className="relative w-20 h-16 shrink-0 flex items-center">
                <div
                  aria-hidden="true"
                  className={`absolute right-0 w-14 h-14 rounded-full bg-[#1F120F] border border-[#EDA062]/30 shadow-md flex items-center justify-center ${
                    uiStatus === 'PLAYING' ? 'animate-vinyl-spin' : ''
                  }`}
                  style={{
                    backgroundImage:
                      'repeating-radial-gradient(circle, #1F120F 0, #1F120F 2px, #2D1A15 3px, #1F120F 4px)',
                  }}
                >
                  <div className="w-4 h-4 rounded-full bg-[#A4524C] border border-[#EDA062]/60" />
                </div>
                <div className="relative z-10 w-16 h-16 rounded-md bg-[#2D1815] border border-[#EDA062]/45 overflow-hidden flex items-center justify-center shadow-lg">
                  {soundtrackArt ? (
                    <img
                      src={soundtrackArt}
                      alt={soundtrackTitle || 'Album artwork'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Disc3
                      className={`w-7 h-7 text-[#EDA062] ${
                        uiStatus === 'PLAYING' ? 'animate-vinyl-spin' : ''
                      }`}
                    />
                  )}
                </div>
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 text-[11px] font-medium text-[#EDA062]">
                  <SpotifyBrandMark className="w-3.5 h-3.5 shrink-0" tone="green" />
                  <span>Today’s Soundtrack</span>
                </div>
                {soundtrackTitle ? (
                  <>
                    <h3 className="font-serif-display text-lg font-semibold text-[#FBF4EC] truncate">
                      {soundtrackTitle}
                    </h3>
                    <p className="text-xs text-[#E0AE7F] truncate">
                      {soundtrackArtist}
                      {uiStatus === 'PLAYING' ? ' · Spinning now' : ' · Paused'}
                    </p>
                  </>
                ) : isConnected ? (
                  <>
                    <h3 className="font-serif-display text-lg font-semibold text-[#FBF4EC]">
                      Your Spotify turntable is ready
                    </h3>
                    <p className="text-xs text-[#E0AE7F]">
                      Open Everpages Radio to browse your playlists, saved songs, or start a record.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="font-serif-display text-lg font-semibold text-[#FBF4EC]">
                      Bring your music into your memory books
                    </h3>
                    <p className="text-xs text-[#E0AE7F]">
                      Connect Spotify to spin your soundtrack on the vintage record player and save Music Memories.
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-2 shrink-0">
              {!isConnected && (
                <button
                  type="button"
                  onClick={connectSpotify}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FBF4EC] hover:bg-white text-[#5B0435] text-xs font-semibold cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <SpotifyBrandMark className="w-3.5 h-3.5" tone="green" />
                  <span>Connect Spotify</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate?.('radio')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EDA062] hover:bg-[#E0AE7F] text-[#5B0435] text-xs font-semibold cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Disc3 className="w-4 h-4" />
                <span>Open Everpages Radio</span>
              </button>
            </div>
          </section>
        );
      })()}

      {/* Collection Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-5 no-scrollbar">
        {collections.map((col) => {
          const active = selectedCollection === col;
          return (
            <button
              key={col}
              onClick={() => setSelectedCollection(col)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435] shadow-xs'
                  : 'bg-[#FBF4EC]/80 text-[#633F34] border-[#633F34]/18 hover:bg-[#F3E2CE] hover:text-[#5B0435]'
              }`}
            >
              {col}
            </button>
          );
        })}
      </div>

      {/* Bookshelf Grid */}
      {filteredBooks.length === 0 ? (
        <div className="mt-10 stationery-card border border-[#633F34]/20 rounded-xl p-12 text-center max-w-lg mx-auto">
          <FolderPlus className="w-10 h-10 text-[#A4524C] mx-auto mb-3 opacity-80" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            A new little world is waiting to be created.
          </h2>
          <p className="text-sm text-[#633F34] mt-1.5 mb-5">
            Begin another page of your story or clear your search filter to see your keepsake shelf.
          </p>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-lg hover:bg-[#720A45] transition-colors cursor-pointer"
          >
            Create a Scrapbook
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 pt-3">
          {filteredBooks.map((book) => {
            const isDarkCover = isColorDark(book.coverColor);
            const titleTextColor = isDarkCover ? 'text-[#FBF4EC]' : 'text-[#2E211C]';
            const subTextColor = isDarkCover ? 'text-[#F5E6D4]' : 'text-[#5A473E]';
            const foilColor = isDarkCover ? book.coverAccent || '#F2D7A6' : '#3E2B24';

            return (
              <article key={book.id} className="group flex flex-col">
                {/* Physical Handcrafted Book Cover */}
                <div className="relative pb-1">
                  {/* Satin Bookmark Ribbon Peeking Beneath Bottom Edge */}
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-2.5 right-8 w-4 h-7 z-0 transition-transform duration-200 group-hover:translate-y-1"
                    style={{
                      backgroundColor: isDarkCover ? '#EDA062' : '#5B0435',
                      clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                      boxShadow: '0 2px 5px rgba(99,63,52,0.3)',
                    }}
                  />

                  <div
                    onClick={() => onOpenEditor(book.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && onOpenEditor(book.id)}
                    className="relative z-10 aspect-[3/4] rounded-r-xl rounded-l-[3px] overflow-hidden book-cover-shadow cursor-pointer transition-transform duration-200 group-hover:-translate-y-1.5 flex flex-col justify-between p-5"
                    style={{ backgroundColor: book.coverColor }}
                  >
                    {/* Fine Cloth / Paper Grain on Cover */}
                    <div
                      aria-hidden="true"
                      className="paper-fiber-overlay absolute inset-0 opacity-50 pointer-events-none"
                    />

                    {/* Spine Binding Shadow, Hinge Crease & Foil Fillet */}
                    <div className="absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/30 via-black/10 to-transparent pointer-events-none z-20" />
                    <div className="absolute inset-y-0 left-[17px] w-px bg-black/20 pointer-events-none z-20" />
                    <div className="absolute inset-y-0 left-[18px] w-px bg-white/25 pointer-events-none z-20" />

                    {/* Cover Binding Patterns */}
                    {book.coverPattern === 'linen' && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-20 pointer-events-none"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.12) 0, rgba(0,0,0,0.12) 1px, transparent 1px, transparent 4px)',
                        }}
                      />
                    )}
                    {book.coverPattern === 'stripes' && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-22 pointer-events-none"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(90deg, transparent, transparent 16px, rgba(255,255,255,0.55) 16px, rgba(255,255,255,0.55) 20px)',
                        }}
                      />
                    )}
                    {book.coverPattern === 'vintage-frame' && (
                      <>
                        <div
                          aria-hidden="true"
                          className="absolute inset-3.5 border pointer-events-none rounded-sm opacity-55"
                          style={{ borderColor: foilColor }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-5 border border-dashed pointer-events-none rounded-xs opacity-35"
                          style={{ borderColor: foilColor }}
                        />
                      </>
                    )}
                    {book.coverPattern === 'botanical' && (
                      <svg
                        viewBox="0 0 240 320"
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
                      >
                        <path
                          d="M42 285 Q 52 225, 36 165 M36 235 Q 64 218, 72 195 M38 205 Q 18 192, 20 170 M198 35 Q 186 95, 202 150 M200 78 Q 172 95, 166 116"
                          fill="none"
                          stroke={foilColor}
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    {book.coverImage ? (
                      <div className="relative z-10 flex-1 flex flex-col justify-between pl-2">
                        {/* Debossed Pasted Photograph Well */}
                        <div className="w-full aspect-[4/3] bg-[#FFFDF8] p-2 pb-3.5 shadow-[0_6px_14px_rgba(0,0,0,0.22),inset_0_0_0_1px_rgba(99,63,52,0.16)] rounded-[2px] overflow-hidden transform -rotate-1 group-hover:rotate-0 transition-transform duration-200 relative">
                          <div className="relative w-full h-full overflow-hidden">
                            <img
                              src={book.coverImage}
                              alt={`${book.title} cover`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="photo-gloss-sheen" aria-hidden="true" />
                          </div>
                        </div>

                        <div
                          className={`mt-4 pt-3 border-t ${
                            isDarkCover ? 'border-[#EDA062]/30' : 'border-[#633F34]/22'
                          } pl-1`}
                        >
                          <h2
                            className={`font-serif-display text-2xl font-semibold leading-tight ${titleTextColor}`}
                          >
                            {book.title}
                          </h2>
                          {book.subtitle && (
                            <p
                              className={`font-handwritten text-lg mt-1 leading-snug ${subTextColor}`}
                            >
                              {book.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="relative z-10 flex-1 flex flex-col justify-center items-center text-center px-3 pl-6">
                        <div className="relative w-full py-6 px-4 bg-[#FBF4EC]/95 border border-[#633F34]/30 shadow-[0_4px_12px_rgba(0,0,0,0.18),inset_0_0_0_3px_rgba(243,226,206,0.9),inset_0_0_0_4px_rgba(164,82,76,0.35)] rounded-[3px]">
                          <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435] leading-snug">
                            {book.title}
                          </h2>
                          {book.subtitle && (
                            <p className="font-handwritten text-lg text-[#633F34] mt-1.5">
                              {book.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions on Book */}
                  <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenReader(book.id);
                      }}
                      title="Open Reading Mode"
                      className="p-2 rounded-lg bg-[#FBF4EC]/95 text-[#5B0435] hover:bg-white shadow-sm border border-[#633F34]/15 transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenBookId(menuOpenBookId === book.id ? null : book.id);
                        }}
                        title="Book options"
                        className="p-2 rounded-lg bg-[#FBF4EC]/95 text-[#5B0435] hover:bg-white shadow-sm border border-[#633F34]/15 transition-colors cursor-pointer"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {menuOpenBookId === book.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 mt-1.5 w-48 stationery-card border border-[#633F34]/25 rounded-xl shadow-lg py-1.5 z-40 text-sm text-[#5B0435]"
                        >
                          <button
                            onClick={() => {
                              setMenuOpenBookId(null);
                              onOpenEditor(book.id);
                            }}
                            className="w-full px-3.5 py-2 text-left hover:bg-[#F3E2CE] flex items-center gap-2.5 cursor-pointer"
                          >
                            <BookOpen className="w-4 h-4 text-[#A4524C]" />
                            <span>Edit Pages</span>
                          </button>
                          <button
                            onClick={() => openEditModal(book)}
                            className="w-full px-3.5 py-2 text-left hover:bg-[#F3E2CE] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4 text-[#A4524C]" />
                            <span>Rename & Cover</span>
                          </button>
                          <button
                            onClick={() => {
                              setMenuOpenBookId(null);
                              onDuplicateBook(book.id);
                            }}
                            className="w-full px-3.5 py-2 text-left hover:bg-[#F3E2CE] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Copy className="w-4 h-4 text-[#A4524C]" />
                            <span>Duplicate Book</span>
                          </button>
                          <div className="my-1 border-t border-[#633F34]/15" />
                          <button
                            onClick={() => {
                              setMenuOpenBookId(null);
                              setConfirmDeleteBook(book);
                            }}
                            className="w-full px-3.5 py-2 text-left hover:bg-[#A4524C]/12 text-[#A4524C] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete Book</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Hardwood Walnut Shelf Ledge */}
                <div className="relative z-10 h-3 -mx-1.5 bg-walnut-grain border-t border-[#E0AE7F]/50 rounded-b-sm shadow-[0_6px_12px_rgba(99,63,52,0.28)]" />

                {/* Clean Unboxed Book Metadata */}
                <div className="pt-3 px-1 flex items-center justify-between gap-2 text-xs text-[#633F34]">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="tabular-nums font-semibold text-[#5B0435]">
                      {book.pages.length} {book.pages.length === 1 ? 'page' : 'pages'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{book.collection}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Edited {formatShortDate(book.updatedAt)}</span>
                  </div>
                  <PrivacyIndicator privacy={book.privacy} />
                </div>
                <div className="px-1 pt-0.5 text-[11px] text-[#633F34]/75">
                  Created {formatShortDate(book.createdAt)}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Customize Book Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="stationery-card border border-[#633F34]/25 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                {editingBook ? 'Customize Book Cover & Details' : 'Create a New Scrapbook'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3E2CE] text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-5 mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1.5">Book Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Autumn Postcards"
                    className="w-full px-3.5 py-2 bg-white/90 border border-[#633F34]/25 rounded-lg text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1.5">Collection</label>
                  <input
                    type="text"
                    value={collection}
                    onChange={(e) => setCollection(e.target.value)}
                    placeholder="e.g., Travel & Seasons"
                    className="w-full px-3.5 py-2 bg-white/90 border border-[#633F34]/25 rounded-lg text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1.5">
                  Subtitle (optional)
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="A short line for the cover..."
                  className="w-full px-3.5 py-2 bg-white/90 border border-[#633F34]/25 rounded-lg text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-[#633F34]">
                    Optional Starting Book Theme
                  </label>
                  {selectedTheme && (
                    <button
                      type="button"
                      onClick={() => setSelectedTheme(undefined)}
                      className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                    >
                      Clear theme
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#633F34]/85 mb-2">
                  Sets starting paper & color mood for new pages (you can still customize any page anytime).
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ...BOOK_THEME_PRESETS.map((p) => ({
                      id: p.id,
                      label: p.label,
                      theme: p.theme,
                    })),
                    ...savedDesigns
                      .filter((d) => d.kind === 'book-theme' && d.bookTheme)
                      .map((d) => ({
                        id: d.id,
                        label: d.name,
                        theme: d.bookTheme!,
                      })),
                  ].map((item) => {
                    const active = selectedTheme?.name === item.theme.name;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => {
                          setSelectedTheme(item.theme);
                          if (item.theme.coverColor) setCoverColor(item.theme.coverColor);
                          if (item.theme.coverAccent) setCoverAccent(item.theme.coverAccent);
                          if (item.theme.coverPattern) setCoverPattern(item.theme.coverPattern);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                          active
                            ? 'border-[#5B0435] bg-[#F3E2CE] font-semibold text-[#5B0435]'
                            : 'border-[#633F34]/20 bg-white/85 text-[#633F34] hover:bg-white'
                        }`}
                      >
                        <span className="flex -space-x-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: item.theme.coverColor || '#D8C7B6' }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: item.theme.defaultPaperColor || '#FBF4EC' }}
                          />
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-[#633F34]">
                    Cover Binding Color (Any Color)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCustomCoverPicker((v) => !v)}
                    className="text-[11px] font-medium text-[#5B0435] hover:underline cursor-pointer"
                  >
                    {showCustomCoverPicker ? 'Hide custom picker' : 'Custom HEX / Studio'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {COVER_SWATCHES.map((swatch) => {
                    const selected = coverColor.toUpperCase() === swatch.color.toUpperCase();
                    return (
                      <button
                        type="button"
                        key={swatch.color}
                        onClick={() => {
                          setCoverColor(swatch.color);
                          setCoverAccent(swatch.accent);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                          selected
                            ? 'border-[#5B0435] bg-[#F3E2CE] font-medium text-[#5B0435]'
                            : 'border-[#633F34]/20 bg-white/85 text-[#633F34]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: swatch.color }}
                        />
                        <span>{swatch.name}</span>
                      </button>
                    );
                  })}
                </div>

                {showCustomCoverPicker && (
                  <div className="mt-3 p-3 rounded-xl border border-[#633F34]/20 bg-white/85">
                    <ColorStudioPicker
                      label="Custom Cover Color"
                      value={coverColor}
                      onChange={(hex) => {
                        setCoverColor(hex);
                        setCoverAccent(isColorDark(hex) ? '#FBF4EC' : '#322520');
                      }}
                      palettes={[...CURATED_SCRAPBOOK_PALETTES, ...customPalettes]}
                      compact
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-2">Cover Design</label>
                <div className="flex flex-wrap gap-2">
                  {(['linen', 'botanical', 'stripes', 'vintage-frame', 'minimal'] as const).map(
                    (pat) => (
                      <button
                        type="button"
                        key={pat}
                        onClick={() => setCoverPattern(pat)}
                        className={`px-3 py-1.5 rounded-lg text-xs capitalize cursor-pointer border ${
                          coverPattern === pat
                            ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                            : 'bg-white/85 text-[#633F34] border-[#633F34]/20'
                        }`}
                      >
                        {pat.replace('-', ' ')}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-[#633F34]">
                    Cover Photograph (optional)
                  </label>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage(undefined)}
                      className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/90 border border-[#633F34]/30 rounded-lg text-xs font-medium text-[#5B0435] hover:bg-[#F3E2CE] cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                  </label>
                  {PRESET_COVERS.map((preset) => (
                    <button
                      type="button"
                      key={preset.src}
                      onClick={() => setCoverImage(preset.src)}
                      className={`w-11 h-11 rounded-md overflow-hidden border-2 cursor-pointer ${
                        coverImage === preset.src
                          ? 'border-[#5B0435]'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                      title={preset.label}
                    >
                      <img src={preset.src} alt={preset.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-2">
                  Privacy Setting
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['private', 'shared', 'collaborative', 'public'] as PrivacyLevel[]).map(
                    (level) => {
                      const meta = PRIVACY_META[level];
                      const active = privacy === level;
                      return (
                        <button
                          type="button"
                          key={level}
                          onClick={() => setPrivacy(level)}
                          className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#F3E2CE] border-[#5B0435]'
                              : 'bg-white/85 border-[#633F34]/20 hover:bg-[#FBF4EC]'
                          }`}
                        >
                          <PrivacyIndicator privacy={level} />
                          <p className="text-[11px] text-[#633F34] mt-1 leading-snug">
                            {meta.description}
                          </p>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#633F34]/15">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#633F34] hover:text-[#5B0435] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-lg hover:bg-[#720A45] cursor-pointer"
                >
                  {editingBook ? 'Save Changes' : 'Create Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDeleteBook && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="stationery-card border border-[#633F34]/25 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              Delete “{confirmDeleteBook.title}”?
            </h2>
            <p className="text-sm text-[#633F34] mt-2 leading-relaxed">
              This will permanently remove this book and its {confirmDeleteBook.pages.length}{' '}
              {confirmDeleteBook.pages.length === 1 ? 'page' : 'pages'} from your local device storage.
            </p>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setConfirmDeleteBook(null)}
                className="px-4 py-2 text-sm font-medium text-[#633F34] hover:text-[#5B0435] cursor-pointer"
              >
                Keep Book
              </button>
              <button
                onClick={() => {
                  onDeleteBook(confirmDeleteBook.id);
                  setConfirmDeleteBook(null);
                }}
                className="px-4 py-2 bg-[#A4524C] text-[#FBF4EC] text-sm font-medium rounded-lg hover:bg-[#8E413B] cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Random Memory Surprise Modal */}
      {randomMemoryModal && (
        <div
          onClick={() => setRandomMemoryModal(null)}
          className="fixed inset-0 z-50 bg-[#5B0435]/42 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="stationery-card border border-[#633F34]/30 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#A4524C]">
                  {randomMemoryModal.source} · {randomMemoryModal.dateISO}
                </p>
                <h2 className="font-serif-display text-xl font-semibold text-[#5B0435] mt-0.5">
                  A Memory Resurfaced
                </h2>
              </div>
              <button
                onClick={() => setRandomMemoryModal(null)}
                className="p-1 text-[#633F34] hover:text-[#5B0435] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {randomMemoryModal.photoSrc && (
              <div className="bg-[#FFFDF8] p-2 pb-4 border border-[#633F34]/18 shadow-xs rounded-[2px] relative overflow-hidden">
                <img
                  src={randomMemoryModal.photoSrc}
                  alt="Surfaced memory"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-56 object-cover"
                />
                <div className="photo-gloss-sheen" aria-hidden="true" />
              </div>
            )}

            <p className="font-handwritten text-2xl text-[#5B0435] leading-snug">
              {randomMemoryModal.text}
            </p>

            <div className="flex items-center justify-between pt-3 border-t border-[#633F34]/15">
              <button
                type="button"
                onClick={handleOpenRandomMemory}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F3E2CE] text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Another one</span>
              </button>
              {randomMemoryModal.bookId && (
                <button
                  type="button"
                  onClick={() => {
                    const bId = randomMemoryModal.bookId!;
                    const pIdx = randomMemoryModal.pageIndex ?? 0;
                    setRandomMemoryModal(null);
                    onOpenReader(bId, pIdx);
                  }}
                  className="px-3.5 py-1.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
                >
                  Open Page
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
