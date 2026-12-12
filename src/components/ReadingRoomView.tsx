import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Award,
  BarChart3,
  BookOpen,
  ChefHat,
  FolderPlus,
  Layers,
  Library,
  Plus,
  Search,
  Trash2,
  Wine,
  X,
} from 'lucide-react';
import {
  ChampagnePromisesState,
  ReadingRoomBook,
  ReadingShelfCollection,
  ReadingStatus,
  RecipeBookState,
  ScrapbookBook,
  ScrapbookElement,
} from '../types/scrapbook';
import { READING_STATUS_META } from '../data/readingRoomData';
import { BookSpine } from './BookSpine';
import {
  BookFrontCoverArt,
  BrassBookendLeft,
  BrassBookendRight,
  ShelfBotanicalVase,
  ShelfCandleAndSpectacles,
  ShelfFramedBotanical,
  ShelfHorizontalBookStack,
  ShelfHourglass,
  ShelfTeacupStack,
} from './ShelfDecorProps';
import { BookJournalModal } from './BookJournalModal';
import { AddBookModal } from './AddBookModal';
import { ReadingStatsPanel } from './ReadingStatsPanel';
import { ChampagnePromisesView } from './ChampagnePromisesView';
import { RecipeBookView } from './RecipeBookView';

export type RoomTab = 'shelves' | 'collections' | 'stats' | 'champagne' | 'recipes';

interface ReadingRoomViewProps {
  books: ReadingRoomBook[];
  collections: ReadingShelfCollection[];
  bookOfTheMonthId?: string | null;
  ownerName: string;
  scrapbooks: ScrapbookBook[];
  champagnePromises: ChampagnePromisesState;
  recipeBook: RecipeBookState;
  initialTab?: RoomTab;
  onSaveBooks: (books: ReadingRoomBook[]) => void;
  onSaveCollections: (collections: ReadingShelfCollection[]) => void;
  onSetBookOfTheMonth: (bookId: string | null) => void;
  onSaveChampagnePromises: (next: ChampagnePromisesState) => void;
  onSaveRecipeBook: (next: RecipeBookState) => void;
  onPlaceQuoteInScrapbook: (
    bookId: string,
    pageIndex: number,
    el: Omit<ScrapbookElement, 'id' | 'zIndex'>
  ) => void;
}

type SortOption = 'dateAdded' | 'title' | 'author' | 'finishDate' | 'genre' | 'rating';

function chunkArray<T>(items: T[], size: number): T[][] {
  if (items.length === 0) return [];
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export const ReadingRoomView: React.FC<ReadingRoomViewProps> = ({
  books,
  collections,
  bookOfTheMonthId,
  ownerName,
  scrapbooks,
  champagnePromises,
  recipeBook,
  initialTab = 'shelves',
  onSaveBooks,
  onSaveCollections,
  onSetBookOfTheMonth,
  onSaveChampagnePromises,
  onSaveRecipeBook,
  onPlaceQuoteInScrapbook,
}) => {
  const [roomTab, setRoomTab] = useState<RoomTab>(initialTab);
  const [statusFilter, setStatusFilter] = useState<'all' | ReadingStatus>('all');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('dateAdded');

  useEffect(() => {
    setRoomTab(initialTab);
  }, [initialTab]);

  // Modals
  const [openedBookId, setOpenedBookId] = useState<string | null>(null);
  const [addModalState, setAddModalState] = useState<{
    open: boolean;
    defaultStatus: ReadingStatus;
    editingBook?: ReadingRoomBook | null;
  }>({ open: false, defaultStatus: 'read', editingBook: null });

  // Custom Collection Creator
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [showColCreator, setShowColCreator] = useState(false);

  const openedBook = useMemo(
    () => (openedBookId ? books.find((b) => b.id === openedBookId) ?? null : null),
    [books, openedBookId]
  );

  const bookOfTheMonth = useMemo(
    () => (bookOfTheMonthId ? books.find((b) => b.id === bookOfTheMonthId) ?? null : null),
    [books, bookOfTheMonthId]
  );

  const filteredAndSortedBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = books.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (collectionFilter !== 'all' && !b.collectionIds.includes(collectionFilter)) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.genre.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q)) ||
        (b.description ?? '').toLowerCase().includes(q) ||
        b.quotes.some((qt) => qt.quote.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'title':
          return a.title.localeCompare(b.title);
        case 'author':
          return a.author.localeCompare(b.author);
        case 'genre':
          return a.genre.localeCompare(b.genre);
        case 'rating':
          return (b.rating ?? 0) - (a.rating ?? 0);
        case 'finishDate':
          return (b.finishDate || '0000').localeCompare(a.finishDate || '0000');
        case 'dateAdded':
        default:
          return (b.dateAdded || '').localeCompare(a.dateAdded || '');
      }
    });
  }, [books, statusFilter, collectionFilter, searchQuery, sortBy]);

  const handleUpsertBook = (saved: ReadingRoomBook) => {
    const exists = books.some((b) => b.id === saved.id);
    const next = exists
      ? books.map((b) => (b.id === saved.id ? saved : b))
      : [saved, ...books];
    onSaveBooks(next);
    setAddModalState({ open: false, defaultStatus: 'read', editingBook: null });
  };

  const handleUpdateBook = (bookId: string, patch: Partial<ReadingRoomBook>) => {
    onSaveBooks(books.map((b) => (b.id === bookId ? { ...b, ...patch } : b)));
  };

  const handleDeleteBook = (bookId: string) => {
    onSaveBooks(books.filter((b) => b.id !== bookId));
    if (openedBookId === bookId) setOpenedBookId(null);
    if (bookOfTheMonthId === bookId) onSetBookOfTheMonth(null);
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const created: ReadingShelfCollection = {
      id: `rcol_${Date.now()}`,
      name: newColName.trim(),
      description: newColDesc.trim() || undefined,
      isPreset: false,
      createdAt: new Date().toISOString(),
    };
    onSaveCollections([...collections, created]);
    setNewColName('');
    setNewColDesc('');
    setShowColCreator(false);
    setCollectionFilter(created.id);
  };

  const handleDeleteCollection = (colId: string) => {
    onSaveCollections(collections.filter((c) => c.id !== colId));
    onSaveBooks(
      books.map((b) => ({
        ...b,
        collectionIds: b.collectionIds.filter((id) => id !== colId),
      }))
    );
    if (collectionFilter === colId) setCollectionFilter('all');
  };

  const renderShelfSection = (
    shelfStatus: ReadingStatus,
    shelfBooks: ReadingRoomBook[],
    decorVariant: number,
    customTitle?: string,
    customSubtitle?: string
  ) => {
    const meta = READING_STATUS_META[shelfStatus];
    const rows = chunkArray(shelfBooks, 9);
    const displayTitle = customTitle || meta.shelfTitle;
    const displaySubtitle = customSubtitle || meta.shelfSubtitle;

    return (
      <section
        key={shelfStatus}
        className="bookcase-cabinet rounded-2xl overflow-hidden border border-[#2D1712]/80 relative"
      >
        {/* Architectural Carved Crown Molding & Articulated Brass Picture Light Header */}
        <div className="relative bookcase-timber-trim px-5 sm:px-7 pt-4 pb-4.5 border-b border-[#1E0D0A]/85 flex flex-wrap items-center justify-between gap-3">
          {/* Carved top cornice bevel */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-b from-[#FFF3DF]/38 to-transparent pointer-events-none"
          />
          {/* Subtle Carved Dentil Crown Molding Trim along lower cornice edge */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[5px] opacity-35 pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #1E0D0A 0px, #1E0D0A 6px, transparent 6px, transparent 13px)',
            }}
          />

          <div className="flex items-center gap-3.5 relative z-10">
            <div className="px-3 py-1 rounded bg-[#2B1510]/90 border border-[#EDA062]/70 shadow-[inset_0_1px_0_rgba(255,244,226,0.22),0_2px_6px_rgba(14,5,3,0.45)]">
              <span className="font-serif-display text-xs tracking-wide text-[#EDA062]">
                {shelfBooks.length} {shelfBooks.length === 1 ? 'Volume' : 'Volumes'}
              </span>
            </div>
            <div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#FBF4EC] drop-shadow-[0_1px_2px_rgba(18,8,6,0.7)]">
                {displayTitle}
              </h2>
              <p className="text-xs text-[#E0AE7F]">{displaySubtitle}</p>
            </div>
          </div>

          {/* Centered Articulated Brass Library Sconce Fixture */}
          <div
            aria-hidden="true"
            className="hidden md:flex flex-col items-center absolute left-1/2 -bottom-[15px] -translate-x-1/2 z-20 pointer-events-none"
          >
            {/* Brass Wall Rosette & Neck */}
            <span className="w-5 h-2 rounded-t-sm bg-gradient-to-b from-[#E0AE7F] to-[#633F34] border border-[#2C140F]/50 shadow-xs" />
            <span className="w-2 h-2.5 bg-gradient-to-r from-[#633F34] via-[#EDA062] to-[#633F34]" />
            {/* Curved Picture Light Shade Hood */}
            <span className="w-28 h-4 rounded-b-full bg-gradient-to-b from-[#EDA062] via-[#C67C46] to-[#633F34] border border-[#FFF2DC]/40 shadow-[0_8px_22px_rgba(237,160,98,0.58)] flex items-end justify-center pb-[1px]">
              <span className="w-20 h-[2px] rounded-full bg-[#FFF4DF]/80" />
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setAddModalState({ open: true, defaultStatus: shelfStatus, editingBook: null })
            }
            className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#EDA062]/60 text-xs font-medium text-[#5B0435] hover:bg-[#F3E2CE] transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>Add to Shelf</span>
          </button>
        </div>

        {/* Bookcase Interior Framed by Fluted Architectural Timber Pilasters */}
        <div className="flex items-stretch">
          {/* Left Fluted Pilaster Column */}
          <div
            aria-hidden="true"
            className="hidden sm:flex flex-col justify-between w-4 md:w-6 shrink-0 bookcase-timber-trim border-r border-[#1F0E0B]/75 shadow-[inset_-3px_0_6px_rgba(16,7,5,0.45)] relative overflow-hidden"
          >
            <span className="h-3 w-full bg-gradient-to-b from-[#8A5A4A]/45 to-transparent border-b border-[#1E0D0A]/55" />
            <span
              className="flex-1 w-full opacity-40"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, transparent 0px, transparent 3px, rgba(22,10,7,0.65) 3px, rgba(22,10,7,0.65) 5px, rgba(255,235,205,0.14) 5px, rgba(255,235,205,0.14) 6px)',
              }}
            />
            <span className="h-3 w-full bg-gradient-to-t from-[#8A5A4A]/40 to-transparent border-t border-[#1E0D0A]/55" />
          </div>

          {/* Recessed Wood-Paneled Interior Shelf Stack */}
          <div className="flex-1 min-w-0">
            {shelfBooks.length === 0 ? (
              <div className="relative shelf-alcove-shadow pt-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(237,160,98,0.24),transparent_72%)]"
                />
                <div className="px-6 pb-4 flex items-end justify-center gap-6 min-h-[164px] relative z-10">
                  <ShelfCandleAndSpectacles />
                  <div className="text-center max-w-xs pb-4">
                    <p className="font-handwritten text-2xl text-[#F3E2CE]">
                      An empty wooden shelf waiting for a story.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setAddModalState({ open: true, defaultStatus: shelfStatus, editingBook: null })
                      }
                      className="mt-1.5 text-xs font-medium text-[#EDA062] hover:text-[#FBF4EC] underline cursor-pointer"
                    >
                      Place a book here
                    </button>
                  </div>
                  <div className="hidden sm:flex items-end gap-4">
                    <ShelfHorizontalBookStack />
                    <ShelfFramedBotanical />
                  </div>
                </div>
                <div className="h-[6px] w-full shelf-ledge-top" />
                <div className={`h-6 w-full ${meta.plankClass}`} />
              </div>
            ) : (
              <div>
                {rows.map((rowBooks, rowIdx) => (
                  <div key={`${shelfStatus}-row-${rowIdx}`} className="relative shelf-alcove-shadow pt-11">
                    {/* Warm overhead brass sconce light cone */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-[radial-gradient(ellipse_at_top,rgba(237,160,98,0.24),transparent_72%)]"
                    />

                    {/* Subtle recessed walnut wood wainscot panel outline on backboard */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-5 top-4 bottom-8 border border-[#FFF2DF]/[0.05] rounded-sm shadow-[inset_0_0_24px_rgba(18,8,5,0.22)]"
                    />

                    {/* Books + Decorative Library Props resting directly on the plank */}
                    <div className="relative z-10 px-5 sm:px-8 flex items-end gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar min-h-[252px]">
                      <BrassBookendLeft />

                      {rowBooks.map((book, bIdx) => {
                        const shouldLean =
                          rowBooks.length >= 3 && bIdx === rowBooks.length - 1 && (rowIdx + decorVariant) % 2 === 0;
                        const showMidDecor = bIdx === 3 && rowBooks.length > 5;
                        const depthShift = bIdx % 3 === 1 ? -1 : bIdx % 4 === 2 ? 1 : 0;

                        return (
                          <React.Fragment key={book.id}>
                            <BookSpine
                              book={book}
                              isFeatured={book.id === bookOfTheMonthId}
                              tiltDeg={shouldLean ? -2.2 : 0}
                              depthOffsetPx={depthShift}
                              onClick={() => setOpenedBookId(book.id)}
                            />
                            {showMidDecor && (
                              <div className="px-2 flex items-end shrink-0">
                                {(decorVariant + rowIdx) % 4 === 0 ? (
                                  <ShelfTeacupStack />
                                ) : (decorVariant + rowIdx) % 4 === 1 ? (
                                  <ShelfBotanicalVase />
                                ) : (decorVariant + rowIdx) % 4 === 2 ? (
                                  <ShelfHorizontalBookStack />
                                ) : (
                                  <ShelfHourglass />
                                )}
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}

                      <BrassBookendRight />

                      {/* Right side shelf curiosity vignette when row has breathing room */}
                      <div className="ml-auto pl-4 flex items-end gap-3.5 shrink-0">
                        {decorVariant % 4 === 0 && (
                          <>
                            <ShelfHorizontalBookStack />
                            <ShelfBotanicalVase />
                          </>
                        )}
                        {decorVariant % 4 === 1 && (
                          <>
                            <ShelfCandleAndSpectacles />
                            <ShelfFramedBotanical />
                          </>
                        )}
                        {decorVariant % 4 === 2 && (
                          <>
                            <ShelfTeacupStack />
                            <ShelfFramedBotanical />
                          </>
                        )}
                        {decorVariant % 4 === 3 && (
                          <>
                            <ShelfHourglass />
                            <ShelfHorizontalBookStack />
                          </>
                        )}
                      </div>
                    </div>

                    {/* Shelf Top Resting Ledge Rim + Book Contact Shadow */}
                    <div className="relative h-[6px] w-full shelf-ledge-top">
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-4 top-0 h-[3px] bg-gradient-to-b from-[#160805]/60 to-transparent pointer-events-none"
                      />
                    </div>

                    {/* Solid Wooden Shelf Plank + Cast Shadow + Carved Corbel Brackets */}
                    <div className={`relative h-6 w-full ${meta.plankClass}`}>
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[1.5px] bg-[#FFF2DF]/22 pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        className="hidden sm:block absolute left-8 -bottom-3 w-5 h-3 rounded-b-md bg-gradient-to-b from-[#633F34] to-[#2C1610] border-x border-b border-[#EDA062]/35 shadow-md"
                      />
                      <span
                        aria-hidden="true"
                        className="hidden sm:block absolute right-8 -bottom-3 w-5 h-3 rounded-b-md bg-gradient-to-b from-[#633F34] to-[#2C1610] border-x border-b border-[#EDA062]/35 shadow-md"
                      />
                    </div>
                    <div className="h-4 bg-gradient-to-b from-[#1C0C08]/45 to-transparent pointer-events-none" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Fluted Pilaster Column */}
          <div
            aria-hidden="true"
            className="hidden sm:flex flex-col justify-between w-4 md:w-6 shrink-0 bookcase-timber-trim border-l border-[#1F0E0B]/75 shadow-[inset_3px_0_6px_rgba(16,7,5,0.45)] relative overflow-hidden"
          >
            <span className="h-3 w-full bg-gradient-to-b from-[#8A5A4A]/45 to-transparent border-b border-[#1E0D0A]/55" />
            <span
              className="flex-1 w-full opacity-40"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, transparent 0px, transparent 3px, rgba(22,10,7,0.65) 3px, rgba(22,10,7,0.65) 5px, rgba(255,235,205,0.14) 5px, rgba(255,235,205,0.14) 6px)',
              }}
            />
            <span className="h-3 w-full bg-gradient-to-t from-[#8A5A4A]/40 to-transparent border-t border-[#1E0D0A]/55" />
          </div>
        </div>

        {/* Solid Base Plinth Molding */}
        <div
          aria-hidden="true"
          className="h-4 bookcase-timber-trim border-t border-[#24110D]/85 shadow-[inset_0_2px_3px_rgba(255,240,218,0.18)]"
        />
      </section>
    );
  };

  const shelvesToRender: ReadingStatus[] =
    statusFilter === 'all'
      ? ['currently-reading', 'read', 'want-to-read', 'just-bought']
      : [statusFilter];

  const activeCollectionObj =
    collectionFilter !== 'all' ? collections.find((c) => c.id === collectionFilter) : null;

  return (
    <div className="flex-1 min-h-screen reading-room-wall pb-24 md:pb-12">
      {/* Open Book Reading Journal Modal */}
      {openedBook && (
        <BookJournalModal
          book={openedBook}
          ownerName={ownerName}
          collections={collections}
          scrapbooks={scrapbooks}
          isBookOfTheMonth={openedBook.id === bookOfTheMonthId}
          onClose={() => setOpenedBookId(null)}
          onUpdateBook={handleUpdateBook}
          onDeleteBook={handleDeleteBook}
          onOpenEditDetails={() =>
            setAddModalState({
              open: true,
              defaultStatus: openedBook.status,
              editingBook: openedBook,
            })
          }
          onToggleBookOfTheMonth={(id) =>
            onSetBookOfTheMonth(bookOfTheMonthId === id ? null : id)
          }
          onPlaceQuoteInScrapbook={onPlaceQuoteInScrapbook}
        />
      )}

      {/* Add / Edit Book Modal */}
      {addModalState.open && (
        <AddBookModal
          existingBook={addModalState.editingBook}
          defaultStatus={addModalState.defaultStatus}
          bookCountForSpineIndex={books.length}
          collections={collections}
          onClose={() =>
            setAddModalState({ open: false, defaultStatus: 'read', editingBook: null })
          }
          onSaveBook={handleUpsertBook}
        />
      )}

      <div className="max-w-[1320px] mx-auto px-4 sm:px-7 pt-6 sm:pt-8 space-y-6">
        {/* Reading Room Architectural Header + Book of the Month Pedestal */}
        <header className="relative rounded-2xl p-1.5 sm:p-2 bookcase-timber-trim border border-[#2D1712]/70 shadow-[0_18px_40px_-14px_rgba(38,18,12,0.45)]">
          <div className="relative stationery-card rounded-xl p-5 sm:p-7 border border-[#633F34]/22 overflow-hidden">
            {/* Corner Brass Bookplate Trim Brackets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#EDA062]/65 rounded-tl-xs" />
            <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#EDA062]/65 rounded-tr-xs" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#EDA062]/65 rounded-bl-xs" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#EDA062]/65 rounded-br-xs" />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#A4524C] font-semibold">
                <Library className="w-3.5 h-3.5" />
                <span>Private Library &amp; Reading Journal</span>
              </div>
              <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] tracking-tight">
                The Reading Room
              </h1>
              <p className="font-handwritten text-xl sm:text-2xl text-[#633F34] leading-snug">
                Shelves of books you’ve loved, stories waiting in the wings, and passages tucked away for safekeeping.
              </p>

              {/* View Tabs + Primary Action */}
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EBD2B7]/55 border border-[#633F34]/15">
                  <button
                    type="button"
                    onClick={() => setRoomTab('shelves')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      roomTab === 'shelves'
                        ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                        : 'text-[#633F34] hover:text-[#5B0435]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Bookshelf Wall</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomTab('collections')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      roomTab === 'collections'
                        ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                        : 'text-[#633F34] hover:text-[#5B0435]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Collections ({collections.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomTab('champagne')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      roomTab === 'champagne'
                        ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                        : 'text-[#633F34] hover:text-[#5B0435]'
                    }`}
                  >
                    <Wine className="w-3.5 h-3.5 text-[#EDA062]" />
                    <span>Champagne Promises</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomTab('recipes')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      roomTab === 'recipes'
                        ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                        : 'text-[#633F34] hover:text-[#5B0435]'
                    }`}
                  >
                    <ChefHat className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Recipe Book ({recipeBook.recipes.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomTab('stats')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      roomTab === 'stats'
                        ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                        : 'text-[#633F34] hover:text-[#5B0435]'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Reading Ledger</span>
                  </button>
                </div>

                {(roomTab === 'shelves' || roomTab === 'collections') && (
                  <button
                    type="button"
                    onClick={() =>
                      setAddModalState({ open: true, defaultStatus: 'read', editingBook: null })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium shadow-sm hover:bg-[#49032A] cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#EDA062]" />
                    <span>Add a Book</span>
                  </button>
                )}
              </div>
            </div>

            {/* Book of the Month Tabletop Wooden & Brass Display Easel */}
            {bookOfTheMonth && (
              <div className="bg-[#EFE0CC]/85 border border-[#633F34]/28 rounded-xl p-4 pb-5 flex items-center gap-5 lg:max-w-md shrink-0 shadow-[0_10px_24px_-10px_rgba(45,22,16,0.3)]">
                <div className="relative flex flex-col items-center shrink-0 pt-1">
                  {/* Wooden A-Frame Easel Back Rest */}
                  <div
                    aria-hidden="true"
                    className="w-16 h-5 -mb-3 rounded-t-md bg-gradient-to-b from-[#74473A] to-[#4A2B22] border border-[#2C140F]/50 shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setOpenedBookId(bookOfTheMonth.id)}
                    className="relative z-10 shrink-0 cursor-pointer hover:-translate-y-1 hover:scale-[1.03] transition-transform"
                    aria-label={`Open Book of the Month: ${bookOfTheMonth.title}`}
                  >
                    <BookFrontCoverArt book={bookOfTheMonth} size="sm" />
                  </button>
                  {/* Solid Brass & Walnut Easel Display Lip */}
                  <div
                    aria-hidden="true"
                    className="relative z-20 -mt-1 w-[108px] h-2.5 rounded-sm bg-gradient-to-b from-[#EDA062] via-[#C67C46] to-[#633F34] border border-[#633F34]/45 shadow-[0_4px_8px_rgba(32,14,10,0.4)]"
                  />
                  <div
                    aria-hidden="true"
                    className="w-[100px] h-2 rounded-b-sm bg-gradient-to-b from-[#5D382D] to-[#3B2019] shadow-sm"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A4524C]">
                    <Award className="w-3.5 h-3.5 text-[#EDA062]" />
                    <span>Book of the Month</span>
                  </div>
                  <h3 className="font-serif-display text-lg font-semibold text-[#5B0435] leading-snug line-clamp-2">
                    {bookOfTheMonth.title}
                  </h3>
                  <p className="text-xs text-[#633F34]">{bookOfTheMonth.author}</p>
                  <div className="pt-1 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setOpenedBookId(bookOfTheMonth.id)}
                      className="text-xs font-medium text-[#5B0435] underline cursor-pointer"
                    >
                      Open Reading Journal
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          </div>
        </header>

        {/* Search, Shelf Filter & Sort Ribbon (Shown on Shelves & Collections tabs) */}
        {(roomTab === 'shelves' || roomTab === 'collections') && (
          <div className="bg-[#FBF4EC]/90 border border-[#633F34]/20 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#A4524C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles, authors, genres, tags, or quotes..."
                className="w-full pl-9 pr-8 py-2 rounded-lg bg-white border border-[#633F34]/20 text-xs text-[#3D211B] focus:outline-none focus:border-[#5B0435]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#633F34] hover:text-[#5B0435] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filters & Sort */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | ReadingStatus)}
                aria-label="Filter by shelf"
                className="px-3 py-2 rounded-lg bg-white border border-[#633F34]/20 text-xs text-[#5B0435] font-medium"
              >
                <option value="all">All Primary Shelves ({books.length})</option>
                <option value="read">Books I Have Read</option>
                <option value="currently-reading">Currently Reading</option>
                <option value="want-to-read">Books I Want to Read</option>
                <option value="just-bought">Books I Just Bought</option>
              </select>

              <select
                value={collectionFilter}
                onChange={(e) => setCollectionFilter(e.target.value)}
                aria-label="Filter by collection"
                className="px-3 py-2 rounded-lg bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
              >
                <option value="all">All Collections</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({books.filter((b) => b.collectionIds.includes(c.id)).length})
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#633F34]/20 text-xs text-[#633F34]">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#A4524C]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort books"
                  className="bg-transparent text-xs text-[#5B0435] font-medium focus:outline-none"
                >
                  <option value="dateAdded">Sort: Date Added</option>
                  <option value="title">Sort: Title (A–Z)</option>
                  <option value="author">Sort: Author</option>
                  <option value="finishDate">Sort: Date Finished</option>
                  <option value="genre">Sort: Genre</option>
                  <option value="rating">Sort: Personal Rating</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: BOOKSHELF WALL */}
        {roomTab === 'shelves' && (
          <div className="space-y-8">
            {activeCollectionObj && (
              <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs">
                <span>
                  Viewing collection: <strong>{activeCollectionObj.name}</strong>
                  {activeCollectionObj.description ? ` — ${activeCollectionObj.description}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setCollectionFilter('all')}
                  className="underline text-[#EDA062] cursor-pointer"
                >
                  Show entire library
                </button>
              </div>
            )}

            {shelvesToRender.map((st, idx) => {
              const shelfBooks = filteredAndSortedBooks.filter((b) => b.status === st);
              // Always show the 3 primary requested shelves + Currently Reading when books exist or explicitly selected
              if (
                st === 'currently-reading' &&
                statusFilter === 'all' &&
                shelfBooks.length === 0
              ) {
                return null;
              }
              return renderShelfSection(st, shelfBooks, idx);
            })}
          </div>
        )}

        {/* TAB 2: CUSTOM & OPTIONAL COLLECTIONS */}
        {roomTab === 'collections' && (
          <div className="space-y-6">
            <div className="stationery-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                    Library Collections &amp; Custom Shelves
                  </h2>
                  <p className="text-xs text-[#633F34]">
                    Organize books across favourite shelves, genres, friendships, signed copies, or loans.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowColCreator((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#EDA062]" />
                  <span>New Custom Collection</span>
                </button>
              </div>

              {showColCreator && (
                <form
                  onSubmit={handleCreateCollection}
                  className="bg-[#F3E2CE]/70 border border-[#633F34]/20 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#5B0435] mb-1">
                      Collection Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newColName}
                      onChange={(e) => setNewColName(e.target.value)}
                      placeholder="e.g. Cozy Winter Reads"
                      className="w-full px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-medium text-[#5B0435] mb-1">
                      Description (Optional)
                    </label>
                    <input
                      type="text"
                      value={newColDesc}
                      onChange={(e) => setNewColDesc(e.target.value)}
                      placeholder="What ties these books together?"
                      className="w-full px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3 flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 px-3 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowColCreator(false)}
                      className="px-3 py-2 rounded-lg bg-[#FBF4EC] text-[#633F34] text-xs border border-[#633F34]/20 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {collections.map((col) => {
                  const colBooks = books.filter((b) => b.collectionIds.includes(col.id));
                  const isActive = collectionFilter === col.id;
                  return (
                    <div
                      key={col.id}
                      className={`rounded-xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                          : 'bg-[#FFFDF9] text-[#3D211B] border-[#633F34]/18 hover:border-[#A4524C]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3
                            className={`font-serif-display text-base font-semibold ${
                              isActive ? 'text-[#FBF4EC]' : 'text-[#5B0435]'
                            }`}
                          >
                            {col.name}
                          </h3>
                          {col.description && (
                            <p
                              className={`text-xs mt-0.5 ${
                                isActive ? 'text-[#FBF4EC]/80' : 'text-[#633F34]'
                              }`}
                            >
                              {col.description}
                            </p>
                          )}
                        </div>
                        {!col.isPreset && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCollection(col.id)}
                            aria-label={`Delete ${col.name}`}
                            className={`p-1 rounded cursor-pointer ${
                              isActive
                                ? 'text-[#EDA062] hover:text-white'
                                : 'text-[#A4524C] hover:text-[#5B0435]'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-current/12 text-xs">
                        <span className="tabular-nums opacity-85">
                          {colBooks.length} {colBooks.length === 1 ? 'book' : 'books'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCollectionFilter(col.id);
                            setRoomTab('shelves');
                          }}
                          className={`font-medium underline cursor-pointer ${
                            isActive ? 'text-[#EDA062]' : 'text-[#5B0435]'
                          }`}
                        >
                          View on Shelf
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Filtered Shelf Preview inside Collections */}
            {activeCollectionObj &&
              renderShelfSection(
                'read',
                filteredAndSortedBooks,
                2,
                activeCollectionObj.name,
                activeCollectionObj.description || 'Custom library collection'
              )}
          </div>
        )}

        {/* TAB 3: READING LEDGER / STATISTICS */}
        {roomTab === 'stats' && (
          <ReadingStatsPanel books={books} collections={collections} />
        )}

        {/* TAB 4: THE CHAMPAGNE PROMISES (Inside The Reading Room) */}
        {roomTab === 'champagne' && (
          <ChampagnePromisesView
            state={champagnePromises}
            ownerName={ownerName}
            onSaveState={onSaveChampagnePromises}
          />
        )}

        {/* TAB 5: THE EVERPAGES RECIPE BOOK (Inside The Reading Room) */}
        {roomTab === 'recipes' && (
          <RecipeBookView
            state={recipeBook}
            ownerName={ownerName}
            onSaveState={onSaveRecipeBook}
            embeddedInReadingRoom
          />
        )}
      </div>
    </div>
  );
};
