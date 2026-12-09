import React, { useMemo } from 'react';
import { BookMarked, BookOpen, Quote, Star } from 'lucide-react';
import { ReadingRoomBook, ReadingShelfCollection } from '../types/scrapbook';

interface ReadingStatsPanelProps {
  books: ReadingRoomBook[];
  collections: ReadingShelfCollection[];
}

export const ReadingStatsPanel: React.FC<ReadingStatsPanelProps> = ({
  books,
  collections,
}) => {
  const stats = useMemo(() => {
    const completed = books.filter((b) => b.status === 'read');
    const currentlyReading = books.filter((b) => b.status === 'currently-reading');
    const wishlist = books.filter((b) => b.status === 'want-to-read');
    const purchased = books.filter((b) => b.status === 'just-bought');
    const owned = completed.length + currentlyReading.length + purchased.length;

    const totalPagesRead = books.reduce((sum, b) => {
      if (b.status === 'read' && b.pageCount) {
        return sum + b.pageCount;
      }
      if (b.status === 'currently-reading' && b.currentPage) {
        return sum + b.currentPage;
      }
      return sum;
    }, 0);

    const ratedBooks = books.filter((b) => typeof b.rating === 'number' && b.rating > 0);
    const averageRating =
      ratedBooks.length > 0
        ? ratedBooks.reduce((sum, b) => sum + (b.rating ?? 0), 0) / ratedBooks.length
        : null;

    const totalQuotes = books.reduce((sum, b) => sum + b.quotes.length, 0);

    const genreMap = new Map<string, number>();
    books.forEach((b) => {
      const g = b.genre.trim() || 'Uncategorized';
      genreMap.set(g, (genreMap.get(g) ?? 0) + 1);
    });
    const genres = Array.from(genreMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const shelfDistribution = [
      { label: 'Books I Have Read', count: completed.length, color: '#5B0435' },
      { label: 'Currently Reading', count: currentlyReading.length, color: '#A4524C' },
      { label: 'Books I Want to Read', count: wishlist.length, color: '#EDA062' },
      { label: 'Books I Just Bought', count: purchased.length, color: '#633F34' },
    ];

    const populatedCollections = collections
      .map((col) => ({
        id: col.id,
        name: col.name,
        count: books.filter((b) => b.collectionIds.includes(col.id)).length,
      }))
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      owned,
      totalCataloged: books.length,
      completedCount: completed.length,
      readingCount: currentlyReading.length,
      wishlistCount: wishlist.length,
      purchasedCount: purchased.length,
      totalPagesRead,
      averageRating,
      ratedCount: ratedBooks.length,
      totalQuotes,
      genres,
      shelfDistribution,
      populatedCollections,
    };
  }, [books, collections]);

  const maxGenreCount = Math.max(1, ...stats.genres.map((g) => g.count));
  const totalDistCount = Math.max(1, stats.totalCataloged);

  return (
    <div className="space-y-6">
      <div className="stationery-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#633F34]/15">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#A4524C] font-medium">
              Private Library Ledger
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435] mt-1">
              Reflections on Your Reading Shelf
            </h2>
          </div>
          <p className="font-handwritten text-xl text-[#633F34]">
            A quiet portrait of the stories you’ve gathered—no race, no pressure.
          </p>
        </div>

        {/* Summary Ledger Numbers (Computed strictly from real stored books) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-4">
            <span className="text-xs text-[#A4524C] block">Total Books Owned</span>
            <span className="font-serif-display text-3xl font-semibold text-[#5B0435] tabular-nums mt-1 block">
              {stats.owned}
            </span>
            <span className="text-[11px] text-[#633F34]/80 mt-0.5 block">
              {stats.totalCataloged} total in Reading Room
            </span>
          </div>

          <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-4">
            <span className="text-xs text-[#A4524C] block">Books Completed</span>
            <span className="font-serif-display text-3xl font-semibold text-[#5B0435] tabular-nums mt-1 block">
              {stats.completedCount}
            </span>
            <span className="text-[11px] text-[#633F34]/80 mt-0.5 block">
              {stats.readingCount} currently open
            </span>
          </div>

          <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-4">
            <span className="text-xs text-[#A4524C] block">Wishlist &amp; Purchased</span>
            <span className="font-serif-display text-3xl font-semibold text-[#5B0435] tabular-nums mt-1 block">
              {stats.wishlistCount} / {stats.purchasedCount}
            </span>
            <span className="text-[11px] text-[#633F34]/80 mt-0.5 block">
              waiting · newly bought
            </span>
          </div>

          <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-4">
            <span className="text-xs text-[#A4524C] block">Recorded Pages Read</span>
            <span className="font-serif-display text-3xl font-semibold text-[#5B0435] tabular-nums mt-1 block">
              {stats.totalPagesRead.toLocaleString()}
            </span>
            <span className="text-[11px] text-[#633F34]/80 mt-0.5 block">
              {stats.totalQuotes} saved quotes
            </span>
          </div>
        </div>

        {/* Visual Distribution & Average Rating */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          {/* Favourite Genres Chart */}
          <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                Genres on Your Shelves
              </h3>
              <BookOpen className="w-4 h-4 text-[#A4524C]" />
            </div>

            {stats.genres.length === 0 ? (
              <p className="text-xs text-[#633F34]/75 italic py-4">
                Add books to see your shelf genres emerge here.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.genres.slice(0, 7).map((g) => {
                  const pct = Math.round((g.count / maxGenreCount) * 100);
                  return (
                    <div key={g.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#3D211B]">{g.name}</span>
                        <span className="text-[#633F34] tabular-nums">
                          {g.count} {g.count === 1 ? 'book' : 'books'}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#F3E2CE] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, #A4524C 0%, #5B0435 100%)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Shelf Balance & Personal Rating */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-5 space-y-4">
              <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                Library Composition
              </h3>
              <div className="h-4 rounded-full overflow-hidden flex bg-[#F3E2CE]">
                {stats.shelfDistribution.map((seg) =>
                  seg.count > 0 ? (
                    <div
                      key={seg.label}
                      style={{
                        width: `${(seg.count / totalDistCount) * 100}%`,
                        backgroundColor: seg.color,
                      }}
                      title={`${seg.label}: ${seg.count}`}
                    />
                  ) : null
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {stats.shelfDistribution.map((seg) => (
                  <div key={seg.label} className="flex items-center justify-between py-1">
                    <span className="flex items-center gap-2 text-[#633F34]">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="truncate">{seg.label}</span>
                    </span>
                    <span className="font-semibold text-[#5B0435] tabular-nums">{seg.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-serif-display text-base font-semibold text-[#5B0435]">
                  Average Personal Rating
                </h3>
                <p className="text-xs text-[#633F34] mt-0.5">
                  {stats.ratedCount > 0
                    ? `Across ${stats.ratedCount} rated ${
                        stats.ratedCount === 1 ? 'volume' : 'volumes'
                      }`
                    : 'No books rated yet'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[#5B0435]">
                <Star className="w-5 h-5 fill-[#EDA062] text-[#A4524C]" />
                <span className="font-serif-display text-2xl font-semibold tabular-nums">
                  {stats.averageRating !== null ? stats.averageRating.toFixed(1) : '—'}
                </span>
              </div>
            </div>

            {stats.populatedCollections.length > 0 && (
              <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B0435]">
                  <BookMarked className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Active Shelves &amp; Curations</span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#633F34]">
                  {stats.populatedCollections.map((c, idx) => (
                    <span key={c.id}>
                      {idx > 0 && <span className="mr-3 text-[#633F34]/40" aria-hidden="true">·</span>}
                      {c.name} ({c.count})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collected Literary Quotes Mosaic Preview */}
      {stats.totalQuotes > 0 && (
        <div className="stationery-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Quote className="w-4 h-4 text-[#A4524C]" />
            <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
              Recently Saved Passages
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {books
              .flatMap((b) => b.quotes.map((q) => ({ book: b, quote: q })))
              .slice(0, 4)
              .map(({ book, quote }) => (
                <div
                  key={quote.id}
                  className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-4 space-y-2"
                >
                  <p className="font-editorial italic text-base text-[#5B0435] leading-relaxed">
                    “{quote.quote}”
                  </p>
                  <p className="text-xs text-[#633F34]">
                    {book.title} · {book.author}
                    {quote.pageNumber ? ` · p. ${quote.pageNumber}` : ''}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
