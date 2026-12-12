import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Edit3,
  ImagePlus,
  MapPin,
  MessageCircleHeart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  PrivacyLevel,
  QuoteVisualStyle,
  ScrapbookBook,
  ScrapbookElement,
  SpokenQuote,
} from '../types/scrapbook';
import { PALETTE_PAPER_SWATCHES, isColorDark } from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { PrivacyIndicator } from './PrivacyBadge';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface ThingsPeopleSaidViewProps {
  quotes: SpokenQuote[];
  books: ScrapbookBook[];
  onSaveQuotes: (quotes: SpokenQuote[]) => void;
  onPlaceQuoteInBook: (
    bookId: string,
    pageIndex: number,
    element: Omit<ScrapbookElement, 'id' | 'zIndex'>
  ) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

const STYLE_OPTIONS: Array<{
  id: QuoteVisualStyle;
  label: string;
  description: string;
}> = [
  { id: 'typewriter', label: 'Vintage typewriter', description: 'Crinkled ivory slip with ribbon type' },
  { id: 'handwritten', label: 'Handwritten note', description: 'Soft ink note on warm cream paper' },
  { id: 'polaroid', label: 'Polaroid caption', description: 'Instant print with handwritten memory' },
  { id: 'newspaper', label: 'Newspaper clipping', description: 'Editorial column print on newsprint' },
  { id: 'speech-bubble', label: 'Little speech bubble', description: 'Conversational paper cutout callout' },
  { id: 'paper-strip', label: 'Decorative paper strip', description: 'Taped ribbon strip for margins' },
];

const PAPER_TINTS = PALETTE_PAPER_SWATCHES.map((s) => ({
  label: s.label,
  color: s.value,
}));

export const ThingsPeopleSaidView: React.FC<ThingsPeopleSaidViewProps> = ({
  quotes,
  books,
  onSaveQuotes,
  onPlaceQuoteInBook,
  onOpenReader,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>('All');
  const [selectedStyle, setSelectedStyle] = useState<QuoteVisualStyle | 'All'>('All');

  // Create / edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<SpokenQuote | null>(null);
  const [quoteText, setQuoteText] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [dateISO, setDateISO] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [context, setContext] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [photoSrc, setPhotoSrc] = useState<string | undefined>(undefined);
  const [visualStyle, setVisualStyle] = useState<QuoteVisualStyle>('handwritten');
  const [paperColor, setPaperColor] = useState(PAPER_TINTS[0].color);
  const [linkedBookId, setLinkedBookId] = useState('');
  const [linkedPageId, setLinkedPageId] = useState('');
  const [privacy, setPrivacy] = useState<PrivacyLevel>('shared');

  // Insert into scrapbook modal state
  const [placingQuote, setPlacingQuote] = useState<SpokenQuote | null>(null);
  const [targetBookId, setTargetBookId] = useState('');
  const [targetPageIdx, setTargetPageIdx] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const speakers = useMemo(() => {
    const unique = Array.from(new Set(quotes.map((q) => q.speaker.trim()).filter(Boolean))).sort();
    return ['All', ...unique];
  }, [quotes]);

  const filteredQuotes = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return [...quotes]
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
      .filter((item) => {
        if (selectedSpeaker !== 'All' && item.speaker !== selectedSpeaker) return false;
        if (selectedStyle !== 'All' && item.visualStyle !== selectedStyle) return false;
        if (!qLower) return true;
        return (
          item.quote.toLowerCase().includes(qLower) ||
          item.speaker.toLowerCase().includes(qLower) ||
          (item.location ?? '').toLowerCase().includes(qLower) ||
          (item.context ?? '').toLowerCase().includes(qLower) ||
          item.tags.some((t) => t.toLowerCase().includes(qLower))
        );
      });
  }, [quotes, searchQuery, selectedSpeaker, selectedStyle]);

  const openCreateModal = () => {
    setEditingQuote(null);
    setQuoteText('');
    setSpeaker('');
    setDateISO(new Date().toISOString().slice(0, 10));
    setLocation('');
    setContext('');
    setTagsRaw('');
    setPhotoSrc(undefined);
    setVisualStyle('handwritten');
    setPaperColor(PAPER_TINTS[0].color);
    setLinkedBookId('');
    setLinkedPageId('');
    setPrivacy('shared');
    setModalOpen(true);
  };

  const openEditModal = (item: SpokenQuote) => {
    setEditingQuote(item);
    setQuoteText(item.quote);
    setSpeaker(item.speaker);
    setDateISO(item.dateISO);
    setLocation(item.location ?? '');
    setContext(item.context ?? '');
    setTagsRaw(item.tags.join(', '));
    setPhotoSrc(item.photoSrc);
    setVisualStyle(item.visualStyle);
    setPaperColor(item.paperColor ?? PAPER_TINTS[0].color);
    setLinkedBookId(item.linkedBookId ?? '');
    setLinkedPageId(item.linkedPageId ?? '');
    setPrivacy(item.privacy);
    setModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const optimized = await readAndOptimizeImageFile(file, 960);
    setPhotoSrc(optimized);
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteText.trim() || !speaker.trim()) return;
    const parsedTags = tagsRaw
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    if (editingQuote) {
      const updated = quotes.map((q) =>
        q.id === editingQuote.id
          ? {
              ...q,
              quote: quoteText.trim(),
              speaker: speaker.trim(),
              dateISO,
              location: location.trim() || undefined,
              context: context.trim() || undefined,
              tags: parsedTags,
              photoSrc,
              visualStyle,
              paperColor,
              linkedBookId: linkedBookId || undefined,
              linkedPageId: linkedPageId || undefined,
              privacy,
            }
          : q
      );
      onSaveQuotes(updated);
    } else {
      const created: SpokenQuote = {
        id: `sq_${Date.now()}`,
        quote: quoteText.trim(),
        speaker: speaker.trim(),
        dateISO,
        location: location.trim() || undefined,
        context: context.trim() || undefined,
        tags: parsedTags,
        photoSrc,
        visualStyle,
        paperColor,
        linkedBookId: linkedBookId || undefined,
        linkedPageId: linkedPageId || undefined,
        privacy,
        createdAt: new Date().toISOString(),
      };
      onSaveQuotes([created, ...quotes]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    onSaveQuotes(quotes.filter((q) => q.id !== id));
  };

  const openPlaceDialog = (item: SpokenQuote) => {
    const defaultBook =
      books.find((b) => b.id === item.linkedBookId) ?? books[0] ?? null;
    if (!defaultBook) return;
    const linkedIdx = item.linkedPageId
      ? Math.max(0, defaultBook.pages.findIndex((p) => p.id === item.linkedPageId))
      : 0;
    setPlacingQuote(item);
    setTargetBookId(defaultBook.id);
    setTargetPageIdx(linkedIdx);
  };

  const confirmPlaceIntoBook = () => {
    if (!placingQuote || !targetBookId) return;
    const book = books.find((b) => b.id === targetBookId);
    if (!book) return;
    const safeIdx = Math.min(targetPageIdx, Math.max(0, book.pages.length - 1));

    const styleMap: Record<
      QuoteVisualStyle,
      {
        textVariant: ScrapbookElement['textVariant'];
        fontFamily: ScrapbookElement['fontFamily'];
        fontSize: number;
      }
    > = {
      typewriter: { textVariant: 'typewriter', fontFamily: 'typewriter', fontSize: 18 },
      handwritten: { textVariant: 'handwritten', fontFamily: 'handwritten', fontSize: 27 },
      polaroid: { textVariant: 'quote', fontFamily: 'serif', fontSize: 20 },
      newspaper: { textVariant: 'newspaper', fontFamily: 'editorial', fontSize: 18 },
      'speech-bubble': { textVariant: 'bubble', fontFamily: 'handwritten', fontSize: 24 },
      'paper-strip': { textVariant: 'labelmaker', fontFamily: 'typewriter', fontSize: 16 },
    };

    if (placingQuote.visualStyle === 'polaroid' && placingQuote.photoSrc) {
      onPlaceQuoteInBook(targetBookId, safeIdx, {
        type: 'photo',
        x: 150 + Math.round(Math.random() * 140),
        y: 160 + Math.round(Math.random() * 160),
        width: 280,
        height: 325,
        rotation: -3 + Math.round(Math.random() * 6),
        locked: false,
        opacity: 1,
        src: placingQuote.photoSrc,
        frameStyle: 'polaroid',
        shadowIntensity: 'lifted',
        caption: `“${placingQuote.quote}” — ${placingQuote.speaker}`,
        dateText: placingQuote.dateISO,
        locationText: placingQuote.location,
        sourceQuoteId: placingQuote.id,
      });
    } else {
      const mapped = styleMap[placingQuote.visualStyle];
      const cardBg = placingQuote.paperColor || '#FBF4EC';
      onPlaceQuoteInBook(targetBookId, safeIdx, {
        type: 'text',
        x: 140 + Math.round(Math.random() * 120),
        y: 220 + Math.round(Math.random() * 180),
        width: 380,
        height: 155,
        rotation: -2 + Math.round(Math.random() * 4),
        locked: false,
        opacity: 1,
        content: `“${placingQuote.quote}”\n— ${placingQuote.speaker}${
          placingQuote.dateISO ? ` · ${placingQuote.dateISO}` : ''
        }`,
        textVariant: mapped.textVariant,
        fontFamily: mapped.fontFamily,
        fontSize: mapped.fontSize,
        textColor: isColorDark(cardBg) ? '#FBF4EC' : '#5B0435',
        boxBgColor: cardBg,
        textAlign: 'left',
        lineHeight: 1.45,
        sourceQuoteId: placingQuote.id,
      });
    }

    const pageName = book.pages[safeIdx]?.title ?? 'Page 1';
    setPlacingQuote(null);
    setToastMsg(`Added quote card to “${book.title} — ${pageName}”.`);
    window.setTimeout(() => setToastMsg(null), 2800);
  };

  const selectedBookForLink = books.find((b) => b.id === linkedBookId);
  const selectedPlaceBook = books.find((b) => b.id === targetBookId);

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-6">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#633F34]/18">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#A4524C]">
            Voice Notes on Paper · Inside Jokes & Conversations
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1 tracking-tight">
            Things People Said
          </h1>
          <p className="text-sm text-[#633F34] mt-1.5 leading-relaxed">
            Preserve sweet compliments, family expressions, and tiny moments of laughter—and turn any quote card directly into a scrapbook decoration.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-xl hover:bg-[#49032B] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Save a Quote</span>
        </button>
      </header>

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#EDA062]" />
            <span>{toastMsg}</span>
          </span>
          <button onClick={() => setToastMsg(null)} className="text-[#FBF4EC]/80 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#633F34]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quote, person, place..."
              className="pl-9 pr-3 py-1.5 text-sm bg-[#FBF4EC] border border-[#633F34]/25 rounded-lg text-[#633F34] focus:outline-none focus:border-[#5B0435] w-60"
            />
          </div>

          <select
            value={selectedSpeaker}
            onChange={(e) => setSelectedSpeaker(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-[#FBF4EC] border border-[#633F34]/25 rounded-lg text-[#633F34] focus:outline-none focus:border-[#5B0435]"
          >
            {speakers.map((sp) => (
              <option key={sp} value={sp}>
                {sp === 'All' ? 'All speakers' : sp}
              </option>
            ))}
          </select>

          <select
            value={selectedStyle}
            onChange={(e) => setSelectedStyle(e.target.value as QuoteVisualStyle | 'All')}
            className="px-3 py-1.5 text-xs font-medium bg-[#FBF4EC] border border-[#633F34]/25 rounded-lg text-[#633F34] focus:outline-none focus:border-[#5B0435]"
          >
            <option value="All">All card styles</option>
            {STYLE_OPTIONS.map((st) => (
              <option key={st.id} value={st.id}>
                {st.label}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-[#633F34] tabular-nums">
          {filteredQuotes.length} {filteredQuotes.length === 1 ? 'quote' : 'quotes'} preserved
        </p>
      </div>

      {/* Quotes Masonry / Cards Grid */}
      {filteredQuotes.length === 0 ? (
        <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-12 text-center max-w-lg mx-auto">
          <MessageCircleHeart className="w-9 h-9 text-[#A4524C] mx-auto mb-3" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            No spoken memories here yet
          </h2>
          <p className="text-sm text-[#633F34] mt-1.5 mb-5">
            Capture an unforgettable expression, funny dinner conversation, or heartfelt line from someone dear.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
          >
            Add First Quote
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
          {filteredQuotes.map((item, idx) => {
            const linkedBook = books.find((b) => b.id === item.linkedBookId);
            const linkedPageIndex = linkedBook
              ? Math.max(0, linkedBook.pages.findIndex((p) => p.id === item.linkedPageId))
              : 0;
            const bg = item.paperColor || '#FBF4EC';
            const darkQuoteCard = isColorDark(bg);
            const tilt = idx % 3 === 0 ? '-rotate-[0.6deg]' : idx % 3 === 1 ? 'rotate-[0.5deg]' : '';

            return (
              <article
                key={item.id}
                className={`group relative rounded-xl border shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4 paper-fiber-overlay ${
                  darkQuoteCard ? 'border-[#EDA062]/30' : 'border-[#633F34]/20'
                } ${tilt} hover:rotate-0`}
                style={{ backgroundColor: bg }}
              >
                {/* Decorative Top Detail per Visual Style */}
                {item.visualStyle === 'paper-strip' && (
                  <div className="h-3.5 -mt-7 mx-auto w-24 bg-[#EDA062]/75 border border-[#633F34]/15 rotate-[-1.5deg] shadow-xs washi-edge" />
                )}
                {item.visualStyle === 'newspaper' && (
                  <div
                    className={`border-b-2 border-double pb-1.5 flex items-center justify-between text-[10px] uppercase tracking-widest font-serif-display ${
                      darkQuoteCard
                        ? 'border-[#FBF4EC]/35 text-[#F3E2CE]'
                        : 'border-[#633F34]/40 text-[#633F34]'
                    }`}
                  >
                    <span>Daily Chronicle</span>
                    <span className="tabular-nums">{item.dateISO}</span>
                  </div>
                )}
                {item.visualStyle === 'typewriter' && (
                  <div
                    className={`text-[10px] font-typewriter uppercase tracking-wider ${
                      darkQuoteCard ? 'text-[#EDA062]' : 'text-[#A4524C]'
                    }`}
                  >
                    Typed Slip · {item.dateISO}
                  </div>
                )}

                {/* Polaroid Photo / Optional Photo */}
                {item.photoSrc && (
                  <div
                    className={`photo-gloss-sheen ${
                      item.visualStyle === 'polaroid'
                        ? 'bg-[#FFFDF9] p-2 pb-4 border border-[#633F34]/15 shadow-xs'
                        : 'rounded-lg overflow-hidden border border-[#633F34]/15'
                    }`}
                  >
                    <img
                      src={item.photoSrc}
                      alt={item.speaker}
                      referrerPolicy="no-referrer"
                      className="w-full h-44 object-cover"
                    />
                  </div>
                )}

                {/* Quote Body by Visual Style */}
                {item.visualStyle === 'speech-bubble' ? (
                  <div className="relative bg-white/95 border border-[#A4524C]/30 rounded-2xl p-4 shadow-xs">
                    <p className="font-handwritten text-2xl text-[#5B0435] leading-snug">
                      “{item.quote}”
                    </p>
                    <div className="w-3.5 h-3.5 bg-white/95 border-r border-b border-[#A4524C]/30 rotate-45 absolute -bottom-2 left-7" />
                  </div>
                ) : item.visualStyle === 'typewriter' ? (
                  <blockquote
                    className={`font-typewriter text-sm sm:text-[15px] leading-relaxed ${
                      darkQuoteCard ? 'text-[#FBF4EC]' : 'text-[#3B231E]'
                    }`}
                  >
                    “{item.quote}”
                  </blockquote>
                ) : item.visualStyle === 'newspaper' ? (
                  <blockquote
                    className={`font-serif-display text-lg font-medium leading-snug ${
                      darkQuoteCard ? 'text-[#FBF4EC]' : 'text-[#3B231E]'
                    }`}
                  >
                    “{item.quote}”
                  </blockquote>
                ) : item.visualStyle === 'paper-strip' ? (
                  <blockquote
                    className={`px-3.5 py-2.5 font-typewriter text-sm leading-relaxed shadow-xs ${
                      darkQuoteCard
                        ? 'bg-[#FBF4EC] text-[#5B0435]'
                        : 'bg-[#5B0435] text-[#FBF4EC]'
                    }`}
                  >
                    “{item.quote}”
                  </blockquote>
                ) : (
                  <blockquote
                    className={`font-handwritten text-2xl leading-snug ${
                      darkQuoteCard ? 'text-[#FBF4EC]' : 'text-[#5B0435]'
                    }`}
                  >
                    “{item.quote}”
                  </blockquote>
                )}

                {/* Context & Speaker */}
                <div className="space-y-2">
                  <div className={`flex items-center justify-between gap-2 text-xs ${darkQuoteCard ? 'text-[#F3E2CE]' : 'text-[#633F34]'}`}>
                    <span className={`font-semibold ${darkQuoteCard ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                      — {item.speaker}
                    </span>
                    <PrivacyIndicator privacy={item.privacy} />
                  </div>

                  {item.context && (
                    <p className={`text-xs leading-relaxed ${darkQuoteCard ? 'text-[#F7E9D7]/90' : 'text-[#633F34]/90'}`}>
                      {item.context}
                    </p>
                  )}

                  <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] ${darkQuoteCard ? 'text-[#F3E2CE]/85' : 'text-[#633F34]/80'}`}>
                    <span className="tabular-nums">{item.dateISO}</span>
                    {item.location && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className={`w-3 h-3 ${darkQuoteCard ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
                          <span>{item.location}</span>
                        </span>
                      </>
                    )}
                    {item.tags.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.tags.map((t) => `#${t}`).join(' ')}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions Footer */}
                <div
                  className={`pt-3 border-t flex items-center justify-between gap-2 ${
                    darkQuoteCard ? 'border-[#FBF4EC]/18' : 'border-[#633F34]/15'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openPlaceDialog(item)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg cursor-pointer whitespace-nowrap ${
                      darkQuoteCard
                        ? 'bg-[#EDA062] hover:bg-[#E0AE7F] text-[#3D211B]'
                        : 'bg-[#E0AE7F]/45 hover:bg-[#EDA062]/55 text-[#5B0435]'
                    }`}
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${darkQuoteCard ? 'text-[#5B0435]' : 'text-[#A4524C]'}`} />
                    <span>Add to Scrapbook</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {linkedBook && (
                      <button
                        type="button"
                        onClick={() => onOpenReader(linkedBook.id, linkedPageIndex)}
                        title={`Open in ${linkedBook.title}`}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          darkQuoteCard
                            ? 'text-[#F3E2CE] hover:bg-white/10'
                            : 'text-[#633F34] hover:bg-[#633F34]/10'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit quote"
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        darkQuoteCard
                          ? 'text-[#F3E2CE] hover:bg-white/10'
                          : 'text-[#633F34] hover:bg-[#633F34]/10'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      title="Delete quote"
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        darkQuoteCard
                          ? 'text-[#EDA062] hover:bg-white/10'
                          : 'text-[#A4524C] hover:bg-[#A4524C]/15'
                      }`}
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

      {/* Add / Edit Quote Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#5B0435]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                {editingQuote ? 'Edit Spoken Memory' : 'Preserve Something Someone Said'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#633F34] hover:bg-[#E0AE7F]/30 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  The Quote
                </label>
                <textarea
                  required
                  rows={3}
                  value={quoteText}
                  onChange={(e) => setQuoteText(e.target.value)}
                  placeholder="Write down the exact words, joke, or sweet compliment..."
                  className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-xl text-sm text-[#3B231E] focus:outline-none focus:border-[#5B0435]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Who Said It
                  </label>
                  <input
                    type="text"
                    required
                    value={speaker}
                    onChange={(e) => setSpeaker(e.target.value)}
                    placeholder="e.g., Maya, Grandma Eleanor"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">Date</label>
                  <input
                    type="date"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Location (optional)
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Corner Bakery, Porch"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={tagsRaw}
                    onChange={(e) => setTagsRaw(e.target.value)}
                    placeholder="e.g., funny, kitchen, inside-joke"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  Story or Context (optional)
                </label>
                <textarea
                  rows={2}
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="What was happening right before or after they said this?"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1.5">
                  Quote Card Style
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {STYLE_OPTIONS.map((st) => {
                    const active = visualStyle === st.id;
                    return (
                      <button
                        type="button"
                        key={st.id}
                        onClick={() => setVisualStyle(st.id)}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                            : 'bg-white text-[#633F34] border-[#633F34]/20 hover:bg-[#F5E6D4]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{st.label}</div>
                        <div
                          className={`text-[10px] mt-0.5 leading-snug ${
                            active ? 'text-[#FBF4EC]/80' : 'text-[#633F34]/75'
                          }`}
                        >
                          {st.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1.5">
                    Paper Tint
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PAPER_TINTS.map((tint) => (
                      <button
                        type="button"
                        key={tint.color}
                        title={tint.label}
                        onClick={() => setPaperColor(tint.color)}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                          paperColor === tint.color
                            ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                            : 'border-[#633F34]/25 hover:scale-105'
                        }`}
                        style={{ backgroundColor: tint.color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#633F34]">
                    Optional Photograph
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#633F34] hover:bg-[#F5E6D4] cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5 text-[#A4524C]" />
                      <span>{photoSrc ? 'Change Photo' : 'Attach Photo'}</span>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                    {photoSrc && (
                      <>
                        <img
                          src={photoSrc}
                          alt="Quote attachment"
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded object-cover border border-[#633F34]/20"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotoSrc(undefined)}
                          className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                  <AestheticPhotoPicker
                    selected={photoSrc}
                    onSelect={(src) => setPhotoSrc(src)}
                    onClear={() => setPhotoSrc(undefined)}
                    buttonLabel="Choose Aesthetic Picture"
                    gridCols={4}
                    maxHeightClass="max-h-44"
                  />
                </div>
              </div>

              {/* Optional Scrapbook Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#633F34]/15">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Connect to Scrapbook (optional)
                  </label>
                  <select
                    value={linkedBookId}
                    onChange={(e) => {
                      setLinkedBookId(e.target.value);
                      const found = books.find((b) => b.id === e.target.value);
                      setLinkedPageId(found?.pages[0]?.id ?? '');
                    }}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#633F34]"
                  >
                    <option value="">No book linked</option>
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedBookForLink && (
                  <div>
                    <label className="block text-xs font-medium text-[#633F34] mb-1">
                      Connected Page
                    </label>
                    <select
                      value={linkedPageId}
                      onChange={(e) => setLinkedPageId(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#633F34]"
                    >
                      {selectedBookForLink.pages.map((pg, i) => (
                        <option key={pg.id} value={pg.id}>
                          Page {i + 1}: {pg.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Privacy</label>
                <div className="flex flex-wrap gap-2">
                  {(['private', 'shared', 'collaborative', 'public'] as PrivacyLevel[]).map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      onClick={() => setPrivacy(lvl)}
                      className={`px-3 py-1 rounded-lg text-xs capitalize border cursor-pointer ${
                        privacy === lvl
                          ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                          : 'bg-white text-[#633F34] border-[#633F34]/20'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#633F34]/15">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
                >
                  {editingQuote ? 'Save Changes' : 'Save Quote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Turn Quote Into Scrapbook Element Dialog */}
      {placingQuote && (
        <div
          onClick={() => setPlacingQuote(null)}
          className="fixed inset-0 z-50 bg-[#5B0435]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                  Place Quote in Scrapbook
                </h3>
                <p className="text-xs text-[#633F34] mt-0.5">
                  Choose which book and page will receive this decorative quote element.
                </p>
              </div>
              <button onClick={() => setPlacingQuote(null)} className="text-[#633F34] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#F5E6D4] border border-[#633F34]/15 font-handwritten text-xl text-[#5B0435]">
              “{placingQuote.quote}” — {placingQuote.speaker}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Scrapbook</label>
                <select
                  value={targetBookId}
                  onChange={(e) => {
                    setTargetBookId(e.target.value);
                    setTargetPageIdx(0);
                  }}
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#633F34]"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPlaceBook && (
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">Page</label>
                  <select
                    value={targetPageIdx}
                    onChange={(e) => setTargetPageIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#633F34]"
                  >
                    {selectedPlaceBook.pages.map((pg, idx) => (
                      <option key={pg.id} value={idx}>
                        Page {idx + 1}: {pg.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#633F34]/15">
              <button
                type="button"
                onClick={() => setPlacingQuote(null)}
                className="px-3 py-1.5 text-xs text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmPlaceIntoBook}
                className="px-4 py-1.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
              >
                Place on Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
