import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Compass,
  Feather,
  FolderHeart,
  Image as ImageIcon,
  Lock,
  Mail,
  MessageCircleHeart,
  Search,
  Sparkles,
  Unlock,
  Users,
} from 'lucide-react';
import { EverpagesStore } from '../types/scrapbook';
import { NavSection } from './Sidebar';

interface UniversalSearchViewProps {
  store: EverpagesStore;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
  onOpenEditor: (bookId: string) => void;
  onNavigate: (section: NavSection) => void;
}

type SearchCategory =
  | 'all'
  | 'scrapbooks'
  | 'photos'
  | 'quotes'
  | 'keepsakes'
  | 'letters'
  | 'jar'
  | 'people-places'
  | 'collections'
  | 'diary';

interface SearchResult {
  id: string;
  category: Exclude<SearchCategory, 'all'>;
  categoryLabel: string;
  title: string;
  snippet: string;
  dateISO?: string;
  tags?: string[];
  imageSrc?: string;
  actionLabel: string;
  onOpen: () => void;
}

export const UniversalSearchView: React.FC<UniversalSearchViewProps> = ({
  store,
  onOpenReader,
  onOpenEditor,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SearchCategory>('all');
  const [scope, setScope] = useState<'personal' | 'share-safe'>('personal');
  const [diaryUnlocked, setDiaryUnlocked] = useState(!store.settings.diaryLockEnabled);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState(false);

  const handleUnlockDiary = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinAttempt.trim() === store.settings.diaryPin) {
      setDiaryUnlocked(true);
      setPinError(false);
      setPinAttempt('');
    } else {
      setPinError(true);
    }
  };

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const todayISO = new Date().toISOString().slice(0, 10);
    const items: SearchResult[] = [];

    const matches = (...fields: Array<string | undefined>) => {
      if (!q) return true;
      return fields.some((f) => f && f.toLowerCase().includes(q));
    };

    // 1. Scrapbooks & Pages & Photos
    store.books.forEach((book) => {
      if (scope === 'share-safe' && book.privacy === 'private') return;
      if (matches(book.title, book.subtitle, book.collection, book.createdAt.slice(0, 10))) {
        items.push({
          id: `sr-book-${book.id}`,
          category: 'scrapbooks',
          categoryLabel: `Scrapbook · ${book.collection}`,
          title: book.title,
          snippet: book.subtitle || `${book.pages.length} pages`,
          dateISO: book.updatedAt.slice(0, 10),
          imageSrc: book.coverImage,
          actionLabel: 'Open Editor',
          onOpen: () => onOpenEditor(book.id),
        });
      }

      book.pages.forEach((pg, pageIdx) => {
        if (scope === 'share-safe' && pg.privacy === 'private') return;
        const pageText = pg.elements
          .filter((e) => e.type === 'text')
          .map((e) => e.content ?? '')
          .join(' ');
        if (matches(pg.title, pageText, pg.updatedAt.slice(0, 10))) {
          items.push({
            id: `sr-page-${pg.id}`,
            category: 'scrapbooks',
            categoryLabel: `${book.title} · Page ${pageIdx + 1}`,
            title: pg.title,
            snippet: pageText.slice(0, 110) || `${pg.elements.length} elements on page`,
            dateISO: pg.updatedAt.slice(0, 10),
            actionLabel: 'Open Spread',
            onOpen: () => onOpenReader(book.id, pageIdx),
          });
        }

        pg.elements
          .filter((el) => el.type === 'photo' && el.src)
          .forEach((el) => {
            const storyAllowed =
              el.photoStory &&
              !(scope === 'share-safe' && el.photoStory.privacy === 'private');
            const storyText = storyAllowed
              ? [
                  el.photoStory?.before,
                  el.photoStory?.during,
                  el.photoStory?.after,
                  el.photoStory?.whoWasThere,
                  el.photoStory?.rememberedMost,
                  el.photoStory?.whySpecial,
                  el.photoStory?.notes,
                ]
                  .filter(Boolean)
                  .join(' ')
              : '';
            if (
              matches(
                el.caption,
                el.dateText,
                el.locationText,
                el.sideNote,
                storyText
              )
            ) {
              items.push({
                id: `sr-photo-${el.id}`,
                category: 'photos',
                categoryLabel: `Photograph · ${book.title}`,
                title: el.caption || `Photo in ${pg.title}`,
                snippet:
                  storyText.slice(0, 110) ||
                  [el.dateText, el.locationText, el.sideNote].filter(Boolean).join(' · ') ||
                  'Scrapbook photograph',
                dateISO: el.dateText || pg.updatedAt.slice(0, 10),
                imageSrc: el.src,
                actionLabel: 'View in Book',
                onOpen: () => onOpenReader(book.id, pageIdx),
              });
            }
          });
      });
    });

    // 2. Spoken Quotes
    store.spokenQuotes.forEach((sq) => {
      if (scope === 'share-safe' && sq.privacy === 'private') return;
      if (matches(sq.quote, sq.speaker, sq.location, sq.context, sq.dateISO, sq.tags.join(' '))) {
        items.push({
          id: `sr-quote-${sq.id}`,
          category: 'quotes',
          categoryLabel: 'Things People Said',
          title: `“${sq.quote}”`,
          snippet: `— ${sq.speaker}${sq.location ? ` · ${sq.location}` : ''}`,
          dateISO: sq.dateISO,
          tags: sq.tags,
          imageSrc: sq.photoSrc,
          actionLabel: 'Open Quotes',
          onOpen: () => onNavigate('quotes'),
        });
      }
    });

    // 3. Keepsakes
    store.keepsakes.forEach((ks) => {
      if (scope === 'share-safe' && ks.privacy === 'private') return;
      if (
        matches(
          ks.title,
          ks.category,
          ks.compartment,
          ks.collectionName,
          ks.description,
          ks.person,
          ks.location,
          ks.dateISO
        )
      ) {
        items.push({
          id: `sr-ks-${ks.id}`,
          category: 'keepsakes',
          categoryLabel: `Keepsake · ${ks.category}`,
          title: ks.title,
          snippet: ks.description || ks.compartment,
          dateISO: ks.dateISO,
          imageSrc: ks.photoSrc,
          actionLabel: 'Open Drawer',
          onOpen: () => onNavigate('keepsakes'),
        });
      }
    });

    // 4. Future Letters (never spoil sealed unopened letters' body)
    store.futureLetters.forEach((fl) => {
      if (scope === 'share-safe') return;
      const isUnlocked = fl.openDateISO <= todayISO || Boolean(fl.openedAt);
      if (matches(fl.title, fl.recipientName, fl.openDateISO, isUnlocked ? fl.body : '')) {
        items.push({
          id: `sr-fl-${fl.id}`,
          category: 'letters',
          categoryLabel: isUnlocked ? 'Future Letter (Opened)' : 'Future Letter (Sealed)',
          title: fl.title,
          snippet: isUnlocked
            ? fl.body.slice(0, 110)
            : `Sealed until ${fl.openDateISO} · Addressed to ${fl.recipientName}`,
          dateISO: fl.openDateISO,
          actionLabel: 'Open Letters',
          onOpen: () => onNavigate('letters'),
        });
      }
    });

    // 5. Memory Jar & Little Details
    store.memoryJar.forEach((jn) => {
      if (matches(jn.text, jn.person, jn.category, jn.dateISO)) {
        items.push({
          id: `sr-jar-${jn.id}`,
          category: 'jar',
          categoryLabel: `Memory Jar · ${jn.category}`,
          title: jn.person ? `With ${jn.person}` : 'Memory Jar Slip',
          snippet: jn.text,
          dateISO: jn.dateISO,
          imageSrc: jn.photoSrc,
          actionLabel: 'Open Jar',
          onOpen: () => onNavigate('jar'),
        });
      }
    });

    store.littleDetails.forEach((ld) => {
      if (matches(ld.content, ld.person, ld.category, ld.dateISO, ld.tags.join(' '))) {
        items.push({
          id: `sr-ld-${ld.id}`,
          category: 'jar',
          categoryLabel: 'Little Detail',
          title: ld.person ? `Detail about ${ld.person}` : 'Small Moment',
          snippet: ld.content,
          dateISO: ld.dateISO,
          tags: ld.tags,
          actionLabel: 'Open Details',
          onOpen: () => onNavigate('details'),
        });
      }
    });

    // 6. People & Places
    if (scope === 'personal') {
      store.familyMembers.forEach((fm) => {
        if (matches(fm.name, fm.relationship, fm.bio, fm.stories.join(' '), fm.birthdayISO)) {
          items.push({
            id: `sr-fm-${fm.id}`,
            category: 'people-places',
            categoryLabel: `Family Tree · ${fm.relationship}`,
            title: fm.name,
            snippet: fm.bio || fm.stories[0] || 'Family member profile',
            dateISO: fm.birthdayISO,
            imageSrc: fm.photoSrc,
            actionLabel: 'View Family Tree',
            onOpen: () => onNavigate('family'),
          });
        }
      });
    }

    store.memoryPlaces.forEach((pl) => {
      const memText = pl.memories.map((m) => `${m.title} ${m.story} ${m.people.join(' ')}`).join(' ');
      if (matches(pl.name, pl.region, memText)) {
        items.push({
          id: `sr-pl-${pl.id}`,
          category: 'people-places',
          categoryLabel: `Location · ${pl.region}`,
          title: pl.name,
          snippet: pl.memories[0]?.story || `${pl.memories.length} pinned memories`,
          dateISO: pl.memories[0]?.dateISO,
          actionLabel: 'Open Memory Map',
          onOpen: () => onNavigate('map'),
        });
      }
    });

    // 7. Memory Collections
    store.memoryCollections.forEach((col) => {
      if (scope === 'share-safe' && col.privacy === 'private') return;
      if (matches(col.title, col.description, col.items.map((i) => i.title).join(' '))) {
        items.push({
          id: `sr-col-${col.id}`,
          category: 'collections',
          categoryLabel: 'Memory Collection',
          title: col.title,
          snippet: col.description || `${col.items.length} curated memories`,
          dateISO: col.createdAt.slice(0, 10),
          imageSrc: col.coverImage,
          actionLabel: 'Open Collections',
          onOpen: () => onNavigate('collections'),
        });
      }
    });

    // 8. Secret Diary (strictly private: never in share-safe, and requires PIN unlock if lock enabled)
    if (scope === 'personal' && diaryUnlocked) {
      store.diaryEntries.forEach((de) => {
        if (matches(de.title, de.content, de.dateISO, de.tags.join(' '), de.notes)) {
          items.push({
            id: `sr-diary-${de.id}`,
            category: 'diary',
            categoryLabel: 'Secret Diary (Private)',
            title: de.title,
            snippet: de.content.slice(0, 120),
            dateISO: de.dateISO,
            tags: de.tags,
            imageSrc: de.photos[0],
            actionLabel: 'Open Diary',
            onOpen: () => onNavigate('diary'),
          });
        }
      });
    }

    return items;
  }, [store, query, scope, diaryUnlocked, onOpenEditor, onOpenReader, onNavigate]);

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return results;
    return results.filter((r) => r.category === activeCategory);
  }, [results, activeCategory]);

  const categoryTabs: Array<{ id: SearchCategory; label: string }> = [
    { id: 'all', label: `All (${results.length})` },
    { id: 'scrapbooks', label: 'Scrapbooks' },
    { id: 'photos', label: 'Photos' },
    { id: 'quotes', label: 'Quotes' },
    { id: 'keepsakes', label: 'Keepsakes' },
    { id: 'jar', label: 'Memory Jar' },
    { id: 'letters', label: 'Letters' },
    { id: 'people-places', label: 'People & Places' },
    { id: 'collections', label: 'Collections' },
    ...(scope === 'personal' ? [{ id: 'diary' as const, label: 'Secret Diary' }] : []),
  ];

  const getCategoryIcon = (cat: SearchResult['category']) => {
    switch (cat) {
      case 'scrapbooks':
        return <BookOpen className="w-3.5 h-3.5" />;
      case 'photos':
        return <ImageIcon className="w-3.5 h-3.5" />;
      case 'quotes':
        return <MessageCircleHeart className="w-3.5 h-3.5" />;
      case 'keepsakes':
        return <Archive className="w-3.5 h-3.5" />;
      case 'letters':
        return <Mail className="w-3.5 h-3.5" />;
      case 'jar':
        return <Sparkles className="w-3.5 h-3.5" />;
      case 'people-places':
        return <Compass className="w-3.5 h-3.5" />;
      case 'collections':
        return <FolderHeart className="w-3.5 h-3.5" />;
      case 'diary':
        return <Lock className="w-3.5 h-3.5" />;
      default:
        return <Feather className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#633F34]/18">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#A4524C]">
            Archive Index · Title, Date, Tag, Person, Place & Story
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1 tracking-tight">
            Search Everything
          </h1>
          <p className="text-sm text-[#633F34] mt-1.5 leading-relaxed">
            Find any memory across your scrapbooks, photographs, spoken quotes, keepsakes, jar notes, people, locations, and collections while respecting your privacy settings.
          </p>
        </div>

        {/* Privacy Scope Switcher */}
        <div className="flex items-center gap-1 bg-[#F5E6D4] p-1 rounded-xl border border-[#633F34]/20 shrink-0">
          <button
            type="button"
            onClick={() => setScope('personal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              scope === 'personal'
                ? 'bg-[#5B0435] text-[#FBF4EC]'
                : 'text-[#633F34] hover:text-[#5B0435]'
            }`}
          >
            Personal Scope
          </button>
          <button
            type="button"
            onClick={() => setScope('share-safe')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              scope === 'share-safe'
                ? 'bg-[#5B0435] text-[#FBF4EC]'
                : 'text-[#633F34] hover:text-[#5B0435]'
            }`}
          >
            Shared / Guest Safe
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-[#A4524C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, person (Maya, Grandma), date (2026-07), tag (#cornwall), place, or quote..."
          className="w-full pl-12 pr-4 py-3.5 text-sm sm:text-base bg-[#FBF4EC] border-2 border-[#633F34]/25 rounded-2xl text-[#3B231E] placeholder:text-[#633F34]/55 focus:outline-none focus:border-[#5B0435] shadow-xs"
        />
      </div>

      {/* Optional Diary PIN unlock bar if locked */}
      {scope === 'personal' && store.settings.diaryLockEnabled && !diaryUnlocked && (
        <form
          onSubmit={handleUnlockDiary}
          className="bg-[#F5E6D4] border border-[#633F34]/20 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs text-[#633F34]">
            <Lock className="w-4 h-4 text-[#5B0435]" />
            <span>Secret Diary entries are hidden while your Diary PIN is locked.</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={pinAttempt}
              onChange={(e) => {
                setPinAttempt(e.target.value);
                setPinError(false);
              }}
              placeholder="Diary PIN"
              className={`px-3 py-1 bg-white border rounded-lg text-xs w-28 ${
                pinError ? 'border-[#A4524C]' : 'border-[#633F34]/25'
              }`}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
            >
              <Unlock className="w-3 h-3" />
              <span>Include Diary</span>
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categoryTabs.map((tab) => {
          const active = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'bg-[#F5E6D4] text-[#633F34] hover:bg-[#EDA062]/35'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-12 text-center max-w-lg mx-auto">
          <Users className="w-9 h-9 text-[#A4524C] mx-auto mb-3 opacity-80" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            Nothing matched “{query}”
          </h2>
          <p className="text-sm text-[#633F34] mt-1.5">
            Try searching a first name, month, location, keepsake type, or clearing a category filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((res) => (
            <article
              key={res.id}
              onClick={res.onOpen}
              className="group bg-[#FBF4EC] border border-[#633F34]/20 hover:border-[#5B0435] rounded-xl p-4 shadow-xs hover:shadow-md transition-all cursor-pointer flex gap-3.5"
            >
              {res.imageSrc && (
                <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#633F34]/15 shrink-0 bg-white">
                  <img
                    src={res.imageSrc}
                    alt={res.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#A4524C]">
                    <span className="inline-flex items-center gap-1 truncate">
                      {getCategoryIcon(res.category)}
                      <span className="truncate">{res.categoryLabel}</span>
                    </span>
                    {res.dateISO && (
                      <span className="tabular-nums text-[#633F34]/75 shrink-0">{res.dateISO}</span>
                    )}
                  </div>
                  <h3 className="font-serif-display text-base font-semibold text-[#5B0435] mt-0.5 truncate group-hover:text-[#A4524C]">
                    {res.title}
                  </h3>
                  <p className="text-xs text-[#633F34] line-clamp-2 mt-0.5 leading-relaxed">
                    {res.snippet}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#633F34]/80 pt-1">
                  <span className="truncate">
                    {res.tags && res.tags.length > 0
                      ? res.tags.map((t) => `#${t}`).join(' ')
                      : ''}
                  </span>
                  <span className="font-semibold text-[#5B0435] shrink-0">
                    {res.actionLabel} →
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
