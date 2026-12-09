import React, { useMemo, useState } from 'react';
import { BookOpen, Link2, Plus, Sparkles, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ConstellationGroup, ConstellationStar, ScrapbookBook } from '../types/scrapbook';

interface MemoryConstellationViewProps {
  constellations: ConstellationGroup[];
  stars: ConstellationStar[];
  books: ScrapbookBook[];
  onSaveConstellations: (groups: ConstellationGroup[], stars: ConstellationStar[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

const CONSTELLATION_COLORS = ['#EDA062', '#E0AE7F', '#F2DCDA', '#FBF4EC', '#A4524C'];

export const MemoryConstellationView: React.FC<MemoryConstellationViewProps> = ({
  constellations,
  stars,
  books,
  onSaveConstellations,
  onOpenReader,
}) => {
  const [selectedConstellationId, setSelectedConstellationId] = useState<string>('All');
  const [selectedStarId, setSelectedStarId] = useState<string | null>(stars[0]?.id ?? null);
  const [connectFromStarId, setConnectFromStarId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const [showNewGroup, setShowNewGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupTheme, setGroupTheme] = useState('');
  const [groupColor, setGroupColor] = useState(CONSTELLATION_COLORS[0]);

  const [showNewStar, setShowNewStar] = useState(false);
  const [starTitle, setStarTitle] = useState('');
  const [starNote, setStarNote] = useState('');
  const [starGroupId, setStarGroupId] = useState(constellations[0]?.id ?? '');
  const [starDate, setStarDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [starPerson, setStarPerson] = useState('');
  const [starPlace, setStarPlace] = useState('');
  const [starBookId, setStarBookId] = useState('');
  const [pendingCoords, setPendingCoords] = useState<{ x: number; y: number } | null>(null);

  const visibleConstellations = useMemo(
    () =>
      selectedConstellationId === 'All'
        ? constellations
        : constellations.filter((c) => c.id === selectedConstellationId),
    [constellations, selectedConstellationId]
  );

  const visibleStars = useMemo(
    () =>
      selectedConstellationId === 'All'
        ? stars
        : stars.filter((s) => s.constellationId === selectedConstellationId),
    [stars, selectedConstellationId]
  );

  const selectedStar = stars.find((s) => s.id === selectedStarId) ?? null;

  const handleSkyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!showNewStar) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(10, Math.min(90, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    setPendingCoords({ x, y });
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const created: ConstellationGroup = {
      id: `con_${Date.now()}`,
      name: groupName.trim(),
      theme: groupTheme.trim() || 'Connected memories',
      color: groupColor,
      connections: [],
    };
    onSaveConstellations([...constellations, created], stars);
    setSelectedConstellationId(created.id);
    setStarGroupId(created.id);
    setGroupName('');
    setGroupTheme('');
    setShowNewGroup(false);
  };

  const handleCreateStar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!starTitle.trim() || !starGroupId) return;
    const coords = pendingCoords ?? {
      x: Math.round(16 + Math.random() * 68),
      y: Math.round(16 + Math.random() * 68),
    };
    const created: ConstellationStar = {
      id: `star_${Date.now()}`,
      constellationId: starGroupId,
      title: starTitle.trim(),
      note: starNote.trim(),
      dateISO: starDate,
      person: starPerson.trim() || undefined,
      place: starPlace.trim() || undefined,
      linkedBookId: starBookId || undefined,
      x: coords.x,
      y: coords.y,
      size: 'md',
    };
    onSaveConstellations(constellations, [...stars, created]);
    setSelectedStarId(created.id);
    setStarTitle('');
    setStarNote('');
    setStarPerson('');
    setStarPlace('');
    setPendingCoords(null);
    setShowNewStar(false);
  };

  const handleStarClick = (star: ConstellationStar, e: React.MouseEvent) => {
    e.stopPropagation();
    if (connectFromStarId) {
      if (connectFromStarId !== star.id) {
        const targetGroupId = star.constellationId;
        const updatedGroups = constellations.map((c) => {
          if (c.id !== targetGroupId) return c;
          const exists = c.connections.some(
            ([a, b]) => (a === connectFromStarId && b === star.id) || (a === star.id && b === connectFromStarId)
          );
          if (exists) return c;
          return { ...c, connections: [...c.connections, [connectFromStarId, star.id] as [string, string]] };
        });
        onSaveConstellations(updatedGroups, stars);
      }
      setConnectFromStarId(null);
      setSelectedStarId(star.id);
      return;
    }
    setSelectedStarId(star.id);
  };

  const deleteStar = (starId: string) => {
    const nextStars = stars.filter((s) => s.id !== starId);
    const nextGroups = constellations.map((c) => ({
      ...c,
      connections: c.connections.filter(([a, b]) => a !== starId && b !== starId),
    }));
    onSaveConstellations(nextGroups, nextStars);
    if (selectedStarId === starId) setSelectedStarId(null);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-7xl mx-auto w-full space-y-6">
      <header className="pb-5 border-b border-[#633F34]/15 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Celestial Memory Atlas</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Memory Constellation
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2">
            Connect meaningful photographs, places, and milestones across a quiet night sky.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setShowNewGroup(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EEDCC5] text-[#633F34] border border-[#633F34]/15 hover:bg-[#E0AE7F]/50 cursor-pointer whitespace-nowrap"
          >
            + New Constellation
          </button>
          <button
            onClick={() => {
              setShowNewStar((v) => !v);
              setConnectFromStarId(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>{showNewStar ? 'Cancel Star' : 'Add Memory Star'}</span>
          </button>
        </div>
      </header>

      {/* Filter & Zoom Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedConstellationId('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
              selectedConstellationId === 'All'
                ? 'bg-[#5B0435] text-[#FBF4EC]'
                : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
            }`}
          >
            All Sky ({stars.length})
          </button>
          {constellations.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedConstellationId(c.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                selectedConstellationId === c.id
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: c.color }} />
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[#633F34]">
          <button
            onClick={() => setZoom((z) => Math.max(0.85, Math.round((z - 0.15) * 100) / 100))}
            className="p-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/50 cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.15) * 100) / 100))}
            className="p-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/50 cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {connectFromStarId && (
        <div className="px-4 py-2.5 rounded-xl bg-[#EDA062]/25 border border-[#EDA062]/50 text-xs text-[#5B0435] flex items-center justify-between">
          <span>Click any second star on the sky to connect it into a constellation line.</span>
          <button onClick={() => setConnectFromStarId(null)} className="underline cursor-pointer font-medium">
            Cancel
          </button>
        </div>
      )}

      {/* Interactive Sky + Star Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl overflow-auto border-2 border-[#EDA062]/35 bg-[#1C0613] shadow-2xl">
          <div
            onClick={handleSkyClick}
            className={`relative w-full h-[460px] sm:h-[540px] origin-center transition-transform duration-300 ${
              showNewStar ? 'cursor-crosshair' : ''
            }`}
            style={{
              transform: `scale(${zoom})`,
              backgroundImage:
                'radial-gradient(circle at 28% 25%, rgba(91,4,53,0.52), transparent 55%), radial-gradient(circle at 74% 72%, rgba(237,160,98,0.14), transparent 48%), radial-gradient(circle at 50% 50%, #2B081B 0%, #15050F 100%)',
            }}
          >
            {/* Subtle Antique Brass Astrolabe & Compass Rings */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <circle cx="50" cy="50" r="22" fill="none" stroke="#EDA062" strokeOpacity="0.12" strokeWidth="0.2" strokeDasharray="0.8 0.8" />
              <circle cx="50" cy="50" r="38" fill="none" stroke="#EDA062" strokeOpacity="0.14" strokeWidth="0.25" />
              <circle cx="50" cy="50" r="46" fill="none" stroke="#E0AE7F" strokeOpacity="0.09" strokeWidth="0.18" />
              <line x1="50" y1="2" x2="50" y2="98" stroke="#EDA062" strokeOpacity="0.08" strokeWidth="0.18" />
              <line x1="2" y1="50" x2="98" y2="50" stroke="#EDA062" strokeOpacity="0.08" strokeWidth="0.18" />
            </svg>

            {/* Ambient background star dust */}
            {Array.from({ length: 50 }).map((_, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-[#FBF4EC]/45 animate-pulse pointer-events-none"
                style={{
                  width: i % 4 === 0 ? 2.5 : 1.5,
                  height: i % 4 === 0 ? 2.5 : 1.5,
                  left: `${(i * 37) % 96 + 2}%`,
                  top: `${(i * 53) % 94 + 3}%`,
                  animationDuration: `${2.4 + (i % 5) * 0.7}s`,
                }}
              />
            ))}

            {/* Constellation Connection Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              {visibleConstellations.map((group) =>
                group.connections.map(([idA, idB], idx) => {
                  const sA = visibleStars.find((s) => s.id === idA);
                  const sB = visibleStars.find((s) => s.id === idB);
                  if (!sA || !sB) return null;
                  return (
                    <line
                      key={`${group.id}-${idx}`}
                      x1={sA.x}
                      y1={sA.y}
                      x2={sB.x}
                      y2={sB.y}
                      stroke={group.color}
                      strokeWidth="0.38"
                      strokeOpacity="0.72"
                      strokeDasharray="1.1 0.8"
                    />
                  );
                })
              )}
            </svg>

            {/* Memory Stars */}
            {visibleStars.map((star) => {
              const group = constellations.find((c) => c.id === star.constellationId);
              const isSelected = selectedStarId === star.id;
              const starSize = star.size === 'lg' ? 18 : star.size === 'md' ? 14 : 11;
              return (
                <button
                  key={star.id}
                  onClick={(e) => handleStarClick(star, e)}
                  style={{ left: `${star.x}%`, top: `${star.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none"
                >
                  <span
                    className={`block rounded-full transition-transform group-hover:scale-125 ${
                      isSelected ? 'ring-4 ring-[#EDA062]/45 scale-125' : ''
                    }`}
                    style={{
                      width: starSize,
                      height: starSize,
                      backgroundColor: group?.color ?? '#EDA062',
                      boxShadow: `0 0 18px ${group?.color ?? '#EDA062'}, 0 0 6px #FBF4EC`,
                    }}
                  />
                  <span className="mt-1.5 block text-[10px] text-[#FBF4EC]/90 whitespace-nowrap bg-[#1C0613]/85 border border-[#EDA062]/25 px-1.5 py-0.5 rounded">
                    {star.title}
                  </span>
                </button>
              );
            })}

            {pendingCoords && (
              <span
                style={{ left: `${pendingCoords.x}%`, top: `${pendingCoords.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-[#EDA062] bg-[#EDA062]/40 pointer-events-none"
              />
            )}
          </div>
        </div>

        {/* Right Detail Panel or Add Star Form */}
        <aside className="lg:col-span-4 stationery-card rounded-2xl p-6 space-y-4">
          {showNewStar ? (
            <form onSubmit={handleCreateStar} className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-lg font-semibold text-[#5B0435]">Place a New Star</h2>
                <button type="button" onClick={() => setShowNewStar(false)} className="text-[#633F34] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[#633F34]/80">
                {pendingCoords
                  ? `Selected sky position (${pendingCoords.x}%, ${pendingCoords.y}%).`
                  : 'Click anywhere on the night sky or submit to auto-place.'}
              </p>
              <input
                type="text"
                required
                value={starTitle}
                onChange={(e) => setStarTitle(e.target.value)}
                placeholder="Star memory title..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
              />
              <select
                value={starGroupId}
                onChange={(e) => setStarGroupId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              >
                {constellations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={starNote}
                onChange={(e) => setStarNote(e.target.value)}
                placeholder="Memory description..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={starDate}
                  onChange={(e) => setStarDate(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
                <input
                  type="text"
                  value={starPerson}
                  onChange={(e) => setStarPerson(e.target.value)}
                  placeholder="Person"
                  className="px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                />
              </div>
              <input
                type="text"
                value={starPlace}
                onChange={(e) => setStarPlace(e.target.value)}
                placeholder="Place (optional)"
                className="w-full px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <select
                value={starBookId}
                onChange={(e) => setStarBookId(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              >
                <option value="">Link to a scrapbook (optional)</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer hover:bg-[#49032B]"
              >
                Light Star in Sky
              </button>
            </form>
          ) : selectedStar ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs text-[#A4524C] font-medium">
                    {constellations.find((c) => c.id === selectedStar.constellationId)?.name}
                  </span>
                  <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435] mt-0.5">
                    {selectedStar.title}
                  </h2>
                  <p className="text-xs text-[#633F34]/80 tabular-nums mt-0.5">
                    {[selectedStar.dateISO, selectedStar.person, selectedStar.place].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <button
                  onClick={() => deleteStar(selectedStar.id)}
                  className="p-1.5 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] cursor-pointer"
                  title="Remove star"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {selectedStar.photoSrc && (
                <div className="bg-[#FFFDF9] p-2 pb-4 border border-[#633F34]/20 shadow-xs photo-gloss-sheen">
                  <img
                    src={selectedStar.photoSrc}
                    alt={selectedStar.title}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              )}

              <p className="text-sm text-[#633F34] leading-relaxed">{selectedStar.note}</p>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#633F34]/15">
                <button
                  onClick={() => setConnectFromStarId(selectedStar.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-xs font-medium text-[#633F34] hover:bg-[#E0AE7F]/50 cursor-pointer whitespace-nowrap"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#A4524C]" />
                  <span>Connect to Another Star</span>
                </button>
                {selectedStar.linkedBookId && (
                  <button
                    onClick={() => onOpenReader(selectedStar.linkedBookId!, 0)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-xs font-medium text-[#FBF4EC] cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#EDA062]" />
                    <span>Open Book</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 space-y-2">
              <Sparkles className="w-7 h-7 text-[#A4524C] mx-auto opacity-80" />
              <p className="font-serif-display text-lg text-[#5B0435]">Select any glowing star</p>
              <p className="text-xs text-[#633F34]/80">
                Click a star to read its memory, connect it into a constellation, or jump to its scrapbook page.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* New Constellation Modal */}
      {showNewGroup && (
        <div className="fixed inset-0 z-50 bg-[#230916]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="stationery-card rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Create Constellation</h2>
            <form onSubmit={handleCreateGroup} className="space-y-4 mt-4 text-xs">
              <input
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g., My childhood, Special milestones"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
              />
              <input
                type="text"
                value={groupTheme}
                onChange={(e) => setGroupTheme(e.target.value)}
                placeholder="Theme or description"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
              />
              <div className="flex gap-2">
                {CONSTELLATION_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setGroupColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      groupColor === c ? 'border-[#5B0435] scale-110' : 'border-black/15'
                    }`}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewGroup(false)} className="px-3 py-2 text-[#633F34] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
