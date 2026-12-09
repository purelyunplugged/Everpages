import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Calendar, Clock, Filter, Lock, Sparkles, User } from 'lucide-react';
import { EverpagesStore } from '../types/scrapbook';

interface TimeMachineViewProps {
  store: EverpagesStore;
  onOpenPageInEditor: (bookId: string) => void;
  onOpenPageInReader: (bookId: string, pageIndex: number) => void;
}

interface UnifiedTimelineMemory {
  id: string;
  source: 'Scrapbook Page' | 'Memory Jar' | 'Little Detail' | 'Secret Diary';
  title: string;
  snippet: string;
  dateISO: string;
  people: string[];
  bookId?: string;
  pageIndex?: number;
  photoSrc?: string;
  isPrivate?: boolean;
}

export const TimeMachineView: React.FC<TimeMachineViewProps> = ({
  store,
  onOpenPageInEditor,
  onOpenPageInReader,
}) => {
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [monthFilter, setMonthFilter] = useState<string>('All');
  const [exactDate, setExactDate] = useState<string>('');
  const [personFilter, setPersonFilter] = useState<string>('All');
  const [bookFilter, setBookFilter] = useState<string>('All');
  const [includeDiary, setIncludeDiary] = useState<boolean>(false);

  const allMemories = useMemo<UnifiedTimelineMemory[]>(() => {
    const items: UnifiedTimelineMemory[] = [];

    store.books.forEach((book) => {
      book.pages.forEach((pg, idx) => {
        const firstPhoto = pg.elements.find((e) => e.type === 'photo' && e.src)?.src;
        const firstText = pg.elements.find((e) => e.type === 'text' && e.content)?.content ?? '';
        items.push({
          id: `tm_pg_${pg.id}`,
          source: 'Scrapbook Page',
          title: `${book.title} — ${pg.title}`,
          snippet: firstText || `${pg.elements.length} crafted scrapbook elements`,
          dateISO: pg.createdAt.slice(0, 10),
          people: book.sharedWith,
          bookId: book.id,
          pageIndex: idx,
          photoSrc: firstPhoto,
          isPrivate: pg.privacy === 'private',
        });
      });
    });

    store.memoryJar.forEach((note) => {
      items.push({
        id: `tm_jar_${note.id}`,
        source: 'Memory Jar',
        title: `${note.category} · ${note.mood}`,
        snippet: note.text,
        dateISO: note.dateISO,
        people: note.person ? [note.person] : [],
        photoSrc: note.photoSrc,
      });
    });

    store.littleDetails.forEach((det) => {
      items.push({
        id: `tm_det_${det.id}`,
        source: 'Little Detail',
        title: det.person ? `Note with ${det.person}` : 'Everyday Detail',
        snippet: det.content,
        dateISO: det.dateISO,
        people: det.person ? [det.person] : [],
      });
    });

    if (includeDiary) {
      store.diaryEntries.forEach((entry) => {
        items.push({
          id: `tm_diary_${entry.id}`,
          source: 'Secret Diary',
          title: entry.title,
          snippet: entry.content,
          dateISO: entry.dateISO,
          people: [],
          photoSrc: entry.photos[0],
          isPrivate: true,
        });
      });
    }

    return items.sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [store, includeDiary]);

  const years = useMemo(
    () => ['All', ...Array.from(new Set(allMemories.map((m) => m.dateISO.slice(0, 4)))).sort().reverse()],
    [allMemories]
  );

  const people = useMemo(() => {
    const set = new Set<string>();
    allMemories.forEach((m) => m.people.forEach((p) => p && set.add(p)));
    return ['All', ...Array.from(set)];
  }, [allMemories]);

  // Real date-based Time Machine Comparisons
  const today = new Date();
  const todayMonthDay = today.toISOString().slice(5, 10);
  const currentYear = today.getFullYear();
  const currentMonthStr = String(today.getMonth() + 1).padStart(2, '0');

  const comparisons = useMemo(() => {
    const checkYearsAgo = (ago: number) => {
      const targetISO = `${currentYear - ago}-${todayMonthDay}`;
      return allMemories.filter((m) => m.dateISO === targetISO);
    };
    const oneYearAgo = checkYearsAgo(1);
    const threeYearsAgo = checkYearsAgo(3);
    const fiveYearsAgo = checkYearsAgo(5);
    const thisMonthPrevYears = allMemories.filter(
      (m) => m.dateISO.slice(5, 7) === currentMonthStr && Number(m.dateISO.slice(0, 4)) < currentYear
    );

    return [
      { label: 'One year ago today', items: oneYearAgo },
      { label: 'Three years ago today', items: threeYearsAgo },
      { label: 'Five years ago today', items: fiveYearsAgo },
      { label: 'This month in previous years', items: thisMonthPrevYears },
    ].filter((bucket) => bucket.items.length > 0);
  }, [allMemories, currentMonthStr, currentYear, todayMonthDay]);

  const filtered = useMemo(() => {
    return allMemories.filter((m) => {
      if (yearFilter !== 'All' && !m.dateISO.startsWith(yearFilter)) return false;
      if (monthFilter !== 'All' && m.dateISO.slice(5, 7) !== monthFilter) return false;
      if (exactDate && m.dateISO !== exactDate) return false;
      if (personFilter !== 'All' && !m.people.includes(personFilter)) return false;
      if (bookFilter !== 'All' && m.bookId !== bookFilter) return false;
      return true;
    });
  }, [allMemories, yearFilter, monthFilter, exactDate, personFilter, bookFilter]);

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-8">
      <header className="pb-6 border-b border-[#633F34]/18 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Chronological Memory Browser</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Scrapbook Time Machine
          </h1>
          <p className="text-sm text-[#633F34] mt-2">
            Travel across years, months, people, and books to rediscover moments exactly as you saved them.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#5B0435] bg-[#EEDCC5]/75 px-3.5 py-2 rounded-xl border border-[#5B0435]/20 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={includeDiary}
            onChange={(e) => setIncludeDiary(e.target.checked)}
            className="accent-[#5B0435]"
          />
          <Lock className="w-3.5 h-3.5" />
          <span>Include Private Diary Entries</span>
        </label>
      </header>

      {/* Date Comparison Highlights (Only rendered when real matching memories exist) */}
      {comparisons.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A4524C]">
            <Sparkles className="w-4 h-4 text-[#EDA062]" />
            <span>Time Echoes From Your Archive</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {comparisons.map((group) => (
              <div
                key={group.label}
                className="p-5 rounded-2xl stationery-card space-y-3"
              >
                <h2 className="font-serif-display text-lg font-semibold text-[#5B0435]">{group.label}</h2>
                <div className="space-y-2">
                  {group.items.slice(0, 3).map((item) => (
                    <div key={item.id} className="p-3 rounded-xl bg-white border border-[#633F34]/15 text-xs">
                      <div className="text-[#A4524C] tabular-nums">
                        {item.dateISO} · {item.source}
                      </div>
                      <div className="font-medium text-[#5B0435] mt-0.5">{item.title}</div>
                      <p className="text-[#633F34] mt-1 line-clamp-2">{item.snippet}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Time-Travel Controls */}
      <div className="stationery-card rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#633F34]">
          <Filter className="w-3.5 h-3.5 text-[#A4524C]" /> Travel to:
        </span>

        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y === 'All' ? 'All Years' : y}
            </option>
          ))}
        </select>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
        >
          <option value="All">All Months</option>
          {[
            ['01', 'January'],
            ['02', 'February'],
            ['03', 'March'],
            ['04', 'April'],
            ['05', 'May'],
            ['06', 'June'],
            ['07', 'July'],
            ['08', 'August'],
            ['09', 'September'],
            ['10', 'October'],
            ['11', 'November'],
            ['12', 'December'],
          ].map(([val, name]) => (
            <option key={val} value={val}>
              {name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#A4524C]" />
          <input
            type="date"
            value={exactDate}
            onChange={(e) => setExactDate(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg tabular-nums text-[#5B0435]"
          />
          {exactDate && (
            <button onClick={() => setExactDate('')} className="text-[#A4524C] cursor-pointer">
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-[#A4524C]" />
          <select
            value={personFilter}
            onChange={(e) => setPersonFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
          >
            {people.map((p) => (
              <option key={p} value={p}>
                {p === 'All' ? 'All People' : p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#A4524C]" />
          <select
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
          >
            <option value="All">All Books & Sources</option>
            {store.books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Animated Timeline */}
      <div className="relative pl-6 sm:pl-8 border-l-2 border-[#E0AE7F]/65 space-y-6">
        {filtered.length === 0 ? (
          <div className="p-8 stationery-card rounded-2xl text-sm text-[#633F34]">
            No saved memories match that exact time filter yet.
          </div>
        ) : (
          filtered.map((mem, idx) => (
            <motion.article
              key={mem.id}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.25) }}
              className="relative stationery-card rounded-2xl p-5 flex flex-col sm:flex-row gap-4 justify-between"
            >
              {/* Timeline dot */}
              <span className="absolute -left-[31px] sm:-left-[39px] top-6 w-3.5 h-3.5 rounded-full bg-[#5B0435] border-2 border-[#EDA062]" />

              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 text-xs text-[#A4524C]">
                  <Clock className="w-3.5 h-3.5" />
                  <span className="tabular-nums font-medium">{mem.dateISO}</span>
                  <span aria-hidden="true">·</span>
                  <span>{mem.source}</span>
                  {mem.isPrivate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#5B0435]">
                        <Lock className="w-3 h-3" /> Private
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">{mem.title}</h3>
                <p className="text-sm text-[#633F34] leading-relaxed line-clamp-3">{mem.snippet}</p>
                {mem.bookId && (
                  <div className="pt-2 flex gap-2">
                    <button
                      onClick={() => onOpenPageInReader(mem.bookId!, mem.pageIndex ?? 0)}
                      className="px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] hover:bg-[#720A45] text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Read Page
                    </button>
                    <button
                      onClick={() => onOpenPageInEditor(mem.bookId!)}
                      className="px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-[#5B0435] hover:bg-[#E0AE7F]/55 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Open in Editor
                    </button>
                  </div>
                )}
              </div>

              {mem.photoSrc && (
                <div className="w-28 h-28 shrink-0 bg-white p-1.5 pb-3 border border-[#E0AE7F]/50 paper-sheet-shadow photo-gloss-sheen rotate-1">
                  <img
                    src={mem.photoSrc}
                    alt={mem.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </motion.article>
          ))
        )}
      </div>
    </div>
  );
};
