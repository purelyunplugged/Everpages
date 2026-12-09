import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppSettings,
  ConstellationGroup,
  ConstellationStar,
  ContributionInvite,
  DiaryEntry,
  EverpagesStore,
  FamilyMember,
  FutureLetter,
  KeepsakeObject,
  LittleDetail,
  MemoryCollection,
  MemoryConnection,
  MemoryJarNote,
  MemoryPlace,
  MusicCollection,
  MusicMemory,
  PendingContribution,
  ReadingRoomBook,
  ReadingShelfCollection,
  SavedDesignPreset,
  ScrapbookBook,
  ScrapbookElement,
  ScrapbookPalette,
  SeasonName,
  SpokenQuote,
} from './types/scrapbook';
import { createSeedStore } from './data/seedData';
import { loadEverpagesStore, saveEverpagesStore } from './utils/storage';
import { NavSection, Sidebar } from './components/Sidebar';
import { BookshelfView } from './components/BookshelfView';
import { ScrapbookEditor } from './components/ScrapbookEditor';
import { ReadingMode } from './components/ReadingMode';
import { SecretDiaryView } from './components/SecretDiaryView';
import {
  ContributionsView,
  buildElementsFromContribution,
} from './components/ContributionsView';
import { StickerLibraryView } from './components/StickerLibraryView';
import { SettingsView } from './components/SettingsView';
import { MemoryJarView } from './components/MemoryJarView';
import { FutureLettersView } from './components/FutureLettersView';
import { LittleDetailsView } from './components/LittleDetailsView';
import { TimeMachineView } from './components/TimeMachineView';
import { MemoryConstellationView } from './components/MemoryConstellationView';
import { MemoryMapView } from './components/MemoryMapView';
import { FamilyTreeView } from './components/FamilyTreeView';
import { AnnualCeremonyView } from './components/AnnualCeremonyView';
import { ThingsPeopleSaidView } from './components/ThingsPeopleSaidView';
import { KeepsakeDrawerView } from './components/KeepsakeDrawerView';
import { MemoryConnectionsView } from './components/MemoryConnectionsView';
import { MemoryCollectionsView } from './components/MemoryCollectionsView';
import { UniversalSearchView } from './components/UniversalSearchView';
import { SpotifyRadioProvider } from './context/SpotifyRadioContext';
import { EverpagesRadioView } from './components/EverpagesRadioView';
import { MiniRecordPlayer } from './components/MiniRecordPlayer';
import { ReadingRoomView } from './components/ReadingRoomView';

export function App() {
  const [store, setStore] = useState<EverpagesStore | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [readingState, setReadingState] = useState<{
    bookId: string;
    initialPageIndex?: number;
  } | null>(null);

  const hydratedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  // Hydrate from IndexedDB / localStorage on mount
  useEffect(() => {
    let cancelled = false;
    loadEverpagesStore().then((loaded) => {
      if (cancelled) return;
      if (loaded && Array.isArray(loaded.books)) {
        setStore(loaded);
      } else {
        const seed = createSeedStore();
        setStore(seed);
        saveEverpagesStore(seed);
      }
      hydratedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced auto-save whenever store updates
  useEffect(() => {
    if (!store || !hydratedRef.current) return;
    setSaveStatus('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      const result = await saveEverpagesStore(store);
      setSaveStatus(result.ok ? 'saved' : 'error');
    }, 320);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [store]);

  const handleCreateBook = useCallback(
    (bookInput: Omit<ScrapbookBook, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newBook: ScrapbookBook = {
        ...bookInput,
        id: `book_${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setStore((prev) =>
        prev
          ? {
              ...prev,
              books: [newBook, ...prev.books],
              lastSavedAt: now,
            }
          : prev
      );
      setEditingBookId(newBook.id);
    },
    []
  );

  const handleUpdateBook = useCallback((bookId: string, patch: Partial<ScrapbookBook>) => {
    const now = new Date().toISOString();
    setStore((prev) =>
      prev
        ? {
            ...prev,
            books: prev.books.map((b) => (b.id === bookId ? { ...b, ...patch, updatedAt: now } : b)),
            lastSavedAt: now,
          }
        : prev
    );
  }, []);

  const handleDuplicateBook = useCallback((bookId: string) => {
    const now = new Date().toISOString();
    setStore((prev) => {
      if (!prev) return prev;
      const orig = prev.books.find((b) => b.id === bookId);
      if (!orig) return prev;
      const copy: ScrapbookBook = {
        ...orig,
        id: `book_${Date.now()}`,
        title: `${orig.title} (Copy)`,
        createdAt: now,
        updatedAt: now,
        pages: orig.pages.map((pg, idx) => ({
          ...pg,
          id: `page_${Date.now()}_${idx}`,
          elements: pg.elements.map((el, eIdx) => ({
            ...el,
            id: `el_${Date.now()}_${idx}_${eIdx}`,
          })),
        })),
      };
      return {
        ...prev,
        books: [copy, ...prev.books],
        lastSavedAt: now,
      };
    });
  }, []);

  const handleDeleteBook = useCallback(
    (bookId: string) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              books: prev.books.filter((b) => b.id !== bookId),
              lastSavedAt: new Date().toISOString(),
            }
          : prev
      );
      if (editingBookId === bookId) setEditingBookId(null);
      if (readingState?.bookId === bookId) setReadingState(null);
    },
    [editingBookId, readingState]
  );

  const handleSaveDiaryEntries = useCallback((diaryEntries: DiaryEntry[]) => {
    setStore((prev) =>
      prev ? { ...prev, diaryEntries, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveMemoryJar = useCallback((memoryJar: MemoryJarNote[]) => {
    setStore((prev) =>
      prev ? { ...prev, memoryJar, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveFutureLetters = useCallback((futureLetters: FutureLetter[]) => {
    setStore((prev) =>
      prev ? { ...prev, futureLetters, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveLittleDetails = useCallback((littleDetails: LittleDetail[]) => {
    setStore((prev) =>
      prev ? { ...prev, littleDetails, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveConstellations = useCallback(
    (constellations: ConstellationGroup[], constellationStars: ConstellationStar[]) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              constellations,
              constellationStars,
              lastSavedAt: new Date().toISOString(),
            }
          : prev
      );
    },
    []
  );

  const handleSaveMemoryPlaces = useCallback((memoryPlaces: MemoryPlace[]) => {
    setStore((prev) =>
      prev ? { ...prev, memoryPlaces, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveFamilyMembers = useCallback((familyMembers: FamilyMember[]) => {
    setStore((prev) =>
      prev ? { ...prev, familyMembers, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveSpokenQuotes = useCallback((spokenQuotes: SpokenQuote[]) => {
    setStore((prev) =>
      prev ? { ...prev, spokenQuotes, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveKeepsakes = useCallback((keepsakes: KeepsakeObject[]) => {
    setStore((prev) =>
      prev ? { ...prev, keepsakes, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveMemoryConnections = useCallback((memoryConnections: MemoryConnection[]) => {
    setStore((prev) =>
      prev ? { ...prev, memoryConnections, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveMemoryCollections = useCallback((memoryCollections: MemoryCollection[]) => {
    setStore((prev) =>
      prev ? { ...prev, memoryCollections, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveMusicMemories = useCallback((musicMemories: MusicMemory[]) => {
    setStore((prev) =>
      prev ? { ...prev, musicMemories, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveMusicCollections = useCallback((musicCollections: MusicCollection[]) => {
    setStore((prev) =>
      prev ? { ...prev, musicCollections, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveCustomPalettes = useCallback((customPalettes: ScrapbookPalette[]) => {
    setStore((prev) =>
      prev ? { ...prev, customPalettes, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveDesigns = useCallback((savedDesigns: SavedDesignPreset[]) => {
    setStore((prev) =>
      prev ? { ...prev, savedDesigns, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveReadingBooks = useCallback((readingBooks: ReadingRoomBook[]) => {
    setStore((prev) =>
      prev ? { ...prev, readingBooks, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handleSaveReadingCollections = useCallback(
    (readingCollections: ReadingShelfCollection[]) => {
      setStore((prev) =>
        prev ? { ...prev, readingCollections, lastSavedAt: new Date().toISOString() } : prev
      );
    },
    []
  );

  const handleSetBookOfTheMonth = useCallback((bookOfTheMonthId: string | null) => {
    setStore((prev) =>
      prev ? { ...prev, bookOfTheMonthId, lastSavedAt: new Date().toISOString() } : prev
    );
  }, []);

  const handlePlaceElementInBookPage = useCallback(
    (
      bookId: string,
      pageIndex: number,
      partialEl: Omit<ScrapbookElement, 'id' | 'zIndex'>
    ) => {
      const now = new Date().toISOString();
      setStore((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          books: prev.books.map((b) => {
            if (b.id !== bookId || b.pages.length === 0) return b;
            const safeIdx = Math.min(Math.max(0, pageIndex), b.pages.length - 1);
            const targetPg = b.pages[safeIdx];
            const maxZ = targetPg.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 1);
            const newEl: ScrapbookElement = {
              ...partialEl,
              id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              zIndex: maxZ + 1,
            };
            return {
              ...b,
              updatedAt: now,
              pages: b.pages.map((pg, idx) =>
                idx === safeIdx ? { ...pg, elements: [...pg.elements, newEl], updatedAt: now } : pg
              ),
            };
          }),
          lastSavedAt: now,
        };
      });
    },
    []
  );

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setStore((prev) =>
      prev
        ? {
            ...prev,
            settings: { ...prev.settings, ...patch },
            lastSavedAt: new Date().toISOString(),
          }
        : prev
    );
  }, []);

  const handleToggleBookContributions = useCallback((bookId: string, enabled: boolean) => {
    setStore((prev) =>
      prev
        ? {
            ...prev,
            books: prev.books.map((b) =>
              b.id === bookId
                ? {
                    ...b,
                    contributionsEnabled: enabled,
                    privacy: enabled && b.privacy === 'private' ? 'collaborative' : b.privacy,
                    updatedAt: new Date().toISOString(),
                  }
                : b
            ),
          }
        : prev
    );
  }, []);

  const handleCreateInvite = useCallback(
    (invite: Omit<ContributionInvite, 'id' | 'createdAt' | 'inviteCode'>) => {
      const code = `EP-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(
        10 + Math.random() * 89
      )}`;
      const created: ContributionInvite = {
        ...invite,
        id: `inv_${Date.now()}`,
        inviteCode: code,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => (prev ? { ...prev, invites: [created, ...prev.invites] } : prev));
    },
    []
  );

  const handleRevokeInvite = useCallback((inviteId: string) => {
    setStore((prev) =>
      prev ? { ...prev, invites: prev.invites.filter((i) => i.id !== inviteId) } : prev
    );
  }, []);

  const handleSubmitDemoContribution = useCallback(
    (contrib: Omit<PendingContribution, 'id' | 'submittedAt' | 'status'>) => {
      const item: PendingContribution = {
        ...contrib,
        id: `contrib_${Date.now()}`,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      };
      setStore((prev) => (prev ? { ...prev, contributions: [item, ...prev.contributions] } : prev));
    },
    []
  );

  const handleAcceptContribution = useCallback(
    (
      contribId: string,
      edited: { title: string; body: string; caption?: string },
      targetPageId: string
    ) => {
      setStore((prev) => {
        if (!prev) return prev;
        const contrib = prev.contributions.find((c) => c.id === contribId);
        if (!contrib) return prev;

        const now = new Date().toISOString();
        const nextBooks = prev.books.map((b) => {
          if (b.id !== contrib.bookId) return b;
          return {
            ...b,
            updatedAt: now,
            pages: b.pages.map((pg) => {
              if (pg.id !== targetPageId) return pg;
              const maxZ = pg.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 1);
              const addedElements = buildElementsFromContribution(contrib, edited, maxZ);
              return {
                ...pg,
                updatedAt: now,
                elements: [...pg.elements, ...addedElements],
              };
            }),
          };
        });

        return {
          ...prev,
          books: nextBooks,
          contributions: prev.contributions.map((c) =>
            c.id === contribId
              ? { ...c, status: 'accepted', reviewedAt: now }
              : c
          ),
          lastSavedAt: now,
        };
      });
    },
    []
  );

  const handleRejectContribution = useCallback((contribId: string) => {
    const now = new Date().toISOString();
    setStore((prev) =>
      prev
        ? {
            ...prev,
            contributions: prev.contributions.map((c) =>
              c.id === contribId ? { ...c, status: 'rejected', reviewedAt: now } : c
            ),
            lastSavedAt: now,
          }
        : prev
    );
  }, []);

  const handleRequestChanges = useCallback((contribId: string, feedback: string) => {
    const now = new Date().toISOString();
    setStore((prev) =>
      prev
        ? {
            ...prev,
            contributions: prev.contributions.map((c) =>
              c.id === contribId
                ? {
                    ...c,
                    status: 'changes-requested',
                    ownerFeedback: feedback,
                    reviewedAt: now,
                  }
                : c
            ),
            lastSavedAt: now,
          }
        : prev
    );
  }, []);

  const handleInsertAssetToBook = useCallback(
    (bookId: string, partialEl: Omit<ScrapbookElement, 'id' | 'zIndex'>) => {
      const now = new Date().toISOString();
      setStore((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          books: prev.books.map((b) => {
            if (b.id !== bookId || b.pages.length === 0) return b;
            const firstPage = b.pages[0];
            const maxZ = firstPage.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 1);
            const newEl: ScrapbookElement = {
              ...partialEl,
              id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              zIndex: maxZ + 1,
            };
            return {
              ...b,
              updatedAt: now,
              pages: b.pages.map((pg, idx) =>
                idx === 0 ? { ...pg, elements: [...pg.elements, newEl], updatedAt: now } : pg
              ),
            };
          }),
          lastSavedAt: now,
        };
      });
    },
    []
  );

  if (!store) {
    return (
      <div className="min-h-screen bg-linen-grain flex items-center justify-center p-6">
        <div className="text-center stationery-card px-10 py-8 rounded-2xl border border-[#633F34]/18">
          <div className="w-11 h-11 rounded-xl bg-[#5B0435] border border-[#EDA062]/50 text-[#FBF4EC] font-serif-display text-xl font-semibold flex items-center justify-center mx-auto mb-3 shadow-sm">
            Ep
          </div>
          <h1 className="font-serif-display text-3xl font-semibold text-[#5B0435]">Everpages</h1>
          <p className="font-handwritten text-2xl text-[#633F34] mt-1">Opening your bookshelf...</p>
        </div>
      </div>
    );
  }

  const editingBook = editingBookId ? store.books.find((b) => b.id === editingBookId) ?? null : null;
  const readingBook = readingState ? store.books.find((b) => b.id === readingState.bookId) ?? null : null;
  const pendingCount = store.contributions.filter((c) => c.status === 'pending').length;
  const familyTreeEnabled = store.settings.familyTreeEnabled ?? true;

  return (
    <SpotifyRadioProvider>
    <div className="min-h-screen bg-linen-grain text-[#633F34] flex flex-col md:flex-row">
      {/* Full-Screen Reading Mode Overlay */}
      {readingBook && (
        <ReadingMode
          book={readingBook}
          initialPageIndex={readingState?.initialPageIndex}
          onClose={() => setReadingState(null)}
        />
      )}

      {/* Scrapbook Editor View (Full Workspace) */}
      {editingBook ? (
        <div className="flex-1 min-w-0">
          <ScrapbookEditor
            book={editingBook}
            keepsakes={store.keepsakes}
            musicMemories={store.musicMemories}
            customPalettes={store.customPalettes}
            savedDesigns={store.savedDesigns}
            activeSeason={store.settings.activeSeason}
            onChangeSeason={(season: SeasonName) => handleUpdateSettings({ activeSeason: season })}
            onSaveCustomPalettes={handleSaveCustomPalettes}
            onSaveDesigns={handleSaveDesigns}
            saveStatus={saveStatus}
            onBackToShelf={() => setEditingBookId(null)}
            onUpdateBook={handleUpdateBook}
            onOpenReader={(bookId, initialPageIndex) => setReadingState({ bookId, initialPageIndex })}
            onOpenRadio={() => {
              setEditingBookId(null);
              setActiveSection('radio');
            }}
          />
        </div>
      ) : (
        <>
          <Sidebar
            activeSection={activeSection}
            onSelectSection={(section) => {
              setActiveSection(section);
              setEditingBookId(null);
            }}
            pendingContributionsCount={pendingCount}
            familyTreeEnabled={familyTreeEnabled}
            saveStatus={saveStatus}
            lastSavedAt={store.lastSavedAt}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            {(activeSection === 'home' || activeSection === 'books') && (
              <BookshelfView
                books={store.books}
                customPalettes={store.customPalettes}
                savedDesigns={store.savedDesigns}
                memoryJar={store.memoryJar}
                littleDetails={store.littleDetails}
                spokenQuotes={store.spokenQuotes}
                keepsakes={store.keepsakes}
                futureLetters={store.futureLetters}
                familyMembers={store.familyMembers}
                subtleSurprisesEnabled={store.settings.subtleSurprisesEnabled ?? true}
                todaysCornerEnabled={store.settings.todaysCornerEnabled ?? true}
                activeSeason={store.settings.activeSeason}
                seasonalSuggestionEnabled={store.settings.seasonalSuggestionEnabled ?? true}
                onChangeSeason={(season: SeasonName) => handleUpdateSettings({ activeSeason: season })}
                mode={activeSection}
                ownerName={store.settings.ownerName}
                onOpenEditor={(bookId) => setEditingBookId(bookId)}
                onOpenReader={(bookId, initialPageIndex) => setReadingState({ bookId, initialPageIndex })}
                onCreateBook={handleCreateBook}
                onUpdateBook={handleUpdateBook}
                onDuplicateBook={handleDuplicateBook}
                onDeleteBook={handleDeleteBook}
                onNavigate={(sec) => setActiveSection(sec)}
              />
            )}

            {activeSection === 'readingroom' && (
              <ReadingRoomView
                books={store.readingBooks}
                collections={store.readingCollections}
                bookOfTheMonthId={store.bookOfTheMonthId}
                ownerName={store.settings.ownerName}
                scrapbooks={store.books}
                onSaveBooks={handleSaveReadingBooks}
                onSaveCollections={handleSaveReadingCollections}
                onSetBookOfTheMonth={handleSetBookOfTheMonth}
                onPlaceQuoteInScrapbook={handlePlaceElementInBookPage}
              />
            )}

            {activeSection === 'quotes' && (
              <ThingsPeopleSaidView
                quotes={store.spokenQuotes}
                books={store.books}
                onSaveQuotes={handleSaveSpokenQuotes}
                onPlaceQuoteInBook={handlePlaceElementInBookPage}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
              />
            )}

            {activeSection === 'keepsakes' && (
              <KeepsakeDrawerView
                keepsakes={store.keepsakes}
                books={store.books}
                onSaveKeepsakes={handleSaveKeepsakes}
                onPlaceKeepsakeInBook={handlePlaceElementInBookPage}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
              />
            )}

            {activeSection === 'collections' && (
              <MemoryCollectionsView
                store={store}
                onSaveCollections={handleSaveMemoryCollections}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
                onNavigate={(sec) => setActiveSection(sec)}
              />
            )}

            {activeSection === 'connections' && (
              <MemoryConnectionsView
                store={store}
                onSaveConnections={handleSaveMemoryConnections}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
                onNavigate={(sec) => setActiveSection(sec)}
              />
            )}

            {activeSection === 'radio' && (
              <EverpagesRadioView
                books={store.books}
                musicMemories={store.musicMemories}
                musicCollections={store.musicCollections}
                onSaveMusicMemories={handleSaveMusicMemories}
                onSaveMusicCollections={handleSaveMusicCollections}
                onPlaceMusicInBookPage={handlePlaceElementInBookPage}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
              />
            )}

            {activeSection === 'search' && (
              <UniversalSearchView
                store={store}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
                onOpenEditor={(bookId) => setEditingBookId(bookId)}
                onNavigate={(sec) => setActiveSection(sec)}
              />
            )}

            {activeSection === 'diary' && (
              <SecretDiaryView
                entries={store.diaryEntries}
                settings={store.settings}
                onSaveEntries={handleSaveDiaryEntries}
                onUpdateSettings={handleUpdateSettings}
              />
            )}

            {activeSection === 'jar' && (
              <MemoryJarView notes={store.memoryJar} onSaveNotes={handleSaveMemoryJar} />
            )}

            {activeSection === 'letters' && (
              <FutureLettersView
                letters={store.futureLetters}
                onSaveLetters={handleSaveFutureLetters}
              />
            )}

            {activeSection === 'details' && (
              <LittleDetailsView
                details={store.littleDetails}
                onSaveDetails={handleSaveLittleDetails}
              />
            )}

            {activeSection === 'timemachine' && (
              <TimeMachineView
                store={store}
                onOpenPageInEditor={(bookId) => setEditingBookId(bookId)}
                onOpenPageInReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
              />
            )}

            {activeSection === 'contributions' && (
              <ContributionsView
                books={store.books}
                invites={store.invites}
                contributions={store.contributions}
                onToggleBookContributions={handleToggleBookContributions}
                onCreateInvite={handleCreateInvite}
                onRevokeInvite={handleRevokeInvite}
                onSubmitDemoContribution={handleSubmitDemoContribution}
                onAcceptContribution={handleAcceptContribution}
                onRejectContribution={handleRejectContribution}
                onRequestChanges={handleRequestChanges}
              />
            )}

            {activeSection === 'constellations' && (
              <MemoryConstellationView
                constellations={store.constellations}
                stars={store.constellationStars}
                books={store.books}
                onSaveConstellations={handleSaveConstellations}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
              />
            )}

            {activeSection === 'map' && (
              <MemoryMapView
                places={store.memoryPlaces}
                books={store.books}
                onSavePlaces={handleSaveMemoryPlaces}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
              />
            )}

            {activeSection === 'family' && familyTreeEnabled && (
              <FamilyTreeView
                members={store.familyMembers}
                books={store.books}
                onSaveMembers={handleSaveFamilyMembers}
                onOpenReader={(bookId, pageIndex) =>
                  setReadingState({ bookId, initialPageIndex: pageIndex })
                }
              />
            )}

            {activeSection === 'ceremony' && (
              <AnnualCeremonyView
                store={store}
                onCreateYearbookBook={handleCreateBook}
              />
            )}

            {activeSection === 'stickers' && (
              <StickerLibraryView books={store.books} onInsertAssetToBook={handleInsertAssetToBook} />
            )}

            {activeSection === 'settings' && (
              <SettingsView
                store={store}
                onUpdateSettings={handleUpdateSettings}
                onImportStore={(imported) => setStore(imported)}
                onResetSampleData={() => setStore(createSeedStore())}
              />
            )}
          </div>
        </>
      )}

      <MiniRecordPlayer
        isEditingScrapbook={Boolean(editingBook)}
        isOnRadioPage={!editingBook && activeSection === 'radio'}
        onExpandToRadio={() => {
          setEditingBookId(null);
          setActiveSection('radio');
        }}
      />
    </div>
    </SpotifyRadioProvider>
  );
}

export default App;
