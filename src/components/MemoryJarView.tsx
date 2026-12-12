import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  ImagePlus,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { DiaryMood, MemoryJarNote } from '../types/scrapbook';
import { STICKER_LIBRARY } from '../data/stickersAndWashi';
import { PALETTE_PAPER_SWATCHES, isColorDark } from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface MemoryJarViewProps {
  notes: MemoryJarNote[];
  onSaveNotes: (notes: MemoryJarNote[]) => void;
}

const SLIP_COLORS = PALETTE_PAPER_SWATCHES;
const CATEGORIES = ['Everyday Joy', 'Friendship', 'Family', 'Summer', 'Quiet Days', 'Travel', 'Milestone'];
const MOODS: DiaryMood[] = ['joyful', 'peaceful', 'grateful', 'nostalgic', 'cozy', 'reflective', 'hopeful', 'melancholy'];

export const MemoryJarView: React.FC<MemoryJarViewProps> = ({ notes, onSaveNotes }) => {
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [personFilter, setPersonFilter] = useState<string>('All');
  const [pickedNote, setPickedNote] = useState<MemoryJarNote | null>(null);
  const [isPulling, setIsPulling] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRecap, setShowRecap] = useState(false);

  // Add note form state
  const [text, setText] = useState('');
  const [photoSrc, setPhotoSrc] = useState<string | undefined>(undefined);
  const [dateISO, setDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [mood, setMood] = useState<DiaryMood>('joyful');
  const [person, setPerson] = useState('');
  const [category, setCategory] = useState('Everyday Joy');
  const [stickerId, setStickerId] = useState('flower-daisy');
  const [paperColor, setPaperColor] = useState(SLIP_COLORS[2].value);

  const years = useMemo(() => {
    const set = new Set(notes.map((n) => n.dateISO.slice(0, 4)).filter(Boolean));
    return ['All', ...Array.from(set).sort().reverse()];
  }, [notes]);

  const categories = useMemo(() => {
    const set = new Set([...CATEGORIES, ...notes.map((n) => n.category).filter(Boolean)]);
    return ['All', ...Array.from(set)];
  }, [notes]);

  const people = useMemo(() => {
    const set = new Set(notes.map((n) => n.person?.trim()).filter(Boolean) as string[]);
    return ['All', ...Array.from(set)];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (yearFilter !== 'All' && !n.dateISO.startsWith(yearFilter)) return false;
      if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
      if (personFilter !== 'All' && (n.person?.trim() || '') !== personFilter) return false;
      return true;
    });
  }, [notes, yearFilter, categoryFilter, personFilter]);

  const recapYear = yearFilter === 'All' ? new Date().getFullYear().toString() : yearFilter;
  const recapNotes = useMemo(
    () => notes.filter((n) => n.dateISO.startsWith(recapYear)),
    [notes, recapYear]
  );

  const handlePickRandom = () => {
    if (filteredNotes.length === 0) return;
    setIsPulling(true);
    setPickedNote(null);
    setTimeout(() => {
      const idx = Math.floor(Math.random() * filteredNotes.length);
      setPickedNote(filteredNotes[idx]);
      setIsPulling(false);
    }, 360);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoSrc(await readAndOptimizeImageFile(file, 1000));
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const created: MemoryJarNote = {
      id: `jar_${Date.now()}`,
      text: text.trim(),
      photoSrc,
      dateISO,
      mood,
      person: person.trim() || undefined,
      category,
      stickerId,
      paperColor,
      createdAt: new Date().toISOString(),
    };
    onSaveNotes([created, ...notes]);
    setText('');
    setPhotoSrc(undefined);
    setPerson('');
    setShowAddModal(false);
    setPickedNote(created);
  };

  const handleDeleteNote = (id: string) => {
    onSaveNotes(notes.filter((n) => n.id !== id));
    if (pickedNote?.id === id) setPickedNote(null);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full">
      <header className="pb-6 border-b border-[#633F34]/15 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Folded Notes & Little Keepsakes</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Memory Jar
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2 leading-relaxed">
            Drop small bright moments into your glass jar all year long, pull out a random slip whenever you need a
            lift, and revisit your end-of-year recap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowRecap((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EEDCC5] text-[#633F34] border border-[#633F34]/15 hover:bg-[#E0AE7F]/50 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>{showRecap ? 'Back to Jar' : `${recapYear} Jar Recap`}</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>Add Memory Note</span>
          </button>
        </div>
      </header>

      {/* Filters */}
      <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#A4524C]" />
          <select
            aria-label="Filter by year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg text-[#633F34]"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y === 'All' ? 'All Years' : y}
              </option>
            ))}
          </select>
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg text-[#633F34]"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-[#A4524C]" />
          <select
            aria-label="Filter by person"
            value={personFilter}
            onChange={(e) => setPersonFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg text-[#633F34]"
          >
            {people.map((p) => (
              <option key={p} value={p}>
                {p === 'All' ? 'All People' : p}
              </option>
            ))}
          </select>
        </div>

        <span className="text-[#633F34]/75 tabular-nums ml-auto">
          {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'} inside
        </span>
      </div>

      {showRecap ? (
        /* Year-End Memory Jar Recap */
        <section className="mt-8 stationery-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#633F34]/15">
            <div>
              <p className="font-typewriter text-xs uppercase tracking-widest text-[#A4524C]">
                End-of-Year Memory Jar Recap
              </p>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435] mt-1">
                Collected Moments of {recapYear}
              </h2>
            </div>
            <span className="text-sm font-medium text-[#A4524C] tabular-nums">
              {recapNotes.length} saved {recapNotes.length === 1 ? 'slip' : 'slips'}
            </span>
          </div>

          {recapNotes.length === 0 ? (
            <p className="text-sm text-[#633F34]/80 py-8 text-center">
              No Memory Jar notes were saved for {recapYear} yet. Add a note or switch the year filter above.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#633F34]/15">
                  <div className="text-[#A4524C]">Top Moods</div>
                  <div className="font-serif-display text-lg text-[#5B0435] mt-1 capitalize">
                    {Array.from(new Set(recapNotes.map((n) => n.mood))).slice(0, 3).join(' · ')}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#633F34]/15">
                  <div className="text-[#A4524C]">People Mentioned</div>
                  <div className="font-serif-display text-lg text-[#5B0435] mt-1">
                    {Array.from(new Set(recapNotes.map((n) => n.person).filter(Boolean))).join(', ') || 'Personal notes'}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#633F34]/15">
                  <div className="text-[#A4524C]">Categories</div>
                  <div className="font-serif-display text-lg text-[#5B0435] mt-1">
                    {Array.from(new Set(recapNotes.map((n) => n.category))).slice(0, 3).join(' · ')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recapNotes.map((n) => {
                  const darkSlip = isColorDark(n.paperColor);
                  return (
                    <div
                      key={n.id}
                      className={`p-4 rounded-xl border shadow-xs space-y-2 paper-fiber-overlay ${
                        darkSlip ? 'border-[#EDA062]/30' : 'border-[#633F34]/20'
                      }`}
                      style={{ backgroundColor: n.paperColor }}
                    >
                      <div className={`flex justify-between text-[11px] ${darkSlip ? 'text-[#F3E2CE]' : 'text-[#633F34]/80'}`}>
                        <span className="tabular-nums">{n.dateISO}</span>
                        <span>
                          {n.category} · {n.mood}
                        </span>
                      </div>
                      <p className={`font-handwritten text-2xl leading-snug ${darkSlip ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                        {n.text}
                      </p>
                      {n.photoSrc && (
                        <div className="photo-gloss-sheen rounded-lg overflow-hidden border border-[#633F34]/15">
                          <img
                            src={n.photoSrc}
                            alt="Memory jar"
                            referrerPolicy="no-referrer"
                            className="w-full h-40 object-cover"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      ) : (
        /* Interactive Glass Jar & Pulled Note Stage */
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Tactile Glass Jar */}
          <div className="lg:col-span-5 flex flex-col items-center stationery-card rounded-2xl p-6 sm:p-8">
            {/* Cork Stopper with realistic cork grain */}
            <div
              className="w-36 h-7 rounded-t-md border-2 border-[#633F34]/70 shadow-inner"
              style={{
                backgroundColor: '#C99668',
                backgroundImage:
                  'repeating-linear-gradient(12deg, rgba(99,63,52,0.16) 0px, rgba(99,63,52,0.16) 2px, transparent 2px, transparent 6px)',
              }}
            />
            {/* Brass wire + glass lip collar */}
            <div className="w-48 h-4 bg-gradient-to-b from-[#FBF4EC] to-[#E0AE7F]/55 border-2 border-[#633F34]/40 rounded-full -mt-1 z-20 flex items-center justify-center shadow-xs">
              <div className="w-40 h-1 bg-[#EDA062]/80 rounded-full" />
            </div>

            {/* Glass Body with specular reflections */}
            <div className="relative w-64 sm:w-72 h-84 rounded-b-[46px] rounded-t-[26px] border-2 border-[#633F34]/35 bg-gradient-to-br from-white/85 via-[#FBF4EC]/45 to-[#E0AE7F]/30 shadow-[inset_10px_0_22px_rgba(255,255,255,0.85),inset_-8px_-10px_20px_rgba(99,63,52,0.12),0_22px_40px_-14px_rgba(91,4,53,0.22)] overflow-hidden p-4 flex flex-col justify-end">
              {/* Hanging parchment neck label */}
              <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 bg-[#FBF4EC] border border-[#633F34]/35 rounded-xs font-handwritten text-base text-[#5B0435] shadow-xs z-20 -rotate-2">
                {yearFilter === 'All' ? 'All Memories' : `${yearFilter} Jar`}
              </div>

              {/* Dual curved specular glass highlights */}
              <div className="absolute top-7 left-4 bottom-9 w-3.5 rounded-full bg-gradient-to-b from-white/75 via-white/35 to-white/60 pointer-events-none z-20" />
              <div className="absolute top-12 right-3 bottom-14 w-1.5 rounded-full bg-white/40 pointer-events-none z-20" />

              {/* Folded Paper Slips Resting Inside */}
              <div className="relative flex flex-wrap-reverse items-end justify-center gap-1.5 pt-10 z-10 max-h-full overflow-hidden">
                {filteredNotes.length === 0 ? (
                  <p className="text-xs text-[#633F34]/75 text-center pb-14">The jar is empty for this filter.</p>
                ) : (
                  filteredNotes.slice(0, 28).map((n, idx) => (
                    <button
                      key={n.id}
                      onClick={() => setPickedNote(n)}
                      title={`${n.dateISO}: ${n.text.slice(0, 40)}...`}
                      style={{
                        backgroundColor: n.paperColor,
                        transform: `rotate(${((idx % 7) - 3) * 7}deg)`,
                      }}
                      className="w-12 h-6 rounded-[3px] border border-[#633F34]/30 shadow-xs hover:scale-110 transition-transform cursor-pointer flex items-center justify-center relative"
                    >
                      <span className="w-6 h-px bg-[#633F34]/35" />
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Subtle jar base shadow */}
            <div className="w-52 h-3 bg-[#633F34]/12 rounded-full blur-xs -mt-1" />

            <button
              onClick={handlePickRandom}
              disabled={filteredNotes.length === 0 || isPulling}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-xl hover:bg-[#49032B] disabled:opacity-40 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-4 h-4 text-[#EDA062]" />
              <span>{isPulling ? 'Drawing a note...' : 'Pick a random memory'}</span>
            </button>
          </div>

          {/* Right: Pulled Note Display + Recent Slips */}
          <div className="lg:col-span-7 space-y-6">
            <AnimatePresence mode="wait">
              {pickedNote ? (() => {
                const darkPicked = isColorDark(pickedNote.paperColor);
                return (
                  <motion.div
                    key={pickedNote.id}
                    initial={{ opacity: 0, y: 24, rotate: -2, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className={`p-6 sm:p-8 rounded-2xl border paper-sheet-shadow paper-fiber-overlay relative ${
                      darkPicked ? 'border-[#EDA062]/35' : 'border-[#633F34]/25'
                    }`}
                    style={{ backgroundColor: pickedNote.paperColor }}
                  >
                    {/* Crease line down middle of unfolded slip */}
                    <div
                      className={`absolute inset-x-6 top-1/2 h-px pointer-events-none ${
                        darkPicked ? 'bg-[#FBF4EC]/15' : 'bg-[#633F34]/8'
                      }`}
                    />

                    <div className="flex items-start justify-between gap-3 relative z-10">
                      <div className={`text-xs font-medium ${darkPicked ? 'text-[#F3E2CE]' : 'text-[#633F34]/85'}`}>
                        <span className="tabular-nums">{pickedNote.dateISO}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{pickedNote.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="capitalize">{pickedNote.mood}</span>
                        {pickedNote.person && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>with {pickedNote.person}</span>
                          </>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteNote(pickedNote.id)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          darkPicked
                            ? 'hover:bg-white/10 text-[#EDA062]'
                            : 'hover:bg-[#633F34]/10 text-[#A4524C]'
                        }`}
                        title="Remove from jar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p
                      className={`font-handwritten text-3xl mt-4 leading-snug relative z-10 ${
                        darkPicked ? 'text-[#FBF4EC]' : 'text-[#5B0435]'
                      }`}
                    >
                      {pickedNote.text}
                    </p>

                    {pickedNote.photoSrc && (
                      <div className="mt-5 bg-[#FFFDF9] p-2.5 pb-4 border border-[#633F34]/20 shadow-sm max-w-sm rotate-1 photo-gloss-sheen relative z-10">
                        <img
                          src={pickedNote.photoSrc}
                          alt="Memory jar photo"
                          referrerPolicy="no-referrer"
                          className="w-full aspect-[4/3] object-cover"
                        />
                      </div>
                    )}

                    {pickedNote.stickerId && (
                      <div className="w-16 h-16 mt-4 ml-auto diecut-sticker relative z-10">
                        {STICKER_LIBRARY.find((s) => s.id === pickedNote.stickerId)?.render()}
                      </div>
                    )}
                  </motion.div>
                );
              })() : (
                <div className="p-8 rounded-2xl border border-dashed border-[#633F34]/30 bg-[#FBF4EC]/75 text-center">
                  <p className="font-serif-display text-xl text-[#5B0435]">
                    Pull a folded note from the jar
                  </p>
                  <p className="text-xs text-[#633F34]/80 mt-1">
                    Click “Pick a random memory” or tap any colored paper slip inside the glass jar.
                  </p>
                </div>
              )}
            </AnimatePresence>

            {/* All Filtered Notes List */}
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#5B0435] mb-3">
                Notes Inside This Jar
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredNotes.map((n) => {
                  const darkCard = isColorDark(n.paperColor);
                  return (
                    <button
                      key={n.id}
                      onClick={() => setPickedNote(n)}
                      className={`p-3.5 rounded-xl border text-left transition-transform hover:-translate-y-0.5 cursor-pointer paper-fiber-overlay ${
                        pickedNote?.id === n.id
                          ? darkCard
                            ? 'border-[#EDA062] ring-1 ring-[#EDA062]'
                            : 'border-[#5B0435] ring-1 ring-[#5B0435]'
                          : darkCard
                            ? 'border-[#EDA062]/25'
                            : 'border-[#633F34]/20'
                      }`}
                      style={{ backgroundColor: n.paperColor }}
                    >
                      <div className={`text-[11px] tabular-nums ${darkCard ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                        {n.dateISO} · {n.category}
                      </div>
                      <p className={`font-handwritten text-xl mt-1 line-clamp-2 ${darkCard ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                        {n.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Memory Note Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#230916]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="stationery-card rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Drop a Memory in the Jar</h2>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-[#633F34] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddNote} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-medium text-[#633F34] mb-1">Memory Slip Text</label>
                <textarea
                  rows={3}
                  required
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a tiny moment you want to remember..."
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Date</label>
                  <input
                    type="date"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Person (optional)</label>
                  <input
                    type="text"
                    value={person}
                    onChange={(e) => setPerson(e.target.value)}
                    placeholder="e.g., Maya, Dad"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Mood</label>
                  <select
                    value={mood}
                    onChange={(e) => setMood(e.target.value as DiaryMood)}
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg capitalize text-[#633F34]"
                  >
                    {MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#633F34] mb-1.5">Paper Slip Color</label>
                <div className="flex flex-wrap gap-2">
                  {SLIP_COLORS.map((swatch) => (
                    <button
                      type="button"
                      key={swatch.value}
                      title={swatch.label}
                      onClick={() => setPaperColor(swatch.value)}
                      style={{ backgroundColor: swatch.value }}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                        paperColor === swatch.value
                          ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                          : 'border-black/15 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Decorative Sticker</label>
                  <select
                    value={stickerId}
                    onChange={(e) => setStickerId(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                  >
                    {STICKER_LIBRARY.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg cursor-pointer hover:bg-[#F3E2CE] text-[#5B0435]">
                  <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                  <span>{photoSrc ? 'Change Photo' : 'Optional Photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>

              {photoSrc && (
                <div className="flex items-center gap-3">
                  <img
                    src={photoSrc}
                    alt="Memory attachment"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-lg object-cover border border-[#633F34]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoSrc(undefined)}
                    className="text-xs text-[#A4524C] hover:underline cursor-pointer"
                  >
                    Remove photo
                  </button>
                </div>
              )}

              <AestheticPhotoPicker
                selected={photoSrc}
                onSelect={(src) => setPhotoSrc(src)}
                onClear={() => setPhotoSrc(undefined)}
                buttonLabel="Choose Aesthetic Picture"
                gridCols={4}
                maxHeightClass="max-h-44"
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#633F34]/15">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer hover:bg-[#49032B]"
                >
                  Fold & Drop into Jar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
