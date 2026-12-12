import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  Edit3,
  Feather,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  Quote,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BookQuote,
  BookQuoteStyle,
  BookReadingMemory,
  BookReadingNote,
  BookplateDesign,
  DigitalBookmark,
  LibraryCheckoutCard,
  ReadingRoomBook,
  ReadingShelfCollection,
  ReadingStatus,
  ScrapbookBook,
  ScrapbookElement,
} from '../types/scrapbook';
import { READING_STATUS_META } from '../data/readingRoomData';
import { readAndOptimizeImageFile } from '../utils/storage';
import { BookFrontCoverArt } from './ShelfDecorProps';
import { BookSpine } from './BookSpine';
import { BookSpineDesigner } from './BookSpineDesigner';
import { ColorStudioPicker } from './ColorStudioPicker';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface BookJournalModalProps {
  book: ReadingRoomBook;
  ownerName: string;
  collections: ReadingShelfCollection[];
  scrapbooks: ScrapbookBook[];
  isBookOfTheMonth: boolean;
  onClose: () => void;
  onUpdateBook: (bookId: string, patch: Partial<ReadingRoomBook>) => void;
  onDeleteBook: (bookId: string) => void;
  onOpenEditDetails: () => void;
  onToggleBookOfTheMonth: (bookId: string) => void;
  onPlaceQuoteInScrapbook: (
    bookId: string,
    pageIndex: number,
    el: Omit<ScrapbookElement, 'id' | 'zIndex'>
  ) => void;
}

type JournalTab = 'overview' | 'journal' | 'quotes' | 'details' | 'spine';

const QUOTE_STYLE_META: Record<
  BookQuoteStyle,
  { label: string; wrapperClass: string; textClass: string }
> = {
  typewriter: {
    label: 'Vintage Typewriter',
    wrapperClass: 'bg-[#F8EFE2] border border-[#633F34]/25 shadow-xs',
    textClass: 'font-typewriter text-[15px] leading-relaxed text-[#3D211B]',
  },
  serif: {
    label: 'Elegant Serif',
    wrapperClass: 'bg-[#FBF4EC] border border-[#5B0435]/20 shadow-xs',
    textClass: 'font-editorial italic text-xl leading-relaxed text-[#5B0435]',
  },
  handwritten: {
    label: 'Handwritten Note',
    wrapperClass: 'bg-[#FAF1D6] border border-[#A4524C]/25 shadow-xs',
    textClass: 'font-handwritten text-2xl leading-snug text-[#4E2F26]',
  },
  editorial: {
    label: 'Minimalist Editorial',
    wrapperClass: 'bg-white border border-[#633F34]/15',
    textClass: 'font-serif-display text-lg leading-relaxed text-[#2C1B15]',
  },
  clipping: {
    label: 'Vintage Paper Clipping',
    wrapperClass: 'bg-[#EDE0CC] border border-dashed border-[#633F34]/40',
    textClass: 'font-serif-display italic text-[17px] leading-relaxed text-[#3D211B]',
  },
};

export const BookJournalModal: React.FC<BookJournalModalProps> = ({
  book,
  ownerName,
  collections,
  scrapbooks,
  isBookOfTheMonth,
  onClose,
  onUpdateBook,
  onDeleteBook,
  onOpenEditDetails,
  onToggleBookOfTheMonth,
  onPlaceQuoteInScrapbook,
}) => {
  const [activeTab, setActiveTab] = useState<JournalTab>('overview');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showProgressOnOtherStatus, setShowProgressOnOtherStatus] = useState(false);

  // Tag adder
  const [tagDraft, setTagDraft] = useState('');

  // Quick Reading Note composer
  const [noteDraft, setNoteDraft] = useState('');
  const [notePageDraft, setNotePageDraft] = useState('');

  // Quote composer
  const [quoteText, setQuoteText] = useState('');
  const [quotePage, setQuotePage] = useState('');
  const [quoteNote, setQuoteNote] = useState('');
  const [quoteWhy, setQuoteWhy] = useState('');
  const [quoteStyle, setQuoteStyle] = useState<BookQuoteStyle>('serif');

  // Send quote to scrapbook picker
  const [sendingQuote, setSendingQuote] = useState<BookQuote | null>(null);
  const [targetScrapbookId, setTargetScrapbookId] = useState<string>(scrapbooks[0]?.id ?? '');
  const [targetPageIdx, setTargetPageIdx] = useState<number>(0);
  const [sentConfirmId, setSentConfirmId] = useState<string | null>(null);

  // Reading Memory composer
  const [memTitle, setMemTitle] = useState('');
  const [memStory, setMemStory] = useState('');
  const [memDate, setMemDate] = useState(new Date().toISOString().slice(0, 10));
  const [memPeople, setMemPeople] = useState('');
  const [memPhoto, setMemPhoto] = useState<string | undefined>(undefined);
  const [memLinkedBook, setMemLinkedBook] = useState('');

  // Library card log entry
  const [cardReader, setCardReader] = useState(ownerName || 'Me');
  const [cardNote, setCardNote] = useState('');

  const patch = (fields: Partial<ReadingRoomBook>) => {
    onUpdateBook(book.id, { ...fields, updatedAt: new Date().toISOString() });
  };

  const handleStatusChange = (nextStatus: ReadingStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    const extra: Partial<ReadingRoomBook> = { status: nextStatus };
    if (nextStatus === 'currently-reading' && !book.startDate) {
      extra.startDate = today;
    }
    if (nextStatus === 'read') {
      if (!book.finishDate) extra.finishDate = today;
      if (book.pageCount && !book.currentPage) extra.currentPage = book.pageCount;
    }
    patch(extra);
  };

  const toggleCollection = (colId: string) => {
    const exists = book.collectionIds.includes(colId);
    patch({
      collectionIds: exists
        ? book.collectionIds.filter((c) => c !== colId)
        : [...book.collectionIds, colId],
    });
  };

  const addTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tagDraft.trim().toLowerCase();
    if (!cleaned || book.tags.includes(cleaned)) {
      setTagDraft('');
      return;
    }
    patch({ tags: [...book.tags, cleaned] });
    setTagDraft('');
  };

  const addReadingNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteDraft.trim()) return;
    const item: BookReadingNote = {
      id: `rn_${Date.now()}`,
      content: noteDraft.trim(),
      pageNumber: notePageDraft.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    patch({ readingNotes: [item, ...book.readingNotes] });
    setNoteDraft('');
    setNotePageDraft('');
  };

  const addQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteText.trim()) return;
    const newQ: BookQuote = {
      id: `rq_${Date.now()}`,
      quote: quoteText.trim(),
      pageNumber: quotePage.trim() || undefined,
      personalNote: quoteNote.trim() || undefined,
      whyItMatters: quoteWhy.trim() || undefined,
      style: quoteStyle,
      createdAt: new Date().toISOString(),
    };
    patch({ quotes: [newQ, ...book.quotes] });
    setQuoteText('');
    setQuotePage('');
    setQuoteNote('');
    setQuoteWhy('');
  };

  const handleConfirmSendQuote = () => {
    if (!sendingQuote || !targetScrapbookId) return;
    const fontFamily: ScrapbookElement['fontFamily'] =
      sendingQuote.style === 'typewriter'
        ? 'typewriter'
        : sendingQuote.style === 'handwritten'
          ? 'handwritten'
          : 'serif';

    const content = `“${sendingQuote.quote}”\n— ${book.title} by ${book.author}${
      sendingQuote.pageNumber ? ` (p. ${sendingQuote.pageNumber})` : ''
    }`;

    onPlaceQuoteInScrapbook(targetScrapbookId, targetPageIdx, {
      type: 'text',
      x: 130,
      y: 220,
      width: 500,
      height: 190,
      rotation: -1,
      locked: false,
      opacity: 1,
      content,
      textVariant: 'quote',
      fontFamily,
      fontSize: fontFamily === 'handwritten' ? 28 : 20,
      textColor: '#3D211B',
      textAlign: 'center',
      lineHeight: 1.5,
      boxBgColor: '#FBF4EC',
      borderColor: '#A4524C',
      borderWidth: 1,
    });
    setSentConfirmId(sendingQuote.id);
    setSendingQuote(null);
  };

  const addReadingMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memTitle.trim() && !memStory.trim()) return;
    const item: BookReadingMemory = {
      id: `rm_${Date.now()}`,
      title: memTitle.trim() || 'Reading Moment',
      story: memStory.trim(),
      dateISO: memDate || undefined,
      people: memPeople.trim() || undefined,
      photoSrc: memPhoto,
      linkedScrapbookBookId: memLinkedBook || undefined,
      createdAt: new Date().toISOString(),
    };
    patch({ readingMemories: [item, ...book.readingMemories] });
    setMemTitle('');
    setMemStory('');
    setMemPeople('');
    setMemPhoto(undefined);
    setMemLinkedBook('');
  };

  const currentBookmark: DigitalBookmark = book.bookmark ?? {
    enabled: false,
    color: '#5B0435',
    accentColor: '#EDA062',
    pattern: 'solid',
    ribbonTail: true,
    inscription: '',
    pageMark: book.currentPage,
  };

  const currentBookplate: BookplateDesign = book.bookplate ?? {
    enabled: false,
    ownerLine: `${ownerName || 'My'} Library`,
    inscription: 'Kept for quiet afternoons.',
    style: 'botanical',
    paperColor: '#FBF4EC',
    inkColor: '#5B0435',
  };

  const currentCard: LibraryCheckoutCard = book.libraryCard ?? {
    accessionNo: `EP-${book.id.slice(-4).toUpperCase()}`,
    borrowerName: ownerName || 'Me',
    dueOrFinishDate: book.finishDate || '',
    notes: '',
    entries: [],
  };

  const progressPercent =
    book.pageCount && book.pageCount > 0
      ? Math.min(100, Math.round(((book.currentPage ?? 0) / book.pageCount) * 100))
      : 0;

  const selectedTargetScrapbook = scrapbooks.find((s) => s.id === targetScrapbookId);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D211B]/58 backdrop-blur-[3px] flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl max-h-[92vh] p-2 sm:p-3 rounded-2xl bg-gradient-to-br from-[#4D0B28] via-[#3A0A1E] to-[#260614] border border-[#EDA062]/45 open-book-board flex flex-col overflow-hidden"
      >
        {/* Brass Hardcover Corner Protectors */}
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-[#EDA062]/75 rounded-tl-xs z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-[#EDA062]/75 rounded-tr-xs z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-[#EDA062]/75 rounded-bl-xs z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-[#EDA062]/75 rounded-br-xs z-20" />

        <div className="relative w-full flex-1 min-h-0 bg-[#FBF4EC] border border-[#633F34]/35 rounded-xl shadow-[inset_0_0_24px_rgba(99,63,52,0.08)] flex flex-col overflow-hidden">
        {/* Top Bookbinding Folio Header */}
        <div
          className="relative px-5 sm:px-7 py-4 border-b border-[#633F34]/18 flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{
            background:
              'linear-gradient(180deg, #F3E2CE 0%, #FBF4EC 100%)',
          }}
        >
          {/* Central sewn folio binding notch */}
          <span
            aria-hidden="true"
            className="hidden md:block absolute top-0 left-1/2 -translate-x-1/2 w-[3px] h-full bg-gradient-to-b from-[#633F34]/22 via-[#633F34]/8 to-transparent pointer-events-none"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#A4524C] font-medium">
              <span>{READING_STATUS_META[book.status].label}</span>
              <span aria-hidden="true">·</span>
              <span>{book.genre}</span>
              {book.publicationYear && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{book.publicationYear}</span>
                </>
              )}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435] leading-tight truncate">
              {book.title}
            </h2>
            <p className="text-sm text-[#633F34] mt-0.5">by {book.author}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookOfTheMonth(book.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                isBookOfTheMonth
                  ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                  : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/22 hover:border-[#5B0435]'
              }`}
            >
              <Award className={`w-3.5 h-3.5 ${isBookOfTheMonth ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
              <span>{isBookOfTheMonth ? 'Book of the Month' : 'Feature Book'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenEditDetails}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FBF4EC] text-[#633F34] border border-[#633F34]/22 hover:border-[#A4524C] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#A4524C]" />
              <span>Edit Info</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close reading journal"
              className="p-2 rounded-lg text-[#633F34] hover:text-[#5B0435] hover:bg-[#EBD2B7]/50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs inside Open Journal */}
        <div className="px-5 sm:px-7 py-2 bg-[#F3E2CE]/65 border-b border-[#633F34]/15 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {[
            { id: 'overview', label: 'Book & Progress', Icon: BookOpen },
            { id: 'journal', label: 'My Reading Journal', Icon: Feather },
            { id: 'quotes', label: `Favourite Quotes (${book.quotes.length})`, Icon: Quote },
            { id: 'details', label: 'Library Card & Keepsakes', Icon: Bookmark },
            { id: 'spine', label: 'Customize Spine', Icon: Palette },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as JournalTab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                    : 'text-[#633F34] hover:bg-[#FBF4EC]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content Spread */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* TAB 1: OVERVIEW & PROGRESS */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Left Column: Physical Book Presentation & Quick Status */}
              <div className="lg:col-span-4 space-y-5">
                <div className="bg-[#F3E2CE]/60 border border-[#633F34]/18 rounded-xl p-5 flex items-end justify-center gap-5">
                  <BookFrontCoverArt book={book} size="md" />
                  <div className="flex flex-col items-center gap-2">
                    <BookSpine book={book} interactive={false} />
                    <button
                      type="button"
                      onClick={() => setActiveTab('spine')}
                      className="text-[11px] font-medium text-[#5B0435] hover:underline cursor-pointer"
                    >
                      Restyle spine
                    </button>
                  </div>
                </div>

                {/* Shelf / Reading Status Selector */}
                <div className="bg-white/70 border border-[#633F34]/15 rounded-xl p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-[#5B0435]">Shelf Placement</p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(['read', 'currently-reading', 'want-to-read', 'just-bought'] as ReadingStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(st)}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                            book.status === st
                              ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                              : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/18 hover:border-[#A4524C]'
                          }`}
                        >
                          <span>{READING_STATUS_META[st].label}</span>
                          {book.status === st && <Check className="w-3.5 h-3.5 text-[#EDA062]" />}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Personal Rating */}
                <div className="bg-white/70 border border-[#633F34]/15 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#5B0435]">Personal Rating</span>
                    {book.rating ? (
                      <button
                        type="button"
                        onClick={() => patch({ rating: undefined })}
                        className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = (book.rating ?? 0) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => patch({ rating: book.rating === star ? undefined : star })}
                          aria-label={`Rate ${star} stars`}
                          className="p-1 cursor-pointer hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              filled
                                ? 'fill-[#EDA062] text-[#A4524C]'
                                : 'text-[#633F34]/30'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Shelf Collections */}
                <div className="bg-white/70 border border-[#633F34]/15 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B0435]">
                    <Layers className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Personal Collections</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {collections.map((col) => {
                      const selected = book.collectionIds.includes(col.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => toggleCollection(col.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                            selected
                              ? 'bg-[#A4524C] text-[#FBF4EC] border-[#A4524C]'
                              : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/20 hover:border-[#A4524C]'
                          }`}
                        >
                          {col.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Delete Book */}
                <div className="pt-2">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#A4524C] hover:text-[#5B0435] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove from Reading Room</span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-lg bg-[#A4524C]/12 border border-[#A4524C]/35 space-y-2">
                      <p className="text-xs text-[#5B0435] font-medium">
                        Remove “{book.title}” and its reading notes?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onDeleteBook(book.id)}
                          className="px-3 py-1 rounded-md bg-[#A4524C] text-white text-xs font-medium cursor-pointer"
                        >
                          Yes, remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-3 py-1 rounded-md bg-[#FBF4EC] text-[#633F34] text-xs border border-[#633F34]/25 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Info, Reading Progress, Status Details & Tags */}
              <div className="lg:col-span-8 space-y-5">
                {/* Book Information Card */}
                <div className="bg-white/75 border border-[#633F34]/15 rounded-xl p-5 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-[#633F34]/12 text-xs">
                    <div>
                      <span className="text-[#A4524C] block text-[11px]">Genre</span>
                      <span className="font-medium text-[#5B0435]">{book.genre}</span>
                    </div>
                    <div>
                      <span className="text-[#A4524C] block text-[11px]">Date Added</span>
                      <span className="font-medium text-[#5B0435] tabular-nums">{book.dateAdded}</span>
                    </div>
                    <div>
                      <span className="text-[#A4524C] block text-[11px]">Publisher</span>
                      <span className="font-medium text-[#5B0435]">{book.publisher || 'Personal Shelf'}</span>
                    </div>
                    <div>
                      <span className="text-[#A4524C] block text-[11px]">Pages / ISBN</span>
                      <span className="font-medium text-[#5B0435] tabular-nums">
                        {book.pageCount ? `${book.pageCount} pp.` : '—'}
                        {book.isbn ? ` · ${book.isbn}` : ''}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5B0435] mb-1.5">
                      Personal Description
                    </label>
                    <textarea
                      rows={3}
                      value={book.description ?? ''}
                      onChange={(e) => patch({ description: e.target.value })}
                      placeholder="What is this book about to you?"
                      className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-3.5 py-2.5 text-sm text-[#3D211B] leading-relaxed focus:outline-none focus:border-[#5B0435]"
                    />
                  </div>

                  {/* Personal Tags */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5B0435] mb-1.5">
                      Personal Tags
                    </label>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#633F34] mb-2">
                      {book.tags.length === 0 ? (
                        <span className="text-[#633F34]/70 italic">No tags yet</span>
                      ) : (
                        book.tags.map((tag, i) => (
                          <span key={tag} className="inline-flex items-center gap-1">
                            {i > 0 && <span aria-hidden="true">·</span>}
                            <span>#{tag}</span>
                            <button
                              type="button"
                              onClick={() => patch({ tags: book.tags.filter((t) => t !== tag) })}
                              aria-label={`Remove tag ${tag}`}
                              className="text-[#A4524C] hover:text-[#5B0435] cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                    <form onSubmit={addTag} className="flex gap-2">
                      <input
                        type="text"
                        value={tagDraft}
                        onChange={(e) => setTagDraft(e.target.value)}
                        placeholder="Add a tag (e.g. rainy-day, gift, autumn)..."
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs text-[#3D211B]"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-[#EBD2B7] text-[#5B0435] text-xs font-medium hover:bg-[#E0AE7F] cursor-pointer"
                      >
                        Add Tag
                      </button>
                    </form>
                  </div>
                </div>

                {/* Reading Progress Tracker (Shown automatically for Currently Reading or Read, optional toggle for Wishlist/Bought) */}
                {(book.status === 'currently-reading' ||
                  book.status === 'read' ||
                  showProgressOnOtherStatus) ? (
                  <div className="bg-white/75 border border-[#633F34]/15 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                          Reading Journey & Progress
                        </h3>
                        <p className="text-xs text-[#633F34]">
                          Track your pages and reading dates at your own gentle pace.
                        </p>
                      </div>
                      {book.pageCount && book.pageCount > 0 ? (
                        <span className="text-sm font-semibold text-[#5B0435] tabular-nums">
                          {progressPercent}%
                        </span>
                      ) : null}
                    </div>

                    {/* Visual Progress Bar & Journey Milestones */}
                    <div className="space-y-2">
                      <div className="relative h-3 rounded-full bg-[#EBD2B7]/65 overflow-hidden border border-[#633F34]/15">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${progressPercent}%`,
                            background:
                              'linear-gradient(90deg, #A4524C 0%, #5B0435 65%, #EDA062 100%)',
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-[#633F34]/80">
                        <span>Opening</span>
                        <span>Quarter</span>
                        <span>Halfway</span>
                        <span>Final Act</span>
                        <span>Finished</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Current Page
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={book.pageCount || 99999}
                          value={book.currentPage ?? 0}
                          onChange={(e) => patch({ currentPage: Math.max(0, Number(e.target.value)) })}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-sm tabular-nums text-[#3D211B]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Total Pages
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={book.pageCount ?? ''}
                          placeholder="e.g. 320"
                          onChange={(e) =>
                            patch({
                              pageCount: e.target.value ? Math.max(1, Number(e.target.value)) : undefined,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-sm tabular-nums text-[#3D211B]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Started Reading
                        </label>
                        <input
                          type="date"
                          value={book.startDate ?? ''}
                          onChange={(e) => patch({ startDate: e.target.value || undefined })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs tabular-nums text-[#3D211B]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Finished Reading
                        </label>
                        <input
                          type="date"
                          value={book.finishDate ?? ''}
                          onChange={(e) => patch({ finishDate: e.target.value || undefined })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs tabular-nums text-[#3D211B]"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowProgressOnOtherStatus(true)}
                    className="text-xs font-medium text-[#A4524C] hover:text-[#5B0435] hover:underline cursor-pointer"
                  >
                    + Optionally record reading dates or page progress
                  </button>
                )}

                {/* Wishlist Specific Fields */}
                {book.status === 'want-to-read' && (
                  <div className="bg-[#F3E2CE]/60 border border-[#633F34]/18 rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                        Wishlist Notes
                      </h3>
                      <div className="flex items-center gap-1.5">
                        {(['high', 'medium', 'someday'] as const).map((pri) => (
                          <button
                            key={pri}
                            type="button"
                            onClick={() => patch({ wishlistPriority: pri })}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium border capitalize cursor-pointer ${
                              book.wishlistPriority === pri
                                ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                                : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/20'
                            }`}
                          >
                            {pri} priority
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#633F34] mb-1">
                        Why I Want to Read This
                      </label>
                      <textarea
                        rows={2}
                        value={book.whyWantToRead ?? ''}
                        onChange={(e) => patch({ whyWantToRead: e.target.value })}
                        placeholder="Who recommended it, or what drew you to it?"
                        className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-3 py-2 text-sm text-[#3D211B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#633F34] mb-1">
                        Personal Notes
                      </label>
                      <textarea
                        rows={2}
                        value={book.wishlistNotes ?? ''}
                        onChange={(e) => patch({ wishlistNotes: e.target.value })}
                        placeholder="Season you want to read it in, edition notes..."
                        className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-3 py-2 text-sm text-[#3D211B]"
                      />
                    </div>
                  </div>
                )}

                {/* Just Bought Specific Fields */}
                {book.status === 'just-bought' && (
                  <div className="bg-[#F3E2CE]/60 border border-[#633F34]/18 rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                        Bookshop & Acquisition Record
                      </h3>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStatusChange('currently-reading')}
                          className="px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                        >
                          Start Reading
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange('want-to-read')}
                          className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] text-[#5B0435] border border-[#633F34]/22 text-xs font-medium cursor-pointer"
                        >
                          Move to Want to Read
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Purchase Date
                        </label>
                        <input
                          type="date"
                          value={book.purchaseDate ?? ''}
                          onChange={(e) => patch({ purchaseDate: e.target.value || undefined })}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Where I Bought It
                        </label>
                        <input
                          type="text"
                          value={book.boughtWhere ?? ''}
                          onChange={(e) => patch({ boughtWhere: e.target.value })}
                          placeholder="e.g. Corner Bookshop"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Price (Optional)
                        </label>
                        <input
                          type="text"
                          value={book.purchasePrice ?? ''}
                          onChange={(e) => patch({ purchasePrice: e.target.value })}
                          placeholder="e.g. $18.00"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5B0435] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(book.wasGift)}
                          onChange={(e) => patch({ wasGift: e.target.checked })}
                          className="accent-[#5B0435]"
                        />
                        <span>This book was a gift</span>
                      </label>
                      {book.wasGift && (
                        <input
                          type="text"
                          value={book.giftFrom ?? ''}
                          onChange={(e) => patch({ giftFrom: e.target.value })}
                          placeholder="Gift from..."
                          className="px-3 py-1 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        Why I Brought It Home
                      </label>
                      <textarea
                        rows={2}
                        value={book.whyBought ?? ''}
                        onChange={(e) => patch({ whyBought: e.target.value })}
                        placeholder="What made you pick it up?"
                        className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        Personal Notes
                      </label>
                      <textarea
                        rows={2}
                        value={book.purchaseNotes ?? ''}
                        onChange={(e) => patch({ purchaseNotes: e.target.value })}
                        placeholder="Inscriptions, binding details, or occasion..."
                        className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MY READING JOURNAL */}
          {activeTab === 'journal' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Main Long-Form Reflection Sheet */}
              <div className="lg:col-span-8 bg-[#FFFDF9] border border-[#633F34]/20 rounded-xl p-6 sm:p-7 space-y-5 shadow-xs">
                <div className="pb-3 border-b border-[#633F34]/12">
                  <h3 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                    Personal Reading Journal
                  </h3>
                  <p className="font-handwritten text-xl text-[#633F34]">
                    Reflections kept beside “{book.title}”
                  </p>
                </div>

                {[
                  {
                    key: 'journalThoughts' as const,
                    label: 'My Thoughts About the Book',
                    placeholder: 'Write freely about what stayed with you...',
                    rows: 4,
                  },
                  {
                    key: 'personalReview' as const,
                    label: 'My Personal Review',
                    placeholder: 'Your honest, unhurried review for your future self...',
                    rows: 3,
                  },
                  {
                    key: 'favouriteCharacters' as const,
                    label: 'Favourite Characters',
                    placeholder: 'Who felt most alive on the page?',
                    rows: 2,
                  },
                  {
                    key: 'favouriteMoments' as const,
                    label: 'Favourite Moments & Scenes',
                    placeholder: 'Chapters, settings, or quiet details you loved...',
                    rows: 3,
                  },
                  {
                    key: 'whatILearned' as const,
                    label: 'What I Learned',
                    placeholder: 'Ideas, craft, or wisdom worth carrying forward...',
                    rows: 2,
                  },
                  {
                    key: 'howIFelt' as const,
                    label: 'What I Felt While Reading',
                    placeholder: 'The atmosphere and mood of reading this book...',
                    rows: 2,
                  },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block font-serif-display text-sm font-semibold text-[#5B0435] mb-1.5">
                      {field.label}
                    </label>
                    <textarea
                      rows={field.rows}
                      value={(book[field.key] as string | undefined) ?? ''}
                      onChange={(e) => patch({ [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="w-full rounded-lg bg-[#FBF4EC]/75 border border-[#633F34]/18 px-4 py-3 text-[15px] leading-relaxed text-[#3D211B] focus:outline-none focus:border-[#5B0435]"
                    />
                  </div>
                ))}

                {/* Would Recommend */}
                <div className="pt-2 border-t border-[#633F34]/12 space-y-3">
                  <label className="block font-serif-display text-sm font-semibold text-[#5B0435]">
                    Would I Recommend It?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'yes', label: 'Yes, wholeheartedly' },
                      { id: 'maybe', label: 'Depends on the reader' },
                      { id: 'no', label: 'Not for everyone' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          patch({
                            wouldRecommend:
                              book.wouldRecommend === opt.id
                                ? ''
                                : (opt.id as ReadingRoomBook['wouldRecommend']),
                          })
                        }
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          book.wouldRecommend === opt.id
                            ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                            : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/20'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={book.recommendationNote ?? ''}
                    onChange={(e) => patch({ recommendationNote: e.target.value })}
                    placeholder="Who would you hand this book to?"
                    className="w-full rounded-lg bg-[#FBF4EC]/75 border border-[#633F34]/18 px-3.5 py-2 text-sm text-[#3D211B]"
                  />
                </div>

                {/* Final Reflection */}
                <div>
                  <label className="block font-serif-display text-sm font-semibold text-[#5B0435] mb-1.5">
                    Final Reflection
                  </label>
                  <textarea
                    rows={3}
                    value={book.finalReflection ?? ''}
                    onChange={(e) => patch({ finalReflection: e.target.value })}
                    placeholder="One closing thought after turning the final page..."
                    className="w-full rounded-lg bg-[#FBF4EC]/75 border border-[#633F34]/18 px-4 py-3 text-[15px] leading-relaxed text-[#3D211B] focus:outline-none focus:border-[#5B0435]"
                  />
                </div>
              </div>

              {/* Side Margin: Quick Reading Notes While Reading */}
              <div className="lg:col-span-4 space-y-4">
                <div className="bg-[#F3E2CE]/70 border border-[#633F34]/20 rounded-xl p-4 space-y-3">
                  <h4 className="font-serif-display text-base font-semibold text-[#5B0435]">
                    Reading Margin Notes
                  </h4>
                  <p className="text-xs text-[#633F34]">
                    Jot down quick observations as you read.
                  </p>
                  <form onSubmit={addReadingNote} className="space-y-2.5">
                    <textarea
                      rows={3}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write a margin note..."
                      className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-3 py-2 text-xs text-[#3D211B]"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={notePageDraft}
                        onChange={(e) => setNotePageDraft(e.target.value)}
                        placeholder="Page (opt.)"
                        className="w-24 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-2.5 py-1.5 text-xs tabular-nums"
                      />
                      <button
                        type="submit"
                        className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Save Note</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5 pt-2 max-h-[420px] overflow-y-auto">
                    {book.readingNotes.length === 0 ? (
                      <p className="text-xs italic text-[#633F34]/75 py-2">
                        No margin notes tucked in yet.
                      </p>
                    ) : (
                      book.readingNotes.map((rn) => (
                        <div
                          key={rn.id}
                          className="bg-[#FBF4EC] border border-[#633F34]/15 rounded-lg p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between text-[10px] text-[#A4524C]">
                            <span>
                              {rn.pageNumber ? `Page ${rn.pageNumber} · ` : ''}
                              {new Date(rn.createdAt).toLocaleDateString()}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                patch({
                                  readingNotes: book.readingNotes.filter((n) => n.id !== rn.id),
                                })
                              }
                              className="hover:text-[#5B0435] cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                          <p className="text-xs text-[#3D211B] leading-relaxed">{rn.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FAVOURITE QUOTES */}
          {activeTab === 'quotes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Add Quote Composer */}
              <div className="lg:col-span-5 bg-[#F3E2CE]/65 border border-[#633F34]/20 rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                    Save a Favourite Quote
                  </h3>
                  <p className="text-xs text-[#633F34] mt-0.5">
                    Save passages you transcribed yourself or have permission to keep.
                  </p>
                </div>

                <form onSubmit={addQuote} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5B0435] mb-1">
                      Quotation *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={quoteText}
                      onChange={(e) => setQuoteText(e.target.value)}
                      placeholder="Type the passage you want to remember..."
                      className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 px-3 py-2 text-sm text-[#3D211B]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-[#5B0435] mb-1">
                        Page Number
                      </label>
                      <input
                        type="text"
                        value={quotePage}
                        onChange={(e) => setQuotePage(e.target.value)}
                        placeholder="e.g. 142"
                        className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 px-3 py-1.5 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5B0435] mb-1">
                        Card Style
                      </label>
                      <select
                        value={quoteStyle}
                        onChange={(e) => setQuoteStyle(e.target.value as BookQuoteStyle)}
                        className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 px-2.5 py-1.5 text-xs"
                      >
                        {Object.entries(QUOTE_STYLE_META).map(([k, meta]) => (
                          <option key={k} value={k}>
                            {meta.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5B0435] mb-1">
                      Personal Note
                    </label>
                    <input
                      type="text"
                      value={quoteNote}
                      onChange={(e) => setQuoteNote(e.target.value)}
                      placeholder="Optional context or memory..."
                      className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5B0435] mb-1">
                      Why This Quote Matters to Me
                    </label>
                    <input
                      type="text"
                      value={quoteWhy}
                      onChange={(e) => setQuoteWhy(e.target.value)}
                      placeholder="Why did this line stay with you?"
                      className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer hover:bg-[#49032A]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Quote Card</span>
                  </button>
                </form>
              </div>

              {/* Saved Literary Quote Cards */}
              <div className="lg:col-span-7 space-y-4">
                {book.quotes.length === 0 ? (
                  <div className="bg-white/60 border border-[#633F34]/18 rounded-xl p-10 text-center">
                    <Quote className="w-7 h-7 text-[#A4524C] mx-auto mb-2 opacity-75" />
                    <p className="font-serif-display text-lg text-[#5B0435]">
                      No saved quotations yet
                    </p>
                    <p className="text-xs text-[#633F34] mt-1">
                      Save meaningful passages here as keepsake literary cards, or place them directly onto any scrapbook page.
                    </p>
                  </div>
                ) : (
                  book.quotes.map((q) => {
                    const styleMeta = QUOTE_STYLE_META[q.style] || QUOTE_STYLE_META.serif;
                    return (
                      <div key={q.id} className={`rounded-xl p-5 space-y-3 ${styleMeta.wrapperClass}`}>
                        <div className="flex items-center justify-between text-[11px] text-[#A4524C]">
                          <span>
                            {styleMeta.label}
                            {q.pageNumber ? ` · Page ${q.pageNumber}` : ''}
                          </span>
                          <div className="flex items-center gap-2">
                            <select
                              value={q.style}
                              onChange={(e) =>
                                patch({
                                  quotes: book.quotes.map((item) =>
                                    item.id === q.id
                                      ? { ...item, style: e.target.value as BookQuoteStyle }
                                      : item
                                  ),
                                })
                              }
                              aria-label="Quote card style"
                              className="bg-transparent border border-[#633F34]/20 rounded px-1.5 py-0.5 text-[10px] text-[#633F34]"
                            >
                              {Object.entries(QUOTE_STYLE_META).map(([k, meta]) => (
                                <option key={k} value={k}>
                                  {meta.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                patch({ quotes: book.quotes.filter((item) => item.id !== q.id) })
                              }
                              className="text-[#A4524C] hover:text-[#5B0435] cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <p className={styleMeta.textClass}>“{q.quote}”</p>

                        {(q.personalNote || q.whyItMatters) && (
                          <div className="pt-2 border-t border-[#633F34]/12 space-y-1 text-xs text-[#633F34]">
                            {q.personalNote && <p>Note: {q.personalNote}</p>}
                            {q.whyItMatters && (
                              <p className="italic text-[#5B0435]">Why it matters: {q.whyItMatters}</p>
                            )}
                          </div>
                        )}

                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-[#633F34]/80">
                            {book.title} · {book.author}
                          </span>

                          {scrapbooks.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSendingQuote(q);
                                setTargetScrapbookId(scrapbooks[0]?.id ?? '');
                                setTargetPageIdx(0);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435]/10 hover:bg-[#5B0435] text-[#5B0435] hover:text-[#FBF4EC] text-xs font-medium transition-colors cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>
                                {sentConfirmId === q.id
                                  ? 'Placed in Scrapbook!'
                                  : 'Place on Scrapbook Page'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Inline Picker to Place Quote onto Scrapbook Page */}
                {sendingQuote && (
                  <div className="bg-[#F3E2CE] border border-[#5B0435]/35 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#5B0435]">
                        Place Quote on a Scrapbook Page
                      </p>
                      <button
                        type="button"
                        onClick={() => setSendingQuote(null)}
                        className="text-xs text-[#633F34] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={targetScrapbookId}
                        onChange={(e) => {
                          setTargetScrapbookId(e.target.value);
                          setTargetPageIdx(0);
                        }}
                        className="px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/25 text-xs"
                      >
                        {scrapbooks.map((sb) => (
                          <option key={sb.id} value={sb.id}>
                            {sb.title}
                          </option>
                        ))}
                      </select>
                      <select
                        value={targetPageIdx}
                        onChange={(e) => setTargetPageIdx(Number(e.target.value))}
                        className="px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/25 text-xs"
                      >
                        {(selectedTargetScrapbook?.pages ?? []).map((pg, idx) => (
                          <option key={pg.id} value={idx}>
                            Page {idx + 1}: {pg.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmSendQuote}
                      className="px-4 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                    >
                      Add Quote Element to Page
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: THE LITTLE LIBRARY DETAILS (Bookmark, Checkout Card, Bookplate, Reading Memories) */}
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 1. Digital Bookmark */}
                <div className="bg-white/75 border border-[#633F34]/18 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                        Digital Bookmark
                      </h3>
                      <p className="text-xs text-[#633F34]">
                        Keep a custom silk ribbon tucked inside this book.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5B0435] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={currentBookmark.enabled}
                        onChange={(e) =>
                          patch({ bookmark: { ...currentBookmark, enabled: e.target.checked } })
                        }
                        className="accent-[#5B0435]"
                      />
                      <span>Placed in book</span>
                    </label>
                  </div>

                  <div className="flex gap-5 items-start">
                    {/* Live Bookmark Preview */}
                    <div
                      className="w-20 h-52 shrink-0 rounded-t-md shadow-md flex flex-col items-center justify-between py-4 px-2 text-center relative overflow-hidden"
                      style={{
                        backgroundColor: currentBookmark.color,
                        color: currentBookmark.accentColor,
                        clipPath: currentBookmark.ribbonTail
                          ? 'polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%)'
                          : undefined,
                      }}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FBF4EC]/80 border border-black/15" />
                      <span
                        className="font-handwritten text-sm leading-tight px-1"
                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                      >
                        {currentBookmark.inscription || book.title}
                      </span>
                      <span className="text-[10px] tabular-nums opacity-85 pb-3">
                        {currentBookmark.pageMark ? `p. ${currentBookmark.pageMark}` : '★'}
                      </span>
                    </div>

                    {/* Controls */}
                    <div className="flex-1 space-y-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Bookmark Inscription
                        </label>
                        <input
                          type="text"
                          value={currentBookmark.inscription ?? ''}
                          onChange={(e) =>
                            patch({
                              bookmark: { ...currentBookmark, enabled: true, inscription: e.target.value },
                            })
                          }
                          placeholder="e.g. Tea-time reading"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                            Page Mark
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={currentBookmark.pageMark ?? ''}
                            onChange={(e) =>
                              patch({
                                bookmark: {
                                  ...currentBookmark,
                                  enabled: true,
                                  pageMark: e.target.value ? Number(e.target.value) : undefined,
                                },
                              })
                            }
                            placeholder="p."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs tabular-nums"
                          />
                        </div>
                        <div className="flex items-end pb-1">
                          <label className="inline-flex items-center gap-1.5 text-xs text-[#633F34] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={currentBookmark.ribbonTail}
                              onChange={(e) =>
                                patch({
                                  bookmark: { ...currentBookmark, ribbonTail: e.target.checked },
                                })
                              }
                              className="accent-[#5B0435]"
                            />
                            <span>Notched Ribbon</span>
                          </label>
                        </div>
                      </div>
                      <ColorStudioPicker
                        label="Bookmark Color"
                        value={currentBookmark.color}
                        onChange={(hex) =>
                          patch({ bookmark: { ...currentBookmark, enabled: true, color: hex } })
                        }
                        compact
                        showHarmony={false}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Personalized Bookplate (Ex Libris) */}
                <div className="bg-white/75 border border-[#633F34]/18 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                        Bookplate (Ex Libris)
                      </h3>
                      <p className="text-xs text-[#633F34]">
                        An engraved ownership label pasted inside the front board.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5B0435] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={currentBookplate.enabled}
                        onChange={(e) =>
                          patch({ bookplate: { ...currentBookplate, enabled: e.target.checked } })
                        }
                        className="accent-[#5B0435]"
                      />
                      <span>Include Plate</span>
                    </label>
                  </div>

                  {/* Live Bookplate Preview */}
                  <div
                    className="rounded-lg p-5 text-center border-2 border-double shadow-xs space-y-1.5"
                    style={{
                      backgroundColor: currentBookplate.paperColor,
                      borderColor: `${currentBookplate.inkColor}77`,
                      color: currentBookplate.inkColor,
                    }}
                  >
                    <p className="text-[10px] uppercase tracking-[0.26em] opacity-80">Ex Libris</p>
                    <p className="font-editorial text-xl font-semibold">
                      {currentBookplate.ownerLine || `${ownerName || 'My'} Library`}
                    </p>
                    {currentBookplate.inscription && (
                      <p className="font-handwritten text-lg opacity-85">
                        {currentBookplate.inscription}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        Owner Name
                      </label>
                      <input
                        type="text"
                        value={currentBookplate.ownerLine}
                        onChange={(e) =>
                          patch({
                            bookplate: {
                              ...currentBookplate,
                              enabled: true,
                              ownerLine: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        Personal Inscription
                      </label>
                      <input
                        type="text"
                        value={currentBookplate.inscription ?? ''}
                        onChange={(e) =>
                          patch({
                            bookplate: {
                              ...currentBookplate,
                              enabled: true,
                              inscription: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Vintage Library Checkout Card */}
              <div className="library-card-lines border border-[#633F34]/25 rounded-xl p-6 pl-16 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#633F34]/25 pb-2">
                  <div>
                    <p className="font-typewriter text-xs uppercase tracking-[0.18em] text-[#A4524C]">
                      Everpages Private Library · Checkout Card
                    </p>
                    <h4 className="font-serif-display text-lg font-semibold text-[#3D211B]">
                      {book.title} — {book.author}
                    </h4>
                  </div>
                  <div className="text-xs font-typewriter text-[#633F34] tabular-nums">
                    Added: {book.dateAdded} · {currentCard.accessionNo}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-typewriter text-[#633F34] mb-1">
                      Card Notes / Provenance
                    </label>
                    <input
                      type="text"
                      value={currentCard.notes}
                      onChange={(e) =>
                        patch({ libraryCard: { ...currentCard, notes: e.target.value } })
                      }
                      placeholder="Where this copy came from, condition, or gift note..."
                      className="w-full px-3 py-1.5 rounded bg-[#FBF4EC]/85 border border-[#633F34]/20 text-xs font-typewriter"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <input
                      type="text"
                      value={cardReader}
                      onChange={(e) => setCardReader(e.target.value)}
                      placeholder="Reader"
                      className="w-28 px-2.5 py-1.5 rounded bg-[#FBF4EC]/85 border border-[#633F34]/20 text-xs font-typewriter"
                    />
                    <input
                      type="text"
                      value={cardNote}
                      onChange={(e) => setCardNote(e.target.value)}
                      placeholder="Stamp checkout note..."
                      className="flex-1 px-2.5 py-1.5 rounded bg-[#FBF4EC]/85 border border-[#633F34]/20 text-xs font-typewriter"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!cardNote.trim()) return;
                        const entry = {
                          id: `lc_${Date.now()}`,
                          dateISO: new Date().toISOString().slice(0, 10),
                          reader: cardReader.trim() || ownerName || 'Me',
                          note: cardNote.trim(),
                        };
                        patch({
                          libraryCard: {
                            ...currentCard,
                            entries: [entry, ...currentCard.entries],
                          },
                        });
                        setCardNote('');
                      }}
                      className="px-3 py-1.5 rounded bg-[#5B0435] text-[#FBF4EC] text-xs font-typewriter cursor-pointer"
                    >
                      Stamp
                    </button>
                  </div>
                </div>

                {currentCard.entries.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {currentCard.entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between text-xs font-typewriter text-[#3D211B] py-1"
                      >
                        <span>
                          {entry.dateISO} · {entry.reader} — {entry.note}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            patch({
                              libraryCard: {
                                ...currentCard,
                                entries: currentCard.entries.filter((x) => x.id !== entry.id),
                              },
                            })
                          }
                          className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                        >
                          Erase
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Reading Memories (Photos, People & Scrapbook Links) */}
              <div className="bg-white/75 border border-[#633F34]/18 rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                    Reading Memories & Photographs
                  </h3>
                  <p className="text-xs text-[#633F34]">
                    Connect this book to where you read it, photographs, people, or an Everpages scrapbook.
                  </p>
                </div>

                <form
                  onSubmit={addReadingMemory}
                  className="bg-[#F3E2CE]/60 border border-[#633F34]/15 rounded-xl p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={memTitle}
                      onChange={(e) => setMemTitle(e.target.value)}
                      placeholder="Memory title (e.g. Reading by the lake)"
                      className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                    />
                    <input
                      type="date"
                      value={memDate}
                      onChange={(e) => setMemDate(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs tabular-nums"
                    />
                    <input
                      type="text"
                      value={memPeople}
                      onChange={(e) => setMemPeople(e.target.value)}
                      placeholder="People (e.g. Aunt Clara)"
                      className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={memStory}
                    onChange={(e) => setMemStory(e.target.value)}
                    placeholder="What happened while this book was in your bag or on your nightstand?"
                    className="w-full rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs text-[#5B0435] cursor-pointer hover:border-[#5B0435]">
                        <ImageIcon className="w-3.5 h-3.5 text-[#A4524C]" />
                        <span>{memPhoto ? 'Change Photo' : 'Attach Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const dataUrl = await readAndOptimizeImageFile(f);
                            setMemPhoto(dataUrl);
                          }}
                        />
                      </label>
                      {memPhoto && (
                        <button
                          type="button"
                          onClick={() => setMemPhoto(undefined)}
                          className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}

                      {scrapbooks.length > 0 && (
                        <select
                          value={memLinkedBook}
                          onChange={(e) => setMemLinkedBook(e.target.value)}
                          className="px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs text-[#633F34]"
                        >
                          <option value="">Link to a Scrapbook (Optional)</option>
                          {scrapbooks.map((sb) => (
                            <option key={sb.id} value={sb.id}>
                              {sb.title}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save Reading Memory</span>
                    </button>
                  </div>

                  {memPhoto && (
                    <img
                      src={memPhoto}
                      alt="Memory attachment"
                      referrerPolicy="no-referrer"
                      className="w-20 h-16 rounded-lg object-cover border border-[#633F34]/20"
                    />
                  )}

                  <AestheticPhotoPicker
                    selected={memPhoto}
                    onSelect={(src) => setMemPhoto(src)}
                    onClear={() => setMemPhoto(undefined)}
                    buttonLabel="Choose Aesthetic Picture"
                    gridCols={4}
                    maxHeightClass="max-h-40"
                  />
                </form>

                {book.readingMemories.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {book.readingMemories.map((rm) => {
                      const linked = scrapbooks.find((s) => s.id === rm.linkedScrapbookBookId);
                      return (
                        <div
                          key={rm.id}
                          className="bg-[#FBF4EC] border border-[#633F34]/18 rounded-xl p-4 flex gap-3.5 items-start"
                        >
                          {rm.photoSrc && (
                            <img
                              src={rm.photoSrc}
                              alt={rm.title}
                              referrerPolicy="no-referrer"
                              className="w-20 h-20 rounded-lg object-cover shrink-0 border border-[#633F34]/15"
                            />
                          )}
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-serif-display text-sm font-semibold text-[#5B0435]">
                                {rm.title}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  patch({
                                    readingMemories: book.readingMemories.filter((m) => m.id !== rm.id),
                                  })
                                }
                                className="text-[11px] text-[#A4524C] hover:underline cursor-pointer shrink-0"
                              >
                                Remove
                              </button>
                            </div>
                            <p className="text-[11px] text-[#A4524C] flex items-center gap-1.5">
                              {rm.dateISO && (
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Calendar className="w-3 h-3" />
                                  {rm.dateISO}
                                </span>
                              )}
                              {rm.people && <span>· With {rm.people}</span>}
                            </p>
                            {rm.story && (
                              <p className="text-xs text-[#3D211B] leading-relaxed">{rm.story}</p>
                            )}
                            {linked && (
                              <p className="text-[11px] text-[#5B0435] font-medium pt-0.5">
                                Linked to scrapbook: {linked.title}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: CUSTOMIZE SPINE */}
          {activeTab === 'spine' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                  Customize Book Spine
                </h3>
                <p className="text-xs text-[#633F34] mt-0.5">
                  Style how this book stands on your wooden shelf independently from its front cover.
                </p>
              </div>
              <BookSpineDesigner
                title={book.title}
                author={book.author}
                genre={book.genre}
                status={book.status}
                spine={book.spine}
                onChange={(nextSpine) => patch({ spine: nextSpine })}
              />
            </div>
          )}
        </div>
        </div>
      </motion.div>
    </div>
  );
};
