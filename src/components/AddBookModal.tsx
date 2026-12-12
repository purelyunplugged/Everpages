import React, { useState } from 'react';
import {
  BookOpen,
  Image as ImageIcon,
  Loader2,
  Palette,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BookSpineDesign,
  ReadingRoomBook,
  ReadingShelfCollection,
  ReadingStatus,
} from '../types/scrapbook';
import {
  createDefaultSpineDesign,
  GENRE_SUGGESTIONS,
  READING_STATUS_META,
} from '../data/readingRoomData';
import { readAndOptimizeImageFile } from '../utils/storage';
import { BookSpineDesigner } from './BookSpineDesigner';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface OpenLibraryResult {
  key: string;
  title: string;
  author: string;
  year?: string;
  publisher?: string;
  isbn?: string;
  pageCount?: number;
  genre?: string;
  coverUrl?: string;
}

interface AddBookModalProps {
  existingBook?: ReadingRoomBook | null;
  defaultStatus?: ReadingStatus;
  bookCountForSpineIndex: number;
  collections: ReadingShelfCollection[];
  onClose: () => void;
  onSaveBook: (book: ReadingRoomBook) => void;
}

export const AddBookModal: React.FC<AddBookModalProps> = ({
  existingBook,
  defaultStatus = 'read',
  bookCountForSpineIndex,
  collections,
  onClose,
  onSaveBook,
}) => {
  const isEditing = Boolean(existingBook);
  const [stepTab, setStepTab] = useState<'details' | 'spine'>('details');

  // Search Open Library state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResults, setLookupResults] = useState<OpenLibraryResult[]>([]);

  // Form fields
  const [title, setTitle] = useState(existingBook?.title ?? '');
  const [author, setAuthor] = useState(existingBook?.author ?? '');
  const [isbn, setIsbn] = useState(existingBook?.isbn ?? '');
  const [publisher, setPublisher] = useState(existingBook?.publisher ?? '');
  const [genre, setGenre] = useState(existingBook?.genre ?? 'Literary Fiction');
  const [publicationYear, setPublicationYear] = useState(existingBook?.publicationYear ?? '');
  const [pageCount, setPageCount] = useState<string>(
    existingBook?.pageCount ? String(existingBook.pageCount) : ''
  );
  const [coverImage, setCoverImage] = useState<string | undefined>(existingBook?.coverImage);
  const [coverUrlDraft, setCoverUrlDraft] = useState(existingBook?.coverImage ?? '');
  const [description, setDescription] = useState(existingBook?.description ?? '');
  const [status, setStatus] = useState<ReadingStatus>(existingBook?.status ?? defaultStatus);
  const [collectionIds, setCollectionIds] = useState<string[]>(
    existingBook?.collectionIds ?? []
  );
  const [tagsRaw, setTagsRaw] = useState(existingBook?.tags.join(', ') ?? '');

  // Status-contextual optional fields
  const [startDate, setStartDate] = useState(existingBook?.startDate ?? '');
  const [finishDate, setFinishDate] = useState(existingBook?.finishDate ?? '');
  const [rating, setRating] = useState<number | undefined>(existingBook?.rating);
  const [wishlistPriority, setWishlistPriority] = useState<'high' | 'medium' | 'someday'>(
    existingBook?.wishlistPriority ?? 'medium'
  );
  const [whyWantToRead, setWhyWantToRead] = useState(existingBook?.whyWantToRead ?? '');
  const [purchaseDate, setPurchaseDate] = useState(
    existingBook?.purchaseDate ?? new Date().toISOString().slice(0, 10)
  );
  const [boughtWhere, setBoughtWhere] = useState(existingBook?.boughtWhere ?? '');
  const [purchasePrice, setPurchasePrice] = useState(existingBook?.purchasePrice ?? '');
  const [whyBought, setWhyBought] = useState(existingBook?.whyBought ?? '');
  const [wasGift, setWasGift] = useState(Boolean(existingBook?.wasGift));

  const [spine, setSpine] = useState<BookSpineDesign>(
    existingBook?.spine ?? createDefaultSpineDesign(bookCountForSpineIndex)
  );

  const handleOpenLibrarySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = lookupQuery.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupError(null);
    setLookupResults([]);

    try {
      const cleanedIsbn = q.replace(/[-\s]/g, '');
      const isIsbn = /^(97(8|9))?\d{9}(\d|X)$/i.test(cleanedIsbn);
      const url = isIsbn
        ? `https://openlibrary.org/search.json?isbn=${encodeURIComponent(cleanedIsbn)}&limit=6`
        : `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=6`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Book lookup service returned an error.');
      const data = (await res.json()) as {
        docs?: Array<{
          key?: string;
          title?: string;
          author_name?: string[];
          first_publish_year?: number;
          publisher?: string[];
          isbn?: string[];
          number_of_pages_median?: number;
          subject?: string[];
          cover_i?: number;
        }>;
      };

      const docs = data.docs ?? [];
      if (docs.length === 0) {
        setLookupError('No matches found. You can enter the book details manually below.');
      } else {
        setLookupResults(
          docs.map((d, idx) => ({
            key: d.key || `ol-${idx}`,
            title: d.title || 'Untitled',
            author: d.author_name?.[0] || 'Unknown Author',
            year: d.first_publish_year ? String(d.first_publish_year) : undefined,
            publisher: d.publisher?.[0],
            isbn: d.isbn?.[0],
            pageCount: d.number_of_pages_median,
            genre: d.subject?.[0],
            coverUrl: d.cover_i
              ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`
              : undefined,
          }))
        );
      }
    } catch {
      setLookupError(
        'Could not reach Open Library right now. Manual book entry always works offline.'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const applyLookupResult = (item: OpenLibraryResult) => {
    setTitle(item.title);
    setAuthor(item.author);
    if (item.isbn) setIsbn(item.isbn);
    if (item.publisher) setPublisher(item.publisher);
    if (item.year) setPublicationYear(item.year);
    if (item.pageCount) setPageCount(String(item.pageCount));
    if (item.genre) setGenre(item.genre);
    if (item.coverUrl) {
      setCoverImage(item.coverUrl);
      setCoverUrlDraft(item.coverUrl);
    }
    setLookupResults([]);
  };

  const toggleCollection = (colId: string) => {
    setCollectionIds((prev) =>
      prev.includes(colId) ? prev.filter((id) => id !== colId) : [...prev, colId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) return;

    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const parsedPages = pageCount.trim() ? Math.max(1, Number(pageCount)) : undefined;
    const parsedTags = tagsRaw
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const saved: ReadingRoomBook = {
      ...(existingBook ?? {
        id: `rbook_${Date.now()}`,
        dateAdded: today,
        quotes: [],
        readingNotes: [],
        readingMemories: [],
      }),
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim() || undefined,
      publisher: publisher.trim() || undefined,
      genre: genre.trim() || 'Fiction',
      publicationYear: publicationYear.trim() || undefined,
      pageCount: parsedPages && !Number.isNaN(parsedPages) ? parsedPages : undefined,
      coverImage: coverImage || undefined,
      description: description.trim() || undefined,
      status,
      collectionIds,
      tags: parsedTags,
      startDate: startDate || undefined,
      finishDate: finishDate || undefined,
      currentPage:
        status === 'read' && parsedPages
          ? parsedPages
          : existingBook?.currentPage,
      rating: status === 'read' ? rating : existingBook?.rating,
      wishlistPriority: status === 'want-to-read' ? wishlistPriority : existingBook?.wishlistPriority,
      whyWantToRead: status === 'want-to-read' ? whyWantToRead.trim() || undefined : existingBook?.whyWantToRead,
      purchaseDate: status === 'just-bought' ? purchaseDate || undefined : existingBook?.purchaseDate,
      boughtWhere: status === 'just-bought' ? boughtWhere.trim() || undefined : existingBook?.boughtWhere,
      purchasePrice: status === 'just-bought' ? purchasePrice.trim() || undefined : existingBook?.purchasePrice,
      whyBought: status === 'just-bought' ? whyBought.trim() || undefined : existingBook?.whyBought,
      wasGift: status === 'just-bought' ? wasGift : existingBook?.wasGift,
      spine,
      updatedAt: now,
    };

    onSaveBook(saved);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D211B]/58 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-[#FBF4EC] border border-[#633F34]/28 rounded-2xl shadow-[0_28px_68px_rgba(38,18,12,0.5)] flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#F3E2CE] border-b border-[#633F34]/18 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
              {isEditing ? `Edit “${existingBook?.title}”` : 'Add a Book to The Reading Room'}
            </h2>
            <p className="text-xs text-[#633F34] mt-0.5">
              Enter details manually, search Open Library by title or ISBN, and style its shelf spine.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#633F34] hover:text-[#5B0435] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Tabs */}
        <div className="px-6 py-2 bg-[#F7ECDF] border-b border-[#633F34]/15 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStepTab('details')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              stepTab === 'details'
                ? 'bg-[#5B0435] text-[#FBF4EC]'
                : 'text-[#633F34] hover:bg-[#FBF4EC]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>1. Book Details & Cover</span>
          </button>
          <button
            type="button"
            onClick={() => setStepTab('spine')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              stepTab === 'spine'
                ? 'bg-[#5B0435] text-[#FBF4EC]'
                : 'text-[#633F34] hover:bg-[#FBF4EC]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>2. Customize Shelf Spine</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {stepTab === 'details' ? (
            <>
              {/* Optional Free Open Library Lookup */}
              {!isEditing && (
                <div className="bg-[#F3E2CE]/65 border border-[#633F34]/18 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B0435]">
                      <Sparkles className="w-3.5 h-3.5 text-[#A4524C]" />
                      <span>Optional Book Lookup (Open Library)</span>
                    </div>
                    <span className="text-[11px] text-[#633F34]">
                      Search by title or ISBN, or skip and fill below
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={lookupQuery}
                      onChange={(e) => setLookupQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleOpenLibrarySearch(e);
                        }
                      }}
                      placeholder="Search title or ISBN (e.g. Little Women or 9780141439518)..."
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs text-[#3D211B]"
                    />
                    <button
                      type="button"
                      onClick={(e) => void handleOpenLibrarySearch(e)}
                      disabled={lookupLoading || !lookupQuery.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A4524C] text-[#FBF4EC] text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      {lookupLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      <span>Find Book</span>
                    </button>
                  </div>

                  {lookupError && <p className="text-xs text-[#A4524C]">{lookupError}</p>}

                  {lookupResults.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-52 overflow-y-auto">
                      {lookupResults.map((res) => (
                        <button
                          key={res.key}
                          type="button"
                          onClick={() => applyLookupResult(res)}
                          className="flex items-center gap-3 p-2.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 hover:border-[#5B0435] text-left cursor-pointer"
                        >
                          {res.coverUrl ? (
                            <img
                              src={res.coverUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-10 h-14 object-cover rounded shrink-0 bg-[#EBD2B7]"
                            />
                          ) : (
                            <div className="w-10 h-14 rounded bg-[#EBD2B7] flex items-center justify-center shrink-0">
                              <BookOpen className="w-4 h-4 text-[#5B0435]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-serif-display text-xs font-semibold text-[#5B0435] truncate">
                              {res.title}
                            </p>
                            <p className="text-[11px] text-[#633F34] truncate">{res.author}</p>
                            <p className="text-[10px] text-[#A4524C] tabular-nums">
                              {res.year || 'Edition'}
                              {res.pageCount ? ` · ${res.pageCount} pp.` : ''}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Primary Book Fields */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Cover Upload */}
                <div className="md:col-span-4 space-y-3">
                  <label className="block text-xs font-semibold text-[#5B0435]">
                    Cover Photograph (Optional)
                  </label>
                  <div
                    className="w-full aspect-[2/3] max-w-[190px] mx-auto rounded-r-lg rounded-l-[3px] border border-[#633F34]/25 overflow-hidden flex flex-col items-center justify-center text-center p-4 relative shadow-md"
                    style={{ backgroundColor: spine.color, color: spine.accentColor }}
                  >
                    {coverImage ? (
                      <>
                        <img
                          src={coverImage}
                          alt="Book cover preview"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImage(undefined);
                            setCoverUrlDraft('');
                          }}
                          className="relative z-10 mt-auto px-2.5 py-1 rounded bg-[#3D211B]/80 text-[#FBF4EC] text-[11px] cursor-pointer"
                        >
                          Remove Cover
                        </button>
                      </>
                    ) : (
                      <div className="space-y-2">
                        <BookOpen className="w-7 h-7 mx-auto opacity-80" />
                        <p className="font-serif-display text-sm font-semibold leading-tight">
                          {title || 'Book Cover'}
                        </p>
                        <p className="text-[11px] opacity-80">{author || 'Clothbound Fallback'}</p>
                      </div>
                    )}
                  </div>

                  <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#EBD2B7] hover:bg-[#E0AE7F] text-[#5B0435] text-xs font-medium cursor-pointer transition-colors">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Upload Cover Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await readAndOptimizeImageFile(f, 1000);
                        setCoverImage(dataUrl);
                      }}
                    />
                  </label>

                  <input
                    type="url"
                    value={coverUrlDraft.startsWith('data:') ? '' : coverUrlDraft}
                    onChange={(e) => {
                      setCoverUrlDraft(e.target.value);
                      setCoverImage(e.target.value.trim() || undefined);
                    }}
                    placeholder="Or paste cover image URL..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-[11px]"
                  />

                  <AestheticPhotoPicker
                    selected={coverImage}
                    onSelect={(src) => {
                      setCoverImage(src);
                      setCoverUrlDraft('');
                    }}
                    onClear={() => {
                      setCoverImage(undefined);
                      setCoverUrlDraft('');
                    }}
                    buttonLabel="Aesthetic Pictures"
                    gridCols={2}
                    maxHeightClass="max-h-44"
                  />
                </div>

                {/* Metadata Fields */}
                <div className="md:col-span-8 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                        Book Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Little Women"
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#633F34]/22 text-sm text-[#3D211B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                        Author *
                      </label>
                      <input
                        type="text"
                        required
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        placeholder="e.g. Louisa May Alcott"
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#633F34]/22 text-sm text-[#3D211B]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                        Shelf / Reading Status
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as ReadingStatus)}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#633F34]/22 text-sm text-[#3D211B]"
                      >
                        {(['read', 'currently-reading', 'want-to-read', 'just-bought'] as ReadingStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {READING_STATUS_META[st].label}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                        Genre
                      </label>
                      <input
                        type="text"
                        list="reading-room-genres"
                        value={genre}
                        onChange={(e) => setGenre(e.target.value)}
                        placeholder="e.g. Classic Literature"
                        className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#633F34]/22 text-sm text-[#3D211B]"
                      />
                      <datalist id="reading-room-genres">
                        {GENRE_SUGGESTIONS.map((g) => (
                          <option key={g} value={g} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        ISBN (Opt.)
                      </label>
                      <input
                        type="text"
                        value={isbn}
                        onChange={(e) => setIsbn(e.target.value)}
                        placeholder="978..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        Publisher (Opt.)
                      </label>
                      <input
                        type="text"
                        value={publisher}
                        onChange={(e) => setPublisher(e.target.value)}
                        placeholder="Penguin..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        Pub. Year
                      </label>
                      <input
                        type="text"
                        value={publicationYear}
                        onChange={(e) => setPublicationYear(e.target.value)}
                        placeholder="1926"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                        Pages
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={pageCount}
                        onChange={(e) => setPageCount(e.target.value)}
                        placeholder="320"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5B0435] mb-1">
                      Personal Description
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="A short note about what this book is or means to you..."
                      className="w-full rounded-lg bg-white border border-[#633F34]/20 px-3 py-2 text-xs text-[#3D211B]"
                    />
                  </div>

                  {/* Contextual Status Fields */}
                  {status === 'read' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F3E2CE]/55 p-3.5 rounded-xl border border-[#633F34]/15">
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Date Started
                        </label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Date Finished
                        </label>
                        <input
                          type="date"
                          value={finishDate}
                          onChange={(e) => setFinishDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Personal Rating
                        </label>
                        <select
                          value={rating ?? ''}
                          onChange={(e) =>
                            setRating(e.target.value ? Number(e.target.value) : undefined)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        >
                          <option value="">Unrated</option>
                          <option value="5">5 Stars</option>
                          <option value="4">4 Stars</option>
                          <option value="3">3 Stars</option>
                          <option value="2">2 Stars</option>
                          <option value="1">1 Star</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {status === 'want-to-read' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F3E2CE]/55 p-3.5 rounded-xl border border-[#633F34]/15">
                      <div>
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Priority
                        </label>
                        <select
                          value={wishlistPriority}
                          onChange={(e) =>
                            setWishlistPriority(e.target.value as 'high' | 'medium' | 'someday')
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        >
                          <option value="high">High Priority</option>
                          <option value="medium">Medium Priority</option>
                          <option value="someday">Someday</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                          Why I Want to Read It
                        </label>
                        <input
                          type="text"
                          value={whyWantToRead}
                          onChange={(e) => setWhyWantToRead(e.target.value)}
                          placeholder="What drew you to this title?"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {status === 'just-bought' && (
                    <div className="space-y-2.5 bg-[#F3E2CE]/55 p-3.5 rounded-xl border border-[#633F34]/15">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                            Purchase Date
                          </label>
                          <input
                            type="date"
                            value={purchaseDate}
                            onChange={(e) => setPurchaseDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                            Where I Bought It
                          </label>
                          <input
                            type="text"
                            value={boughtWhere}
                            onChange={(e) => setBoughtWhere(e.target.value)}
                            placeholder="Bookshop or gift..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                            Price (Opt.)
                          </label>
                          <input
                            type="text"
                            value={purchasePrice}
                            onChange={(e) => setPurchasePrice(e.target.value)}
                            placeholder="$18.00"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="text"
                          value={whyBought}
                          onChange={(e) => setWhyBought(e.target.value)}
                          placeholder="Why I bought it..."
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#5B0435] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={wasGift}
                            onChange={(e) => setWasGift(e.target.checked)}
                            className="accent-[#5B0435]"
                          />
                          <span>Gift copy</span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Tags & Collections */}
                  <div>
                    <label className="block text-[11px] font-medium text-[#633F34] mb-1">
                      Tags (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={tagsRaw}
                      onChange={(e) => setTagsRaw(e.target.value)}
                      placeholder="autumn, comfort-read, heirloom..."
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#633F34] mb-1.5">
                      Optional Collections
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {collections.map((col) => {
                        const active = collectionIds.includes(col.id);
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => toggleCollection(col.id)}
                            className={`px-2.5 py-1 rounded-md text-[11px] border cursor-pointer ${
                              active
                                ? 'bg-[#A4524C] text-[#FBF4EC] border-[#A4524C]'
                                : 'bg-white text-[#633F34] border-[#633F34]/20'
                            }`}
                          >
                            {col.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <BookSpineDesigner
              title={title}
              author={author}
              genre={genre}
              status={status}
              spine={spine}
              onChange={setSpine}
            />
          )}

          {/* Modal Footer */}
          <div className="pt-4 border-t border-[#633F34]/15 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStepTab(stepTab === 'details' ? 'spine' : 'details')}
              className="text-xs font-medium text-[#5B0435] hover:underline cursor-pointer"
            >
              {stepTab === 'details' ? 'Customize Spine Appearance →' : '← Back to Book Info'}
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#F3E2CE] text-[#633F34] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium shadow-sm hover:bg-[#480329] cursor-pointer"
              >
                {isEditing ? 'Save Changes' : 'Place Book on Shelf'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
