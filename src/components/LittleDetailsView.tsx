import React, { useMemo, useState } from 'react';
import { Feather, Plus, Search, Trash2 } from 'lucide-react';
import { LittleDetail, LittleDetailCategory } from '../types/scrapbook';

interface LittleDetailsViewProps {
  details: LittleDetail[];
  onSaveDetails: (details: LittleDetail[]) => void;
}

const CATEGORY_LABELS: Record<LittleDetailCategory, string> = {
  conversation: 'Funny Conversation',
  thought: 'Random Thought',
  'inside-joke': 'Inside Joke',
  'favorite-moment': 'Favorite Little Moment',
  'quote-said': 'Something Someone Said',
  'small-win': 'Small Achievement',
  surprise: 'Unexpected Surprise',
};

const NOTE_TINTS = ['#FBF4EC', '#F6E3CA', '#F2DCDA', '#EEDCC5', '#E8C9AA'];

export const LittleDetailsView: React.FC<LittleDetailsViewProps> = ({ details, onSaveDetails }) => {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<LittleDetailCategory>('favorite-moment');
  const [person, setPerson] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [paperTint, setPaperTint] = useState(NOTE_TINTS[0]);

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<LittleDetailCategory | 'All'>('All');

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);
    const created: LittleDetail = {
      id: `ld_${Date.now()}`,
      content: content.trim(),
      category,
      person: person.trim() || undefined,
      tags,
      dateISO: new Date().toISOString().slice(0, 10),
      paperTint,
      createdAt: new Date().toISOString(),
    };
    onSaveDetails([created, ...details]);
    setContent('');
    setPerson('');
    setTagsRaw('');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return details.filter((d) => {
      if (filterCat !== 'All' && d.category !== filterCat) return false;
      if (!q) return true;
      return (
        d.content.toLowerCase().includes(q) ||
        (d.person ?? '').toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [details, filterCat, search]);

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-8">
      <header className="pb-6 border-b border-[#633F34]/15">
        <p className="text-xs font-medium text-[#A4524C]">Tiny Everyday Memories</p>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
          Little Details Archive
        </h1>
        <p className="text-sm text-[#633F34]/85 mt-2">
          Catch funny lines, inside jokes, random thoughts, and quiet victories in seconds before they slip away.
        </p>
      </header>

      {/* Ultra-Quick Jot Box */}
      <form
        onSubmit={handleQuickAdd}
        className="stationery-card rounded-2xl p-5 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#5B0435]">
          <Feather className="w-4 h-4 text-[#A4524C]" />
          <span>Quick Note</span>
        </div>
        <textarea
          rows={2}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What happened, or what did someone just say?"
          className="w-full px-3.5 py-2.5 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
        />
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as LittleDetailCategory)}
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg text-[#633F34]"
          >
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            placeholder="Who? (optional)"
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg w-36 text-[#633F34]"
          />
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="Tags (comma-separated)"
            className="px-2.5 py-2 bg-white border border-[#633F34]/20 rounded-lg w-44 text-[#633F34]"
          />
          <div className="flex items-center gap-1.5 ml-1">
            {NOTE_TINTS.map((tint) => (
              <button
                type="button"
                key={tint}
                onClick={() => setPaperTint(tint)}
                style={{ backgroundColor: tint }}
                className={`w-5 h-5 rounded-full border cursor-pointer ${
                  paperTint === tint ? 'border-[#5B0435] ring-1 ring-[#5B0435]' : 'border-black/15'
                }`}
              />
            ))}
          </div>
          <button
            type="submit"
            className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg hover:bg-[#49032B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>Pin Note</span>
          </button>
        </div>
      </form>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setFilterCat('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              filterCat === 'All' ? 'bg-[#5B0435] text-[#FBF4EC]' : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
            }`}
          >
            All ({details.length})
          </button>
          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilterCat(k as LittleDetailCategory)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                filterCat === k ? 'bg-[#5B0435] text-[#FBF4EC]' : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/45'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative shrink-0">
          <Search className="w-4 h-4 text-[#A4524C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            className="pl-9 pr-3 py-1.5 text-xs bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg w-52 text-[#633F34] focus:outline-none focus:border-[#5B0435]"
          />
        </div>
      </div>

      {/* Handwritten Note Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item, idx) => (
          <article
            key={item.id}
            style={{
              backgroundColor: item.paperTint,
              transform: `rotate(${idx % 3 === 0 ? -0.8 : idx % 3 === 1 ? 0.9 : -0.3}deg)`,
            }}
            className="p-5 rounded-xl border border-[#633F34]/20 shadow-sm hover:shadow-md hover:rotate-0 transition-all flex flex-col justify-between gap-4 relative paper-fiber-overlay"
          >
            {/* Washi tape top accent with serrated edges */}
            <div className="w-20 h-3.5 bg-[#EDA062]/55 border border-[#633F34]/15 mx-auto -mt-7 washi-edge shadow-xs" />

            <div>
              <div className="flex items-center justify-between text-[11px] text-[#A4524C] font-medium">
                <span>{CATEGORY_LABELS[item.category]}</span>
                <span className="tabular-nums text-[#633F34]/75">{item.dateISO}</span>
              </div>
              <p className="font-handwritten text-2xl text-[#5B0435] mt-3 leading-snug">{item.content}</p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#633F34]/15 text-[11px] text-[#633F34]/85">
              <div className="truncate">
                {item.person && <span className="font-semibold text-[#5B0435]">{item.person}</span>}
                {item.person && item.tags.length > 0 && ' · '}
                {item.tags.map((t) => `#${t}`).join(' ')}
              </div>
              <button
                onClick={() => onSaveDetails(details.filter((d) => d.id !== item.id))}
                className="p-1 rounded hover:bg-[#633F34]/10 text-[#A4524C] cursor-pointer"
                title="Remove note"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
