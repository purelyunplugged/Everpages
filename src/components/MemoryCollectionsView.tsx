import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Edit3,
  FolderHeart,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  EverpagesStore,
  MemoryCollection,
  MemoryCollectionItemRef,
  MemoryNodeType,
  PrivacyLevel,
} from '../types/scrapbook';
import { readAndOptimizeImageFile } from '../utils/storage';
import { PrivacyIndicator } from './PrivacyBadge';
import { NavSection } from './Sidebar';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface MemoryCollectionsViewProps {
  store: EverpagesStore;
  onSaveCollections: (collections: MemoryCollection[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
  onNavigate: (section: NavSection) => void;
}

const COLLECTION_COVERS = [
  { name: 'Crimson Violet', color: '#5B0435', accent: '#EDA062' },
  { name: 'Deep Wine', color: '#3E0524', accent: '#F3E2CE' },
  { name: 'Velvet Mulberry', color: '#74184A', accent: '#F7E9D7' },
  { name: 'Terracotta Clay', color: '#A4524C', accent: '#FBF4EC' },
  { name: 'Rust Garnet', color: '#843B37', accent: '#F3E2CE' },
  { name: 'Spiced Clay', color: '#B96452', accent: '#FBF4EC' },
  { name: 'Burnished Copper', color: '#C67C46', accent: '#FBF4EC' },
  { name: 'Sandy Brown', color: '#EDA062', accent: '#5B0435' },
  { name: 'Amber Ochre', color: '#D58648', accent: '#3D211B' },
  { name: 'Sandy Clay', color: '#E0AE7F', accent: '#472A22' },
  { name: 'Chocolate Plum', color: '#633F34', accent: '#FBF4EC' },
  { name: 'Roasted Espresso', color: '#472A22', accent: '#E0AE7F' },
  { name: 'Antique Sand', color: '#F3E2CE', accent: '#5B0435' },
];

const SUGGESTED_TITLES = [
  'The people I love',
  'Childhood memories',
  'Our family traditions',
  'My favourite summers',
  'Little things that made me happy',
  'Things I never want to forget',
];

export const MemoryCollectionsView: React.FC<MemoryCollectionsViewProps> = ({
  store,
  onSaveCollections,
  onOpenReader,
  onNavigate,
}) => {
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCol, setEditingCol] = useState<MemoryCollection | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverColor, setCoverColor] = useState(COLLECTION_COVERS[0].color);
  const [coverAccent, setCoverAccent] = useState(COLLECTION_COVERS[0].accent);
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [privacy, setPrivacy] = useState<PrivacyLevel>('shared');

  const [addItemModalOpen, setAddItemModalOpen] = useState(false);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');

  const collections = store.memoryCollections;
  const activeCollection = collections.find((c) => c.id === activeCollectionId) ?? null;

  // Build available items across Everpages (excluding private diary/books)
  const availableItems = useMemo<MemoryCollectionItemRef[]>(() => {
    const pool: MemoryCollectionItemRef[] = [];

    store.books
      .filter((b) => b.privacy !== 'private')
      .forEach((book) => {
        book.pages
          .filter((pg) => pg.privacy !== 'private')
          .forEach((pg, pageIdx) => {
            const firstPhoto = pg.elements.find((e) => e.type === 'photo' && e.src);
            pool.push({
              id: `ref-pg-${pg.id}`,
              type: 'page',
              refId: `${book.id}::${pg.id}`,
              title: `${book.title} — ${pg.title}`,
              subtitle: 'Scrapbook spread',
              imageSrc: firstPhoto?.src || book.coverImage,
              bookId: book.id,
              pageIndex: pageIdx,
            });
          });
      });

    store.spokenQuotes
      .filter((q) => q.privacy !== 'private')
      .forEach((q) => {
        pool.push({
          id: `ref-q-${q.id}`,
          type: 'quote',
          refId: q.id,
          title: `${q.speaker}: “${q.quote.slice(0, 56)}${q.quote.length > 56 ? '…' : ''}”`,
          subtitle: `Quote · ${q.dateISO}`,
          imageSrc: q.photoSrc,
        });
      });

    store.keepsakes
      .filter((k) => k.privacy !== 'private')
      .forEach((k) => {
        pool.push({
          id: `ref-k-${k.id}`,
          type: 'keepsake',
          refId: k.id,
          title: k.title,
          subtitle: `${k.category} · ${k.dateISO}`,
          imageSrc: k.photoSrc,
        });
      });

    store.memoryJar.forEach((j) => {
      pool.push({
        id: `ref-j-${j.id}`,
        type: 'jar',
        refId: j.id,
        title: j.text.slice(0, 64) + (j.text.length > 64 ? '…' : ''),
        subtitle: `Memory Jar · ${j.category}`,
        imageSrc: j.photoSrc,
      });
    });

    store.futureLetters.forEach((l) => {
      pool.push({
        id: `ref-l-${l.id}`,
        type: 'letter',
        refId: l.id,
        title: l.title,
        subtitle: `Letter to ${l.recipientName}`,
      });
    });

    return pool;
  }, [store]);

  const openCreateModal = () => {
    setEditingCol(null);
    setTitle('');
    setDescription('');
    setCoverColor(COLLECTION_COVERS[0].color);
    setCoverAccent(COLLECTION_COVERS[0].accent);
    setCoverImage(undefined);
    setPrivacy('shared');
    setModalOpen(true);
  };

  const openEditModal = (col: MemoryCollection) => {
    setEditingCol(col);
    setTitle(col.title);
    setDescription(col.description);
    setCoverColor(col.coverColor);
    setCoverAccent(col.coverAccent);
    setCoverImage(col.coverImage);
    setPrivacy(col.privacy);
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const optimized = await readAndOptimizeImageFile(file, 1000);
    setCoverImage(optimized);
    e.target.value = '';
  };

  const handleSaveCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingCol) {
      onSaveCollections(
        collections.map((c) =>
          c.id === editingCol.id
            ? {
                ...c,
                title: title.trim(),
                description: description.trim(),
                coverColor,
                coverAccent,
                coverImage,
                privacy,
              }
            : c
        )
      );
    } else {
      const created: MemoryCollection = {
        id: `col_${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        coverColor,
        coverAccent,
        coverImage,
        privacy,
        items: [],
        createdAt: new Date().toISOString(),
      };
      onSaveCollections([created, ...collections]);
      setActiveCollectionId(created.id);
    }
    setModalOpen(false);
  };

  const handleDeleteCollection = (id: string) => {
    onSaveCollections(collections.filter((c) => c.id !== id));
    if (activeCollectionId === id) setActiveCollectionId(null);
  };

  const handleAddItemToActive = () => {
    if (!activeCollection || !selectedCandidateId) return;
    const chosen = availableItems.find((i) => i.id === selectedCandidateId);
    if (!chosen) return;
    const already = activeCollection.items.some((i) => i.refId === chosen.refId);
    if (already) {
      setAddItemModalOpen(false);
      return;
    }
    const newItem: MemoryCollectionItemRef = {
      ...chosen,
      id: `ci_${Date.now()}`,
    };
    onSaveCollections(
      collections.map((c) =>
        c.id === activeCollection.id ? { ...c, items: [...c.items, newItem] } : c
      )
    );
    setAddItemModalOpen(false);
  };

  const handleRemoveItem = (colId: string, itemId: string) => {
    onSaveCollections(
      collections.map((c) =>
        c.id === colId ? { ...c, items: c.items.filter((i) => i.id !== itemId) } : c
      )
    );
  };

  const openCollectionItem = (item: MemoryCollectionItemRef) => {
    if (item.bookId) {
      onOpenReader(item.bookId, item.pageIndex ?? 0);
      return;
    }
    const navMap: Partial<Record<MemoryNodeType, NavSection>> = {
      quote: 'quotes',
      keepsake: 'keepsakes',
      jar: 'jar',
      letter: 'letters',
      location: 'map',
      person: 'family',
    };
    onNavigate(navMap[item.type] ?? 'books');
  };

  if (activeCollection) {
    return (
      <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveCollectionId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B0435] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Collections</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEditModal(activeCollection)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5E6D4] text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Customize Cover</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCandidateId(availableItems[0]?.id ?? '');
                setAddItemModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Memory</span>
            </button>
          </div>
        </div>

        {/* Collection Hero */}
        <div
          className="rounded-2xl p-6 sm:p-8 border border-[#633F34]/20 shadow-md flex flex-col sm:flex-row gap-6 items-center"
          style={{ backgroundColor: activeCollection.coverColor }}
        >
          {activeCollection.coverImage && (
            <div className="w-40 h-32 bg-white p-2 pb-4 shadow-md shrink-0 -rotate-2">
              <img
                src={activeCollection.coverImage}
                alt={activeCollection.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="bg-[#FBF4EC]/94 border border-[#633F34]/20 rounded-xl p-5 flex-1 w-full">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A4524C]">
                Themed Collection · {activeCollection.items.length} pieces
              </span>
              <PrivacyIndicator privacy={activeCollection.privacy} />
            </div>
            <h1 className="font-serif-display text-3xl font-semibold text-[#5B0435]">
              {activeCollection.title}
            </h1>
            {activeCollection.description && (
              <p className="text-sm text-[#633F34] mt-1.5 leading-relaxed">
                {activeCollection.description}
              </p>
            )}
          </div>
        </div>

        {/* Curated Pieces Grid */}
        {activeCollection.items.length === 0 ? (
          <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-12 text-center max-w-lg mx-auto">
            <FolderHeart className="w-9 h-9 text-[#A4524C] mx-auto mb-3" />
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              This album is waiting for its first keepsakes
            </h2>
            <p className="text-sm text-[#633F34] mt-1.5 mb-4">
              Gather scrapbook spreads, quotes, pressed keepsakes, and letters into this themed collection.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCandidateId(availableItems[0]?.id ?? '');
                setAddItemModalOpen(true);
              }}
              className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
            >
              Add First Memory
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeCollection.items.map((item) => (
              <article
                key={item.id}
                className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3"
              >
                <div>
                  {item.imageSrc && (
                    <div className="bg-white p-1.5 pb-3 border border-[#633F34]/15 shadow-xs mb-3">
                      <img
                        src={item.imageSrc}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-36 object-cover"
                      />
                    </div>
                  )}
                  <p className="text-[11px] font-medium text-[#A4524C] capitalize">
                    {item.subtitle || item.type}
                  </p>
                  <h3 className="font-serif-display text-base font-semibold text-[#5B0435] mt-0.5 leading-snug">
                    {item.title}
                  </h3>
                </div>

                <div className="pt-2.5 border-t border-[#633F34]/12 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => openCollectionItem(item)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B0435] hover:text-[#A4524C] cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open Memory</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(activeCollection.id, item.id)}
                    title="Remove from collection"
                    className="p-1 text-[#A4524C] hover:bg-[#A4524C]/12 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Add Item Picker Modal */}
        {addItemModalOpen && (
          <div
            onClick={() => setAddItemModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#5B0435]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                  Add to “{activeCollection.title}”
                </h3>
                <button onClick={() => setAddItemModalOpen(false)} className="text-[#633F34] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <select
                value={selectedCandidateId}
                onChange={(e) => setSelectedCandidateId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
              >
                {availableItems.map((it) => (
                  <option key={it.id} value={it.id}>
                    [{it.type.toUpperCase()}] {it.title}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddItemModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddItemToActive}
                  className="px-4 py-1.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
                >
                  Add to Collection
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#633F34]/18">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#A4524C]">
            Themed Albums · People, Seasons & Family Traditions
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1 tracking-tight">
            Memory Collections
          </h1>
          <p className="text-sm text-[#633F34] mt-1.5 leading-relaxed">
            Curate heartfelt albums around themes like “The people I love” or “My favourite summers” with photos, quotes, keepsakes, and spreads from across your journals.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-xl hover:bg-[#49032B] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Collection</span>
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
        {collections.map((col) => (
          <article
            key={col.id}
            onClick={() => setActiveCollectionId(col.id)}
            className="group cursor-pointer rounded-2xl overflow-hidden border border-[#633F34]/22 shadow-md hover:shadow-xl transition-all hover:-translate-y-1 flex flex-col justify-between p-5 min-h-[280px]"
            style={{ backgroundColor: col.coverColor }}
          >
            {col.coverImage ? (
              <div className="w-full h-36 bg-white p-1.5 pb-3 shadow-sm -rotate-1 group-hover:rotate-0 transition-transform mb-3">
                <img
                  src={col.coverImage}
                  alt={col.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="h-12" />
            )}

            <div className="bg-[#FBF4EC]/94 border border-[#633F34]/20 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#A4524C] font-medium">
                <span className="tabular-nums">
                  {col.items.length} {col.items.length === 1 ? 'memory' : 'memories'}
                </span>
                <div className="flex items-center gap-1.5">
                  <PrivacyIndicator privacy={col.privacy} />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCollection(col.id);
                    }}
                    title="Delete collection"
                    className="p-1 text-[#A4524C] hover:bg-[#A4524C]/15 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435] leading-snug">
                {col.title}
              </h2>
              {col.description && (
                <p className="text-xs text-[#633F34] line-clamp-2 leading-relaxed">
                  {col.description}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Create / Edit Collection Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#5B0435]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                {editingCol ? 'Customize Collection' : 'Create Memory Collection'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-[#633F34] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCollection} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  Collection Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Our family traditions"
                  className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                />
                {!editingCol && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {SUGGESTED_TITLES.map((sug) => (
                      <button
                        type="button"
                        key={sug}
                        onClick={() => setTitle(sug)}
                        className="px-2 py-0.5 rounded bg-[#F5E6D4] hover:bg-[#EDA062]/40 text-[11px] text-[#5B0435] cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What binds these memories together?"
                  className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1.5">
                  Cover Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLLECTION_COVERS.map((sw) => (
                    <button
                      type="button"
                      key={sw.color}
                      onClick={() => {
                        setCoverColor(sw.color);
                        setCoverAccent(sw.accent);
                      }}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        coverColor === sw.color
                          ? 'border-[#5B0435] bg-[#F5E6D4] font-medium'
                          : 'border-[#633F34]/20 bg-white'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: sw.color }}
                      />
                      <span>{sw.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#633F34]">
                  Cover Photo (optional)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs text-[#5B0435] hover:bg-[#F5E6D4] cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                    <span>{coverImage ? 'Change Cover Photo' : 'Upload Cover Photo'}</span>
                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                  </label>
                  {coverImage && (
                    <>
                      <img
                        src={coverImage}
                        alt="Collection cover"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded object-cover border border-[#633F34]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setCoverImage(undefined)}
                        className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
                <AestheticPhotoPicker
                  selected={coverImage}
                  onSelect={(src) => setCoverImage(src)}
                  onClear={() => setCoverImage(undefined)}
                  buttonLabel="Choose Aesthetic Picture"
                  gridCols={4}
                  maxHeightClass="max-h-44"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#633F34]/15">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 text-xs text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
                >
                  {editingCol ? 'Save Changes' : 'Create Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
