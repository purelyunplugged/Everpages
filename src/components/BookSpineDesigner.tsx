import React from 'react';
import { Sparkles } from 'lucide-react';
import {
  BookSpineDesign,
  ReadingRoomBook,
  SpineBorderStyle,
  SpineIllustration,
  SpineMaterial,
} from '../types/scrapbook';
import { SPINE_PRESETS } from '../data/readingRoomData';
import { ColorStudioPicker } from './ColorStudioPicker';
import { BookSpine } from './BookSpine';

interface BookSpineDesignerProps {
  title: string;
  author: string;
  genre: string;
  status: ReadingRoomBook['status'];
  spine: BookSpineDesign;
  onChange: (nextSpine: BookSpineDesign) => void;
}

const MATERIALS: Array<{ id: SpineMaterial; label: string }> = [
  { id: 'linen', label: 'Woven Linen' },
  { id: 'cloth', label: 'Cloth Hardcover' },
  { id: 'leather', label: 'Vintage Leather' },
  { id: 'embossed', label: 'Embossed Fabric' },
  { id: 'buckram', label: 'Library Buckram' },
  { id: 'matte', label: 'Matte Paper' },
];

const BORDERS: Array<{ id: SpineBorderStyle; label: string }> = [
  { id: 'bands', label: 'Raised Bands' },
  { id: 'double-rule', label: 'Double Rule' },
  { id: 'filigree', label: 'Filigree Frame' },
  { id: 'corner-frame', label: 'Dashed Stitch' },
  { id: 'minimal-tick', label: 'Minimal Ticks' },
  { id: 'none', label: 'Clean Edge' },
];

const ILLUSTRATIONS: Array<{ id: SpineIllustration; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'star', label: 'Star' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'moon', label: 'Crescent' },
  { id: 'flower', label: 'Blossom' },
  { id: 'key', label: 'Key' },
  { id: 'compass', label: 'Compass' },
  { id: 'crown', label: 'Crown' },
  { id: 'ribbon', label: 'Ribbon' },
];

const SPINE_QUICK_COLORS = [
  '#5B0435',
  '#A4524C',
  '#4F6550',
  '#345368',
  '#22283A',
  '#8D545B',
  '#C78946',
  '#633F34',
  '#EFE2CE',
  '#3B4D3E',
  '#7D5C70',
  '#231F20',
];

const ACCENT_QUICK_COLORS = [
  '#E4BF76',
  '#F6E7CB',
  '#EDA062',
  '#FFFFFF',
  '#3E2720',
  '#5B0435',
  '#D4B8C7',
  '#C8D5C0',
];

export const BookSpineDesigner: React.FC<BookSpineDesignerProps> = ({
  title,
  author,
  genre,
  status,
  spine,
  onChange,
}) => {
  const previewBook: ReadingRoomBook = {
    id: 'preview',
    title: title.trim() || 'Untitled Volume',
    author: author.trim() || 'Author Name',
    genre: genre.trim() || 'Literature',
    status,
    collectionIds: [],
    tags: [],
    dateAdded: '2026-12-09',
    quotes: [],
    readingNotes: [],
    readingMemories: [],
    spine,
    updatedAt: '2026-12-09',
  };

  const patchSpine = (patch: Partial<BookSpineDesign>) => {
    onChange({ ...spine, ...patch });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Live Physical Shelf Preview */}
      <div className="lg:col-span-4 flex flex-col items-center">
        <div className="w-full rounded-xl reading-room-wall border border-[#633F34]/20 pt-10 pb-0 px-6 flex flex-col items-center justify-end min-h-[320px] relative overflow-hidden">
          <span className="absolute top-3 left-3 text-[11px] font-medium text-[#633F34]/80">
            Live Spine Preview
          </span>
          <div className="flex items-end justify-center pb-0 z-10">
            <BookSpine book={previewBook} interactive={false} />
          </div>
          <div className="w-[calc(100%+3rem)] h-5 shelf-plank-walnut mt-0" />
        </div>

        {/* Dimensions Sliders */}
        <div className="w-full mt-4 space-y-3 bg-[#FBF4EC] border border-[#633F34]/15 rounded-xl p-3.5">
          <div>
            <div className="flex items-center justify-between text-xs text-[#633F34] mb-1">
              <span>Book Height</span>
              <span className="tabular-nums font-medium">{spine.heightPx}px</span>
            </div>
            <input
              type="range"
              min={186}
              max={258}
              value={spine.heightPx}
              onChange={(e) => patchSpine({ heightPx: Number(e.target.value) })}
              className="w-full accent-[#5B0435]"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-[#633F34] mb-1">
              <span>Spine Thickness</span>
              <span className="tabular-nums font-medium">{spine.widthPx}px</span>
            </div>
            <input
              type="range"
              min={36}
              max={68}
              value={spine.widthPx}
              onChange={(e) => patchSpine({ widthPx: Number(e.target.value) })}
              className="w-full accent-[#5B0435]"
            />
          </div>
        </div>
      </div>

      {/* Right: Controls */}
      <div className="lg:col-span-8 space-y-5">
        {/* Premade Spine Designs */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#A4524C] mb-2">
            Premade Spine Editions
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SPINE_PRESETS.map((preset) => {
              const active = spine.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...preset.design,
                      heightPx: spine.heightPx,
                      widthPx: spine.widthPx,
                    })
                  }
                  className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                    active
                      ? 'border-[#5B0435] bg-[#5B0435]/8 shadow-xs'
                      : 'border-[#633F34]/18 bg-[#FBF4EC] hover:border-[#A4524C]/50'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
                      style={{ backgroundColor: preset.design.color }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: preset.design.accentColor }}
                    />
                  </div>
                  <p className="text-xs font-semibold text-[#5B0435] truncate">{preset.name}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Spine & Foil Colors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#FBF4EC] border border-[#633F34]/15 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5B0435]">Spine Color</span>
              <span className="text-[11px] font-mono text-[#633F34] uppercase">{spine.color}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SPINE_QUICK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => patchSpine({ color: hex })}
                  title={hex}
                  className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                    spine.color.toLowerCase() === hex.toLowerCase()
                      ? 'ring-2 ring-[#5B0435] scale-110 border-white'
                      : 'border-[#633F34]/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <ColorStudioPicker
              value={spine.color}
              onChange={(hex) => patchSpine({ color: hex })}
              compact
              showHarmony={false}
            />
          </div>

          <div className="bg-[#FBF4EC] border border-[#633F34]/15 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5B0435]">Lettering & Foil Color</span>
              <button
                type="button"
                onClick={() => patchSpine({ goldFoil: !spine.goldFoil })}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                  spine.goldFoil
                    ? 'bg-[#EDA062]/25 border-[#EDA062] text-[#5B0435]'
                    : 'bg-white/60 border-[#633F34]/20 text-[#633F34]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{spine.goldFoil ? 'Gilt Sheen On' : 'Gilt Sheen Off'}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ACCENT_QUICK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => patchSpine({ accentColor: hex })}
                  title={hex}
                  className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                    spine.accentColor.toLowerCase() === hex.toLowerCase()
                      ? 'ring-2 ring-[#5B0435] scale-110 border-white'
                      : 'border-[#633F34]/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <ColorStudioPicker
              value={spine.accentColor}
              onChange={(hex) => patchSpine({ accentColor: hex })}
              compact
              showHarmony={false}
            />
          </div>
        </div>

        {/* Material & Border */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5B0435] mb-1.5">
              Material & Texture
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {MATERIALS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => patchSpine({ material: m.id })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs text-left border cursor-pointer transition-colors ${
                    spine.material === m.id
                      ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                      : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/18 hover:border-[#A4524C]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B0435] mb-1.5">
              Decorative Border & Bands
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {BORDERS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => patchSpine({ borderStyle: b.id })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs text-left border cursor-pointer transition-colors ${
                    spine.borderStyle === b.id
                      ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                      : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/18 hover:border-[#A4524C]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Typography & Illustration */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#5B0435] mb-1">
              Title Font
            </label>
            <select
              value={spine.titleTypography}
              onChange={(e) =>
                patchSpine({
                  titleTypography: e.target.value as BookSpineDesign['titleTypography'],
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs text-[#633F34]"
            >
              <option value="serif">Classic Serif</option>
              <option value="editorial">Editorial Display</option>
              <option value="handwritten">Handwritten</option>
              <option value="typewriter">Typewriter</option>
              <option value="sans">Modern Sans</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5B0435] mb-1">
              Author Font
            </label>
            <select
              value={spine.authorTypography}
              onChange={(e) =>
                patchSpine({
                  authorTypography: e.target.value as BookSpineDesign['authorTypography'],
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs text-[#633F34]"
            >
              <option value="serif">Serif</option>
              <option value="sans">Clean Sans</option>
              <option value="typewriter">Typewriter</option>
              <option value="handwritten">Handwritten</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5B0435] mb-1">
              Spine Ornament
            </label>
            <select
              value={spine.illustration}
              onChange={(e) =>
                patchSpine({
                  illustration: e.target.value as SpineIllustration,
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/22 text-xs text-[#633F34]"
            >
              {ILLUSTRATIONS.map((ill) => (
                <option key={ill.id} value={ill.id}>
                  {ill.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
