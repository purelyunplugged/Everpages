import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Sparkles, X } from 'lucide-react';
import {
  AESTHETIC_PHOTO_CATEGORIES,
  AESTHETIC_PHOTO_GALLERY,
  AestheticPhotoCategory,
  AestheticPhotoPreset,
} from '../data/aestheticGallery';

interface AestheticPhotoPickerProps {
  selected?: string | string[] | null;
  onSelect: (src: string, preset: AestheticPhotoPreset) => void;
  onClear?: () => void;
  collapsible?: boolean;
  defaultOpen?: boolean;
  buttonLabel?: string;
  gridCols?: 2 | 3 | 4;
  maxHeightClass?: string;
}

export const AestheticPhotoPicker: React.FC<AestheticPhotoPickerProps> = ({
  selected,
  onSelect,
  onClear,
  collapsible = true,
  defaultOpen = false,
  buttonLabel = 'Choose Aesthetic Picture',
  gridCols = 4,
  maxHeightClass = 'max-h-56',
}) => {
  const [open, setOpen] = useState(defaultOpen || !collapsible);
  const [category, setCategory] = useState<AestheticPhotoCategory>('All');

  const selectedSet = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(Array.isArray(selected) ? selected : [selected]);
  }, [selected]);

  const filtered = useMemo(() => {
    if (category === 'All') return AESTHETIC_PHOTO_GALLERY;
    return AESTHETIC_PHOTO_GALLERY.filter((item) => item.category === category);
  }, [category]);

  const gridClass =
    gridCols === 2
      ? 'grid-cols-2'
      : gridCols === 3
        ? 'grid-cols-3'
        : 'grid-cols-2 sm:grid-cols-4';

  return (
    <div className="space-y-2">
      {collapsible && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              open
                ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                : 'bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] border-[#633F34]/22'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>{buttonLabel}</span>
            <span className="text-[10px] opacity-80">({AESTHETIC_PHOTO_GALLERY.length})</span>
            {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {onClear && selectedSet.size > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 text-[11px] text-[#A4524C] hover:text-[#5B0435] hover:underline cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      )}

      {open && (
        <div className="rounded-xl bg-[#FBF4EC] border border-[#633F34]/22 p-2.5 space-y-2.5 shadow-inner">
          {/* Category Filter Row */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {AESTHETIC_PHOTO_CATEGORIES.map((cat) => {
              const active = category === cat;
              const count =
                cat === 'All'
                  ? AESTHETIC_PHOTO_GALLERY.length
                  : AESTHETIC_PHOTO_GALLERY.filter((item) => item.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#5B0435] text-[#FBF4EC]'
                      : 'bg-[#F3E2CE]/80 text-[#633F34] hover:bg-[#E0AE7F]/45'
                  }`}
                >
                  {cat} <span className="opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Thumbnail Grid */}
          <div className={`grid ${gridClass} gap-2 overflow-y-auto pr-0.5 ${maxHeightClass}`}>
            {filtered.map((item) => {
              const isSelected = selectedSet.has(item.src);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.src, item)}
                  title={`${item.label} · ${item.category}`}
                  className={`group relative rounded-lg overflow-hidden border text-left transition-all cursor-pointer bg-[#FFFDF9] ${
                    isSelected
                      ? 'border-[#5B0435] ring-2 ring-[#EDA062]/70'
                      : 'border-[#633F34]/20 hover:border-[#A4524C]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EEDCC5]">
                    <img
                      src={item.src}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="px-1.5 py-1 bg-[#FFFDF9] border-t border-[#633F34]/10">
                    <p className="text-[10px] font-medium text-[#5B0435] truncate">{item.label}</p>
                  </div>
                  {isSelected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#5B0435] text-[#FBF4EC] flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
