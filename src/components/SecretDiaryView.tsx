import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Heart,
  ImagePlus,
  Lock,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  Unlock,
} from 'lucide-react';
import { AppSettings, DiaryEntry, DiaryMood } from '../types/scrapbook';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface SecretDiaryViewProps {
  entries: DiaryEntry[];
  settings: AppSettings;
  onSaveEntries: (entries: DiaryEntry[]) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const MOODS: Array<{ id: DiaryMood; label: string; tint: string }> = [
  { id: 'peaceful', label: 'Peaceful', tint: '#F2E1CE' },
  { id: 'grateful', label: 'Grateful', tint: '#F6E3CA' },
  { id: 'nostalgic', label: 'Nostalgic', tint: '#EDD1CE' },
  { id: 'joyful', label: 'Joyful', tint: '#F3D1AE' },
  { id: 'reflective', label: 'Reflective', tint: '#E8D4D8' },
  { id: 'cozy', label: 'Cozy', tint: '#E0AE7F' },
  { id: 'melancholy', label: 'Quiet / Blue', tint: '#D8C3B9' },
  { id: 'hopeful', label: 'Hopeful', tint: '#FBF4EC' },
];

export const SecretDiaryView: React.FC<SecretDiaryViewProps> = ({
  entries,
  settings,
  onSaveEntries,
  onUpdateSettings,
}) => {
  const [unlocked, setUnlocked] = useState(!settings.diaryLockEnabled);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [selectedId, setSelectedId] = useState<string>(entries[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites' | 'calendar'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [newTagInput, setNewTagInput] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const allTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => e.tags.forEach((t) => set.add(t)));
    return ['All', ...Array.from(set)];
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return [...entries]
      .sort((a, b) => `${b.dateISO} ${b.timeStr}`.localeCompare(`${a.dateISO} ${a.timeStr}`))
      .filter((entry) => {
        if (filterMode === 'favorites' && !entry.favorite) return false;
        if (selectedTag !== 'All' && !entry.tags.includes(selectedTag)) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          (entry.notes ?? '').toLowerCase().includes(q) ||
          entry.tags.some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [entries, filterMode, selectedTag, search]);

  const activeEntry = entries.find((e) => e.id === selectedId) ?? filteredEntries[0] ?? null;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === settings.diaryPin) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('That PIN did not match. Default PIN is 1234 unless changed in Settings.');
    }
  };

  const createEntry = () => {
    const now = new Date();
    const dateISO = now.toISOString().slice(0, 10);
    const timeStr = now.toTimeString().slice(0, 5);
    const created: DiaryEntry = {
      id: `diary_${Date.now()}`,
      title: 'Untitled Reflection',
      content: '',
      dateISO,
      timeStr,
      mood: 'peaceful',
      tags: [],
      photos: [],
      favorite: false,
      notes: '',
      privacy: 'private',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    onSaveEntries([created, ...entries]);
    setSelectedId(created.id);
    setFilterMode('all');
  };

  const updateEntry = (id: string, patch: Partial<DiaryEntry>) => {
    onSaveEntries(
      entries.map((e) =>
        e.id === id ? { ...e, ...patch, privacy: 'private', updatedAt: new Date().toISOString() } : e
      )
    );
  };

  const deleteEntry = (id: string) => {
    const remaining = entries.filter((e) => e.id !== id);
    onSaveEntries(remaining);
    setSelectedId(remaining[0]?.id ?? '');
  };

  const handlePhotoAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeEntry || !e.target.files) return;
    const files = Array.from(e.target.files).filter((f) => f.type.startsWith('image/'));
    const added: string[] = [];
    for (const file of files) {
      added.push(await readAndOptimizeImageFile(file, 1000));
    }
    updateEntry(activeEntry.id, { photos: [...activeEntry.photos, ...added] });
    e.target.value = '';
  };

  // Calendar grid helper
  const calendarDays = useMemo(() => {
    const [yr, mo] = calendarMonth.split('-').map(Number);
    const firstDay = new Date(yr, mo - 1, 1).getDay();
    const totalDays = new Date(yr, mo, 0).getDate();
    const cells: Array<{ day: number | null; iso?: string; entries: DiaryEntry[] }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null, entries: [] });
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${yr}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, entries: entries.filter((e) => e.dateISO === iso) });
    }
    return cells;
  }, [calendarMonth, entries]);

  if (!unlocked) {
    return (
      <div className="flex-1 min-h-screen bg-studio-desk flex items-center justify-center p-6 pb-24">
        <div className="relative max-w-md w-full pr-2">
          {/* Exposed Thick Ivory Page Block Beneath the Leather Cover */}
          <div
            aria-hidden="true"
            className="absolute top-2 right-0 bottom-2 left-4 rounded-r-2xl pointer-events-none"
            style={{
              background:
                'repeating-linear-gradient(90deg, #FBF4EC 0px, #FBF4EC 1.5px, #DFCCB4 1.5px, #DFCCB4 3px)',
              boxShadow: '6px 14px 28px rgba(34,15,11,0.45)',
            }}
          />

          <div className="relative w-full bg-gradient-to-br from-[#4D0B28] via-[#3B0A1F] to-[#260513] border-2 border-[#EDA062]/45 rounded-r-2xl rounded-l-[6px] p-8 sm:p-10 pl-10 text-center book-cover-shadow overflow-hidden">
            {/* Spine Cords, Crease & Blind-Tooled Border */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-7 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,248,236,0.14) 0%, rgba(16,4,8,0.42) 35%, rgba(255,248,236,0.18) 80%, transparent 100%)',
              }}
            />
            {[16, 36, 64, 84].map((topPct) => (
              <span
                key={topPct}
                aria-hidden="true"
                className="absolute left-0 w-7 h-1.5 pointer-events-none"
                style={{
                  top: `${topPct}%`,
                  background: 'linear-gradient(180deg, rgba(237,160,98,0.35), rgba(16,4,8,0.5))',
                }}
              />
            ))}
            <div aria-hidden="true" className="absolute inset-y-3 right-3 left-8 border border-dashed border-[#EDA062]/28 rounded-r-xl pointer-events-none" />

            {/* Brass Hinged Clasp Strap on Right Edge */}
            <div
              aria-hidden="true"
              className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-1 w-10 h-14 rounded-l-md border border-[#E0AE7F]/70 items-center justify-center shadow-lg pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, #EDA062 0%, #C67C46 50%, #633F34 100%)',
              }}
            >
              <span className="w-2.5 h-4 rounded-full bg-[#260513] border border-[#FBF4EC]/50" />
            </div>

            <div className="relative z-10 w-14 h-14 rounded-full bg-gradient-to-br from-[#EDA062] via-[#D88B52] to-[#633F34] text-[#2C0616] flex items-center justify-center mx-auto mb-5 shadow-lg border-2 border-[#FBF4EC]/60">
              <Lock className="w-6 h-6" />
            </div>
            <p className="relative z-10 text-[11px] uppercase tracking-[0.2em] text-[#EDA062] font-medium">Private Volume</p>
            <h1 className="relative z-10 font-serif-display text-3xl font-semibold text-[#FBF4EC] mt-1">Secret Diary</h1>
            <p className="relative z-10 text-sm text-[#F3E2CE]/80 mt-2.5 leading-relaxed">
              Unfasten the brass clasp with your personal PIN to open your private pages.
            </p>
            <p className="relative z-10 text-[11px] text-[#E0AE7F]/75 mt-1.5">
              Local privacy curtain on this device (default PIN: 1234 unless updated in Settings).
            </p>

            <form onSubmit={handlePinSubmit} className="mt-6 space-y-3 relative z-10">
              <input
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter PIN"
                className="w-full px-4 py-2.5 text-center tracking-[0.3em] bg-[#FBF4EC] border border-[#EDA062]/50 rounded-xl text-[#5B0435] font-semibold focus:outline-none focus:ring-2 focus:ring-[#EDA062]"
              />
              {pinError && <p className="text-xs text-[#EDA062]">{pinError}</p>}
              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-b from-[#EDA062] to-[#D48448] text-[#3B0A1F] text-sm font-semibold rounded-xl hover:brightness-105 cursor-pointer shadow-md"
              >
                Unclasp & Open Diary
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-screen bg-[#F7ECDF]/75 paper-fiber-overlay pb-24 md:pb-10 flex flex-col">
      {/* Calm Intimate Header */}
      <header className="px-6 sm:px-10 py-6 border-b border-[#633F34]/15 bg-[#FBF4EC]/85 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#A4524C]">
            <Lock className="w-3.5 h-3.5" />
            <span>Private by default · Quiet Journal</span>
          </div>
          <h1 className="font-serif-display text-3xl font-semibold text-[#5B0435] mt-1">Secret Diary</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              if (settings.diaryLockEnabled) {
                setUnlocked(false);
              } else {
                onUpdateSettings({ diaryLockEnabled: true });
                setUnlocked(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EEDCC5] text-[#633F34] border border-[#633F34]/15 hover:bg-[#E0AE7F]/55 cursor-pointer whitespace-nowrap"
          >
            {settings.diaryLockEnabled ? <Lock className="w-3.5 h-3.5 text-[#5B0435]" /> : <Unlock className="w-3.5 h-3.5 text-[#5B0435]" />}
            <span>{settings.diaryLockEnabled ? 'Clasp & Lock' : 'Enable PIN Lock'}</span>
          </button>

          <button
            onClick={createEntry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>New Entry</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Entries & Calendar Rail */}
        <aside className="lg:col-span-4 border-r border-[#633F34]/15 bg-[#F3E2CE]/65 p-5 flex flex-col gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A4524C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories, notes, or tags..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FBF4EC] border border-[#633F34]/20 rounded-xl text-[#633F34] focus:outline-none focus:border-[#5B0435]"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#EEDCC5]/85 border border-[#633F34]/12 p-1 rounded-xl text-xs">
            {(
              [
                { id: 'all', label: 'All Entries' },
                { id: 'favorites', label: 'Favorites' },
                { id: 'calendar', label: 'Calendar' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterMode(tab.id)}
                className={`flex-1 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterMode === tab.id ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs' : 'text-[#633F34] hover:text-[#5B0435]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tag Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`px-2.5 py-1 rounded-md text-[11px] whitespace-nowrap cursor-pointer ${
                  selectedTag === tag
                    ? 'bg-[#5B0435] text-[#FBF4EC]'
                    : 'bg-[#FBF4EC] text-[#633F34] border border-[#633F34]/15 hover:border-[#A4524C]/40'
                }`}
              >
                {tag === 'All' ? 'All tags' : `#${tag}`}
              </button>
            ))}
          </div>

          {filterMode === 'calendar' ? (
            <div className="stationery-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#5B0435] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#A4524C]" />
                  Month
                </span>
                <input
                  type="month"
                  value={calendarMonth}
                  onChange={(e) => setCalendarMonth(e.target.value)}
                  className="text-xs bg-white border border-[#633F34]/20 rounded-lg px-2 py-1 text-[#633F34]"
                />
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[#633F34]/75">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <div key={i} className="py-1 font-medium">
                    {d}
                  </div>
                ))}
                {calendarDays.map((cell, idx) => {
                  const hasEntries = cell.entries.length > 0;
                  return (
                    <button
                      key={idx}
                      disabled={!hasEntries}
                      onClick={() => {
                        if (cell.entries[0]) setSelectedId(cell.entries[0].id);
                      }}
                      className={`h-8 rounded-lg text-xs tabular-nums flex items-center justify-center ${
                        !cell.day
                          ? 'invisible'
                          : hasEntries
                            ? 'bg-[#EDA062]/45 text-[#5B0435] font-semibold cursor-pointer hover:bg-[#EDA062]/70'
                            : 'text-[#633F34]/45'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto flex-1 pr-1">
              {filteredEntries.length === 0 ? (
                <p className="text-xs text-[#633F34]/75 text-center py-8">
                  Some words are still waiting to be written.
                </p>
              ) : (
                filteredEntries.map((entry) => {
                  const active = activeEntry?.id === entry.id;
                  const moodMeta = MOODS.find((m) => m.id === entry.mood);
                  return (
                    <button
                      key={entry.id}
                      onClick={() => setSelectedId(entry.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FBF4EC] border-[#5B0435] shadow-sm ring-1 ring-[#5B0435]/15'
                          : 'bg-[#FBF4EC]/70 border-[#633F34]/15 hover:bg-[#FBF4EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif-display font-semibold text-sm text-[#5B0435] truncate">
                          {entry.title || 'Untitled Reflection'}
                        </span>
                        {entry.favorite && <Star className="w-3.5 h-3.5 fill-[#EDA062] text-[#EDA062] shrink-0" />}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#A4524C] mt-1">
                        <span className="tabular-nums">{entry.dateISO}</span>
                        <span aria-hidden="true">·</span>
                        <span>{moodMeta?.label}</span>
                      </div>
                      <p className="text-xs text-[#633F34]/80 mt-1.5 line-clamp-2">{entry.content || 'Empty page...'}</p>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </aside>

        {/* Right Intimate Writing Sheet on Walnut Desk */}
        <section className="lg:col-span-8 p-6 sm:p-10 overflow-y-auto bg-studio-desk">
          {!activeEntry ? (
            <div className="max-w-lg mx-auto text-center py-20 stationery-card rounded-2xl p-8">
              <Heart className="w-9 h-9 text-[#A4524C] mx-auto mb-3 opacity-80" />
              <h2 className="font-serif-display text-2xl text-[#5B0435]">A quiet space for your thoughts</h2>
              <p className="text-sm text-[#633F34]/80 mt-2 mb-5">
                Start your first private entry with today’s mood, notes, and a favorite photo.
              </p>
              <button
                onClick={createEntry}
                className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-xl cursor-pointer"
              >
                Write First Entry
              </button>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto p-3 sm:p-4 rounded-2xl bg-gradient-to-br from-[#4D0B28] via-[#3B0A1F] to-[#270615] border border-[#EDA062]/40 open-book-board relative flex items-stretch">
              {/* Woven Cloth Headband & Hanging Crimson Ribbon Bookmark */}
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-1 left-[96px] w-6 h-2 rounded-t-xs z-30"
                style={{
                  background: 'repeating-linear-gradient(90deg, #EDA062 0px, #EDA062 2px, #FBF4EC 2px, #FBF4EC 4px)',
                }}
              />
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-6 right-14 w-5 h-10 z-30 pointer-events-none"
                style={{
                  background: 'linear-gradient(90deg, #5B0435 0%, #49032B 50%, #3E0223 100%)',
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
                  boxShadow: '0 4px 10px rgba(24,8,12,0.45)',
                }}
              />

              {/* Brass Magnetic Lock Clasp Tab on Right Cover Fore-Edge */}
              <div
                aria-hidden="true"
                className="hidden sm:flex items-center justify-center absolute top-1/2 -translate-y-1/2 -right-3 w-7 h-16 rounded-r-lg bg-gradient-to-b from-[#5B0435] to-[#3B0A1F] border-y border-r border-[#EDA062]/55 shadow-lg z-30"
              >
                <span className="w-3 h-3 rounded-full bg-gradient-to-br from-[#EDA062] to-[#633F34] border border-[#FFF4E2]/45 shadow-inner" />
              </div>

              {/* Left-Hand Facing Leather Pocket & Cream Sheet Stub */}
              <div
                aria-hidden="true"
                className="hidden md:flex w-24 shrink-0 rounded-l-lg open-book-left-stub border-y border-l border-[#633F34]/25 flex-col justify-between p-3 pr-5 relative overflow-hidden"
              >
                <div className="text-[9px] font-typewriter uppercase tracking-widest text-[#633F34]/60 border-b border-[#633F34]/15 pb-1.5">
                  Secret Diary
                </div>
                <div className="h-28 -mx-3 -mb-3 bg-gradient-to-t from-[#5B0435] to-[#470629] border-t-2 border-[#EDA062]/45 p-2 flex flex-col justify-end shadow-[inset_0_4px_10px_rgba(18,6,10,0.4)]">
                  <span className="text-[8px] font-typewriter uppercase tracking-widest text-[#EDA062]/85">
                    Ex Libris
                  </span>
                </div>
              </div>

              <div className="flex-1 min-w-0 stationery-card open-book-page-stack rounded-r-xl rounded-l-md md:rounded-l-[2px] p-6 sm:p-10 space-y-6 relative overflow-hidden">
                {/* Binding Spine Gutter Shade & Margin Rule */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 open-book-page-curve pointer-events-none z-10"
                />
                <div className="hidden sm:block absolute inset-y-0 left-9 w-px bg-[#A4524C]/25 pointer-events-none" />

              {/* Date, Time, Favorite & Delete */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#633F34]/15">
                <div className="flex items-center gap-2 text-xs text-[#633F34]">
                  <input
                    type="date"
                    value={activeEntry.dateISO}
                    onChange={(e) => updateEntry(activeEntry.id, { dateISO: e.target.value })}
                    className="bg-[#F3E2CE] border border-[#633F34]/15 px-2.5 py-1 rounded-lg text-[#5B0435] font-medium tabular-nums"
                  />
                  <input
                    type="time"
                    value={activeEntry.timeStr}
                    onChange={(e) => updateEntry(activeEntry.id, { timeStr: e.target.value })}
                    className="bg-[#F3E2CE] border border-[#633F34]/15 px-2.5 py-1 rounded-lg text-[#5B0435] font-medium tabular-nums"
                  />
                  <span className="text-[11px] text-[#A4524C] flex items-center gap-1 ml-1">
                    <Lock className="w-3 h-3" /> Private
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateEntry(activeEntry.id, { favorite: !activeEntry.favorite })}
                    className={`p-2 rounded-lg cursor-pointer transition-colors ${
                      activeEntry.favorite
                        ? 'bg-[#EDA062]/30 text-[#5B0435]'
                        : 'hover:bg-[#F3E2CE] text-[#633F34]/75'
                    }`}
                    title="Favorite entry"
                  >
                    <Star className={`w-4 h-4 ${activeEntry.favorite ? 'fill-[#EDA062] text-[#EDA062]' : ''}`} />
                  </button>
                  <button
                    onClick={() => deleteEntry(activeEntry.id)}
                    className="p-2 rounded-lg hover:bg-[#A4524C]/15 text-[#A4524C] cursor-pointer"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Entry Title */}
              <input
                type="text"
                value={activeEntry.title}
                onChange={(e) => updateEntry(activeEntry.id, { title: e.target.value })}
                placeholder="Give today’s entry a title..."
                className="w-full font-serif-display text-2xl sm:text-3xl font-semibold text-[#5B0435] bg-transparent focus:outline-none placeholder:text-[#633F34]/35"
              />

              {/* Mood Selector */}
              <div>
                <p className="text-xs font-medium text-[#A4524C] mb-2">Today’s Mood</p>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => {
                    const active = activeEntry.mood === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => updateEntry(activeEntry.id, { mood: m.id })}
                        style={{ backgroundColor: active ? m.tint : undefined }}
                        className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#5B0435] text-[#5B0435] shadow-xs'
                            : 'border-[#633F34]/15 bg-[#FBF4EC] text-[#633F34] hover:bg-[#F3E2CE]'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Free-form Ruled Writing Sheet */}
              <textarea
                rows={10}
                value={activeEntry.content}
                onChange={(e) => updateEntry(activeEntry.id, { content: e.target.value })}
                placeholder="Write freely... nobody else is reading."
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(99, 63, 52, 0.1) 31px, rgba(99, 63, 52, 0.1) 32px)',
                  lineHeight: '32px',
                }}
                className="w-full font-serif-display text-base sm:text-lg text-[#633F34] bg-transparent resize-y focus:outline-none placeholder:text-[#633F34]/40 pt-1"
              />

              {/* Attached Photos */}
              <div className="space-y-3 pt-3 border-t border-[#633F34]/15">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#A4524C]">Optional Photographs</span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 rounded-lg text-xs font-medium text-[#5B0435] border border-[#633F34]/15 cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Add Photo</span>
                    <input type="file" multiple accept="image/*" onChange={handlePhotoAttach} className="hidden" />
                  </label>
                </div>

                <AestheticPhotoPicker
                  selected={activeEntry.photos}
                  onSelect={(src) =>
                    updateEntry(activeEntry.id, {
                      photos: activeEntry.photos.includes(src)
                        ? activeEntry.photos.filter((p) => p !== src)
                        : [...activeEntry.photos, src],
                    })
                  }
                  buttonLabel="Choose Aesthetic Picture"
                  gridCols={4}
                  maxHeightClass="max-h-48"
                />

                {activeEntry.photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {activeEntry.photos.map((src, idx) => (
                      <div key={idx} className="relative group bg-[#FFFDF9] p-2 pb-4 border border-[#633F34]/20 shadow-sm photo-gloss-sheen">
                        <img
                          src={src}
                          alt="Diary memory"
                          referrerPolicy="no-referrer"
                          className="w-full aspect-square object-cover"
                        />
                        <button
                          onClick={() =>
                            updateEntry(activeEntry.id, {
                              photos: activeEntry.photos.filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute top-3 right-3 p-1 rounded bg-[#3B0A1F]/80 text-[#FBF4EC] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Remove photo"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Personal Margin Notes & Tags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#633F34]/15">
                <div>
                  <label className="block text-xs font-medium text-[#A4524C] mb-1.5">Personal Side Note</label>
                  <input
                    type="text"
                    value={activeEntry.notes ?? ''}
                    onChange={(e) => updateEntry(activeEntry.id, { notes: e.target.value })}
                    placeholder="A quiet reminder or gratitude note..."
                    className="w-full px-3 py-2 text-xs bg-[#FFFDF9] border border-[#633F34]/20 rounded-xl text-[#633F34]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A4524C] mb-1.5">Private Tags</label>
                  <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                    {activeEntry.tags.map((tag) => (
                      <button
                        key={tag}
                        onClick={() =>
                          updateEntry(activeEntry.id, { tags: activeEntry.tags.filter((t) => t !== tag) })
                        }
                        className="inline-flex items-center gap-1 text-xs text-[#5B0435] bg-[#EEDCC5] px-2 py-0.5 rounded cursor-pointer hover:bg-[#EDA062]/45"
                        title="Click to remove tag"
                      >
                        <Tag className="w-3 h-3 text-[#A4524C]" />
                        <span>{tag}</span>
                        <span>×</span>
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const clean = newTagInput.trim().toLowerCase().replace(/^#/, '');
                      if (clean && !activeEntry.tags.includes(clean)) {
                        updateEntry(activeEntry.id, { tags: [...activeEntry.tags, clean] });
                      }
                      setNewTagInput('');
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      placeholder="Add tag + Enter"
                      className="flex-1 px-3 py-1.5 text-xs bg-[#FFFDF9] border border-[#633F34]/20 rounded-xl text-[#633F34]"
                    />
                  </form>
                </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
