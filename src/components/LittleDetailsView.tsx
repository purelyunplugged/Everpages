import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Feather,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  DiaryMood,
  LittleDetail,
  LittleDetailCategory,
  ScrapbookBook,
  ScrapbookPage,
} from '../types/scrapbook';
import { PALETTE_PAPER_SWATCHES, isColorDark } from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface LittleDetailsViewProps {
  details: LittleDetail[];
  books?: ScrapbookBook[];
  onSaveDetails: (details: LittleDetail[]) => void;
  onCreatePageFromDetail?: (bookId: string, page: ScrapbookPage) => void;
  onOpenEditor?: (bookId: string) => void;
}

const CATEGORY_LABELS: Record<LittleDetailCategory, string> = {
  conversation: 'Funny Conversation',
  thought: 'Random Thought',
  'inside-joke': 'Inside Joke',
  'favorite-moment': 'Quiet Ordinary Moment',
  'quote-said': 'Something Someone Said',
  'small-win': 'Small Everyday Win',
  surprise: 'Unexpected Surprise',
};

const MOOD_OPTIONS: Array<{ id: DiaryMood; label: string }> = [
  { id: 'cozy', label: 'Cozy' },
  { id: 'grateful', label: 'Grateful' },
  { id: 'joyful', label: 'Joyful' },
  { id: 'peaceful', label: 'Peaceful' },
  { id: 'nostalgic', label: 'Nostalgic' },
  { id: 'reflective', label: 'Reflective' },
  { id: 'hopeful', label: 'Hopeful' },
  { id: 'melancholy', label: 'Tender' },
];

const NOTE_TINTS = PALETTE_PAPER_SWATCHES;

export const LittleDetailsView: React.FC<LittleDetailsViewProps> = ({
  details,
  books = [],
  onSaveDetails,
  onCreatePageFromDetail,
  onOpenEditor,
}) => {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<LittleDetailCategory>('favorite-moment');
  const [mood, setMood] = useState<DiaryMood>('cozy');
  const [person, setPerson] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [dateISO, setDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [paperTint, setPaperTint] = useState(NOTE_TINTS[0].value);
  const [photoSrc, setPhotoSrc] = useState<string | undefined>(undefined);

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<LittleDetailCategory | 'All'>('All');
  const [convertingNote, setConvertingNote] = useState<LittleDetail | null>(null);
  const [targetBookId, setTargetBookId] = useState<string>(books[0]?.id ?? '');
  const [notice, setNotice] = useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readAndOptimizeImageFile(file, 900);
    setPhotoSrc(dataUrl);
    e.target.value = '';
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);
    const created: LittleDetail = {
      id: `ld_${Date.now()}`,
      content: content.trim(),
      category,
      mood,
      person: person.trim() || undefined,
      tags,
      dateISO: dateISO || new Date().toISOString().slice(0, 10),
      paperTint,
      photoSrc,
      createdAt: new Date().toISOString(),
    };
    onSaveDetails([created, ...details]);
    setContent('');
    setPerson('');
    setTagsRaw('');
    setPhotoSrc(undefined);
    setNotice('Tucked safely into your memories.');
    window.setTimeout(() => setNotice(null), 3000);
  };

  const handleConfirmConvert = () => {
    if (!convertingNote || !targetBookId || !onCreatePageFromDetail) return;
    const now = new Date().toISOString();
    const targetBook = books.find((b) => b.id === targetBookId);
    const pageElements = [
      {
        id: `el_${Date.now()}_title`,
        type: 'text' as const,
        x: 64,
        y: 52,
        width: 560,
        height: 70,
        rotation: 0,
        zIndex: 2,
        locked: false,
        opacity: 1,
        content: CATEGORY_LABELS[convertingNote.category],
        textVariant: 'heading' as const,
        fontFamily: 'serif' as const,
        fontSize: 32,
        textColor: targetBook?.theme?.defaultHeadingColor || '#5B0435',
        textAlign: 'left' as const,
      },
      {
        id: `el_${Date.now()}_date`,
        type: 'text' as const,
        x: 64,
        y: 122,
        width: 320,
        height: 40,
        rotation: 0,
        zIndex: 3,
        locked: false,
        opacity: 1,
        content: [convertingNote.dateISO, convertingNote.person].filter(Boolean).join(' · '),
        textVariant: 'date' as const,
        fontFamily: 'typewriter' as const,
        fontSize: 13,
        textColor: '#A4524C',
        textAlign: 'left' as const,
      },
      ...(convertingNote.photoSrc
        ? [
            {
              id: `el_${Date.now()}_photo`,
              type: 'photo' as const,
              x: 74,
              y: 175,
              width: 300,
              height: 290,
              rotation: -2,
              zIndex: 4,
              locked: false,
              opacity: 1,
              src: convertingNote.photoSrc,
              frameStyle: 'polaroid' as const,
              caption: convertingNote.person ? `With ${convertingNote.person}` : 'An ordinary day',
              dateText: convertingNote.dateISO,
            },
          ]
        : []),
      {
        id: `el_${Date.now()}_body`,
        type: 'text' as const,
        x: convertingNote.photoSrc ? 406 : 74,
        y: convertingNote.photoSrc ? 185 : 180,
        width: convertingNote.photoSrc ? 340 : 580,
        height: 220,
        rotation: 0.6,
        zIndex: 5,
        locked: false,
        opacity: 1,
        content: convertingNote.content,
        textVariant: 'handwritten' as const,
        fontFamily: 'handwritten' as const,
        fontSize: 28,
        textColor: targetBook?.theme?.defaultTextColor || '#633F34',
        textAlign: 'left' as const,
        boxBgColor: convertingNote.paperTint,
      },
    ];

    const newPage: ScrapbookPage = {
      id: `page_${Date.now()}`,
      title: `Ordinary Day · ${convertingNote.dateISO}`,
      paperStyle: targetBook?.theme?.defaultPaperStyle ?? 'cream',
      paperColor: targetBook?.theme?.defaultPaperColor,
      backgroundColor: targetBook?.theme?.defaultBackgroundColor,
      privacy: targetBook?.privacy ?? 'private',
      elements: pageElements,
      createdAt: now,
      updatedAt: now,
    };

    onCreatePageFromDetail(targetBookId, newPage);
    onSaveDetails(
      details.map((d) =>
        d.id === convertingNote.id ? { ...d, convertedBookId: targetBookId } : d
      )
    );
    const bookTitle = targetBook?.title ?? 'your book';
    setConvertingNote(null);
    setNotice(`Added a new scrapbook page inside "${bookTitle}".`);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return details.filter((d) => {
      if (filterCat !== 'All' && d.category !== filterCat) return false;
      if (!q) return true;
      return (
        d.content.toLowerCase().includes(q) ||
        (d.person ?? '').toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [details, filterCat, search]);

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-8">
      <header className="pb-6 border-b border-[#633F34]/15">
        <p className="text-xs font-medium text-[#A4524C]">Everyday Moments Worth Keeping</p>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
          The Ordinary Days Archive
        </h1>
        <p className="text-sm text-[#633F34]/85 mt-2 max-w-2xl">
          Capture small joys, passing lines, coffee-table laughs, and fleeting details in seconds—then turn any favorite into a full scrapbook page whenever you like.
        </p>
      </header>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#EEDCC5] border border-[#A4524C]/30 text-xs text-[#5B0435] flex items-center gap-2 shadow-xs">
          <Sparkles className="w-4 h-4 text-[#A4524C] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Quick Capture Studio */}
      <form onSubmit={handleQuickAdd} className="stationery-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-[#5B0435]">
          <span className="inline-flex items-center gap-2">
            <Feather className="w-4 h-4 text-[#A4524C]" />
            <span>Capture an Ordinary Moment</span>
          </span>
          <span className="text-[11px] text-[#633F34]/75">Short note + optional photo</span>
        </div>

        <textarea
          rows={2}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What made today quietly good, funny, or worth keeping?"
          className="w-full px-3.5 py-2.5 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
        />

        {photoSrc && (
          <div className="relative inline-block">
            <img
              src={photoSrc}
              alt="Moment attachment"
              className="h-24 w-32 object-cover rounded-lg border border-[#633F34]/20 shadow-xs"
            />
            <button
              type="button"
              onClick={() => setPhotoSrc(undefined)}
              className="absolute -top-1.5 -right-1.5 bg-[#5B0435] text-white rounded-full p-0.5 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as LittleDetailCategory)}
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-[#633F34]"
          >
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={mood}
            onChange={(e) => setMood(e.target.value as DiaryMood)}
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-[#633F34]"
          >
            {MOOD_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                Mood: {m.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateISO}
            onChange={(e) => setDateISO(e.target.value)}
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-[#633F34]"
          />

          <input
            type="text"
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            placeholder="Who? (optional)"
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg w-32 text-[#633F34]"
          />

          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="Tags (comma-separated)"
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg w-40 text-[#633F34]"
          />

          <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#EEDCC5] text-[#5B0435] font-medium cursor-pointer hover:bg-[#E0AE7F]/50">
            <ImagePlus className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>{photoSrc ? 'Change Photo' : 'Photo'}</span>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>

          <div className="flex flex-wrap items-center gap-1.5 ml-1">
            {NOTE_TINTS.map((tint) => (
              <button
                type="button"
                key={tint.value}
                title={tint.label}
                onClick={() => setPaperTint(tint.value)}
                style={{ backgroundColor: tint.value }}
                className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                  paperTint === tint.value
                    ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                    : 'border-black/15 hover:scale-105'
                }`}
              />
            ))}
          </div>

          <button
            type="submit"
            className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg hover:bg-[#49032B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>Keep Moment</span>
          </button>
        </div>

        {photoSrc && (
          <div className="flex items-center gap-2.5 pt-1">
            <img
              src={photoSrc}
              alt="Moment attachment"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-lg object-cover border border-[#633F34]/20"
            />
            <button
              type="button"
              onClick={() => setPhotoSrc(undefined)}
              className="text-xs text-[#A4524C] hover:underline cursor-pointer"
            >
              Remove photo
            </button>
          </div>
        )}

        <AestheticPhotoPicker
          selected={photoSrc}
          onSelect={(src) => setPhotoSrc(src)}
          onClear={() => setPhotoSrc(undefined)}
          buttonLabel="Choose Aesthetic Picture"
          gridCols={4}
          maxHeightClass="max-h-44"
        />
      </form>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterCat('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              filterCat === 'All'
                ? 'bg-[#5B0435] text-[#FBF4EC]'
                : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
            }`}
          >
            All ({details.length})
          </button>
          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
            <button
              type="button"
              key={k}
              onClick={() => setFilterCat(k as LittleDetailCategory)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                filterCat === k
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative shrink-0">
          <Search className="w-4 h-4 text-[#A4524C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search moments..."
            className="pl-9 pr-3 py-1.5 text-xs bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg w-52 text-[#633F34] focus:outline-none focus:border-[#5B0435]"
          />
        </div>
      </div>

      {/* Note Cards Grid */}
      {filtered.length === 0 ? (
        <div className="stationery-card rounded-2xl p-10 text-center max-w-md mx-auto">
          <Feather className="w-8 h-8 text-[#A4524C] mx-auto mb-2.5 opacity-80" />
          <h2 className="font-serif-display text-lg font-semibold text-[#5B0435]">
            Some words are still waiting to be written.
          </h2>
          <p className="text-xs text-[#633F34]/80 mt-1">
            No ordinary moments match this filter yet—pin a quiet thought above anytime.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item, idx) => {
            const darkNote = isColorDark(item.paperTint);
            return (
              <article
                key={item.id}
                style={{
                  backgroundColor: item.paperTint,
                  transform: `rotate(${idx % 3 === 0 ? -0.8 : idx % 3 === 1 ? 0.9 : -0.3}deg)`,
                }}
                className={`p-5 rounded-xl border shadow-sm hover:shadow-md hover:rotate-0 transition-all flex flex-col justify-between gap-4 relative paper-fiber-overlay ${
                  darkNote ? 'border-[#EDA062]/30' : 'border-[#633F34]/20'
                }`}
              >
                <div className="w-20 h-3.5 bg-[#EDA062]/55 border border-[#633F34]/15 mx-auto -mt-7 washi-edge shadow-xs" />

                <div className="space-y-3">
                  <div className={`flex items-center justify-between text-[11px] font-medium ${darkNote ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                    <span>{CATEGORY_LABELS[item.category]}</span>
                    <span className={`tabular-nums ${darkNote ? 'text-[#F3E2CE]' : 'text-[#633F34]/75'}`}>{item.dateISO}</span>
                  </div>

                  {item.photoSrc && (
                    <div className="bg-white p-1.5 rounded-md border border-[#633F34]/15 shadow-xs">
                      <img
                        src={item.photoSrc}
                        alt="Ordinary day moment"
                        className="w-full h-36 object-cover rounded-xs"
                      />
                    </div>
                  )}

                  <p className={`font-handwritten text-2xl leading-snug ${darkNote ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                    {item.content}
                  </p>

                  {item.mood && (
                    <span className="inline-block px-2 py-0.5 rounded bg-[#FBF4EC]/90 border border-[#633F34]/12 text-[10px] text-[#633F34]">
                      Feeling {MOOD_OPTIONS.find((m) => m.id === item.mood)?.label ?? item.mood}
                    </span>
                  )}
                </div>

                <div className={`space-y-2 pt-2 border-t ${darkNote ? 'border-[#FBF4EC]/18' : 'border-[#633F34]/15'}`}>
                  <div className={`flex items-center justify-between text-[11px] ${darkNote ? 'text-[#F3E2CE]' : 'text-[#633F34]/85'}`}>
                    <div className="truncate">
                      {item.person && (
                        <span className={`font-semibold ${darkNote ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>{item.person}</span>
                      )}
                      {item.person && item.tags.length > 0 && ' · '}
                      {item.tags.map((t) => `#${t}`).join(' ')}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSaveDetails(details.filter((d) => d.id !== item.id))}
                      className={`p-1 rounded cursor-pointer ${
                        darkNote
                          ? 'hover:bg-white/10 text-[#EDA062]'
                          : 'hover:bg-[#633F34]/10 text-[#A4524C]'
                      }`}
                      title="Remove note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {books.length > 0 && onCreatePageFromDetail && (
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTargetBookId(item.convertedBookId || books[0].id);
                          setConvertingNote(item);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FBF4EC] hover:bg-[#5B0435] text-[#5B0435] hover:text-[#FBF4EC] border border-[#633F34]/20 text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>
                          {item.convertedBookId ? 'Add to Another Page' : 'Turn into Scrapbook Page'}
                        </span>
                      </button>

                      {item.convertedBookId && onOpenEditor && (
                        <button
                          type="button"
                          onClick={() => onOpenEditor(item.convertedBookId!)}
                          className={`text-[11px] font-medium underline cursor-pointer ${
                            darkNote ? 'text-[#EDA062] hover:text-[#FBF4EC]' : 'text-[#A4524C] hover:text-[#5B0435]'
                          }`}
                        >
                          Open Book
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Convert to Scrapbook Page Modal */}
      {convertingNote && (
        <div
          onClick={() => setConvertingNote(null)}
          className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md stationery-card rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                Turn into a Scrapbook Page
              </h2>
              <button
                type="button"
                onClick={() => setConvertingNote(null)}
                className="p-1 rounded-lg hover:bg-[#633F34]/10 text-[#633F34] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#633F34]/85">
              This will create a brand new page with your handwritten note{convertingNote.photoSrc ? ' and photo' : ''} ready to arrange inside:
            </p>
            <select
              value={targetBookId}
              onChange={(e) => setTargetBookId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#5B0435]"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConvertingNote(null)}
                className="px-3.5 py-2 rounded-lg text-xs text-[#633F34] hover:bg-[#EEDCC5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmConvert}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] cursor-pointer"
              >
                Create Scrapbook Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
