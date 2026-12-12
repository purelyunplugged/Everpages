import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  Quote,
  Send,
  Shapes,
  Sparkles,
  Sticker,
  SwatchBook,
  Trash2,
} from 'lucide-react';
import {
  MoodboardCanvas,
  MoodboardElement,
  PaperStyle,
  ScrapbookBook,
  ScrapbookElement,
} from '../types/scrapbook';
import { MOODBOARD_THEMES } from '../data/stage1SeedData';
import { STICKER_LIBRARY, WASHI_LIBRARY } from '../data/stickersAndWashi';
import { getColorHarmonies, isColorDark } from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { ColorStudioPicker } from './ColorStudioPicker';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface MoodboardViewProps {
  moodboards: MoodboardCanvas[];
  books: ScrapbookBook[];
  onSaveMoodboards: (boards: MoodboardCanvas[]) => void;
  onPlaceInScrapbook: (
    bookId: string,
    pageIndex: number,
    el: Omit<ScrapbookElement, 'id' | 'zIndex'>
  ) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
}

const TEXTURE_CSS: Record<
  NonNullable<MoodboardElement['textureKind']>,
  { label: string; css: string }
> = {
  linen: {
    label: 'Woven Linen',
    css: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 1px, transparent 1px, transparent 4px)',
  },
  velvet: {
    label: 'Soft Velvet',
    css: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.22), transparent 60%), linear-gradient(145deg, rgba(255,255,255,0.08), rgba(0,0,0,0.22))',
  },
  watercolor: {
    label: 'Watercolor Wash',
    css: 'radial-gradient(ellipse at 25% 30%, rgba(255,255,255,0.36), transparent 55%), radial-gradient(ellipse at 75% 75%, rgba(0,0,0,0.12), transparent 60%)',
  },
  kraft: {
    label: 'Recycled Kraft',
    css: 'repeating-linear-gradient(45deg, rgba(99,63,52,0.05) 0px, rgba(99,63,52,0.05) 2px, transparent 2px, transparent 7px)',
  },
  silk: {
    label: 'Raw Silk',
    css: 'linear-gradient(125deg, rgba(255,255,255,0.35) 0%, transparent 40%, rgba(255,255,255,0.22) 65%, transparent 100%)',
  },
  'botanical-paper': {
    label: 'Botanical Fibre',
    css: 'radial-gradient(circle at 20% 80%, rgba(224,174,127,0.28), transparent 45%), radial-gradient(circle at 80% 25%, rgba(164,82,76,0.14), transparent 45%)',
  },
};

const CANVAS_W = 760;
const CANVAS_H = 540;

export const MoodboardView: React.FC<MoodboardViewProps> = ({
  moodboards,
  books,
  onSaveMoodboards,
  onPlaceInScrapbook,
  onOpenReader,
}) => {
  const [activeBoardId, setActiveBoardId] = useState<string>(moodboards[0]?.id ?? '');
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [toolDrawer, setToolDrawer] = useState<
    'add' | 'palette' | 'canvas' | 'themes' | 'stickers'
  >('add');

  // Seed color for manual palette generator
  const [seedColor, setSeedColor] = useState('#EDA062');
  const [swatchLabelDraft, setSwatchLabelDraft] = useState('Evening Glow');
  const [noteDraft, setNoteDraft] = useState('');
  const [placeConfirm, setPlaceConfirm] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    elId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const activeBoard = useMemo(
    () => moodboards.find((b) => b.id === activeBoardId) ?? moodboards[0] ?? null,
    [moodboards, activeBoardId]
  );

  const selectedEl = useMemo(
    () =>
      activeBoard && selectedElId
        ? activeBoard.elements.find((e) => e.id === selectedElId) ?? null
        : null,
    [activeBoard, selectedElId]
  );

  const generatedHarmonies = useMemo(() => getColorHarmonies(seedColor), [seedColor]);

  const updateBoard = (boardId: string, patch: Partial<MoodboardCanvas>) => {
    const now = new Date().toISOString();
    onSaveMoodboards(
      moodboards.map((b) => (b.id === boardId ? { ...b, ...patch, updatedAt: now } : b))
    );
  };

  const addElementToBoard = (partial: Omit<MoodboardElement, 'id' | 'zIndex'>) => {
    if (!activeBoard) return;
    const maxZ = activeBoard.elements.reduce((m, e) => Math.max(m, e.zIndex), 1);
    const created: MoodboardElement = {
      ...partial,
      id: `mbe_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      zIndex: maxZ + 1,
    };
    updateBoard(activeBoard.id, { elements: [...activeBoard.elements, created] });
    setSelectedElId(created.id);
  };

  const updateElement = (elId: string, patch: Partial<MoodboardElement>) => {
    if (!activeBoard) return;
    updateBoard(activeBoard.id, {
      elements: activeBoard.elements.map((e) => (e.id === elId ? { ...e, ...patch } : e)),
    });
  };

  const deleteElement = (elId: string) => {
    if (!activeBoard) return;
    updateBoard(activeBoard.id, {
      elements: activeBoard.elements.filter((e) => e.id !== elId),
    });
    if (selectedElId === elId) setSelectedElId(null);
  };

  const createFromTheme = (themeId?: string) => {
    const theme = MOODBOARD_THEMES.find((t) => t.id === themeId);
    const now = new Date().toISOString();
    const created: MoodboardCanvas = {
      id: `mb_${Date.now()}`,
      title: theme ? theme.name : 'Untitled Moment',
      themeName: theme ? theme.name : 'Custom Atmosphere',
      memoryNote: theme ? theme.subtitle : 'Colors, textures, and fragments of how this moment felt.',
      dateISO: now.slice(0, 10),
      canvasBgColor: theme ? theme.canvasBgColor : '#F5E8D8',
      paperTexture: theme ? theme.paperTexture : 'cream',
      paletteSwatches: theme
        ? [...theme.paletteSwatches]
        : ['#5B0435', '#A4524C', '#EDA062', '#E0AE7F', '#633F34'],
      elements: theme ? theme.createElements() : [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveMoodboards([created, ...moodboards]);
    setActiveBoardId(created.id);
    setSelectedElId(null);
  };

  const handlePointerDownEl = (e: React.PointerEvent, el: MoodboardElement) => {
    e.stopPropagation();
    setSelectedElId(el.id);
    dragStateRef.current = {
      elId: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: el.x,
      origY: el.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMoveEl = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    if (!drag || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const dx = (e.clientX - drag.startClientX) * scaleX;
    const dy = (e.clientY - drag.startClientY) * scaleY;
    updateElement(drag.elId, {
      x: Math.round(drag.origX + dx),
      y: Math.round(drag.origY + dy),
    });
  };

  const handlePointerUpEl = () => {
    dragStateRef.current = null;
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readAndOptimizeImageFile(file, 1100);
    addElementToBoard({
      type: 'photo',
      x: 110,
      y: 90,
      width: 230,
      height: 250,
      rotation: -2,
      opacity: 1,
      src: dataUrl,
      caption: 'Captured atmosphere',
    });
    e.target.value = '';
  };

  const handleSendToLinkedScrapbook = () => {
    if (!activeBoard || !activeBoard.linkedBookId) return;
    const targetBook = books.find((b) => b.id === activeBoard.linkedBookId);
    if (!targetBook) return;
    const pageIdx = activeBoard.linkedPageId
      ? Math.max(0, targetBook.pages.findIndex((p) => p.id === activeBoard.linkedPageId))
      : 0;

    onPlaceInScrapbook(targetBook.id, pageIdx, {
      type: 'text',
      x: 130,
      y: 190,
      width: 480,
      height: 170,
      rotation: -1,
      locked: false,
      opacity: 1,
      content: `Moodboard: ${activeBoard.title}\n${activeBoard.memoryNote}\nPalette: ${activeBoard.paletteSwatches.join(' · ')}`,
      textVariant: 'quote',
      fontFamily: 'serif',
      fontSize: 19,
      textColor: isColorDark(activeBoard.canvasBgColor) ? '#FBF4EC' : '#3D211B',
      textAlign: 'left',
      lineHeight: 1.5,
      boxBgColor: activeBoard.canvasBgColor,
      borderColor: activeBoard.paletteSwatches[0] || '#5B0435',
      borderWidth: 2,
    });
    setPlaceConfirm(true);
    setTimeout(() => setPlaceConfirm(false), 2600);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-4 sm:px-8 lg:px-10 py-8 max-w-[1380px] mx-auto w-full space-y-6">
      <header className="pb-5 border-b border-[#633F34]/15 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Atmospheric Visual Collage Studio</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Moodboard of a Moment
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2">
            Gather photographs, fabric textures, pressed flowers, color swatches, and handwritten fragments to preserve how a memory felt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={activeBoard?.id ?? ''}
            onChange={(e) => {
              setActiveBoardId(e.target.value);
              setSelectedElId(null);
            }}
            aria-label="Select moodboard"
            className="px-3 py-2 rounded-xl bg-[#FBF4EC] border border-[#633F34]/22 text-xs font-medium text-[#5B0435]"
          >
            {moodboards.map((mb) => (
              <option key={mb.id} value={mb.id}>
                {mb.title} ({mb.dateISO})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => createFromTheme()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032A] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>New Blank Moodboard</span>
          </button>
        </div>
      </header>

      {!activeBoard ? (
        <div className="stationery-card rounded-2xl p-10 text-center space-y-3">
          <p className="font-serif-display text-2xl text-[#5B0435]">
            A new little world is waiting to be created.
          </p>
          <p className="text-xs text-[#633F34]">
            Start from a blank canvas or choose one of the curated atmospheric moodboard themes.
          </p>
          <button
            type="button"
            onClick={() => createFromTheme(MOODBOARD_THEMES[0].id)}
            className="px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
          >
            Create First Moodboard
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Creative Studio Controls */}
          <aside className="lg:col-span-4 stationery-card rounded-2xl p-4 space-y-4">
            {/* Tool Subtabs */}
            <div className="grid grid-cols-5 gap-1 p-1 bg-[#EBD2B7]/55 rounded-xl">
              {[
                { id: 'add', label: 'Add', Icon: Plus },
                { id: 'palette', label: 'Colors', Icon: Palette },
                { id: 'stickers', label: 'Decor', Icon: Sticker },
                { id: 'canvas', label: 'Board', Icon: Layers },
                { id: 'themes', label: 'Themes', Icon: Sparkles },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setToolDrawer(id as typeof toolDrawer)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-medium cursor-pointer transition-colors ${
                    toolDrawer === id
                      ? 'bg-[#5B0435] text-[#FBF4EC]'
                      : 'text-[#633F34] hover:bg-[#FBF4EC]/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 mb-0.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* SUBTAB: ADD COLLAGE ITEMS */}
            {toolDrawer === 'add' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5 text-[#EDA062]" />
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      addElementToBoard({
                        type: 'postcard',
                        x: 240,
                        y: 160,
                        width: 245,
                        height: 165,
                        rotation: 2,
                        opacity: 1,
                        src: '/src/assets/images/photo_seaside_walk_1796823740000.jpg',
                        caption: 'Greetings from a quiet afternoon',
                      })
                    }
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#FBF4EC] border border-[#633F34]/22 text-[#5B0435] font-medium cursor-pointer hover:border-[#5B0435]"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Add Postcard</span>
                  </button>
                </div>

                <AestheticPhotoPicker
                  buttonLabel="Aesthetic Pictures"
                  gridCols={2}
                  maxHeightClass="max-h-48"
                  onSelect={(src, preset) =>
                    addElementToBoard({
                      type: 'photo',
                      x: 120 + Math.round(Math.random() * 60),
                      y: 95 + Math.round(Math.random() * 50),
                      width: 230,
                      height: 250,
                      rotation: Math.random() > 0.5 ? -2 : 2,
                      opacity: 1,
                      src,
                      caption: preset.label,
                    })
                  }
                />

                {/* Add Note or Quote */}
                <div className="space-y-2 bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-3">
                  <label className="font-semibold text-[#5B0435] block">
                    Add Handwritten Note or Quote
                  </label>
                  <textarea
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Write a sensory word, quote, or feeling..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        addElementToBoard({
                          type: 'note',
                          x: 190,
                          y: 180,
                          width: 250,
                          height: 120,
                          rotation: -1.5,
                          opacity: 1,
                          text: noteDraft.trim() || 'Warm tea, soft light, and unhurried hours.',
                          fontFamily: 'handwritten',
                          textColor: '#5B0435',
                          bgColor: '#FCF6EE',
                        });
                        setNoteDraft('');
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-[#EEDCC5] text-[#5B0435] font-medium cursor-pointer"
                    >
                      + Handwritten Note
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addElementToBoard({
                          type: 'quote',
                          x: 200,
                          y: 220,
                          width: 270,
                          height: 115,
                          rotation: 1,
                          opacity: 1,
                          text: noteDraft.trim() || 'Every season leaves its own color behind.',
                          fontFamily: 'serif',
                          textColor: '#3D211B',
                          bgColor: '#FFFDF9',
                        });
                        setNoteDraft('');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#A4524C] text-[#FBF4EC] font-medium cursor-pointer"
                    >
                      <Quote className="w-3 h-3" />
                      <span>+ Quote</span>
                    </button>
                  </div>
                </div>

                {/* Add Fabric & Paper Textures */}
                <div className="space-y-2">
                  <span className="font-semibold text-[#5B0435] block">
                    Fabric &amp; Paper Texture Swatches
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.entries(TEXTURE_CSS) as Array<[NonNullable<MoodboardElement['textureKind']>, { label: string; css: string }]>).map(
                      ([kind, info]) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() =>
                            addElementToBoard({
                              type: 'texture',
                              x: 280,
                              y: 140,
                              width: 140,
                              height: 145,
                              rotation: Math.round(Math.random() * 8 - 4),
                              opacity: 1,
                              color: seedColor,
                              textureKind: kind,
                              label: info.label,
                            })
                          }
                          className="p-2 rounded-lg bg-[#FFFDF9] border border-[#633F34]/18 hover:border-[#5B0435] text-left cursor-pointer"
                        >
                          <span
                            className="block w-full h-8 rounded mb-1 border border-black/10"
                            style={{ backgroundColor: seedColor, backgroundImage: info.css }}
                          />
                          <span className="block text-[10px] font-medium text-[#633F34] truncate">
                            {info.label}
                          </span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Add Decorative Shapes */}
                <div className="space-y-1.5">
                  <span className="font-semibold text-[#5B0435] flex items-center gap-1">
                    <Shapes className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Decorative Collage Shapes</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(['arch', 'circle', 'pill', 'stamp', 'torn-paper'] as const).map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() =>
                          addElementToBoard({
                            type: 'shape',
                            x: 310,
                            y: 190,
                            width: 120,
                            height: sk === 'pill' ? 46 : 130,
                            rotation: 0,
                            opacity: 0.9,
                            color: seedColor,
                            shapeKind: sk,
                            label: sk === 'pill' ? 'Warm Memory' : undefined,
                          })
                        }
                        className="px-2.5 py-1 rounded-md bg-[#FBF4EC] border border-[#633F34]/20 capitalize text-[11px] text-[#5B0435] cursor-pointer"
                      >
                        + {sk.replace('-', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: COLOR SWATCHES & MANUAL PALETTE GENERATOR */}
            {toolDrawer === 'palette' && (
              <div className="space-y-4 text-xs">
                <ColorStudioPicker
                  label="Choose Seed Color"
                  value={seedColor}
                  onChange={setSeedColor}
                  compact
                />

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={swatchLabelDraft}
                    onChange={(e) => setSwatchLabelDraft(e.target.value)}
                    placeholder="Swatch name..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addElementToBoard({
                        type: 'swatch',
                        x: 310,
                        y: 160,
                        width: 100,
                        height: 124,
                        rotation: 2,
                        opacity: 1,
                        color: seedColor,
                        label: swatchLabelDraft.trim() || seedColor.toUpperCase(),
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer"
                  >
                    <SwatchBook className="w-3.5 h-3.5" />
                    <span>Add Swatch</span>
                  </button>
                </div>

                {/* Manual Harmony Palette Generator */}
                <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-3 space-y-2.5">
                  <p className="font-semibold text-[#5B0435]">
                    Palette Harmonies from {seedColor.toUpperCase()}
                  </p>
                  <p className="text-[11px] text-[#633F34]">
                    Click any generated color to place it as a swatch card or pin to this board’s strip.
                  </p>
                  <div className="space-y-2">
                    {(
                      Object.entries(generatedHarmonies) as Array<[string, string[]]>
                    ).map(([harmonyName, colors]) => (
                      <div key={harmonyName} className="space-y-1">
                        <span className="text-[10px] uppercase tracking-wider text-[#A4524C] font-medium">
                          {harmonyName}
                        </span>
                        <div className="flex gap-1.5">
                          {colors.map((hex, i) => (
                            <button
                              key={`${harmonyName}-${i}`}
                              type="button"
                              onClick={() => {
                                addElementToBoard({
                                  type: 'swatch',
                                  x: 240 + i * 28,
                                  y: 190,
                                  width: 92,
                                  height: 112,
                                  rotation: i - 1,
                                  opacity: 1,
                                  color: hex,
                                  label: harmonyName,
                                });
                                if (!activeBoard.paletteSwatches.includes(hex)) {
                                  updateBoard(activeBoard.id, {
                                    paletteSwatches: [...activeBoard.paletteSwatches.slice(0, 6), hex],
                                  });
                                }
                              }}
                              title={`Place ${hex}`}
                              className="w-8 h-8 rounded-lg border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: STICKERS, FLOWERS & WASHI TAPE */}
            {toolDrawer === 'stickers' && (
              <div className="space-y-4 text-xs max-h-[440px] overflow-y-auto pr-1">
                <div>
                  <p className="font-semibold text-[#5B0435] mb-2">Washi Tape</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WASHI_LIBRARY.slice(0, 8).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          addElementToBoard({
                            type: 'washi',
                            x: 220,
                            y: 120,
                            width: 150,
                            height: 30,
                            rotation: -6,
                            opacity: 0.92,
                            assetId: w.id,
                          })
                        }
                        className="p-2 rounded-lg bg-[#FFFDF9] border border-[#633F34]/15 hover:border-[#5B0435] text-left cursor-pointer"
                      >
                        <div className="h-4 w-full rounded-xs washi-edge mb-1" style={w.bgStyle} />
                        <span className="text-[10px] text-[#633F34] truncate block">{w.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[#5B0435] mb-2">Flowers, Stamps &amp; Objects</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {STICKER_LIBRARY.slice(0, 24).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          addElementToBoard({
                            type: 'sticker',
                            x: 320,
                            y: 220,
                            width: Math.min(110, st.defaultW),
                            height: Math.min(110, st.defaultH),
                            rotation: 4,
                            opacity: 1,
                            assetId: st.id,
                          })
                        }
                        title={st.name}
                        className="p-2 rounded-lg bg-[#FFFDF9] border border-[#633F34]/15 hover:border-[#5B0435] flex items-center justify-center h-16 cursor-pointer"
                      >
                        <div className="w-10 h-10 flex items-center justify-center">{st.render()}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: BOARD DETAILS, PAPER & SCRAPBOOK CONNECTION */}
            {toolDrawer === 'canvas' && (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-[#5B0435] mb-1">Moodboard Title</label>
                  <input
                    type="text"
                    value={activeBoard.title}
                    onChange={(e) => updateBoard(activeBoard.id, { title: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5B0435] mb-1">
                    Atmosphere &amp; Memory Note
                  </label>
                  <textarea
                    rows={2}
                    value={activeBoard.memoryNote}
                    onChange={(e) => updateBoard(activeBoard.id, { memoryNote: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20"
                  />
                </div>

                <ColorStudioPicker
                  label="Canvas Backdrop Color"
                  value={activeBoard.canvasBgColor}
                  onChange={(hex) => updateBoard(activeBoard.id, { canvasBgColor: hex })}
                  compact
                />

                <div>
                  <label className="block font-semibold text-[#5B0435] mb-1">Paper Texture</label>
                  <select
                    value={activeBoard.paperTexture}
                    onChange={(e) =>
                      updateBoard(activeBoard.id, { paperTexture: e.target.value as PaperStyle })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20"
                  >
                    <option value="cream">Cream Paper</option>
                    <option value="linen">Woven Linen</option>
                    <option value="cotton">Cotton Cardstock</option>
                    <option value="vintage">Vintage Aged</option>
                    <option value="watercolor">Watercolor Wash</option>
                    <option value="parchment">Handmade Parchment</option>
                    <option value="dark">Midnight Paper</option>
                  </select>
                </div>

                {books.length > 0 && (
                  <div className="bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl p-3 space-y-2">
                    <label className="block font-semibold text-[#5B0435]">
                      Connect to a Scrapbook
                    </label>
                    <select
                      value={activeBoard.linkedBookId ?? ''}
                      onChange={(e) =>
                        updateBoard(activeBoard.id, {
                          linkedBookId: e.target.value || undefined,
                          linkedPageId: undefined,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#FBF4EC] border border-[#633F34]/20"
                    >
                      <option value="">Not connected yet</option>
                      {books.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title}
                        </option>
                      ))}
                    </select>
                    {activeBoard.linkedBookId && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleSendToLinkedScrapbook}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>{placeConfirm ? 'Added to Page!' : 'Place Mood Card'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReader(activeBoard.linkedBookId!, 0)}
                          className="px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-[#5B0435] font-medium cursor-pointer"
                        >
                          Open Book
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {moodboards.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const remaining = moodboards.filter((m) => m.id !== activeBoard.id);
                      onSaveMoodboards(remaining);
                      setActiveBoardId(remaining[0]?.id ?? '');
                      setSelectedElId(null);
                    }}
                    className="inline-flex items-center gap-1 text-[#A4524C] hover:text-[#5B0435] cursor-pointer pt-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete this moodboard</span>
                  </button>
                )}
              </div>
            )}

            {/* SUBTAB: CURATED MOODBOARD THEMES */}
            {toolDrawer === 'themes' && (
              <div className="space-y-2.5 text-xs">
                <p className="text-[#633F34]">
                  Start a new editable moodboard from a curated atmosphere:
                </p>
                {MOODBOARD_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => createFromTheme(theme.id)}
                    className="w-full text-left p-3 rounded-xl bg-[#FFFDF9] border border-[#633F34]/18 hover:border-[#5B0435] transition-colors cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif-display text-sm font-semibold text-[#5B0435]">
                        {theme.name}
                      </span>
                      <div className="flex gap-1">
                        {theme.paletteSwatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-3.5 h-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#633F34]/85">{theme.subtitle}</p>
                  </button>
                ))}
              </div>
            )}
          </aside>

          {/* Right: Interactive Collage Canvas + Selected Item Inspector */}
          <div className="lg:col-span-8 space-y-4">
            {/* Palette Ribbon & Title Strip */}
            <div className="bg-[#FBF4EC] border border-[#633F34]/18 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                  {activeBoard.title}
                </h2>
                <p className="text-xs text-[#633F34]">{activeBoard.memoryNote}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {activeBoard.paletteSwatches.map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    title={hex}
                    className="w-6 h-6 rounded-md border border-black/15 shadow-xs"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Freeform Interactive Canvas */}
            <div className="bg-[#E5CEB2]/60 border border-[#633F34]/22 rounded-2xl p-3 sm:p-5 overflow-hidden">
              <div
                ref={stageRef}
                onClick={() => setSelectedElId(null)}
                className={`relative w-full aspect-[760/540] rounded-xl shadow-[0_18px_42px_rgba(45,22,16,0.22)] overflow-hidden select-none paper-texture-${activeBoard.paperTexture}`}
                style={{ backgroundColor: activeBoard.canvasBgColor }}
              >
                {activeBoard.elements
                  .slice()
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map((el) => {
                    const isSel = selectedElId === el.id;
                    const leftPct = (el.x / CANVAS_W) * 100;
                    const topPct = (el.y / CANVAS_H) * 100;
                    const widthPct = (el.width / CANVAS_W) * 100;
                    const heightPct = (el.height / CANVAS_H) * 100;

                    const stickerDef =
                      el.type === 'sticker'
                        ? STICKER_LIBRARY.find((s) => s.id === el.assetId)
                        : null;
                    const washiDef =
                      el.type === 'washi'
                        ? WASHI_LIBRARY.find((w) => w.id === el.assetId)
                        : null;

                    return (
                      <div
                        key={el.id}
                        onPointerDown={(e) => handlePointerDownEl(e, el)}
                        onPointerMove={handlePointerMoveEl}
                        onPointerUp={handlePointerUpEl}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          width: `${widthPct}%`,
                          height: `${heightPct}%`,
                          zIndex: el.zIndex,
                          opacity: el.opacity,
                          transform: `rotate(${el.rotation}deg)`,
                          touchAction: 'none',
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing transition-shadow ${
                          isSel ? 'ring-2 ring-[#5B0435] ring-offset-2' : ''
                        }`}
                      >
                        {el.type === 'photo' && (
                          <div className="w-full h-full bg-[#FFFDF9] p-2 pb-6 border border-[#633F34]/18 shadow-md flex flex-col">
                            <div className="flex-1 min-h-0 overflow-hidden bg-[#EEDCC5]">
                              {el.src && (
                                <img
                                  src={el.src}
                                  alt={el.caption || 'Moodboard photo'}
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            {el.caption && (
                              <p className="font-handwritten text-sm text-[#5B0435] text-center pt-1 truncate">
                                {el.caption}
                              </p>
                            )}
                          </div>
                        )}

                        {el.type === 'postcard' && (
                          <div className="w-full h-full bg-[#FBF4EC] border border-[#633F34]/25 shadow-md p-2 flex gap-2">
                            <div className="w-1/2 h-full overflow-hidden bg-[#EEDCC5]">
                              {el.src && (
                                <img
                                  src={el.src}
                                  alt="Postcard"
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="w-1/2 h-full border-l border-[#633F34]/20 pl-2 flex flex-col justify-between py-1">
                              <span className="self-end w-6 h-7 border border-[#A4524C]/50 bg-[#F3DCD0]/70 text-[8px] flex items-center justify-center text-[#5B0435]">
                                POST
                              </span>
                              <p className="font-handwritten text-sm text-[#5B0435] leading-tight">
                                {el.caption}
                              </p>
                            </div>
                          </div>
                        )}

                        {el.type === 'swatch' && (
                          <div className="w-full h-full bg-white p-1.5 pb-5 shadow-md border border-[#633F34]/15 flex flex-col">
                            <div
                              className="flex-1 rounded-xs"
                              style={{ backgroundColor: el.color || '#EDA062' }}
                            />
                            <p className="text-[10px] font-medium text-[#3D211B] pt-1 truncate">
                              {el.label || el.color}
                            </p>
                          </div>
                        )}

                        {el.type === 'texture' && (
                          <div
                            className="w-full h-full rounded-sm shadow-md border border-white/40 flex items-end p-2"
                            style={{
                              backgroundColor: el.color || '#E0AE7F',
                              backgroundImage:
                                TEXTURE_CSS[el.textureKind ?? 'linen'].css,
                            }}
                          >
                            {el.label && (
                              <span className="px-1.5 py-0.5 rounded bg-[#FBF4EC]/85 text-[9px] font-medium text-[#5B0435]">
                                {el.label}
                              </span>
                            )}
                          </div>
                        )}

                        {el.type === 'shape' && (
                          <div
                            className="w-full h-full shadow-sm flex items-center justify-center p-2 text-center"
                            style={{
                              backgroundColor: el.color || '#EDA062',
                              borderRadius:
                                el.shapeKind === 'circle'
                                  ? '9999px'
                                  : el.shapeKind === 'arch'
                                    ? '9999px 9999px 8px 8px'
                                    : el.shapeKind === 'pill'
                                      ? '9999px'
                                      : '4px',
                              border:
                                el.shapeKind === 'stamp'
                                  ? '3px dashed rgba(251,244,236,0.8)'
                                  : undefined,
                              color: isColorDark(el.color || '#EDA062') ? '#FBF4EC' : '#3D211B',
                            }}
                          >
                            {el.label && (
                              <span className="font-serif-display text-xs font-medium">
                                {el.label}
                              </span>
                            )}
                          </div>
                        )}

                        {(el.type === 'note' || el.type === 'quote') && (
                          <div
                            className="w-full h-full p-3 shadow-sm border border-[#633F34]/18 flex items-center justify-center text-center overflow-hidden"
                            style={{
                              backgroundColor: el.bgColor || '#FBF4EC',
                              color: el.textColor || '#5B0435',
                            }}
                          >
                            <p
                              className={`leading-snug ${
                                el.fontFamily === 'handwritten'
                                  ? 'font-handwritten text-lg'
                                  : el.fontFamily === 'typewriter'
                                    ? 'font-typewriter text-xs'
                                    : 'font-editorial italic text-sm'
                              }`}
                            >
                              {el.type === 'quote' ? `“${el.text}”` : el.text}
                            </p>
                          </div>
                        )}

                        {el.type === 'sticker' && stickerDef && (
                          <div className="w-full h-full flex items-center justify-center pointer-events-none">
                            {stickerDef.render()}
                          </div>
                        )}

                        {el.type === 'washi' && washiDef && (
                          <div className="w-full h-full washi-edge shadow-xs" style={washiDef.bgStyle} />
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Selected Element Inspector */}
            {selectedEl && (
              <div className="bg-[#FBF4EC] border border-[#633F34]/22 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#5B0435] capitalize">
                    Editing {selectedEl.type}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateElement(selectedEl.id, { zIndex: selectedEl.zIndex + 1 })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#EEDCC5] text-[#5B0435] cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                      <span>Forward</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateElement(selectedEl.id, {
                          zIndex: Math.max(1, selectedEl.zIndex - 1),
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#EEDCC5] text-[#5B0435] cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteElement(selectedEl.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#A4524C] text-white cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#633F34] mb-1">
                      Width ({selectedEl.width}px)
                    </label>
                    <input
                      type="range"
                      min={48}
                      max={440}
                      value={selectedEl.width}
                      onChange={(e) =>
                        updateElement(selectedEl.id, { width: Number(e.target.value) })
                      }
                      className="w-full accent-[#5B0435]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#633F34] mb-1">
                      Height ({selectedEl.height}px)
                    </label>
                    <input
                      type="range"
                      min={24}
                      max={380}
                      value={selectedEl.height}
                      onChange={(e) =>
                        updateElement(selectedEl.id, { height: Number(e.target.value) })
                      }
                      className="w-full accent-[#5B0435]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#633F34] mb-1">
                      Rotation ({selectedEl.rotation}°)
                    </label>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={selectedEl.rotation}
                      onChange={(e) =>
                        updateElement(selectedEl.id, { rotation: Number(e.target.value) })
                      }
                      className="w-full accent-[#5B0435]"
                    />
                  </div>
                </div>

                {(selectedEl.type === 'note' || selectedEl.type === 'quote') && (
                  <input
                    type="text"
                    value={selectedEl.text ?? ''}
                    onChange={(e) => updateElement(selectedEl.id, { text: e.target.value })}
                    placeholder="Edit text..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20"
                  />
                )}

                {(selectedEl.type === 'photo' || selectedEl.type === 'postcard') && (
                  <input
                    type="text"
                    value={selectedEl.caption ?? ''}
                    onChange={(e) => updateElement(selectedEl.id, { caption: e.target.value })}
                    placeholder="Edit caption..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20"
                  />
                )}

                {(selectedEl.type === 'swatch' ||
                  selectedEl.type === 'texture' ||
                  selectedEl.type === 'shape') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <input
                      type="text"
                      value={selectedEl.label ?? ''}
                      onChange={(e) => updateElement(selectedEl.id, { label: e.target.value })}
                      placeholder="Swatch or shape label..."
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#633F34]/20"
                    />
                    <ColorStudioPicker
                      value={selectedEl.color || '#EDA062'}
                      onChange={(hex) => updateElement(selectedEl.id, { color: hex })}
                      compact
                      showHarmony={false}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
