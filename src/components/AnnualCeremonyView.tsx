import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Compass,
  Feather,
  Heart,
  Lock,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  EverpagesStore,
  ScrapbookBook,
  ScrapbookElement,
  ScrapbookPage,
} from '../types/scrapbook';

interface AnnualCeremonyViewProps {
  store: EverpagesStore;
  onCreateYearbookBook: (book: Omit<ScrapbookBook, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const YEARBOOK_PALETTES = [
  { name: 'Sandy Clay & Brass', color: '#E0AE7F', accent: '#EDA062', paper: 'cream' as const },
  { name: 'Terracotta Clay & Cream', color: '#A4524C', accent: '#EEDCC5', paper: 'pink' as const },
  { name: 'Crimson Violet & Gold', color: '#5B0435', accent: '#EDA062', paper: 'handmade' as const },
  { name: 'Chocolate Plum Linen', color: '#633F34', accent: '#EDA062', paper: 'vintage' as const },
  { name: 'Sandy Brown & Plum', color: '#EDA062', accent: '#472A22', paper: 'cream' as const },
  { name: 'Mulberry Velvet & Ivory', color: '#49032B', accent: '#F7E9D7', paper: 'handmade' as const },
  { name: 'Baked Clay & Sand', color: '#843B37', accent: '#E0AE7F', paper: 'vintage' as const },
  { name: 'Espresso & Terracotta', color: '#472A22', accent: '#EDA062', paper: 'vintage' as const },
];

export const AnnualCeremonyView: React.FC<AnnualCeremonyViewProps> = ({
  store,
  onCreateYearbookBook,
}) => {
  const availableYears = useMemo(() => {
    const yrs = new Set<string>();
    store.books.forEach((b) => {
      b.pages.forEach((pg) => {
        if (pg.createdAt) yrs.add(pg.createdAt.slice(0, 4));
      });
    });
    store.memoryJar.forEach((n) => n.dateISO && yrs.add(n.dateISO.slice(0, 4)));
    store.littleDetails.forEach((d) => d.dateISO && yrs.add(d.dateISO.slice(0, 4)));
    store.memoryPlaces.forEach((p) =>
      p.memories.forEach((m) => m.dateISO && yrs.add(m.dateISO.slice(0, 4)))
    );
    const list = Array.from(yrs).filter(Boolean).sort().reverse();
    return list.length > 0 ? list : [String(new Date().getFullYear())];
  }, [store]);

  const [selectedYear, setSelectedYear] = useState<string>(availableYears[0]);
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [customTitle, setCustomTitle] = useState('');
  const [includePrivatePages, setIncludePrivatePages] = useState(false);

  // Editable sections & personal reflection prompts
  const [includePhotos, setIncludePhotos] = useState(true);
  const [includeJar, setIncludeJar] = useState(true);
  const [includeDetails, setIncludeDetails] = useState(true);
  const [includePlaces, setIncludePlaces] = useState(true);

  const [yearWord, setYearWord] = useState('');
  const [proudestMoment, setProudestMoment] = useState('');
  const [carryingForward, setCarryingForward] = useState('');

  const palette = YEARBOOK_PALETTES[paletteIdx];
  const resolvedTitle = customTitle.trim() || `${selectedYear} Memory Ceremony`;

  // Gather ONLY real saved data for selectedYear
  const gathered = useMemo(() => {
    const photos: Array<{ src: string; caption?: string; bookTitle: string }> = [];
    const pageHighlights: Array<{ bookTitle: string; pageTitle: string }> = [];

    store.books.forEach((book) => {
      if (!includePrivatePages && book.privacy === 'private') return;
      book.pages.forEach((pg) => {
        if (!includePrivatePages && pg.privacy === 'private') return;
        const pageYear = (pg.createdAt || book.createdAt).slice(0, 4);
        if (pageYear !== selectedYear) return;
        pageHighlights.push({ bookTitle: book.title, pageTitle: pg.title });
        pg.elements.forEach((el) => {
          if (el.type === 'photo' && el.src) {
            photos.push({ src: el.src, caption: el.caption, bookTitle: book.title });
          }
        });
      });
    });

    const jarNotes = store.memoryJar.filter((n) => n.dateISO.startsWith(selectedYear));

    // Real mood tallies computed strictly from jarNotes
    const moodMap = new Map<string, number>();
    jarNotes.forEach((n) => {
      moodMap.set(n.mood, (moodMap.get(n.mood) ?? 0) + 1);
    });
    const moodSummary = Array.from(moodMap.entries()).sort((a, b) => b[1] - a[1]);

    // Real people mentioned in jarNotes + littleDetails
    const peopleSet = new Set<string>();
    jarNotes.forEach((n) => n.person?.trim() && peopleSet.add(n.person.trim()));

    const details = store.littleDetails.filter((d) => d.dateISO.startsWith(selectedYear));
    details.forEach((d) => d.person?.trim() && peopleSet.add(d.person.trim()));

    const places = store.memoryPlaces.flatMap((pl) =>
      pl.memories
        .filter((m) => m.dateISO.startsWith(selectedYear))
        .map((m) => ({ placeName: pl.name, region: pl.region, ...m }))
    );
    places.forEach((p) => p.people.forEach((person) => person.trim() && peopleSet.add(person.trim())));

    return {
      photos,
      pageHighlights,
      jarNotes,
      moodSummary,
      details,
      places,
      people: Array.from(peopleSet),
    };
  }, [store, selectedYear, includePrivatePages]);

  const handleGenerateEditableBook = () => {
    const now = new Date().toISOString();
    const pages: ScrapbookPage[] = [];
    let uid = Date.now();
    const nextId = (prefix: string) => `${prefix}_${uid++}`;

    // Page 1: Ceremony Cover & Reflection
    const coverElements: ScrapbookElement[] = [
      {
        id: nextId('el'),
        type: 'washi',
        x: 260,
        y: 38,
        width: 260,
        height: 30,
        rotation: -2,
        zIndex: 1,
        locked: false,
        opacity: 0.9,
        assetId: 'washi-vintage',
      },
      {
        id: nextId('el'),
        type: 'text',
        x: 90,
        y: 95,
        width: 600,
        height: 85,
        rotation: 0,
        zIndex: 2,
        locked: false,
        opacity: 1,
        content: resolvedTitle,
        textVariant: 'heading',
        fontFamily: 'serif',
        fontSize: 42,
        textColor: '#5B0435',
        textAlign: 'center',
      },
      {
        id: nextId('el'),
        type: 'text',
        x: 150,
        y: 185,
        width: 480,
        height: 46,
        rotation: 0,
        zIndex: 3,
        locked: false,
        opacity: 1,
        content: `${store.settings.ownerName}’s Annual Keepsake · ${selectedYear}`,
        textVariant: 'handwritten',
        fontFamily: 'handwritten',
        fontSize: 28,
        textColor: '#A4524C',
        textAlign: 'center',
      },
      {
        id: nextId('el'),
        type: 'sticker',
        x: 615,
        y: 70,
        width: 90,
        height: 90,
        rotation: 12,
        zIndex: 4,
        locked: false,
        opacity: 1,
        assetId: 'sparkle-cluster',
      },
      {
        id: nextId('el'),
        type: 'decoration',
        x: 110,
        y: 260,
        width: 560,
        height: 150,
        rotation: -0.5,
        zIndex: 5,
        locked: false,
        opacity: 1,
        assetId: 'dec-stickynote',
        decorationColor: '#FBF4EC',
        decorationLabel:
          [
            yearWord.trim() ? `Word of the year: ${yearWord.trim()}` : '',
            proudestMoment.trim() ? `Highlight: ${proudestMoment.trim()}` : '',
            carryingForward.trim() ? `Carrying forward: ${carryingForward.trim()}` : '',
          ]
            .filter(Boolean)
            .join('\n') || `Gathered memories from ${selectedYear}`,
      },
    ];

    if (gathered.people.length > 0) {
      coverElements.push({
        id: nextId('el'),
        type: 'text',
        x: 110,
        y: 445,
        width: 560,
        height: 90,
        rotation: 0,
        zIndex: 6,
        locked: false,
        opacity: 1,
        content: `People in these pages: ${gathered.people.join(', ')}`,
        textVariant: 'quote',
        fontFamily: 'editorial',
        fontSize: 18,
        textColor: '#633F34',
        textAlign: 'center',
      });
    }

    pages.push({
      id: nextId('page'),
      title: `${selectedYear} Cover & Reflections`,
      paperStyle: palette.paper,
      privacy: includePrivatePages ? 'private' : 'shared',
      elements: coverElements,
      createdAt: now,
      updatedAt: now,
    });

    // Page 2: Photo Highlights (only if photos exist and user opted in)
    if (includePhotos && gathered.photos.length > 0) {
      const photoEls: ScrapbookElement[] = [
        {
          id: nextId('el'),
          type: 'text',
          x: 90,
          y: 44,
          width: 600,
          height: 55,
          rotation: 0,
          zIndex: 1,
          locked: false,
          opacity: 1,
          content: `Frames from ${selectedYear}`,
          textVariant: 'heading',
          fontFamily: 'serif',
          fontSize: 34,
          textColor: '#5B0435',
          textAlign: 'center',
        },
      ];

      gathered.photos.slice(0, 4).forEach((ph, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        photoEls.push({
          id: nextId('el'),
          type: 'photo',
          x: col === 0 ? 75 : 415,
          y: row === 0 ? 120 : 410,
          width: 280,
          height: 255,
          rotation: idx % 2 === 0 ? -2.5 : 2.5,
          zIndex: idx + 2,
          locked: false,
          opacity: 1,
          src: ph.src,
          frameStyle: 'polaroid',
          caption: ph.caption || ph.bookTitle,
          shadowIntensity: 'soft',
        });
      });

      pages.push({
        id: nextId('page'),
        title: `Photo Highlights (${selectedYear})`,
        paperStyle: 'plain',
        privacy: includePrivatePages ? 'private' : 'shared',
        elements: photoEls,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Page 3: Memory Jar & Little Details (only if real entries exist)
    const noteItems = [
      ...(includeJar ? gathered.jarNotes.map((n) => `• [${n.mood}] ${n.text}`) : []),
      ...(includeDetails ? gathered.details.map((d) => `• ${d.content}`) : []),
      ...(includePlaces ? gathered.places.map((p) => `• ${p.placeName}: ${p.title}`) : []),
    ];

    if (noteItems.length > 0) {
      const wordsEls: ScrapbookElement[] = [
        {
          id: nextId('el'),
          type: 'text',
          x: 80,
          y: 48,
          width: 620,
          height: 54,
          rotation: 0,
          zIndex: 1,
          locked: false,
          opacity: 1,
          content: `Little Moments & Adventures`,
          textVariant: 'heading',
          fontFamily: 'serif',
          fontSize: 32,
          textColor: '#5B0435',
          textAlign: 'left',
        },
        {
          id: nextId('el'),
          type: 'text',
          x: 80,
          y: 120,
          width: 620,
          height: 440,
          rotation: 0,
          zIndex: 2,
          locked: false,
          opacity: 1,
          content: noteItems.slice(0, 8).join('\n\n'),
          textVariant: 'handwritten',
          fontFamily: 'handwritten',
          fontSize: 23,
          textColor: '#633F34',
          lineHeight: 1.45,
        },
        {
          id: nextId('el'),
          type: 'sticker',
          x: 590,
          y: 540,
          width: 90,
          height: 90,
          rotation: 8,
          zIndex: 3,
          locked: false,
          opacity: 1,
          assetId: 'flower-daisy',
        },
      ];

      pages.push({
        id: nextId('page'),
        title: `Moments & Quotes (${selectedYear})`,
        paperStyle: 'lined',
        privacy: includePrivatePages ? 'private' : 'shared',
        elements: wordsEls,
        createdAt: now,
        updatedAt: now,
      });
    }

    onCreateYearbookBook({
      title: resolvedTitle,
      subtitle: `Annual Memory Ceremony · ${selectedYear}`,
      collection: 'Annual Keepsakes',
      coverColor: palette.color,
      coverAccent: palette.accent,
      coverPattern: 'vintage-frame',
      coverImage: gathered.photos[0]?.src,
      privacy: includePrivatePages ? 'private' : 'shared',
      contributionsEnabled: false,
      sharedWith: [],
      pages,
    });
  };

  const hasAnyRealData =
    gathered.photos.length > 0 ||
    gathered.jarNotes.length > 0 ||
    gathered.details.length > 0 ||
    gathered.places.length > 0;

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full space-y-8">
      <header className="pb-6 border-b border-[#633F34]/18 flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A4524C]">
            <Award className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>Annual Keepsake Generator</span>
          </div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Annual Memory Ceremony
          </h1>
          <p className="text-sm text-[#633F34] mt-2">
            Gather the photographs, jar notes, quotes, and places you actually saved this year into an editable
            yearbook scrapbook.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-medium rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Print Summary</span>
          </button>
          <button
            type="button"
            onClick={handleGenerateEditableBook}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-xl hover:bg-[#49032B] cursor-pointer shadow-xs whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#EDA062]" />
            <span>Create Editable Yearbook</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Customization Controls */}
        <aside className="lg:col-span-4 stationery-card rounded-2xl p-6 space-y-5 no-print">
          <div>
            <label className="block text-xs font-medium text-[#633F34] mb-1.5">Ceremony Year</label>
            <div className="flex flex-wrap gap-2">
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums cursor-pointer whitespace-nowrap ${
                    selectedYear === yr
                      ? 'bg-[#5B0435] text-[#FBF4EC]'
                      : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#633F34] mb-1.5">Yearbook Title</label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={`${selectedYear} Memory Ceremony`}
              className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#5B0435]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#633F34] mb-1.5">Binding Palette</label>
            <div className="grid grid-cols-2 gap-2">
              {YEARBOOK_PALETTES.map((pal, idx) => (
                <button
                  key={pal.name}
                  type="button"
                  onClick={() => setPaletteIdx(idx)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                    paletteIdx === idx
                      ? 'border-[#5B0435] bg-[#EEDCC5] text-[#5B0435] font-medium'
                      : 'border-[#633F34]/20 bg-white text-[#633F34]'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0" style={{ backgroundColor: pal.color }} />
                  <span className="truncate">{pal.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#633F34]/15 text-xs">
            <p className="font-medium text-[#633F34]">Chapters to Include</p>
            {[
              { label: `Saved Photographs (${gathered.photos.length})`, checked: includePhotos, set: setIncludePhotos },
              { label: `Memory Jar & Moods (${gathered.jarNotes.length})`, checked: includeJar, set: setIncludeJar },
              { label: `Little Details & Quotes (${gathered.details.length})`, checked: includeDetails, set: setIncludeDetails },
              { label: `Places Visited (${gathered.places.length})`, checked: includePlaces, set: setIncludePlaces },
            ].map((item) => (
              <label key={item.label} className="flex items-center gap-2 cursor-pointer text-[#633F34]">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.set(e.target.checked)}
                  className="accent-[#5B0435]"
                />
                <span>{item.label}</span>
              </label>
            ))}

            <label className="flex items-start gap-2 pt-2 cursor-pointer text-[#5B0435]">
              <input
                type="checkbox"
                checked={includePrivatePages}
                onChange={(e) => setIncludePrivatePages(e.target.checked)}
                className="mt-0.5 accent-[#5B0435]"
              />
              <span>
                Include private scrapbook pages (keepsake stays marked Private; Secret Diary entries are never pulled automatically)
              </span>
            </label>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#633F34]/15 text-xs">
            <p className="font-medium text-[#633F34]">Your Own Reflection</p>
            <input
              type="text"
              value={yearWord}
              onChange={(e) => setYearWord(e.target.value)}
              placeholder="One word for this year..."
              className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
            />
            <input
              type="text"
              value={proudestMoment}
              onChange={(e) => setProudestMoment(e.target.value)}
              placeholder="A moment you want to remember..."
              className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
            />
            <input
              type="text"
              value={carryingForward}
              onChange={(e) => setCarryingForward(e.target.value)}
              placeholder="What are you carrying into next year?"
              className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
            />
          </div>
        </aside>

        {/* Live Keepsake Ceremony Preview */}
        <section className="lg:col-span-8 space-y-6">
          {/* Cover Card */}
          <div
            className="rounded-2xl p-8 border border-[#633F34]/25 book-cover-shadow bg-linen-grain relative overflow-hidden"
            style={{ backgroundColor: palette.color }}
          >
            <div className="bg-[#FBF4EC]/95 paper-fiber-overlay rounded-xl p-7 border border-[#633F34]/20 text-center space-y-3 relative">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A4524C]">
                <Calendar className="w-3.5 h-3.5" />
                <span className="tabular-nums">{selectedYear}</span>
                <span>·</span>
                <span>{store.settings.ownerName}</span>
                {includePrivatePages && (
                  <>
                    <span>·</span>
                    <Lock className="w-3 h-3 text-[#5B0435]" />
                    <span className="text-[#5B0435]">Personal Private Edition</span>
                  </>
                )}
              </div>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435]">
                {resolvedTitle}
              </h2>
              {yearWord.trim() && (
                <p className="font-handwritten text-2xl text-[#A4524C]">“{yearWord.trim()}”</p>
              )}
              {(proudestMoment.trim() || carryingForward.trim()) && (
                <div className="pt-3 max-w-xl mx-auto text-sm text-[#633F34] space-y-1">
                  {proudestMoment.trim() && <p><strong>Highlight:</strong> {proudestMoment.trim()}</p>}
                  {carryingForward.trim() && <p><strong>Carrying forward:</strong> {carryingForward.trim()}</p>}
                </div>
              )}
              {gathered.people.length > 0 && (
                <p className="text-xs text-[#633F34] pt-2">
                  People remembered here: <strong className="text-[#5B0435]">{gathered.people.join(' · ')}</strong>
                </p>
              )}
            </div>
          </div>

          {!hasAnyRealData && (
            <div className="stationery-card rounded-2xl p-8 text-center">
              <Sparkles className="w-7 h-7 text-[#EDA062] mx-auto mb-2" />
              <h3 className="font-serif-display text-xl text-[#5B0435]">
                No shared keepsakes saved for {selectedYear} yet
              </h3>
              <p className="text-xs text-[#633F34] mt-1.5 max-w-md mx-auto">
                Add pages to your scrapbooks, drop slips into your Memory Jar, or toggle “Include private scrapbook pages”
                on the left to build this year’s ceremony from real memories.
              </p>
            </div>
          )}

          {/* Photos Spread */}
          {includePhotos && gathered.photos.length > 0 && (
            <div className="stationery-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#5B0435]">
                <Camera className="w-4 h-4 text-[#A4524C]" />
                <h3 className="font-serif-display text-xl font-semibold">Saved Photographs</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {gathered.photos.map((ph, idx) => (
                  <div key={idx} className="bg-white p-2 pb-4 border border-[#E0AE7F]/50 paper-sheet-shadow photo-gloss-sheen rounded-xs">
                    <img
                      src={ph.src}
                      alt={ph.caption || ph.bookTitle}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-square object-cover"
                    />
                    <p className="font-handwritten text-base text-[#5B0435] text-center mt-2 truncate">
                      {ph.caption || ph.bookTitle}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Memory Jar & Real Mood Tally */}
          {includeJar && gathered.jarNotes.length > 0 && (
            <div className="stationery-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#A4524C]" />
                  <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                    Memory Jar & Moods
                  </h3>
                </div>
                <div className="text-xs text-[#633F34]">
                  {gathered.moodSummary.map(([mood, count], idx) => (
                    <span key={mood}>
                      {idx > 0 && ' · '}
                      <span className="capitalize font-medium text-[#5B0435]">{mood}</span> ({count})
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {gathered.jarNotes.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 rounded-xl border border-[#633F34]/20 paper-fiber-overlay"
                    style={{ backgroundColor: n.paperColor }}
                  >
                    <div className="text-[11px] text-[#633F34] tabular-nums mb-1">
                      {n.dateISO} · {n.category}
                      {n.person ? ` · ${n.person}` : ''}
                    </div>
                    <p className="font-handwritten text-xl text-[#5B0435] leading-snug">{n.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Little Details & Quotes */}
          {includeDetails && gathered.details.length > 0 && (
            <div className="stationery-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Feather className="w-4 h-4 text-[#A4524C]" />
                <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                  Quotes & Little Details
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {gathered.details.map((d) => (
                  <div
                    key={d.id}
                    className="p-4 rounded-xl border border-[#633F34]/20 paper-fiber-overlay"
                    style={{ backgroundColor: d.paperTint }}
                  >
                    <p className="font-handwritten text-xl text-[#5B0435] leading-snug">“{d.content}”</p>
                    <div className="text-[11px] text-[#633F34] mt-2">
                      {d.dateISO}
                      {d.person ? ` · ${d.person}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Places Visited */}
          {includePlaces && gathered.places.length > 0 && (
            <div className="stationery-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#A4524C]" />
                <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">Places Remembered</h3>
              </div>
              <div className="space-y-2.5">
                {gathered.places.map((pl) => (
                  <div key={pl.id} className="p-3.5 bg-white border border-[#633F34]/15 rounded-xl">
                    <div className="text-xs font-medium text-[#A4524C]">
                      {pl.placeName} ({pl.region}) · {pl.dateISO}
                    </div>
                    <div className="font-serif-display font-semibold text-base text-[#5B0435] mt-0.5">
                      {pl.title}
                    </div>
                    <p className="text-xs text-[#633F34] mt-1">{pl.story}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hasAnyRealData && (
            <div className="flex items-center justify-between p-4 bg-[#EEDCC5]/75 border border-[#633F34]/20 rounded-xl no-print">
              <div className="flex items-center gap-2 text-xs text-[#633F34]">
                <Check className="w-4 h-4 text-[#5B0435]" />
                <span>Ready to turn this into an editable multi-page scrapbook with PNG & PDF export.</span>
              </div>
              <button
                type="button"
                onClick={handleGenerateEditableBook}
                className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer shrink-0 whitespace-nowrap"
              >
                Save & Edit Yearbook
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
