import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calendar,
  Edit3,
  FolderOpen,
  ImagePlus,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  KeepsakeCategory,
  KeepsakeObject,
  PrivacyLevel,
  ScrapbookBook,
  ScrapbookElement,
} from '../types/scrapbook';
import { readAndOptimizeImageFile } from '../utils/storage';
import { PrivacyIndicator } from './PrivacyBadge';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface KeepsakeDrawerViewProps {
  keepsakes: KeepsakeObject[];
  books: ScrapbookBook[];
  onSaveKeepsakes: (keepsakes: KeepsakeObject[]) => void;
  onPlaceKeepsakeInBook: (
    bookId: string,
    pageIndex: number,
    element: Omit<ScrapbookElement, 'id' | 'zIndex'>
  ) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

export const KEEPSAKE_CATEGORIES: KeepsakeCategory[] = [
  'Concert Ticket',
  'Cinema Ticket',
  'Boarding Pass',
  'Restaurant Menu',
  'Postcard',
  'Greeting Card',
  'Handwritten Letter',
  'Receipt',
  'Invitation',
  'Pressed Flower',
  'Little Drawing',
  'Map',
  'Souvenir',
  'Old Photograph',
];

const DEFAULT_COMPARTMENTS = [
  'Tickets & Passes',
  'Letters & Cards',
  'Pressed & Botanical',
  'Menus & Ephemera',
  'Souvenirs & Maps',
];

export const KeepsakeDrawerView: React.FC<KeepsakeDrawerViewProps> = ({
  keepsakes,
  books,
  onSaveKeepsakes,
  onPlaceKeepsakeInBook,
  onOpenReader,
}) => {
  const [selectedCompartment, setSelectedCompartment] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Large inspection modal
  const [inspectItem, setInspectItem] = useState<KeepsakeObject | null>(null);

  // Add / edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KeepsakeObject | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<KeepsakeCategory>('Concert Ticket');
  const [compartment, setCompartment] = useState('Tickets & Passes');
  const [collectionName, setCollectionName] = useState('');
  const [dateISO, setDateISO] = useState(new Date().toISOString().slice(0, 10));
  const [person, setPerson] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photoSrc, setPhotoSrc] = useState<string | undefined>(undefined);
  const [linkedBookId, setLinkedBookId] = useState('');
  const [linkedPageId, setLinkedPageId] = useState('');
  const [privacy, setPrivacy] = useState<PrivacyLevel>('shared');

  // Place on scrapbook page dialog
  const [placingItem, setPlacingItem] = useState<KeepsakeObject | null>(null);
  const [targetBookId, setTargetBookId] = useState('');
  const [targetPageIdx, setTargetPageIdx] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const compartments = useMemo(() => {
    const custom = Array.from(
      new Set([...DEFAULT_COMPARTMENTS, ...keepsakes.map((k) => k.compartment).filter(Boolean)])
    );
    return ['All', ...custom];
  }, [keepsakes]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...keepsakes]
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
      .filter((item) => {
        if (selectedCompartment !== 'All' && item.compartment !== selectedCompartment) return false;
        if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.person ?? '').toLowerCase().includes(q) ||
          (item.location ?? '').toLowerCase().includes(q) ||
          (item.collectionName ?? '').toLowerCase().includes(q)
        );
      });
  }, [keepsakes, selectedCompartment, selectedCategory, searchQuery]);

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setCategory('Concert Ticket');
    setCompartment(selectedCompartment !== 'All' ? selectedCompartment : 'Tickets & Passes');
    setCollectionName('');
    setDateISO(new Date().toISOString().slice(0, 10));
    setPerson('');
    setLocation('');
    setDescription('');
    setPhotoSrc(undefined);
    setLinkedBookId('');
    setLinkedPageId('');
    setPrivacy('shared');
    setModalOpen(true);
  };

  const openEditModal = (item: KeepsakeObject) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setCompartment(item.compartment);
    setCollectionName(item.collectionName ?? '');
    setDateISO(item.dateISO);
    setPerson(item.person ?? '');
    setLocation(item.location ?? '');
    setDescription(item.description);
    setPhotoSrc(item.photoSrc);
    setLinkedBookId(item.linkedBookId ?? '');
    setLinkedPageId(item.linkedPageId ?? '');
    setPrivacy(item.privacy);
    setInspectItem(null);
    setModalOpen(true);
  };

  const handleUploadScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const optimized = await readAndOptimizeImageFile(file, 1200);
    setPhotoSrc(optimized);
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingItem) {
      const updated = keepsakes.map((k) =>
        k.id === editingItem.id
          ? {
              ...k,
              title: title.trim(),
              category,
              compartment: compartment.trim() || 'Tickets & Passes',
              collectionName: collectionName.trim() || undefined,
              dateISO,
              person: person.trim() || undefined,
              location: location.trim() || undefined,
              description: description.trim(),
              photoSrc,
              linkedBookId: linkedBookId || undefined,
              linkedPageId: linkedPageId || undefined,
              privacy,
            }
          : k
      );
      onSaveKeepsakes(updated);
    } else {
      const created: KeepsakeObject = {
        id: `ks_${Date.now()}`,
        title: title.trim(),
        category,
        compartment: compartment.trim() || 'Tickets & Passes',
        collectionName: collectionName.trim() || undefined,
        dateISO,
        person: person.trim() || undefined,
        location: location.trim() || undefined,
        description: description.trim(),
        photoSrc,
        linkedBookId: linkedBookId || undefined,
        linkedPageId: linkedPageId || undefined,
        privacy,
        createdAt: new Date().toISOString(),
      };
      onSaveKeepsakes([created, ...keepsakes]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    onSaveKeepsakes(keepsakes.filter((k) => k.id !== id));
    if (inspectItem?.id === id) setInspectItem(null);
  };

  const openPlaceDialog = (item: KeepsakeObject) => {
    const defaultBook = books.find((b) => b.id === item.linkedBookId) ?? books[0] ?? null;
    if (!defaultBook) return;
    const idx = item.linkedPageId
      ? Math.max(0, defaultBook.pages.findIndex((p) => p.id === item.linkedPageId))
      : 0;
    setPlacingItem(item);
    setTargetBookId(defaultBook.id);
    setTargetPageIdx(idx);
  };

  const confirmPlaceOnPage = () => {
    if (!placingItem || !targetBookId) return;
    const book = books.find((b) => b.id === targetBookId);
    if (!book) return;
    const safeIdx = Math.min(targetPageIdx, Math.max(0, book.pages.length - 1));

    if (placingItem.photoSrc) {
      onPlaceKeepsakeInBook(targetBookId, safeIdx, {
        type: 'photo',
        x: 150 + Math.round(Math.random() * 140),
        y: 160 + Math.round(Math.random() * 140),
        width: 260,
        height: 280,
        rotation: -4 + Math.round(Math.random() * 8),
        locked: false,
        opacity: 1,
        src: placingItem.photoSrc,
        frameStyle: 'torn',
        shadowIntensity: 'lifted',
        caption: `${placingItem.title}${placingItem.dateISO ? ` · ${placingItem.dateISO}` : ''}`,
        dateText: placingItem.dateISO,
        locationText: placingItem.location,
        sourceKeepsakeId: placingItem.id,
      });
    } else {
      onPlaceKeepsakeInBook(targetBookId, safeIdx, {
        type: 'text',
        x: 160 + Math.round(Math.random() * 100),
        y: 210 + Math.round(Math.random() * 150),
        width: 310,
        height: 140,
        rotation: -2 + Math.round(Math.random() * 4),
        locked: false,
        opacity: 1,
        content: `${placingItem.category.toUpperCase()}\n${placingItem.title}\n${placingItem.dateISO}${
          placingItem.location ? ` · ${placingItem.location}` : ''
        }`,
        textVariant: 'typewriter',
        fontFamily: 'typewriter',
        fontSize: 16,
        textColor: '#5B0435',
        boxBgColor: '#F5E6D4',
        textAlign: 'left',
        lineHeight: 1.4,
        sourceKeepsakeId: placingItem.id,
      });
    }

    const pgTitle = book.pages[safeIdx]?.title ?? 'Page 1';
    setPlacingItem(null);
    setToastMsg(`Tucked “${placingItem.title}” onto ${book.title} — ${pgTitle}.`);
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
            Tangible Memorabilia · Tickets, Pressed Flowers & Postcards
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1 tracking-tight">
            My Keepsake Drawer
          </h1>
          <p className="text-sm text-[#633F34] mt-1.5 leading-relaxed">
            A wooden drawer lined with compartments for photographed tickets, menus, letters, and souvenirs—open any object to inspect it or place it directly onto a scrapbook page.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-xl hover:bg-[#49032B] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add Keepsake</span>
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

      {/* Drawer Compartment Tabs */}
      <div className="bg-[#E0AE7F]/45 border border-[#633F34]/20 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {compartments.map((comp) => {
            const active = selectedCompartment === comp;
            const count =
              comp === 'All'
                ? keepsakes.length
                : keepsakes.filter((k) => k.compartment === comp).length;
            return (
              <button
                type="button"
                key={comp}
                onClick={() => setSelectedCompartment(comp)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                    : 'bg-[#FBF4EC] text-[#633F34] hover:bg-[#F5E6D4]'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5 opacity-80" />
                <span>{comp === 'All' ? 'All Compartments' : comp}</span>
                <span className="tabular-nums opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#633F34]/70 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find keepsake..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg text-[#633F34] focus:outline-none focus:border-[#5B0435] w-44"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg text-[#633F34] focus:outline-none focus:border-[#5B0435]"
          >
            <option value="All">All object types</option>
            {KEEPSAKE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Physical Tray Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-12 text-center max-w-lg mx-auto">
          <Archive className="w-10 h-10 text-[#A4524C] mx-auto mb-3" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            This compartment is empty
          </h2>
          <p className="text-sm text-[#633F34] mt-1.5 mb-5">
            Scan or photograph a concert ticket, boarding pass, postcard, menu, or pressed flower to store it in your drawer.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
          >
            Store a Keepsake
          </button>
        </div>
      ) : (
        <div className="bg-walnut-grain p-3 sm:p-4 rounded-2xl shadow-lg border border-[#3E2219]">
          <div className="bg-[#EEDCC5] paper-fiber-overlay border border-[#633F34]/35 rounded-xl p-4 sm:p-5 shadow-inner">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, idx) => {
              const tilt = idx % 2 === 0 ? '-rotate-[0.7deg]' : 'rotate-[0.6deg]';
              return (
                <article
                  key={item.id}
                  onClick={() => setInspectItem(item)}
                  className={`group stationery-card rounded-xl p-4 shadow-md hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-3 ${tilt} hover:rotate-0`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#A4524C] mb-2">
                      <span className="truncate">{item.category}</span>
                      <span className="tabular-nums text-[#633F34]/75 shrink-0">{item.dateISO}</span>
                    </div>

                    {item.photoSrc ? (
                      <div className="bg-[#FFFDF9] p-1.5 pb-2.5 border border-[#633F34]/15 shadow-xs rounded-xs mb-3 photo-gloss-sheen">
                        <img
                          src={item.photoSrc}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-44 object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-36 bg-[#F5E6D4] border border-dashed border-[#633F34]/30 rounded-lg flex flex-col items-center justify-center p-4 text-center mb-3">
                        <Archive className="w-6 h-6 text-[#A4524C] mb-1.5" />
                        <span className="font-typewriter text-xs text-[#5B0435]">{item.category}</span>
                      </div>
                    )}

                    <h2 className="font-serif-display text-lg font-semibold text-[#5B0435] leading-snug group-hover:text-[#A4524C] transition-colors">
                      {item.title}
                    </h2>
                    {item.description && (
                      <p className="text-xs text-[#633F34] mt-1 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-[#633F34]/15 flex items-center justify-between gap-2 text-[11px] text-[#633F34]">
                    <div className="truncate">
                      <span>{item.compartment}</span>
                      {item.collectionName && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{item.collectionName}</span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openPlaceDialog(item);
                      }}
                      className="px-2.5 py-1 bg-[#E0AE7F]/45 hover:bg-[#EDA062]/55 text-[#5B0435] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Place on Page
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* Large Inspection Modal */}
      {inspectItem && (
        <div
          onClick={() => setInspectItem(null)}
          className="fixed inset-0 z-50 bg-[#5B0435]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="stationery-card rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#633F34]/15">
              <div>
                <p className="text-xs font-medium text-[#A4524C]">
                  {inspectItem.category} · {inspectItem.compartment}
                </p>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435] mt-0.5">
                  {inspectItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectItem(null)}
                className="p-1.5 rounded-lg text-[#633F34] hover:bg-[#E0AE7F]/30 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inspectItem.photoSrc && (
              <div className="bg-[#FFFDF9] p-3 pb-5 border border-[#633F34]/20 shadow-md rounded-xs photo-gloss-sheen">
                <img
                  src={inspectItem.photoSrc}
                  alt={inspectItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[420px] object-contain mx-auto"
                />
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#633F34]">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>{inspectItem.dateISO}</span>
                </span>
                {inspectItem.person && (
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>{inspectItem.person}</span>
                  </span>
                )}
                {inspectItem.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>{inspectItem.location}</span>
                  </span>
                )}
                <PrivacyIndicator privacy={inspectItem.privacy} />
              </div>

              {inspectItem.description && (
                <p className="text-sm text-[#3B231E] leading-relaxed bg-[#F5E6D4]/75 border border-[#633F34]/15 rounded-xl p-4">
                  {inspectItem.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#633F34]/15">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(inspectItem)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5E6D4] hover:bg-[#E0AE7F]/50 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(inspectItem.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#A4524C]/15 hover:bg-[#A4524C]/25 text-[#A4524C] text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {inspectItem.linkedBookId && (
                  <button
                    type="button"
                    onClick={() => {
                      const book = books.find((b) => b.id === inspectItem.linkedBookId);
                      const idx = book
                        ? Math.max(0, book.pages.findIndex((p) => p.id === inspectItem.linkedPageId))
                        : 0;
                      setInspectItem(null);
                      onOpenReader(inspectItem.linkedBookId!, idx);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E0AE7F]/45 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open Connected Page</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectItem;
                    setInspectItem(null);
                    openPlaceDialog(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#EDA062]" />
                  <span>Place on Scrapbook Page</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Keepsake Modal */}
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
                {editingItem ? 'Edit Keepsake Object' : 'Add to Keepsake Drawer'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Acoustic Autumn Concert Ticket"
                  className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Object Type
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as KeepsakeCategory)}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                  >
                    {KEEPSAKE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Drawer Compartment
                  </label>
                  <input
                    type="text"
                    list="compartment-suggestions"
                    value={compartment}
                    onChange={(e) => setCompartment(e.target.value)}
                    placeholder="e.g., Tickets & Passes"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                  />
                  <datalist id="compartment-suggestions">
                    {DEFAULT_COMPARTMENTS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">Date</label>
                  <input
                    type="date"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Person (optional)
                  </label>
                  <input
                    type="text"
                    value={person}
                    onChange={(e) => setPerson(e.target.value)}
                    placeholder="e.g., Clara"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#633F34] mb-1">
                    Location (optional)
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Cornwall"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  Collection Label (optional)
                </label>
                <input
                  type="text"
                  value={collectionName}
                  onChange={(e) => setCollectionName(e.target.value)}
                  placeholder="e.g., My favourite summers"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  Description / Memory Story
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Why did you keep this? What happened that day?"
                  className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#633F34]">
                  Upload Photograph or Scan
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs font-medium text-[#5B0435] hover:bg-[#F5E6D4] cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                    <span>{photoSrc ? 'Replace Image' : 'Choose Scan / Photo'}</span>
                    <input type="file" accept="image/*" onChange={handleUploadScan} className="hidden" />
                  </label>
                  {photoSrc && (
                    <>
                      <img
                        src={photoSrc}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 object-cover rounded border border-[#633F34]/25"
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
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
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
                      className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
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
                  {editingItem ? 'Save Changes' : 'Store in Drawer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Place on Scrapbook Page Dialog */}
      {placingItem && (
        <div
          onClick={() => setPlacingItem(null)}
          className="fixed inset-0 z-50 bg-[#5B0435]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                  Place Keepsake on Page
                </h3>
                <p className="text-xs text-[#633F34] mt-0.5">
                  Attach “{placingItem.title}” onto any scrapbook spread.
                </p>
              </div>
              <button onClick={() => setPlacingItem(null)} className="text-[#633F34] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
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
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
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
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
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
                onClick={() => setPlacingItem(null)}
                className="px-3 py-1.5 text-xs text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmPlaceOnPage}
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
