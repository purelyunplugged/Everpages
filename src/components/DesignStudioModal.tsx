import React, { useEffect, useState } from 'react';
import { Check, Palette, Sparkles, Trash2, X } from 'lucide-react';
import { ScrapbookPage, ScrapbookPalette } from '../types/scrapbook';
import { ColorStudioPicker } from './ColorStudioPicker';

interface PaletteEditorModalProps {
  open: boolean;
  initialPalette?: ScrapbookPalette | null;
  allPalettes: ScrapbookPalette[];
  onClose: () => void;
  onSave: (palette: ScrapbookPalette) => void;
  onDelete?: (paletteId: string) => void;
}

const DEFAULT_NEW_PALETTE_COLORS: ScrapbookPalette['colors'] = {
  background: '#F3E2CE',
  paper: '#FBF4EC',
  heading: '#5B0435',
  text: '#633F34',
  accent: '#A4524C',
  highlight: '#F7E2C2',
  border: '#E0AE7F',
};

export const PaletteEditorModal: React.FC<PaletteEditorModalProps> = ({
  open,
  initialPalette,
  allPalettes,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('My Custom Palette');
  const [description, setDescription] = useState('');
  const [colors, setColors] = useState<ScrapbookPalette['colors']>(DEFAULT_NEW_PALETTE_COLORS);
  const [activeSlot, setActiveSlot] = useState<keyof ScrapbookPalette['colors']>('background');

  useEffect(() => {
    if (!open) return;
    if (initialPalette) {
      setName(initialPalette.name);
      setDescription(initialPalette.description ?? '');
      setColors({ ...initialPalette.colors });
    } else {
      setName('My Custom Palette');
      setDescription('Custom scrapbook mood');
      setColors({ ...DEFAULT_NEW_PALETTE_COLORS });
    }
    setActiveSlot('background');
  }, [open, initialPalette]);

  if (!open) return null;

  const slots: Array<{ key: keyof ScrapbookPalette['colors']; label: string }> = [
    { key: 'background', label: 'Page Background' },
    { key: 'paper', label: 'Paper Sheet' },
    { key: 'heading', label: 'Headings' },
    { key: 'text', label: 'Body Text' },
    { key: 'accent', label: 'Accent & Washi' },
    { key: 'highlight', label: 'Highlight' },
    { key: 'border', label: 'Borders & Frames' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim() || 'Untitled Palette';
    const pal: ScrapbookPalette = {
      id: initialPalette?.isCustom ? initialPalette.id : `pal_${Date.now()}`,
      name: trimmed,
      description: description.trim() || undefined,
      isCustom: true,
      colors: { ...colors },
    };
    onSave(pal);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#5B0435]/42 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stationery-card border border-[#633F34]/25 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-[#633F34]/15">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#A4524C]" />
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              {initialPalette?.isCustom ? 'Edit Custom Palette' : 'Create Custom Palette'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F3E2CE] text-[#633F34] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#633F34] mb-1">Palette Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Kyoto Spring"
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#5B0435] focus:outline-none focus:border-[#5B0435]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#633F34] mb-1">
                Mood Note (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Soft cherry blossom & stone..."
                className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34] focus:outline-none focus:border-[#5B0435]"
              />
            </div>
          </div>

          {/* Live Mini Page Preview */}
          <div
            className="rounded-xl p-4 border border-black/10 transition-colors"
            style={{ backgroundColor: colors.background }}
          >
            <div
              className="rounded-lg p-4 border shadow-xs flex items-center justify-between gap-4"
              style={{
                backgroundColor: colors.paper,
                borderColor: colors.border,
              }}
            >
              <div>
                <p className="font-serif-display text-lg font-semibold" style={{ color: colors.heading }}>
                  {name || 'Palette Preview'}
                </p>
                <p className="text-xs mt-0.5" style={{ color: colors.text }}>
                  Handwritten notes, captions &{' '}
                  <span className="px-1 rounded" style={{ backgroundColor: colors.highlight }}>
                    highlighted memories
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className="px-2.5 py-1 rounded text-[11px] font-medium text-white"
                  style={{ backgroundColor: colors.accent }}
                >
                  Washi / Accent
                </span>
              </div>
            </div>
          </div>

          {/* Color Slots + Studio Picker */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#633F34] mb-1">Select Color Role to Edit</p>
              {slots.map((slot) => {
                const active = activeSlot === slot.key;
                return (
                  <button
                    key={slot.key}
                    type="button"
                    onClick={() => setActiveSlot(slot.key)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#F3E2CE] border-[#5B0435] text-[#5B0435] font-semibold'
                        : 'bg-white/85 border-[#633F34]/20 text-[#633F34] hover:bg-white'
                    }`}
                  >
                    <span>{slot.label}</span>
                    <span className="flex items-center gap-2 font-mono text-[11px]">
                      <span>{colors[slot.key]}</span>
                      <span
                        className="w-5 h-5 rounded-md border border-black/15"
                        style={{ backgroundColor: colors[slot.key] }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="bg-white/80 border border-[#633F34]/18 rounded-xl p-3">
              <ColorStudioPicker
                label={slots.find((s) => s.key === activeSlot)?.label}
                value={colors[activeSlot]}
                onChange={(hex) =>
                  setColors((prev) => ({
                    ...prev,
                    [activeSlot]: hex,
                  }))
                }
                palettes={allPalettes}
                activePaletteColors={Object.values(colors)}
                compact
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#633F34]/15">
            {initialPalette?.isCustom && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialPalette.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#A4524C] hover:bg-[#A4524C]/12 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Palette</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#633F34] hover:text-[#5B0435] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold rounded-lg hover:bg-[#49032B] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Palette</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export type ApplyScopeMode = 'current' | 'selected' | 'entire-book';

interface ApplyScopeModalProps {
  open: boolean;
  title: string;
  description: string;
  pages: ScrapbookPage[];
  currentPageId: string;
  onClose: () => void;
  onConfirmApply: (targetPageIds: string[], scope: ApplyScopeMode) => void;
}

export const ApplyScopeModal: React.FC<ApplyScopeModalProps> = ({
  open,
  title,
  description,
  pages,
  currentPageId,
  onClose,
  onConfirmApply,
}) => {
  const [scope, setScope] = useState<ApplyScopeMode>('selected');
  const [selectedIds, setSelectedIds] = useState<string[]>([currentPageId]);
  const [confirmStep, setConfirmStep] = useState(false);

  useEffect(() => {
    if (!open) return;
    setScope('selected');
    setSelectedIds([currentPageId]);
    setConfirmStep(false);
  }, [open, currentPageId]);

  if (!open) return null;

  const resolvedIds =
    scope === 'current'
      ? [currentPageId]
      : scope === 'entire-book'
        ? pages.map((p) => p.id)
        : selectedIds;

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleProceed = () => {
    if (resolvedIds.length === 0) return;
    if (resolvedIds.length > 1 && !confirmStep) {
      setConfirmStep(true);
      return;
    }
    onConfirmApply(resolvedIds, scope);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#5B0435]/42 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stationery-card border border-[#633F34]/25 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#633F34]/15">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#5B0435] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#A4524C]" />
              <span>{title}</span>
            </h2>
            <p className="text-xs text-[#633F34] mt-0.5">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#633F34] hover:text-[#5B0435] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!confirmStep ? (
          <>
            <div className="space-y-2">
              {(
                [
                  {
                    id: 'current',
                    label: 'This page only',
                    sub: 'Leaves all other pages untouched.',
                  },
                  {
                    id: 'selected',
                    label: 'Selected pages',
                    sub: 'Choose specific pages from this book.',
                  },
                  {
                    id: 'entire-book',
                    label: `The entire book (${pages.length} pages)`,
                    sub: 'Applies the page style across every page in this book.',
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScope(opt.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                    scope === opt.id
                      ? 'bg-[#F3E2CE] border-[#5B0435] text-[#5B0435]'
                      : 'bg-white/85 border-[#633F34]/20 text-[#633F34] hover:bg-white'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] opacity-80">{opt.sub}</div>
                </button>
              ))}
            </div>

            {scope === 'selected' && (
              <div className="max-h-44 overflow-y-auto rounded-xl border border-[#633F34]/18 bg-white/80 p-2 space-y-1">
                {pages.map((pg, idx) => {
                  const checked = selectedIds.includes(pg.id);
                  return (
                    <label
                      key={pg.id}
                      className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-[#F3E2CE]/55 text-xs text-[#5B0435] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleId(pg.id)}
                        className="accent-[#5B0435]"
                      />
                      <span className="font-typewriter text-[10px] text-[#A4524C] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate flex-1">{pg.title}</span>
                      {pg.id === currentPageId && (
                        <span className="text-[10px] text-[#A4524C] font-medium">(Current)</span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl bg-[#F3E2CE]/75 border border-[#A4524C]/35 p-4 space-y-2 text-xs text-[#5B0435]">
            <p className="font-semibold">Confirm Multi-Page Style Update</p>
            <p className="text-[#633F34] leading-relaxed">
              This will update paper texture, background color, and page styling on{' '}
              <strong className="text-[#5B0435] tabular-nums">{resolvedIds.length}</strong> pages in this
              book. Your photos, stickers, pockets, and written stories remain intact.
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#633F34]/15">
          {confirmStep ? (
            <button
              type="button"
              onClick={() => setConfirmStep(false)}
              className="px-3.5 py-2 text-xs font-medium text-[#633F34] hover:text-[#5B0435] cursor-pointer"
            >
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#633F34] hover:text-[#5B0435] cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={resolvedIds.length === 0}
            onClick={handleProceed}
            className="px-4 py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold hover:bg-[#49032B] disabled:opacity-40 cursor-pointer"
          >
            {confirmStep
              ? `Yes, Apply to ${resolvedIds.length} Pages`
              : resolvedIds.length > 1
                ? `Continue (${resolvedIds.length} Pages)`
                : 'Apply to Page'}
          </button>
        </div>
      </div>
    </div>
  );
};
