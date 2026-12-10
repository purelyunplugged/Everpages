import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookHeart,
  BookOpen,
  ChefHat,
  Compass,
  Feather,
  HeartHandshake,
  Landmark,
  Library,
  MailOpen,
  MessageCircleHeart,
  Palette,
  Shuffle,
  Sparkles,
  Stars,
  X,
} from 'lucide-react';
import { EverpagesStore } from '../types/scrapbook';
import { NavSection } from './Sidebar';

interface DiscoverModalProps {
  open: boolean;
  store: EverpagesStore;
  onClose: () => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
  onNavigateSection: (section: NavSection) => void;
}

interface DiscoveryItem {
  id: string;
  kindLabel: string;
  title: string;
  excerpt: string;
  dateText?: string;
  metaText?: string;
  imageSrc?: string;
  icon: React.ComponentType<{ className?: string }>;
  actionLabel: string;
  onVisit: () => void;
}

export const DiscoverModal: React.FC<DiscoverModalProps> = ({
  open,
  store,
  onClose,
  onOpenReader,
  onNavigateSection,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const pool = useMemo<DiscoveryItem[]>(() => {
    const items: DiscoveryItem[] = [];
    const todayISO = new Date().toISOString().slice(0, 10);

    // 1. Scrapbook pages & photos (non-private / visible spreads)
    store.books.forEach((book) => {
      book.pages.forEach((page, pageIndex) => {
        if (book.privacy === 'private' && page.privacy === 'private') return;
        const photoEl = page.elements.find((e) => e.type === 'photo' && e.src);
        const textEl = page.elements.find((e) => e.type === 'text' && e.content);
        items.push({
          id: `disc_page_${page.id}`,
          kindLabel: 'Scrapbook Page',
          title: page.title || book.title,
          excerpt:
            textEl?.content ||
            photoEl?.caption ||
            `Inside "${book.title}" — another page of your story waiting to be revisited.`,
          dateText: photoEl?.dateText || page.createdAt.slice(0, 10),
          metaText: `From ${book.title}`,
          imageSrc: photoEl?.src,
          icon: BookOpen,
          actionLabel: 'Open This Page',
          onVisit: () => {
            onOpenReader(book.id, pageIndex);
            onClose();
          },
        });
      });
    });

    // 2. Spoken Quotes
    store.spokenQuotes.forEach((q) => {
      if (q.privacy === 'private') return;
      items.push({
        id: `disc_quote_${q.id}`,
        kindLabel: 'Things People Said',
        title: `"${q.quote}"`,
        excerpt: q.context || `Spoken by ${q.speaker}${q.location ? ` in ${q.location}` : ''}.`,
        dateText: q.dateISO,
        metaText: q.speaker,
        imageSrc: q.photoSrc,
        icon: MessageCircleHeart,
        actionLabel: 'Visit Quotes',
        onVisit: () => {
          onNavigateSection('quotes');
          onClose();
        },
      });
    });

    // 3. Keepsake Drawer
    store.keepsakes.forEach((k) => {
      if (k.privacy === 'private') return;
      items.push({
        id: `disc_keep_${k.id}`,
        kindLabel: k.category,
        title: k.title,
        excerpt: k.description || 'A tangible little treasure tucked into your keepsake drawer.',
        dateText: k.dateISO,
        metaText: [k.person, k.location].filter(Boolean).join(' · ') || k.compartment,
        imageSrc: k.photoSrc,
        icon: Archive,
        actionLabel: 'Open Keepsake Drawer',
        onVisit: () => {
          onNavigateSection('keepsakes');
          onClose();
        },
      });
    });

    // 4. Memory Jar
    store.memoryJar.forEach((note) => {
      items.push({
        id: `disc_jar_${note.id}`,
        kindLabel: 'Memory Jar Note',
        title: note.category || 'Little Joy',
        excerpt: note.text,
        dateText: note.dateISO,
        metaText: note.person ? `With ${note.person}` : undefined,
        imageSrc: note.photoSrc,
        icon: Sparkles,
        actionLabel: 'Visit Memory Jar',
        onVisit: () => {
          onNavigateSection('jar');
          onClose();
        },
      });
    });

    // 5. Ordinary Days Archive
    store.littleDetails.forEach((d) => {
      items.push({
        id: `disc_detail_${d.id}`,
        kindLabel: 'Ordinary Days',
        title: d.person ? `With ${d.person}` : 'Everyday Moment',
        excerpt: d.content,
        dateText: d.dateISO,
        metaText: d.tags.map((t) => `#${t}`).join(' '),
        imageSrc: d.photoSrc,
        icon: Feather,
        actionLabel: 'Open Ordinary Days',
        onVisit: () => {
          onNavigateSection('details');
          onClose();
        },
      });
    });

    // 6. Reading Room Books
    store.readingBooks.forEach((b) => {
      const favoriteQuote = b.quotes[0]?.quote;
      items.push({
        id: `disc_book_${b.id}`,
        kindLabel: 'The Reading Room',
        title: b.title,
        excerpt:
          favoriteQuote ||
          b.journalThoughts ||
          b.finalReflection ||
          `By ${b.author} — resting gently on your library shelf.`,
        dateText: b.finishDate || b.dateAdded,
        metaText: b.author,
        imageSrc: b.coverImage,
        icon: Library,
        actionLabel: 'Visit Reading Room',
        onVisit: () => {
          onNavigateSection('readingroom');
          onClose();
        },
      });
    });

    // 7. Moodboards
    store.moodboards.forEach((mb) => {
      const firstPhoto = mb.elements.find((e) => e.type === 'photo' && e.src)?.src;
      items.push({
        id: `disc_mb_${mb.id}`,
        kindLabel: 'Moodboard of a Moment',
        title: mb.title,
        excerpt: mb.memoryNote || 'A visual study of color, light, and feeling.',
        dateText: mb.dateISO,
        metaText: mb.themeName,
        imageSrc: firstPhoto,
        icon: Palette,
        actionLabel: 'Open Moodboard',
        onVisit: () => {
          onNavigateSection('moodboards');
          onClose();
        },
      });
    });

    // 8. Observatory Stars
    store.constellationStars.forEach((star) => {
      items.push({
        id: `disc_star_${star.id}`,
        kindLabel: 'Memory Observatory',
        title: star.title,
        excerpt: star.note,
        dateText: star.dateISO,
        metaText: [star.person, star.place].filter(Boolean).join(' · ') || undefined,
        imageSrc: star.photoSrc,
        icon: Stars,
        actionLabel: 'View Star in Sky',
        onVisit: () => {
          onNavigateSection('constellations');
          onClose();
        },
      });
    });

    // 9. Unlocked Open When & Future Letters only (never locked or secret diary entries!)
    store.openWhenNotes.forEach((env) => {
      const unlocked = !env.unlockDateISO || env.unlockDateISO <= todayISO;
      if (env.privacy === 'private' || !unlocked) return;
      items.push({
        id: `disc_ow_${env.id}`,
        kindLabel: 'Open When...',
        title: env.instruction,
        excerpt: env.message.slice(0, 180) + (env.message.length > 180 ? '...' : ''),
        dateText: env.createdAt.slice(0, 10),
        metaText: `For ${env.recipientName}`,
        imageSrc: env.photos[0],
        icon: HeartHandshake,
        actionLabel: 'Open Letters',
        onVisit: () => {
          onNavigateSection('openwhen');
          onClose();
        },
      });
    });

    store.futureLetters.forEach((ltr) => {
      if (ltr.openDateISO > todayISO) return;
      items.push({
        id: `disc_fl_${ltr.id}`,
        kindLabel: 'Time Capsule Letter',
        title: ltr.title,
        excerpt: ltr.body.slice(0, 180) + (ltr.body.length > 180 ? '...' : ''),
        dateText: ltr.openDateISO,
        metaText: `To ${ltr.recipientName}`,
        imageSrc: ltr.photos[0],
        icon: MailOpen,
        actionLabel: 'Open Future Letters',
        onVisit: () => {
          onNavigateSection('letters');
          onClose();
        },
      });
    });

    // 10. Non-private Secret Museum Exhibits
    store.museumRooms.forEach((room) => {
      if (room.privacy === 'private') return;
      room.exhibits.forEach((ex) => {
        items.push({
          id: `disc_mex_${ex.id}`,
          kindLabel: `Secret Museum · ${ex.exhibitNumber}`,
          title: ex.title,
          excerpt: ex.whyItMatters || ex.story,
          dateText: ex.dateISO,
          metaText: `${room.name}${ex.people ? ` · ${ex.people}` : ''}`,
          imageSrc: ex.photoSrc,
          icon: Landmark,
          actionLabel: 'Visit Secret Museum',
          onVisit: () => {
            onNavigateSection('museum');
            onClose();
          },
        });
      });
    });

    // 11. Non-private Approved Tiny Traditions
    store.traditions.forEach((trad) => {
      if (trad.privacy === 'private') return;
      items.push({
        id: `disc_trad_${trad.id}`,
        kindLabel: `Tiny Traditions · ${trad.collection}`,
        title: trad.title,
        excerpt: trad.description,
        dateText: trad.dateOrFrequency,
        metaText: trad.peopleInvolved,
        imageSrc: trad.photographs[0],
        icon: BookHeart,
        actionLabel: 'Open Tiny Traditions',
        onVisit: () => {
          onNavigateSection('traditions');
          onClose();
        },
      });
    });

    // 12. Non-private Recipes in The Recipe Book
    store.recipeBook.recipes.forEach((rec) => {
      if (rec.privacy === 'private') return;
      items.push({
        id: `disc_rec_${rec.id}`,
        kindLabel: `Recipe Book · ${rec.category}`,
        title: rec.title,
        excerpt: rec.description || `${rec.prepTimeMinutes + rec.cookTimeMinutes} mins · ${rec.portions} portions`,
        dateText: rec.dateAddedISO,
        metaText: rec.sourceOrAuthor || `${rec.ingredients.length} ingredients`,
        imageSrc: rec.mainPhotoSrc,
        icon: ChefHat,
        actionLabel: 'Open Recipe Book',
        onVisit: () => {
          onNavigateSection('recipes');
          onClose();
        },
      });
    });

    return items;
  }, [store, onOpenReader, onNavigateSection, onClose]);

  const pickRandom = useCallback(() => {
    if (pool.length <= 1) {
      setSelectedIndex(0);
      return;
    }
    setSelectedIndex((prev) => {
      let next = Math.floor(Math.random() * pool.length);
      if (next === prev) next = (prev + 1) % pool.length;
      return next;
    });
  }, [pool.length]);

  useEffect(() => {
    if (open) {
      pickRandom();
    }
  }, [open, pickRandom]);

  if (!open) return null;

  const current = pool[selectedIndex % Math.max(1, pool.length)] ?? null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#5B0435]/52 backdrop-blur-[3px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl stationery-card rounded-2xl border border-[#633F34]/25 shadow-2xl overflow-hidden paper-fiber-overlay"
      >
        {/* Top Banner */}
        <div className="bg-[#5B0435] text-[#FBF4EC] px-6 py-4 flex items-center justify-between border-b border-[#EDA062]/25">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#EDA062]" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#EDA062] font-semibold">
                Serendipity Archive
              </p>
              <h2 className="font-serif-display text-xl font-semibold leading-tight">
                Look what we found.
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#FBF4EC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {!current ? (
            <div className="text-center py-8 space-y-3">
              <Sparkles className="w-9 h-9 text-[#A4524C] mx-auto opacity-80" />
              <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                A new little world is waiting to be created.
              </h3>
              <p className="text-sm text-[#633F34]/80">
                Add a scrapbook spread, quote, book, or keepsake and Everpages will surface forgotten treasures here whenever you want a surprise.
              </p>
            </div>
          ) : (
            <article className="bg-[#FBF4EC] rounded-xl border border-[#633F34]/18 p-5 shadow-inner space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EEDCC5] text-[#5B0435] font-medium">
                  <current.icon className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>{current.kindLabel}</span>
                </span>
                {current.dateText && (
                  <span className="tabular-nums text-[#A4524C] font-medium">
                    {current.dateText}
                  </span>
                )}
              </div>

              {current.imageSrc && (
                <div className="bg-white p-2 rounded-lg border border-[#633F34]/15 shadow-xs">
                  <img
                    src={current.imageSrc}
                    alt={current.title}
                    className="w-full max-h-56 object-cover rounded-sm"
                  />
                </div>
              )}

              <div>
                <h3 className="font-serif-display text-2xl font-semibold text-[#5B0435] leading-snug">
                  {current.title}
                </h3>
                <p className="text-sm text-[#633F34] mt-2 leading-relaxed whitespace-pre-line">
                  {current.excerpt}
                </p>
                {current.metaText && (
                  <p className="font-handwritten text-xl text-[#A4524C] mt-2">
                    {current.metaText}
                  </p>
                )}
              </div>
            </article>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={pickRandom}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EEDCC5] hover:bg-[#E0AE7F]/60 text-[#5B0435] text-xs font-semibold cursor-pointer transition-colors"
            >
              <Shuffle className="w-4 h-4 text-[#A4524C]" />
              <span>Discover Another</span>
            </button>

            {current && (
              <button
                type="button"
                onClick={current.onVisit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold cursor-pointer shadow-sm"
              >
                <span>{current.actionLabel}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
