import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Palette, Sparkles } from 'lucide-react';
import { ScrapbookPalette } from '../types/scrapbook';
import {
  CURATED_SCRAPBOOK_PALETTES,
  getColorHarmonies,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  rgbToHex,
} from '../data/scrapbookPalettes';

interface ColorStudioPickerProps {
  value: string;
  onChange: (hex: string) => void;
  label?: string;
  palettes?: ScrapbookPalette[];
  activePaletteColors?: string[];
  compact?: boolean;
  showHarmony?: boolean;
}

export const ColorStudioPicker: React.FC<ColorStudioPickerProps> = ({
  value,
  onChange,
  label,
  palettes = CURATED_SCRAPBOOK_PALETTES,
  activePaletteColors,
  compact = false,
  showHarmony = true,
}) => {
  const safeHex = useMemo(() => normalizeHex(value || '#FBF4EC', '#FBF4EC'), [value]);
  const [hexDraft, setHexDraft] = useState(safeHex);
  const [sliderMode, setSliderMode] = useState<'hsl' | 'rgb'>('hsl');
  const [harmonyOpen, setHarmonyOpen] = useState(false);

  useEffect(() => {
    setHexDraft(safeHex);
  }, [safeHex]);

  const hsl = useMemo(() => hexToHsl(safeHex), [safeHex]);
  const rgb = useMemo(() => hexToRgb(safeHex), [safeHex]);
  const harmonies = useMemo(() => getColorHarmonies(safeHex), [safeHex]);

  // 2D Saturation / Lightness pad state derived from current HSL
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingPadRef = useRef(false);

  const handlePadPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const yPct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    // Map X -> saturation (0..100), Y -> lightness (top=96..bottom=8) with natural saturation attenuation
    const s = Math.round(xPct * 100);
    const topL = 100 - xPct * 48;
    const l = Math.round(Math.max(4, Math.min(98, topL * (1 - yPct))));
    onChange(hslToHex(hsl.h, s, l));
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingPadRef.current) return;
      handlePadPointer(e.clientX, e.clientY);
    };
    const onUp = () => {
      draggingPadRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  const hueColor = hslToHex(hsl.h, 100, 50);

  const quickSwatches = useMemo(() => {
    if (activePaletteColors && activePaletteColors.length > 0) {
      return activePaletteColors;
    }
    return [
      '#FBF4EC',
      '#F3E2CE',
      '#EEDCC5',
      '#E0AE7F',
      '#EDA062',
      '#D6844C',
      '#A4524C',
      '#843B37',
      '#633F34',
      '#472A22',
      '#5B0435',
      '#3E0524',
    ];
  }, [activePaletteColors]);

  return (
    <div className="space-y-2.5">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#633F34]">{label}</span>
          <span className="text-[11px] font-mono text-[#5B0435] tabular-nums">{safeHex}</span>
        </div>
      )}

      {/* Visual 2D Saturation/Lightness Canvas */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          draggingPadRef.current = true;
          handlePadPointer(e.clientX, e.clientY);
        }}
        className={`relative w-full rounded-lg overflow-hidden border border-[#633F34]/25 cursor-crosshair select-none touch-none ${
          compact ? 'h-24' : 'h-32'
        }`}
        style={{
          backgroundColor: hueColor,
          backgroundImage:
            'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, transparent)',
        }}
        title="Drag to choose exact tint, shade, or tone"
      >
        <div
          className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            left: `${hsl.s}%`,
            top: `${Math.max(4, Math.min(96, 100 - hsl.l))}%`,
            backgroundColor: safeHex,
          }}
        />
      </div>

      {/* Hue Slider + Native Picker Fallback + HEX Input */}
      <div className="flex items-center gap-2">
        <label
          className="relative w-8 h-8 rounded-lg border border-[#633F34]/25 shrink-0 overflow-hidden cursor-pointer shadow-xs"
          style={{ backgroundColor: safeHex }}
          title="Open system color wheel"
        >
          <input
            type="color"
            value={safeHex}
            onChange={(e) => onChange(normalizeHex(e.target.value, safeHex))}
            className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
          />
        </label>

        <div className="flex-1 space-y-1">
          <input
            type="range"
            min={0}
            max={359}
            value={hsl.h}
            onChange={(e) => onChange(hslToHex(Number(e.target.value), Math.max(10, hsl.s), hsl.l))}
            aria-label="Hue"
            className="w-full h-2.5 rounded-full appearance-none cursor-pointer"
            style={{
              background:
                'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
            }}
          />
        </div>

        <input
          type="text"
          value={hexDraft}
          onChange={(e) => {
            const v = e.target.value;
            setHexDraft(v);
            if (/^#?[0-9a-fA-F]{6}$/.test(v.trim())) {
              onChange(normalizeHex(v, safeHex));
            }
          }}
          onBlur={() => setHexDraft(safeHex)}
          maxLength={7}
          aria-label="HEX color code"
          className="w-[76px] px-2 py-1 text-[11px] font-mono uppercase bg-white border border-[#633F34]/25 rounded-md text-[#5B0435] focus:outline-none focus:border-[#5B0435]"
        />
      </div>

      {/* Quick Swatches */}
      <div className="flex flex-wrap items-center gap-1.5">
        {quickSwatches.map((sw, idx) => {
          const norm = normalizeHex(sw);
          const active = norm === safeHex;
          return (
            <button
              key={`${norm}-${idx}`}
              type="button"
              onClick={() => onChange(norm)}
              title={norm}
              className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                active ? 'ring-2 ring-[#5B0435] ring-offset-1 scale-110' : 'border-black/15 hover:scale-105'
              }`}
              style={{ backgroundColor: norm }}
            />
          );
        })}
      </div>

      {/* HSL / RGB Fine-Tuning Sliders */}
      <div className="rounded-lg bg-[#FBF4EC]/80 border border-[#633F34]/15 p-2 space-y-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-semibold uppercase tracking-wider text-[#A4524C]">Fine Tune</span>
          <div className="flex items-center gap-1 bg-white/80 rounded p-0.5 border border-[#633F34]/15">
            <button
              type="button"
              onClick={() => setSliderMode('hsl')}
              className={`px-1.5 py-0.5 rounded cursor-pointer font-medium ${
                sliderMode === 'hsl' ? 'bg-[#5B0435] text-[#FBF4EC]' : 'text-[#633F34]'
              }`}
            >
              HSL
            </button>
            <button
              type="button"
              onClick={() => setSliderMode('rgb')}
              className={`px-1.5 py-0.5 rounded cursor-pointer font-medium ${
                sliderMode === 'rgb' ? 'bg-[#5B0435] text-[#FBF4EC]' : 'text-[#633F34]'
              }`}
            >
              RGB
            </button>
          </div>
        </div>

        {sliderMode === 'hsl' ? (
          <div className="space-y-1 text-[10px] text-[#633F34]">
            <label className="flex items-center gap-2">
              <span className="w-7 font-medium">Sat</span>
              <input
                type="range"
                min={0}
                max={100}
                value={hsl.s}
                onChange={(e) => onChange(hslToHex(hsl.h, Number(e.target.value), hsl.l))}
                className="flex-1 accent-[#5B0435]"
              />
              <span className="w-7 text-right tabular-nums">{hsl.s}%</span>
            </label>
            <label className="flex items-center gap-2">
              <span className="w-7 font-medium">Light</span>
              <input
                type="range"
                min={2}
                max={98}
                value={hsl.l}
                onChange={(e) => onChange(hslToHex(hsl.h, hsl.s, Number(e.target.value)))}
                className="flex-1 accent-[#5B0435]"
              />
              <span className="w-7 text-right tabular-nums">{hsl.l}%</span>
            </label>
          </div>
        ) : (
          <div className="space-y-1 text-[10px] text-[#633F34]">
            <label className="flex items-center gap-2">
              <span className="w-4 font-medium">R</span>
              <input
                type="range"
                min={0}
                max={255}
                value={rgb.r}
                onChange={(e) => onChange(rgbToHex(Number(e.target.value), rgb.g, rgb.b))}
                className="flex-1 accent-[#A4524C]"
              />
              <span className="w-7 text-right tabular-nums">{rgb.r}</span>
            </label>
            <label className="flex items-center gap-2">
              <span className="w-4 font-medium">G</span>
              <input
                type="range"
                min={0}
                max={255}
                value={rgb.g}
                onChange={(e) => onChange(rgbToHex(rgb.r, Number(e.target.value), rgb.b))}
                className="flex-1 accent-[#5B0435]"
              />
              <span className="w-7 text-right tabular-nums">{rgb.g}</span>
            </label>
            <label className="flex items-center gap-2">
              <span className="w-4 font-medium">B</span>
              <input
                type="range"
                min={0}
                max={255}
                value={rgb.b}
                onChange={(e) => onChange(rgbToHex(rgb.r, rgb.g, Number(e.target.value)))}
                className="flex-1 accent-[#5B0435]"
              />
              <span className="w-7 text-right tabular-nums">{rgb.b}</span>
            </label>
          </div>
        )}
      </div>

      {/* Optional Color Harmony Assistant (Never auto-applied — click a swatch to apply) */}
      {showHarmony && (
        <div className="rounded-lg border border-[#633F34]/15 bg-white/75 overflow-hidden">
          <button
            type="button"
            onClick={() => setHarmonyOpen((v) => !v)}
            className="w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] font-medium text-[#5B0435] hover:bg-[#F3E2CE]/60 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#A4524C]" />
              <span>Color Harmony Suggestions</span>
            </span>
            <span className="text-[10px] text-[#633F34]">{harmonyOpen ? 'Hide' : 'Show'}</span>
          </button>

          {harmonyOpen && (
            <div className="p-2.5 pt-1.5 space-y-2 border-t border-[#633F34]/10 text-[10px]">
              <p className="text-[#633F34]">Click any suggested swatch below to apply it:</p>
              {(
                [
                  { label: 'Complementary', list: harmonies.complementary },
                  { label: 'Analogous', list: harmonies.analogous },
                  { label: 'Monochromatic', list: harmonies.monochromatic },
                  { label: 'Warm Mix', list: harmonies.warm },
                  { label: 'Cool Mix', list: harmonies.cool },
                ] as const
              ).map((group) => (
                <div key={group.label} className="flex items-center justify-between gap-2">
                  <span className="text-[#633F34] font-medium truncate">{group.label}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {group.list.map((c, idx) => (
                      <button
                        key={`${group.label}-${idx}`}
                        type="button"
                        onClick={() => onChange(c)}
                        title={`Apply ${c}`}
                        className="w-4 h-4 rounded-sm border border-black/15 cursor-pointer hover:scale-115 transition-transform"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Optional Palette Quick Row */}
      {!compact && palettes.length > 0 && (
        <details className="rounded-lg border border-[#633F34]/15 bg-white/70">
          <summary className="px-2.5 py-1.5 text-[11px] font-medium text-[#5B0435] cursor-pointer flex items-center gap-1.5 list-none">
            <Palette className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>Pick from Scrapbook Palettes</span>
          </summary>
          <div className="p-2 pt-1 max-h-36 overflow-y-auto space-y-1.5 border-t border-[#633F34]/10">
            {palettes.map((pal) => (
              <div key={pal.id} className="flex items-center justify-between gap-2 text-[10px]">
                <span className="truncate text-[#633F34] font-medium">{pal.name}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {[
                    pal.colors.background,
                    pal.colors.paper,
                    pal.colors.heading,
                    pal.colors.accent,
                    pal.colors.highlight,
                  ].map((sw, i) => (
                    <button
                      key={`${pal.id}-${i}`}
                      type="button"
                      onClick={() => onChange(sw)}
                      title={`${pal.name}: ${sw}`}
                      className="w-3.5 h-3.5 rounded-full border border-black/15 cursor-pointer hover:scale-115 transition-transform"
                      style={{ backgroundColor: sw }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
};
