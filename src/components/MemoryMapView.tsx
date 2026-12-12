import React, { useState } from 'react';
import { BookOpen, Compass, ImagePlus, MapPin, Plus, Trash2, X } from 'lucide-react';
import { MemoryPlace, PlaceMemory, ScrapbookBook } from '../types/scrapbook';
import { PALETTE_ACCENT_SWATCHES, isColorDark } from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface MemoryMapViewProps {
  places: MemoryPlace[];
  books: ScrapbookBook[];
  onSavePlaces: (places: MemoryPlace[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

const PIN_COLORS = PALETTE_ACCENT_SWATCHES;

export const MemoryMapView: React.FC<MemoryMapViewProps> = ({
  places,
  books,
  onSavePlaces,
  onOpenReader,
}) => {
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(places[0]?.id ?? '');
  const [placingMode, setPlacingMode] = useState(false);
  const [pendingCoords, setPendingCoords] = useState<{ x: number; y: number } | null>(null);

  const [placeName, setPlaceName] = useState('');
  const [placeRegion, setPlaceRegion] = useState('');
  const [pinColor, setPinColor] = useState(PIN_COLORS[0].value);

  const [showAddStory, setShowAddStory] = useState(false);
  const [storyTitle, setStoryTitle] = useState('');
  const [storyText, setStoryText] = useState('');
  const [storyDate, setStoryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [storyPeople, setStoryPeople] = useState('');
  const [storyPhotos, setStoryPhotos] = useState<string[]>([]);
  const [storyBookId, setStoryBookId] = useState('');

  const activePlace = places.find((p) => p.id === selectedPlaceId) ?? places[0] ?? null;

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!placingMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(12, Math.min(88, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    setPendingCoords({ x, y });
  };

  const handleCreatePlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeName.trim()) return;
    const coords = pendingCoords ?? { x: 45, y: 50 };
    const created: MemoryPlace = {
      id: `place_${Date.now()}`,
      name: placeName.trim(),
      region: placeRegion.trim() || 'Saved Place',
      x: coords.x,
      y: coords.y,
      pinColor,
      memories: [],
    };
    onSavePlaces([...places, created]);
    setSelectedPlaceId(created.id);
    setPlaceName('');
    setPlaceRegion('');
    setPendingCoords(null);
    setPlacingMode(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files).filter((f) => f.type.startsWith('image/'));
    const added: string[] = [];
    for (const f of files) added.push(await readAndOptimizeImageFile(f, 1000));
    setStoryPhotos((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleAddStoryToPlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlace || !storyTitle.trim()) return;
    const mem: PlaceMemory = {
      id: `pm_${Date.now()}`,
      title: storyTitle.trim(),
      story: storyText.trim(),
      dateISO: storyDate,
      people: storyPeople
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean),
      photos: storyPhotos,
      linkedBookId: storyBookId || undefined,
    };
    onSavePlaces(
      places.map((p) =>
        p.id === activePlace.id ? { ...p, memories: [mem, ...p.memories] } : p
      )
    );
    setStoryTitle('');
    setStoryText('');
    setStoryPeople('');
    setStoryPhotos([]);
    setShowAddStory(false);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full space-y-6">
      <header className="pb-5 border-b border-[#633F34]/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Illustrated Atlas of Meaningful Places</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Memory Map
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2">
            Pin meaningful corners of your world and attach stories, dates, people, and photographs to each place.
          </p>
        </div>

        <button
          onClick={() => {
            setPlacingMode((v) => !v);
            setPendingCoords(null);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-xl hover:bg-[#49032B] cursor-pointer shrink-0 whitespace-nowrap shadow-xs"
        >
          <Plus className="w-4 h-4 text-[#EDA062]" />
          <span>{placingMode ? 'Cancel Pin' : 'Add Place Pin'}</span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Illustrated Antique Parchment Map */}
        <div className="lg:col-span-7 space-y-3">
          <div
            onClick={handleMapClick}
            className={`relative w-full aspect-[4/3] rounded-2xl border-2 border-[#633F34]/35 bg-[#EEDCC5] overflow-hidden shadow-lg paper-fiber-overlay ${
              placingMode ? 'cursor-crosshair' : ''
            }`}
          >
            {/* Double antique cartographic frame border */}
            <div className="absolute inset-2.5 border border-[#633F34]/25 rounded-xl pointer-events-none z-10" />

            {/* Hand-illustrated SVG atlas topography */}
            <svg viewBox="0 0 800 600" className="w-full h-full pointer-events-none">
              <defs>
                <pattern id="atlasGrid" width="80" height="80" patternUnits="userSpaceOnUse">
                  <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#633F34" strokeOpacity="0.1" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="800" height="600" fill="url(#atlasGrid)" />
              {/* Warm sunlit bay & coastline shapes */}
              <path
                d="M0,360 C120,340 160,410 250,430 C320,445 360,520 390,600 L0,600 Z"
                fill="#E0AE7F"
                fillOpacity="0.32"
              />
              <path
                d="M190,110 C280,80 430,70 540,130 C640,185 710,270 670,380 C630,480 480,500 370,430 C270,365 140,260 190,110 Z"
                fill="#FBF4EC"
                fillOpacity="0.58"
                stroke="#A4524C"
                strokeOpacity="0.28"
                strokeWidth="2"
              />
              {/* Rolling hills & forest groves */}
              <path d="M470,190 Q520,155 570,190 Q620,160 660,195" fill="none" stroke="#633F34" strokeWidth="2.2" opacity="0.4" />
              <path d="M290,260 Q335,230 380,260" fill="none" stroke="#633F34" strokeWidth="1.8" opacity="0.35" />
              <path d="M230,380 C340,340 440,330 560,240" fill="none" stroke="#A4524C" strokeWidth="1.8" strokeDasharray="6 6" opacity="0.5" />
              {/* Compass Rose */}
              <g transform="translate(715, 88)" opacity="0.8">
                <circle cx="0" cy="0" r="28" fill="#FBF4EC" fillOpacity="0.45" stroke="#633F34" strokeWidth="1.2" />
                <polygon points="0,-24 5,0 0,-4 -5,0" fill="#5B0435" />
                <polygon points="0,24 5,0 0,4 -5,0" fill="#EDA062" />
                <text x="0" y="-31" textAnchor="middle" fontSize="10" fill="#5B0435" fontFamily="Fraunces, serif">
                  N
                </text>
              </g>
            </svg>

            {/* Place Pins */}
            {places.map((place) => {
              const active = activePlace?.id === place.id;
              return (
                <button
                  key={place.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPlaceId(place.id);
                  }}
                  style={{ left: `${place.x}%`, top: `${place.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-full group cursor-pointer transition-transform ${
                    active ? 'scale-115 z-20' : 'hover:scale-110 z-10'
                  }`}
                >
                  <div className="flex flex-col items-center">
                    <span className="px-2 py-0.5 rounded bg-[#FBF4EC]/95 border border-[#633F34]/35 text-[11px] font-medium text-[#5B0435] shadow-xs whitespace-nowrap mb-1">
                      {place.name}
                    </span>
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shadow-md border-2 border-[#FBF4EC] ${
                        isColorDark(place.pinColor) ? 'text-[#FBF4EC]' : 'text-[#5B0435]'
                      }`}
                      style={{ backgroundColor: place.pinColor }}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </button>
              );
            })}

            {pendingCoords && (
              <div
                style={{ left: `${pendingCoords.x}%`, top: `${pendingCoords.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#5B0435] border-2 border-[#EDA062] animate-bounce pointer-events-none"
              />
            )}
          </div>

          {placingMode && (
            <form
              onSubmit={handleCreatePlace}
              className="stationery-card rounded-2xl p-4 space-y-3 text-xs"
            >
              <p className="font-medium text-[#5B0435]">
                {pendingCoords
                  ? `Pin placed at (${pendingCoords.x}%, ${pendingCoords.y}%). Name this location:`
                  : 'Click anywhere on the illustrated map above to position your pin.'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={placeName}
                  onChange={(e) => setPlaceName(e.target.value)}
                  placeholder="Place name (e.g., Kyoto Bamboo Path)"
                  className="px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
                <input
                  type="text"
                  value={placeRegion}
                  onChange={(e) => setPlaceRegion(e.target.value)}
                  placeholder="Region / City"
                  className="px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {PIN_COLORS.map((swatch) => (
                    <button
                      type="button"
                      key={swatch.value}
                      title={swatch.label}
                      onClick={() => setPinColor(swatch.value)}
                      style={{ backgroundColor: swatch.value }}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                        pinColor === swatch.value
                          ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                          : 'border-white hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer shrink-0"
                >
                  Save Place
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right Place Memory Collection */}
        <aside className="lg:col-span-5 stationery-card rounded-2xl p-6 space-y-5">
          {!activePlace ? (
            <div className="text-center py-10">
              <Compass className="w-8 h-8 text-[#A4524C] mx-auto mb-2" />
              <p className="font-serif-display text-lg text-[#5B0435]">Select a pin on the map</p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#633F34]/15">
                <div>
                  <span className="text-xs text-[#A4524C] font-medium">{activePlace.region}</span>
                  <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                    {activePlace.name}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setShowAddStory(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    + Add Memory
                  </button>
                  <button
                    onClick={() => {
                      const next = places.filter((p) => p.id !== activePlace.id);
                      onSavePlaces(next);
                      setSelectedPlaceId(next[0]?.id ?? '');
                    }}
                    className="p-1.5 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] cursor-pointer"
                    title="Delete place"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {activePlace.memories.length === 0 ? (
                <p className="text-xs text-[#633F34]/80 py-6 text-center">
                  No stories attached to this place yet. Click “+ Add Memory” to begin its collection.
                </p>
              ) : (
                <div className="space-y-4">
                  {activePlace.memories.map((m) => (
                    <article
                      key={m.id}
                      className="p-4 bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl space-y-2.5 shadow-xs"
                    >
                      <div className="text-[11px] text-[#A4524C] tabular-nums">
                        {m.dateISO}
                        {m.people.length > 0 && ` · with ${m.people.join(', ')}`}
                      </div>
                      <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">{m.title}</h3>
                      <p className="text-xs text-[#633F34] leading-relaxed">{m.story}</p>
                      {m.photos.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          {m.photos.map((src, i) => (
                            <div key={i} className="photo-gloss-sheen rounded-lg overflow-hidden border border-[#633F34]/15">
                              <img
                                src={src}
                                alt={m.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-24 object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      {m.linkedBookId && (
                        <button
                          onClick={() => onOpenReader(m.linkedBookId!, 0)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B0435] hover:underline cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#A4524C]" />
                          <span>Open Linked Scrapbook</span>
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </aside>
      </div>

      {/* Add Story to Place Modal */}
      {showAddStory && activePlace && (
        <div className="fixed inset-0 z-50 bg-[#230916]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="stationery-card rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                Add Memory to {activePlace.name}
              </h2>
              <button onClick={() => setShowAddStory(false)} className="text-[#633F34] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddStoryToPlace} className="space-y-3 mt-4 text-xs">
              <input
                type="text"
                required
                value={storyTitle}
                onChange={(e) => setStoryTitle(e.target.value)}
                placeholder="Memory title..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
              />
              <textarea
                rows={3}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder="What happened here?"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={storyDate}
                  onChange={(e) => setStoryDate(e.target.value)}
                  className="px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
                <input
                  type="text"
                  value={storyPeople}
                  onChange={(e) => setStoryPeople(e.target.value)}
                  placeholder="People (comma-separated)"
                  className="px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
              </div>
              <select
                value={storyBookId}
                onChange={(e) => setStoryBookId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              >
                <option value="">Link to a scrapbook (optional)</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg cursor-pointer text-[#5B0435] hover:bg-[#F3E2CE]">
                <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                <span>Add Photographs ({storyPhotos.length})</span>
                <input type="file" multiple accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>

              {storyPhotos.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {storyPhotos.map((src, idx) => (
                    <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#633F34]/20 shrink-0">
                      <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setStoryPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 bg-[#5B0435]/85 text-white rounded-full p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <AestheticPhotoPicker
                selected={storyPhotos}
                onSelect={(src) =>
                  setStoryPhotos((prev) =>
                    prev.includes(src) ? prev.filter((p) => p !== src) : [...prev, src]
                  )
                }
                buttonLabel="Choose Aesthetic Picture"
                gridCols={4}
                maxHeightClass="max-h-44"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddStory(false)} className="px-3 py-2 text-[#633F34] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer">
                  Save to Place
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
