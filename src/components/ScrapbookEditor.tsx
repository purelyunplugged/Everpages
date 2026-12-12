import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Disc3,
  Download,
  FileText,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Lock,
  Mail,
  Palette,
  Paperclip,
  Plus,
  Printer,
  Redo2,
  RotateCw,
  Scissors,
  Shuffle,
  Sparkles,
  Sticker,
  Sun,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from 'lucide-react';
import {
  BookTheme,
  HiddenLayerContent,
  KeepsakeObject,
  LittlePocketConfig,
  MusicMemory,
  PaperStyle,
  PhotoFrameStyle,
  PocketDesign,
  PocketPattern,
  PocketShape,
  PrivacyLevel,
  SavedDesignPreset,
  ScrapbookBook,
  ScrapbookElement,
  ScrapbookPage,
  ScrapbookPalette,
  SeasonName,
  SecretRevealAnimation,
  TextVariant,
} from '../types/scrapbook';
import {
  DECORATION_LIBRARY,
  SEASONAL_PACKS,
  STICKER_CATEGORIES,
  STICKER_LIBRARY,
  StickerCategory,
  WASHI_LIBRARY,
  detectCalendarSeason,
  renderDecorationGraphic,
} from '../data/stickersAndWashi';
import { PAGE_TEMPLATES } from '../data/templates';
import { ScrapbookElementView } from './ScrapbookElementView';
import { SecretLayerModal } from './SecretLayerModal';
import { PocketModal } from './PocketModal';
import { PhotoStoryModal, hasPhotoStoryContent } from './PhotoStoryModal';
import { PRIVACY_META, PrivacyIndicator } from './PrivacyBadge';
import { readAndOptimizeImageFile } from '../utils/storage';
import {
  CURATED_SCRAPBOOK_PALETTES,
  PALETTE_PAPER_SWATCHES,
  PAPER_LIBRARY_ITEMS,
  PAPER_LIBRARY_MAP,
  resolvePageAppearance,
} from '../data/scrapbookPalettes';
import { ColorStudioPicker } from './ColorStudioPicker';
import { ScrapbookPageSurface } from './ScrapbookPageSurface';
import { ApplyScopeModal, PaletteEditorModal } from './DesignStudioModal';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface ScrapbookEditorProps {
  book: ScrapbookBook;
  keepsakes?: KeepsakeObject[];
  musicMemories?: MusicMemory[];
  customPalettes?: ScrapbookPalette[];
  savedDesigns?: SavedDesignPreset[];
  activeSeason?: SeasonName | null;
  onChangeSeason?: (season: SeasonName) => void;
  onSaveCustomPalettes?: (palettes: ScrapbookPalette[]) => void;
  onSaveDesigns?: (designs: SavedDesignPreset[]) => void;
  saveStatus: 'saved' | 'saving' | 'error';
  onBackToShelf: () => void;
  onUpdateBook: (bookId: string, patch: Partial<ScrapbookBook>) => void;
  onOpenReader: (bookId: string, initialPageIndex?: number) => void;
  onOpenRadio?: () => void;
}

const CANVAS_W = 780;
const CANVAS_H = 980;

const TEXT_PRESETS: Array<{
  variant: TextVariant;
  label: string;
  sample: string;
  fontFamily: ScrapbookElement['fontFamily'];
  fontSize: number;
  w: number;
  h: number;
  boxBg?: string;
  highlight?: string;
}> = [
  { variant: 'heading', label: 'Heading', sample: 'Chapter Title', fontFamily: 'serif', fontSize: 38, w: 460, h: 72 },
  { variant: 'subheading', label: 'Subheading', sample: 'A small subtitle', fontFamily: 'serif', fontSize: 24, w: 360, h: 52 },
  { variant: 'handwritten', label: 'Handwritten Note', sample: 'Remember how warm the afternoon felt...', fontFamily: 'handwritten', fontSize: 28, w: 340, h: 120 },
  { variant: 'paragraph', label: 'Paragraph / Story', sample: 'Write a longer memory or reflection here. Double-click anytime to edit.', fontFamily: 'serif', fontSize: 18, w: 420, h: 140 },
  { variant: 'caption', label: 'Small Caption', sample: 'Photo taken near the conservatory', fontFamily: 'sans', fontSize: 14, w: 280, h: 42 },
  { variant: 'quote', label: 'Quote Card', sample: '“Keep the small moments close.”', fontFamily: 'serif', fontSize: 22, w: 280, h: 140, boxBg: '#FCF7EE' },
  { variant: 'date', label: 'Date Stamp', sample: 'DECEMBER 09, 2026', fontFamily: 'typewriter', fontSize: 15, w: 240, h: 40 },
  { variant: 'location', label: 'Location Label', sample: 'CORNWALL · COASTAL PATH', fontFamily: 'sans', fontSize: 13, w: 250, h: 38 },
  { variant: 'list', label: 'Memory List', sample: '• Tea on the porch\n• Wildflowers\n• Evening walk', fontFamily: 'sans', fontSize: 17, w: 280, h: 130 },
  { variant: 'bubble', label: 'Speech Bubble', sample: 'Look at that sunset!', fontFamily: 'handwritten', fontSize: 24, w: 230, h: 100 },
  { variant: 'journal', label: 'Journal Entry', sample: 'Today moved slowly in the best way...', fontFamily: 'handwritten', fontSize: 25, w: 420, h: 160 },
  { variant: 'letter', label: 'Letter Prose', sample: 'Dear friend,\nThinking of our summer by the sea...', fontFamily: 'serif', fontSize: 19, w: 460, h: 170 },
  { variant: 'typewriter', label: 'Typewriter Text', sample: 'Typed note from the archive desk.', fontFamily: 'typewriter', fontSize: 17, w: 340, h: 90 },
  { variant: 'newspaper', label: 'Vintage Headline', sample: 'THE SUNDAY CHRONICLE', fontFamily: 'editorial', fontSize: 30, w: 460, h: 64 },
  { variant: 'labelmaker', label: 'Label-Maker Strip', sample: 'SUMMER ARCHIVE', fontFamily: 'typewriter', fontSize: 15, w: 220, h: 42 },
  { variant: 'marker', label: 'Colorful Marker', sample: 'best day ever!', fontFamily: 'handwritten', fontSize: 30, w: 260, h: 62, highlight: '#E0AE7F' },
];

type ToolDrawerTab =
  | 'photos'
  | 'text'
  | 'stickers'
  | 'washi'
  | 'pocket'
  | 'keepsakes'
  | 'music'
  | 'seasons'
  | 'paper'
  | 'templates';

const POCKET_DESIGN_PRESETS: Array<{
  design: PocketDesign;
  label: string;
  shape: PocketShape;
  color: string;
  pattern: PocketPattern;
  defaultLabel: string;
}> = [
  { design: 'vintage-envelope', label: 'Vintage Envelope', shape: 'pointed-flap', color: '#E0AE7F', pattern: 'solid', defaultLabel: 'Letters & Stubs' },
  { design: 'folded-paper', label: 'Folded Paper', shape: 'classic', color: '#F5E6D4', pattern: 'solid', defaultLabel: 'Folded Keepsakes' },
  { design: 'floral', label: 'Floral Pocket', shape: 'scalloped', color: '#EDD2B5', pattern: 'floral', defaultLabel: 'Pressed Blooms' },
  { design: 'notebook', label: 'Notebook Pocket', shape: 'classic', color: '#FBF4EC', pattern: 'solid', defaultLabel: 'Margin Notes' },
  { design: 'vellum', label: 'Transparent Vellum', shape: 'notch', color: '#FBF4EC', pattern: 'dots', defaultLabel: 'Vellum Sleeve' },
  { design: 'library-card', label: 'Library Pocket', shape: 'notch', color: '#EDA062', pattern: 'solid', defaultLabel: 'ARCHIVE · NO. 01' },
];

const POCKET_SWATCHES = PALETTE_PAPER_SWATCHES.map((s) => s.value);

export const ScrapbookEditor: React.FC<ScrapbookEditorProps> = ({
  book,
  keepsakes = [],
  musicMemories = [],
  customPalettes = [],
  savedDesigns = [],
  activeSeason,
  onChangeSeason,
  onSaveCustomPalettes,
  onSaveDesigns,
  saveStatus,
  onBackToShelf,
  onUpdateBook,
  onOpenReader,
  onOpenRadio,
}) => {
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<ToolDrawerTab>('photos');
  const [paperSubTab, setPaperSubTab] = useState<'textures' | 'colors' | 'palettes' | 'theme' | 'library'>('textures');
  const [colorRoleEdit, setColorRoleEdit] = useState<'paper' | 'background' | 'heading' | 'text'>('paper');
  const [elementColorSlot, setElementColorSlot] = useState<'ink' | 'highlight' | 'box' | 'border'>('ink');
  const [paletteEditorState, setPaletteEditorState] = useState<{ open: boolean; palette: ScrapbookPalette | null }>({
    open: false,
    palette: null,
  });
  const [applyScopeState, setApplyScopeState] = useState<{
    open: boolean;
    title: string;
    description: string;
    patch: Partial<ScrapbookPage>;
  } | null>(null);
  const [designSaveFeedback, setDesignSaveFeedback] = useState<string | null>(null);

  const [stickerCategory, setStickerCategory] = useState<StickerCategory>('Flowers');
  const [localSeason, setLocalSeason] = useState<SeasonName>(
    activeSeason ?? detectCalendarSeason()
  );
  const [zoom, setZoom] = useState(0.72);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [templateConfirm, setTemplateConfirm] = useState<string | null>(null);
  const [renamingPageId, setRenamingPageId] = useState<string | null>(null);
  const [renamePageTitle, setRenamePageTitle] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printMode, setPrintMode] = useState<'owner' | 'share-safe'>('owner');
  const [previewSecret, setPreviewSecret] = useState<HiddenLayerContent | null>(null);
  const [activePocketElementId, setActivePocketElementId] = useState<string | null>(null);
  const [activePhotoStoryElementId, setActivePhotoStoryElementId] = useState<string | null>(null);
  const [sparkleCelebration, setSparkleCelebration] = useState(false);

  const effectiveSeason = activeSeason ?? localSeason;
  const allPalettes = useMemo(
    () => [...CURATED_SCRAPBOOK_PALETTES, ...customPalettes],
    [customPalettes]
  );

  // Undo / Redo stacks storing pages snapshot
  const [undoStack, setUndoStack] = useState<ScrapbookPage[][]>([]);
  const [redoStack, setRedoStack] = useState<ScrapbookPage[][]>([]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    mode: 'move' | 'resize' | 'rotate';
    elementId: string;
    startX: number;
    startY: number;
    origEl: ScrapbookElement;
    centerX?: number;
    centerY?: number;
    snapshotPushed?: boolean;
  } | null>(null);

  const safePageIndex = Math.min(activePageIndex, Math.max(0, book.pages.length - 1));
  const currentPage = book.pages[safePageIndex];
  const selectedElement = currentPage?.elements.find((el) => el.id === selectedElementId) ?? null;

  // Responsive initial zoom on smaller viewports
  useEffect(() => {
    const computeInitialZoom = () => {
      if (window.innerWidth < 640) setZoom(0.42);
      else if (window.innerWidth < 1100) setZoom(0.58);
      else setZoom(0.74);
    };
    computeInitialZoom();
  }, []);

  const commitPages = useCallback(
    (nextPages: ScrapbookPage[], pushHistory = true) => {
      if (pushHistory) {
        setUndoStack((prev) => [...prev.slice(-29), book.pages]);
        setRedoStack([]);
      }
      onUpdateBook(book.id, { pages: nextPages });
    },
    [book.id, book.pages, onUpdateBook]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, book.pages]);
    onUpdateBook(book.id, { pages: previous });
    setSelectedElementId(null);
  }, [undoStack, book.id, book.pages, onUpdateBook]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, book.pages]);
    onUpdateBook(book.id, { pages: next });
    setSelectedElementId(null);
  }, [redoStack, book.id, book.pages, onUpdateBook]);

  // Keyboard shortcuts: Undo/Redo & Delete selected element
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !isTyping && selectedElementId) {
        e.preventDefault();
        deleteElement(selectedElementId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const updateCurrentPage = useCallback(
    (patch: Partial<ScrapbookPage>, pushHistory = true) => {
      const now = new Date().toISOString();
      const nextPages = book.pages.map((p, idx) => (idx === safePageIndex ? { ...p, ...patch, updatedAt: now } : p));
      commitPages(nextPages, pushHistory);
    },
    [book.pages, safePageIndex, commitPages]
  );

  const updateElement = useCallback(
    (elementId: string, patch: Partial<ScrapbookElement>, pushHistory = true) => {
      if (!currentPage) return;
      const nextElements = currentPage.elements.map((el) => (el.id === elementId ? { ...el, ...patch } : el));
      updateCurrentPage({ elements: nextElements }, pushHistory);
    },
    [currentPage, updateCurrentPage]
  );

  const addElement = useCallback(
    (partial: Omit<ScrapbookElement, 'id' | 'zIndex'>) => {
      if (!currentPage) return;
      const maxZ = currentPage.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 1);
      const newEl: ScrapbookElement = {
        ...partial,
        id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        zIndex: maxZ + 1,
      };
      updateCurrentPage({ elements: [...currentPage.elements, newEl] }, true);
      setSelectedElementId(newEl.id);
    },
    [currentPage, updateCurrentPage]
  );

  const duplicateElement = (elementId: string) => {
    if (!currentPage) return;
    const orig = currentPage.elements.find((el) => el.id === elementId);
    if (!orig) return;
    const maxZ = currentPage.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 1);
    const copy: ScrapbookElement = {
      ...orig,
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: Math.min(CANVAS_W - 60, orig.x + 26),
      y: Math.min(CANVAS_H - 60, orig.y + 26),
      zIndex: maxZ + 1,
      locked: false,
    };
    updateCurrentPage({ elements: [...currentPage.elements, copy] }, true);
    setSelectedElementId(copy.id);
  };

  const deleteElement = (elementId: string) => {
    if (!currentPage) return;
    updateCurrentPage(
      { elements: currentPage.elements.filter((el) => el.id !== elementId) },
      true
    );
    if (selectedElementId === elementId) setSelectedElementId(null);
  };

  const reorderElement = (elementId: string, direction: 'forward' | 'backward' | 'front' | 'back') => {
    if (!currentPage) return;
    const sorted = [...currentPage.elements].sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((el) => el.id === elementId);
    if (idx === -1) return;
    const [target] = sorted.splice(idx, 1);
    if (direction === 'forward') sorted.splice(Math.min(sorted.length, idx + 1), 0, target);
    else if (direction === 'backward') sorted.splice(Math.max(0, idx - 1), 0, target);
    else if (direction === 'front') sorted.push(target);
    else sorted.unshift(target);

    const normalized = sorted.map((el, i) => ({ ...el, zIndex: i + 1 }));
    updateCurrentPage({ elements: normalized }, true);
  };

  // Pointer drag / resize / rotate handlers
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || !currentPage) return;

      if (!drag.snapshotPushed) {
        setUndoStack((prev) => [...prev.slice(-29), book.pages]);
        setRedoStack([]);
        drag.snapshotPushed = true;
      }

      const dx = (e.clientX - drag.startX) / zoom;
      const dy = (e.clientY - drag.startY) / zoom;

      if (drag.mode === 'move') {
        const nextElements = currentPage.elements.map((el) =>
          el.id === drag.elementId
            ? {
                ...el,
                x: Math.round(drag.origEl.x + dx),
                y: Math.round(drag.origEl.y + dy),
              }
            : el
        );
        onUpdateBook(book.id, {
          pages: book.pages.map((p, idx) => (idx === safePageIndex ? { ...p, elements: nextElements } : p)),
        });
      } else if (drag.mode === 'resize') {
        const nextW = Math.max(36, Math.round(drag.origEl.width + dx));
        const nextH = Math.max(24, Math.round(drag.origEl.height + dy));
        const nextElements = currentPage.elements.map((el) =>
          el.id === drag.elementId ? { ...el, width: nextW, height: nextH } : el
        );
        onUpdateBook(book.id, {
          pages: book.pages.map((p, idx) => (idx === safePageIndex ? { ...p, elements: nextElements } : p)),
        });
      } else if (drag.mode === 'rotate' && drag.centerX !== undefined && drag.centerY !== undefined) {
        const angleRad = Math.atan2(e.clientY - drag.centerY, e.clientX - drag.centerX);
        const angleDeg = Math.round((angleRad * 180) / Math.PI + 90);
        const nextElements = currentPage.elements.map((el) =>
          el.id === drag.elementId ? { ...el, rotation: angleDeg } : el
        );
        onUpdateBook(book.id, {
          pages: book.pages.map((p, idx) => (idx === safePageIndex ? { ...p, elements: nextElements } : p)),
        });
      }
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [book.id, book.pages, currentPage, onUpdateBook, safePageIndex, zoom]);

  const startDrag = (e: React.PointerEvent, el: ScrapbookElement, mode: 'move' | 'resize' | 'rotate') => {
    if (el.locked || editingTextId === el.id) return;
    e.stopPropagation();
    setSelectedElementId(el.id);

    let centerX: number | undefined;
    let centerY: number | undefined;
    if (mode === 'rotate' && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      centerX = rect.left + (el.x + el.width / 2) * zoom;
      centerY = rect.top + (el.y + el.height / 2) * zoom;
    }

    dragStateRef.current = {
      mode,
      elementId: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origEl: { ...el },
      centerX,
      centerY,
      snapshotPushed: false,
    };
  };

  // Multi-photo upload & drag-drop onto page
  const handlePhotoFiles = async (files: FileList | File[], dropX = 180, dropY = 160) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0 || !currentPage) return;

    let maxZ = currentPage.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 1);
    const created: ScrapbookElement[] = [];

    for (let i = 0; i < imageFiles.length; i++) {
      const dataUrl = await readAndOptimizeImageFile(imageFiles[i], 1400);
      maxZ += 1;
      created.push({
        id: `el_photo_${Date.now()}_${i}`,
        type: 'photo',
        x: Math.min(CANVAS_W - 280, dropX + i * 28),
        y: Math.min(CANVAS_H - 320, dropY + i * 28),
        width: 300,
        height: 340,
        rotation: i % 2 === 0 ? -2 : 2,
        zIndex: maxZ,
        locked: false,
        opacity: 1,
        src: dataUrl,
        frameStyle: currentPage.defaultFrameStyle || book.theme?.defaultFrameStyle || 'polaroid',
        shadowIntensity: 'lifted',
        caption: '',
      });
    }

    updateCurrentPage({ elements: [...currentPage.elements, ...created] }, true);
    if (created.length > 0) setSelectedElementId(created[created.length - 1].id);
  };

  const addKeepsakeToCanvas = (ks: KeepsakeObject, x = 180, y = 180) => {
    if (ks.photoSrc) {
      addElement({
        type: 'photo',
        x: Math.max(24, Math.min(CANVAS_W - 290, x)),
        y: Math.max(24, Math.min(CANVAS_H - 330, y)),
        width: 280,
        height: 310,
        rotation: -2,
        locked: false,
        opacity: 1,
        src: ks.photoSrc,
        frameStyle: 'polaroid',
        shadowIntensity: 'lifted',
        caption: ks.title,
        dateText: ks.dateISO,
        locationText: ks.location,
        sideNote: ks.category,
        sourceKeepsakeId: ks.id,
      });
    } else {
      addElement({
        type: 'decoration',
        x: Math.max(24, Math.min(CANVAS_W - 220, x)),
        y: Math.max(24, Math.min(CANVAS_H - 120, y)),
        width: 210,
        height: 98,
        rotation: -1.5,
        locked: false,
        opacity: 1,
        assetId: 'dec-ticket',
        decorationLabel: `${ks.title} · ${ks.dateISO}`,
        decorationColor: '#EDD2B5',
        sourceKeepsakeId: ks.id,
      });
    }
  };

  const handleCanvasDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dropX = Math.max(20, Math.round((e.clientX - rect.left) / zoom - 140));
    const dropY = Math.max(20, Math.round((e.clientY - rect.top) / zoom - 150));

    const keepsakeRaw = e.dataTransfer.getData('application/everpages-keepsake');
    if (keepsakeRaw) {
      try {
        const ks = JSON.parse(keepsakeRaw) as KeepsakeObject;
        addKeepsakeToCanvas(ks, dropX, dropY);
        return;
      } catch {
        // ignore invalid payload
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handlePhotoFiles(e.dataTransfer.files, dropX, dropY);
    }
  };

  // Page management (inherits book.theme starting defaults if configured, never alters existing pages)
  const addNewPage = () => {
    const now = new Date().toISOString();
    const theme = book.theme;
    const newPage: ScrapbookPage = {
      id: `page_${Date.now()}`,
      title: `Page ${book.pages.length + 1}`,
      paperStyle: theme?.defaultPaperStyle ?? currentPage?.paperStyle ?? 'cream',
      paperColor: theme?.defaultPaperColor,
      backgroundColor: theme?.defaultBackgroundColor,
      textureIntensity: theme?.defaultTextureIntensity ?? 82,
      paletteId: theme?.defaultPaletteId,
      headingColor: theme?.defaultHeadingColor,
      textColor: theme?.defaultTextColor,
      defaultFontFamily: theme?.defaultFontFamily,
      defaultFrameStyle: theme?.defaultFrameStyle,
      decorativeColors: theme?.decorativeColors,
      privacy: book.privacy,
      elements: [],
      createdAt: now,
      updatedAt: now,
    };
    const nextPages = [...book.pages, newPage];
    commitPages(nextPages);
    setActivePageIndex(nextPages.length - 1);
    setSelectedElementId(null);
  };

  const applyStyleToPages = (targetPageIds: string[], patch: Partial<ScrapbookPage>) => {
    const now = new Date().toISOString();
    const nextPages = book.pages.map((pg) =>
      targetPageIds.includes(pg.id) ? { ...pg, ...patch, updatedAt: now } : pg
    );
    commitPages(nextPages, true);
  };

  const savePresetToDesignLibrary = (preset: Omit<SavedDesignPreset, 'id' | 'createdAt'>) => {
    if (!onSaveDesigns) return;
    const entry: SavedDesignPreset = {
      ...preset,
      id: `design_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    onSaveDesigns([entry, ...savedDesigns]);
    setDesignSaveFeedback(`Saved “${preset.name}” to your Design Library`);
    setTimeout(() => setDesignSaveFeedback(null), 2400);
  };

  const handleSaveCustomPalette = (pal: ScrapbookPalette) => {
    if (!onSaveCustomPalettes) return;
    const exists = customPalettes.some((p) => p.id === pal.id);
    const next = exists
      ? customPalettes.map((p) => (p.id === pal.id ? pal : p))
      : [pal, ...customPalettes];
    onSaveCustomPalettes(next);
  };

  const handleDeleteCustomPalette = (paletteId: string) => {
    if (!onSaveCustomPalettes) return;
    onSaveCustomPalettes(customPalettes.filter((p) => p.id !== paletteId));
  };

  const duplicateCurrentPage = () => {
    if (!currentPage) return;
    const now = new Date().toISOString();
    const clonedElements = currentPage.elements.map((el) => ({
      ...el,
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    }));
    const copy: ScrapbookPage = {
      ...currentPage,
      id: `page_${Date.now()}`,
      title: `${currentPage.title} (Copy)`,
      elements: clonedElements,
      createdAt: now,
      updatedAt: now,
    };
    const nextPages = [...book.pages];
    nextPages.splice(safePageIndex + 1, 0, copy);
    commitPages(nextPages);
    setActivePageIndex(safePageIndex + 1);
  };

  const deletePageAt = (idx: number) => {
    if (book.pages.length <= 1) return;
    const nextPages = book.pages.filter((_, i) => i !== idx);
    commitPages(nextPages);
    setActivePageIndex(Math.max(0, Math.min(safePageIndex, nextPages.length - 1)));
    setSelectedElementId(null);
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= book.pages.length) return;
    const nextPages = [...book.pages];
    const [moved] = nextPages.splice(idx, 1);
    nextPages.splice(target, 0, moved);
    commitPages(nextPages);
    setActivePageIndex(target);
  };

  const applyTemplate = (templateId: string) => {
    const tpl = PAGE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl || !currentPage) return;
    const existingPhotoUrls = currentPage.elements
      .filter((el) => el.type === 'photo' && el.src)
      .map((el) => el.src as string);
    const newElements = tpl.buildElements(existingPhotoUrls.length > 0 ? existingPhotoUrls : undefined);
    updateCurrentPage(
      {
        paperStyle: tpl.paperStyle,
        elements: newElements,
      },
      true
    );
    setSelectedElementId(null);
    setTemplateConfirm(null);
  };

  // Export current page as PNG
  const handleExportPageImage = async () => {
    if (!canvasRef.current || !currentPage) return;
    setSelectedElementId(null);
    setEditingTextId(null);
    setExportNotice('Rendering page image...');
    await new Promise((r) => setTimeout(r, 80));
    try {
      const dataUrl = await toPng(canvasRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        width: CANVAS_W,
        height: CANVAS_H,
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
        },
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${currentPage.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setExportNotice('Page downloaded as PNG.');
    } catch {
      setExportNotice('Could not export image in this browser.');
    }
    setTimeout(() => setExportNotice(null), 2600);
  };

  const currentAppearance = currentPage
    ? resolvePageAppearance(currentPage, book.theme)
    : null;

  const currentPagePaletteColors = useMemo(() => {
    if (!currentPage || !currentAppearance) return undefined;
    const linked = allPalettes.find((p) => p.id === currentPage.paletteId);
    if (linked) {
      return [
        linked.colors.background,
        linked.colors.paper,
        linked.colors.heading,
        linked.colors.text,
        linked.colors.accent,
        linked.colors.highlight,
        linked.colors.border,
      ];
    }
    return [
      currentAppearance.backgroundColor,
      currentAppearance.paperColor,
      currentAppearance.headingColor,
      currentAppearance.textColor,
      ...(currentPage.decorativeColors ?? []),
    ];
  }, [currentPage, currentAppearance, allPalettes]);

  const filteredStickers = useMemo(
    () => STICKER_LIBRARY.filter((s) => s.category === stickerCategory),
    [stickerCategory]
  );

  const printablePages = useMemo(() => {
    if (printMode === 'owner') return book.pages;
    return book.pages.filter((p) => p.privacy !== 'private');
  }, [book.pages, printMode]);

  if (!currentPage || !currentAppearance) return null;

  return (
    <div className="flex flex-col h-screen bg-studio-desk overflow-hidden">
      {/* Print-Only View for PDF Export */}
      <div className="hidden print:block bg-white">
        {printablePages.map((page) => (
          <div
            key={page.id}
            className="print-page-break relative mx-auto my-4"
            style={{ width: CANVAS_W, height: CANVAS_H, overflow: 'hidden' }}
          >
            <ScrapbookPageSurface page={page} bookTheme={book.theme} className="w-full h-full">
              {[...page.elements]
                .sort((a, b) => a.zIndex - b.zIndex)
                .map((el) => (
                  <div
                    key={el.id}
                    style={{
                      position: 'absolute',
                      left: el.x,
                      top: el.y,
                      width: el.width,
                      height: el.height,
                      transform: `rotate(${el.rotation}deg)`,
                      opacity: el.opacity,
                      zIndex: el.zIndex,
                    }}
                  >
                    <ScrapbookElementView element={el} />
                  </div>
                ))}
            </ScrapbookPageSurface>
          </div>
        ))}
      </div>

      {/* Top Editor Header */}
      <header className="no-print h-14 bg-[#FBF4EC] paper-fiber-overlay border-b border-[#633F34]/20 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-30 shadow-[0_2px_10px_rgba(99,63,52,0.06)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBackToShelf}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#633F34] hover:bg-[#F3E2CE] hover:text-[#5B0435] cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#A4524C]" />
            <span className="hidden sm:inline">Bookshelf</span>
          </button>
          <span className="text-[#633F34]/30">/</span>
          <div className="min-w-0">
            <h1 className="font-serif-display font-semibold text-base sm:text-lg text-[#5B0435] truncate">
              {book.title}
            </h1>
          </div>
          <span className="hidden md:inline-flex items-center gap-1 text-xs text-[#A4524C] ml-2 whitespace-nowrap">
            <Check className="w-3.5 h-3.5" />
            {saveStatus === 'saving' ? 'Saving...' : 'Saved'}
          </span>
        </div>

        {/* Center Undo/Redo & Zoom */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo (Ctrl+Z)"
            className="p-2 rounded-lg text-[#633F34] hover:bg-[#F3E2CE] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Shift+Z)"
            className="p-2 rounded-lg text-[#633F34] hover:bg-[#F3E2CE] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="hidden lg:flex items-center gap-1.5 ml-2 pl-2 border-l border-[#633F34]/18 text-xs text-[#633F34]">
            <button
              onClick={() => setZoom((z) => Math.max(0.35, Math.round((z - 0.1) * 100) / 100))}
              className="px-2 py-1 rounded hover:bg-[#F3E2CE] cursor-pointer"
            >
              −
            </button>
            <span className="tabular-nums w-11 text-center font-medium text-[#5B0435]">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(1.25, Math.round((z + 0.1) * 100) / 100))}
              className="px-2 py-1 rounded hover:bg-[#F3E2CE] cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            onClick={() => {
              if (!currentPage || currentPage.elements.length === 0) return;
              const nextEls = currentPage.elements.map((el, idx) => {
                if (el.locked) return el;
                const jitterRot = ((idx % 5) - 2) * 3;
                const jitterX = Math.max(24, Math.min(CANVAS_W - el.width - 24, el.x + ((idx % 3) - 1) * 24));
                const jitterY = Math.max(24, Math.min(CANVAS_H - el.height - 24, el.y + ((idx % 2 === 0 ? 1 : -1) * 18)));
                return { ...el, x: jitterX, y: jitterY, rotation: jitterRot };
              });
              updateCurrentPage({ elements: nextEls }, true);
            }}
            title="Suggest a gentle arrangement shuffle (Undo anytime)"
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#633F34] hover:bg-[#F3E2CE] cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>Shuffle</span>
          </button>

          <button
            onClick={() => {
              setSparkleCelebration(true);
              setTimeout(() => setSparkleCelebration(false), 1800);
            }}
            title="Mark page complete with a gentle sparkle"
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#633F34] hover:bg-[#EDA062]/30 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>Celebrate</span>
          </button>
        </div>

        {/* Right Actions: Page Privacy, Export, Read Mode */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Current page privacy"
            value={currentPage.privacy}
            onChange={(e) => updateCurrentPage({ privacy: e.target.value as PrivacyLevel }, true)}
            className="hidden sm:block text-xs bg-[#F3E2CE] border border-[#633F34]/20 rounded-lg px-2.5 py-1.5 text-[#5B0435] font-medium cursor-pointer focus:outline-none"
          >
            <option value="private">Page: Private</option>
            <option value="shared">Page: Shared</option>
            <option value="collaborative">Page: Collaborative</option>
            <option value="public">Page: Public link</option>
          </select>

          <button
            onClick={handleExportPageImage}
            title="Download current page as PNG image"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F3E2CE] text-[#5B0435] hover:bg-[#E0AE7F]/55 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>PNG</span>
          </button>

          <button
            onClick={() => setShowPrintModal(true)}
            title="Print or save book as PDF"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F3E2CE] text-[#5B0435] hover:bg-[#E0AE7F]/55 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-[#A4524C]" />
            <span>PDF</span>
          </button>

          <button
            onClick={() => onOpenReader(book.id, safePageIndex)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] cursor-pointer whitespace-nowrap shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>Read</span>
          </button>
        </div>
      </header>

      {exportNotice && (
        <div className="no-print bg-[#5B0435] text-[#FBF4EC] text-xs py-1.5 px-4 text-center">
          {exportNotice}
        </div>
      )}

      {/* Main 3-Column Editor Workspace */}
      <div className="no-print flex-1 flex min-h-0 overflow-hidden bg-studio-desk">
        {/* Left Creation Tray */}
        <aside className="w-64 sm:w-72 bg-[#FBF4EC] paper-fiber-overlay border-r border-[#633F34]/20 flex shrink-0 overflow-hidden shadow-[2px_0_12px_rgba(99,63,52,0.06)]">
          {/* Narrow Icon Strip */}
          <div className="w-14 bg-[#EEDCC5] border-r border-[#633F34]/15 flex flex-col items-center py-3 gap-1.5 shrink-0 overflow-y-auto">
            {(
              [
                { id: 'photos', label: 'Photos', Icon: ImagePlus },
                { id: 'text', label: 'Text', Icon: Type },
                { id: 'stickers', label: 'Stickers', Icon: Sticker },
                { id: 'washi', label: 'Tape & Props', Icon: Paperclip },
                { id: 'pocket', label: 'Little Pocket', Icon: Mail },
                { id: 'keepsakes', label: 'Keepsakes', Icon: Archive },
                { id: 'music', label: 'Music', Icon: Disc3 },
                { id: 'seasons', label: 'Seasons', Icon: Sun },
                { id: 'paper', label: 'Paper', Icon: Palette },
                { id: 'templates', label: 'Templates', Icon: LayoutTemplate },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = drawerTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setDrawerTab(id)}
                  title={label}
                  className={`w-11 h-11 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9px] font-medium transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#5B0435] text-[#FBF4EC]'
                      : 'text-[#633F34] hover:bg-[#FBF4EC] hover:text-[#5B0435]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="truncate max-w-[42px]">{label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {drawerTab === 'photos' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">Add Photographs</h2>
                  <p className="text-xs text-[#633F34] mt-0.5">
                    Upload from your device or drag image files directly onto the page.
                  </p>
                </div>

                <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-[#A4524C]/40 rounded-xl bg-white/80 hover:bg-white transition-colors cursor-pointer text-center">
                  <ImagePlus className="w-6 h-6 text-[#A4524C] mb-1.5" />
                  <span className="text-xs font-medium text-[#5B0435]">Choose Photos</span>
                  <span className="text-[11px] text-[#633F34]/80 mt-0.5">Select one or multiple</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files) handlePhotoFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                <div>
                  <p className="text-xs font-medium text-[#633F34] mb-2">Aesthetic Picture Library</p>
                  <AestheticPhotoPicker
                    collapsible={false}
                    defaultOpen
                    gridCols={2}
                    maxHeightClass="max-h-80"
                    onSelect={(src, preset) =>
                      addElement({
                        type: 'photo',
                        x: 190,
                        y: 170,
                        width: 310,
                        height: 345,
                        rotation: Math.random() > 0.5 ? -2 : 2,
                        locked: false,
                        opacity: 1,
                        src,
                        frameStyle: 'polaroid',
                        shadowIntensity: 'lifted',
                        caption: preset.label,
                      })
                    }
                  />
                </div>
              </div>
            )}

            {drawerTab === 'text' && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">Text & Storytelling</h2>
                  <p className="text-xs text-[#633F34] mt-0.5">Click any style to place it on the page.</p>
                </div>
                <div className="space-y-1.5">
                  {TEXT_PRESETS.map((preset) => {
                    const isHeadingPreset =
                      preset.variant === 'heading' ||
                      preset.variant === 'subheading' ||
                      preset.variant === 'newspaper';
                    const defaultInk = isHeadingPreset
                      ? currentAppearance.headingColor
                      : currentAppearance.textColor;
                    return (
                      <button
                        key={preset.variant}
                        onClick={() =>
                          addElement({
                            type: 'text',
                            x: 140,
                            y: 180,
                            width: preset.w,
                            height: preset.h,
                            rotation: 0,
                            locked: false,
                            opacity: 1,
                            content: preset.sample,
                            textVariant: preset.variant,
                            fontFamily: preset.fontFamily,
                            fontSize: preset.fontSize,
                            textColor: defaultInk,
                            textAlign: 'left',
                            lineHeight: 1.45,
                            boxBgColor: preset.boxBg,
                            highlightColor: preset.highlight,
                          })
                        }
                        className="w-full text-left px-3 py-2 rounded-lg bg-white/90 border border-[#633F34]/18 hover:border-[#5B0435] transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[#5B0435]">{preset.label}</div>
                        <div className="text-[11px] text-[#633F34]/80 truncate mt-0.5">{preset.sample}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {drawerTab === 'stickers' && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">Sticker Book</h2>
                  <select
                    aria-label="Sticker category"
                    value={stickerCategory}
                    onChange={(e) => setStickerCategory(e.target.value as StickerCategory)}
                    className="mt-2 w-full px-2.5 py-1.5 text-xs bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435] cursor-pointer"
                  >
                    {STICKER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {filteredStickers.map((stk) => (
                    <button
                      key={stk.id}
                      onClick={() =>
                        addElement({
                          type: 'sticker',
                          x: 280,
                          y: 280,
                          width: stk.defaultW,
                          height: stk.defaultH,
                          rotation: 0,
                          locked: false,
                          opacity: 1,
                          assetId: stk.id,
                        })
                      }
                      className="p-2.5 bg-white/90 border border-[#633F34]/18 rounded-xl hover:border-[#5B0435] flex flex-col items-center gap-1.5 cursor-pointer"
                    >
                      <div className="w-14 h-14 flex items-center justify-center">{stk.render()}</div>
                      <span className="text-[11px] text-[#633F34] text-center leading-tight">{stk.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {drawerTab === 'washi' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">Washi Tape</h2>
                  <p className="text-xs text-[#633F34] mt-0.5">Layer across photo corners or paper edges.</p>
                  <div className="space-y-2 mt-2.5">
                    {WASHI_LIBRARY.map((w) => (
                      <button
                        key={w.id}
                        onClick={() =>
                          addElement({
                            type: 'washi',
                            x: 250,
                            y: 160,
                            width: 170,
                            height: 30,
                            rotation: -7,
                            locked: false,
                            opacity: 0.9,
                            assetId: w.id,
                          })
                        }
                        className="w-full p-2 bg-white/90 border border-[#633F34]/18 rounded-lg hover:border-[#5B0435] text-left cursor-pointer"
                      >
                        <div className="h-5 w-full washi-edge" style={w.bgStyle} />
                        <span className="block text-[11px] text-[#633F34] mt-1">{w.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#633F34]/15">
                  <h3 className="font-serif-display font-semibold text-sm text-[#5B0435] mb-2">
                    Paper Clips, Tickets & Notes
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {DECORATION_LIBRARY.map((dec) => (
                      <button
                        key={dec.id}
                        onClick={() =>
                          addElement({
                            type: 'decoration',
                            x: 240,
                            y: 220,
                            width: dec.defaultW,
                            height: dec.defaultH,
                            rotation: 0,
                            locked: false,
                            opacity: 1,
                            assetId: dec.id,
                            decorationLabel: dec.defaultText,
                          })
                        }
                        className="p-2 bg-white/90 border border-[#633F34]/18 rounded-lg hover:border-[#5B0435] flex flex-col items-center gap-1.5 cursor-pointer"
                      >
                        <div className="w-16 h-12 flex items-center justify-center overflow-hidden">
                          {renderDecorationGraphic(dec)}
                        </div>
                        <span className="text-[11px] text-[#633F34] text-center leading-tight">{dec.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {drawerTab === 'pocket' && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#633F34]">The Little Pocket</h2>
                  <p className="text-xs text-[#633F34]/80 mt-0.5">
                    Place a handmade paper pocket on your page, then tuck photos, notes, letters, or tickets inside.
                  </p>
                </div>
                <div className="space-y-2">
                  {POCKET_DESIGN_PRESETS.map((preset) => (
                    <button
                      key={preset.design}
                      onClick={() =>
                        addElement({
                          type: 'pocket',
                          x: 240,
                          y: 260,
                          width: 230,
                          height: 195,
                          rotation: -2,
                          locked: false,
                          opacity: 1,
                          pocket: {
                            design: preset.design,
                            shape: preset.shape,
                            color: preset.color,
                            pattern: preset.pattern,
                            label: preset.defaultLabel,
                            hasWashiTape: true,
                            washiAssetId: 'washi-floral',
                            hasPaperClip: preset.design === 'library-card',
                            items: [
                              {
                                id: `pi_${Date.now()}`,
                                type: 'note',
                                title: 'Tucked Slip',
                                content: 'Double-click this pocket or click Open Pocket in the toolbar to add notes, photos, or drawings.',
                                dateISO: new Date().toISOString().slice(0, 10),
                                paperColor: '#FBF4EC',
                              },
                            ],
                          },
                        })
                      }
                      className="w-full p-2.5 bg-white border border-[#633F34]/20 rounded-xl hover:border-[#5B0435] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className="w-10 h-10 rounded-b-md border border-[#633F34]/30 shrink-0"
                        style={{ backgroundColor: preset.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#633F34] truncate">{preset.label}</div>
                        <div className="text-[11px] text-[#A4524C] truncate">{preset.defaultLabel}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {drawerTab === 'keepsakes' && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#633F34]">Keepsake Drawer</h2>
                  <p className="text-xs text-[#633F34]/80 mt-0.5">
                    Drag any ticket, postcard, or pressed flower straight onto the page, or click to place.
                  </p>
                </div>
                {keepsakes.length === 0 ? (
                  <p className="text-xs text-[#A4524C] p-3 bg-white rounded-xl border border-[#633F34]/15">
                    No keepsakes in your drawer yet. Visit My Keepsake Drawer from the sidebar to upload scans.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {keepsakes.map((ks) => (
                      <div
                        key={ks.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/everpages-keepsake', JSON.stringify(ks));
                        }}
                        onClick={() => addKeepsakeToCanvas(ks)}
                        className="p-2.5 bg-white border border-[#633F34]/20 rounded-xl hover:border-[#5B0435] flex items-center gap-2.5 cursor-grab active:cursor-grabbing"
                      >
                        {ks.photoSrc ? (
                          <img
                            src={ks.photoSrc}
                            alt={ks.title}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded object-cover shrink-0 border border-[#633F34]/15"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded bg-[#F5E6D4] flex items-center justify-center shrink-0 text-[#5B0435]">
                            <Archive className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#633F34] truncate">{ks.title}</div>
                          <div className="text-[10px] text-[#A4524C] truncate">
                            {ks.category} · {ks.dateISO}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {drawerTab === 'seasons' && (
              <div className="space-y-3.5">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">
                    Living Seasons
                  </h2>
                  <p className="text-xs text-[#633F34] mt-0.5">
                    Pick any season anytime regardless of today’s calendar date.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {(['spring', 'summer', 'autumn', 'winter'] as SeasonName[]).map((s) => {
                    const active = effectiveSeason === s;
                    return (
                      <button
                        type="button"
                        key={s}
                        onClick={() => {
                          setLocalSeason(s);
                          onChangeSeason?.(s);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                          active
                            ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                            : 'bg-white text-[#633F34] border-[#633F34]/20 hover:bg-[#F5E6D4]'
                        }`}
                      >
                        {SEASONAL_PACKS[s].label}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="p-3 rounded-xl border border-[#633F34]/20 space-y-2"
                  style={{ backgroundColor: SEASONAL_PACKS[effectiveSeason].paperTint }}
                >
                  <div className="text-xs font-semibold text-[#5B0435]">
                    {SEASONAL_PACKS[effectiveSeason].label} Collection
                  </div>
                  <p className="text-[11px] text-[#633F34] leading-snug">
                    {SEASONAL_PACKS[effectiveSeason].tagline}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrentPage(
                        { paperStyle: SEASONAL_PACKS[effectiveSeason].recommendedPaper },
                        true
                      )
                    }
                    className="w-full py-1.5 px-2.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-[11px] font-medium cursor-pointer"
                  >
                    Use {SEASONAL_PACKS[effectiveSeason].label} Paper Style
                  </button>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#633F34] mb-1.5">Seasonal Stickers</p>
                  <div className="grid grid-cols-2 gap-2">
                    {STICKER_LIBRARY.filter((stk) => stk.season === effectiveSeason).map((stk) => (
                      <button
                        key={stk.id}
                        type="button"
                        onClick={() =>
                          addElement({
                            type: 'sticker',
                            x: 260,
                            y: 260,
                            width: stk.defaultW,
                            height: stk.defaultH,
                            rotation: 0,
                            locked: false,
                            opacity: 1,
                            assetId: stk.id,
                          })
                        }
                        className="p-2 bg-white border border-[#633F34]/18 rounded-xl hover:border-[#5B0435] flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <div className="w-12 h-12 flex items-center justify-center">{stk.render()}</div>
                        <span className="text-[10px] text-[#633F34] text-center leading-tight">
                          {stk.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#633F34] mb-1.5">Seasonal Washi Tape</p>
                  <div className="space-y-1.5">
                    {WASHI_LIBRARY.filter((w) => w.season === effectiveSeason).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          addElement({
                            type: 'washi',
                            x: 240,
                            y: 160,
                            width: 175,
                            height: 30,
                            rotation: -5,
                            locked: false,
                            opacity: 0.92,
                            assetId: w.id,
                          })
                        }
                        className="w-full p-2 bg-white border border-[#633F34]/18 rounded-lg hover:border-[#5B0435] text-left cursor-pointer"
                      >
                        <div className="h-4 w-full washi-edge" style={w.bgStyle} />
                        <span className="block text-[10px] text-[#633F34] mt-1">{w.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {drawerTab === 'music' && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">
                    Music Memories
                  </h2>
                  <p className="text-xs text-[#633F34] mt-0.5">
                    Attach saved Spotify songs, albums, or playlists to this spread.
                  </p>
                </div>

                {musicMemories.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-[#F5E6D4] border border-[#633F34]/15 text-xs text-[#633F34] space-y-2.5">
                    <p>
                      Save songs or albums inside Everpages Radio first to pin them onto your pages.
                    </p>
                    {onOpenRadio && (
                      <button
                        type="button"
                        onClick={onOpenRadio}
                        className="w-full py-2 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer"
                      >
                        Open Everpages Radio
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {musicMemories.map((mm) => (
                      <button
                        key={mm.id}
                        type="button"
                        onClick={() =>
                          addElement({
                            type: 'music',
                            x: 190,
                            y: 230,
                            width: 340,
                            height: 155,
                            rotation: -1.5,
                            locked: false,
                            opacity: 1,
                            musicCard: {
                              spotifyType: mm.spotifyType,
                              spotifyId: mm.spotifyId,
                              spotifyUri: mm.spotifyUri,
                              spotifyUrl: mm.spotifyUrl,
                              title: mm.title,
                              subtitle: mm.subtitle,
                              albumName: mm.albumName,
                              artworkUrl: mm.artworkUrl,
                              story: mm.story,
                              person: mm.person,
                              year: mm.year,
                              sourceMusicMemoryId: mm.id,
                            },
                          })
                        }
                        className="w-full text-left p-2.5 bg-white border border-[#633F34]/18 hover:border-[#5B0435] rounded-xl flex items-center gap-2.5 cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#5B0435] shrink-0 flex items-center justify-center">
                          {mm.artworkUrl ? (
                            <img
                              src={mm.artworkUrl}
                              alt={mm.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Disc3 className="w-5 h-5 text-[#EDA062]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#5B0435] truncate">
                            {mm.title}
                          </p>
                          <p className="text-[11px] text-[#633F34] truncate">{mm.subtitle}</p>
                        </div>
                      </button>
                    ))}
                    {onOpenRadio && (
                      <button
                        type="button"
                        onClick={onOpenRadio}
                        className="w-full py-2 rounded-lg bg-[#F5E6D4] hover:bg-[#EDA062]/45 text-[#5B0435] text-xs font-medium cursor-pointer"
                      >
                        Manage in Everpages Radio →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {drawerTab === 'paper' && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">
                    Paper & Color Studio
                  </h2>
                  <p className="text-[11px] text-[#633F34] mt-0.5">
                    Every page has complete creative freedom—mix any texture, color & palette.
                  </p>
                </div>

                {/* Sub-tabs inside Paper & Color Studio */}
                <div className="grid grid-cols-5 gap-1 bg-[#EEDCC5]/75 p-1 rounded-lg border border-[#633F34]/15 text-[10px]">
                  {(
                    [
                      { id: 'textures', label: 'Paper' },
                      { id: 'colors', label: 'Colors' },
                      { id: 'palettes', label: 'Palettes' },
                      { id: 'theme', label: 'Theme' },
                      { id: 'library', label: 'Saved' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setPaperSubTab(st.id)}
                      className={`py-1 rounded font-medium cursor-pointer transition-colors ${
                        paperSubTab === st.id
                          ? 'bg-[#5B0435] text-[#FBF4EC]'
                          : 'text-[#633F34] hover:text-[#5B0435]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {designSaveFeedback && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-[11px] font-medium">
                    {designSaveFeedback}
                  </div>
                )}

                {paperSubTab === 'textures' && (
                  <div className="space-y-3">
                    {/* Texture Intensity Slider */}
                    <div className="p-2.5 rounded-xl bg-white/85 border border-[#633F34]/18 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-[#5B0435]">Texture Intensity</span>
                        <span className="tabular-nums font-semibold text-[#A4524C]">
                          {currentAppearance.textureIntensity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={currentAppearance.textureIntensity}
                        onChange={(e) =>
                          updateCurrentPage({ textureIntensity: Number(e.target.value) }, false)
                        }
                        className="w-full accent-[#5B0435]"
                      />
                      <p className="text-[10px] text-[#633F34]/85">
                        Adjust paper grain independently without flattening your page color.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {PAPER_LIBRARY_ITEMS.map((paper) => {
                        const active = currentAppearance.paperStyle === paper.id;
                        const previewBg = currentPage.paperColor || paper.defaultColor;
                        return (
                          <button
                            key={paper.id}
                            type="button"
                            onClick={() => updateCurrentPage({ paperStyle: paper.id }, true)}
                            className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                              active
                                ? 'border-[#5B0435] ring-1 ring-[#5B0435] bg-[#F3E2CE]/60 shadow-xs'
                                : 'border-[#633F34]/20 bg-white/75 hover:border-[#A4524C]'
                            }`}
                          >
                            <div
                              className="h-14 w-full rounded-md border border-[#633F34]/18 shadow-xs relative overflow-hidden"
                              style={{ backgroundColor: previewBg }}
                            >
                              <div
                                className={`absolute inset-0 ${paper.textureClass}`}
                                style={{ opacity: currentAppearance.textureIntensity / 100 }}
                              />
                            </div>
                            <span className="block text-[11px] font-medium text-[#5B0435] mt-1.5 truncate">
                              {paper.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-col gap-1.5 pt-1">
                      {currentPage.paperColor && (
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentPage(
                              {
                                paperColor: currentAppearance.paperMeta.defaultColor,
                                backgroundColor: currentAppearance.paperMeta.defaultBackgroundColor,
                              },
                              true
                            )
                          }
                          className="w-full py-1.5 px-2.5 rounded-lg border border-[#633F34]/25 bg-white text-[11px] text-[#633F34] hover:text-[#5B0435] cursor-pointer"
                        >
                          Use {currentAppearance.paperMeta.label} signature colors
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setApplyScopeState({
                            open: true,
                            title: 'Apply Paper & Colors',
                            description: `Share "${currentPage.title}" paper style and colors across pages.`,
                            patch: {
                              paperStyle: currentAppearance.paperStyle,
                              paperColor: currentAppearance.paperColor,
                              backgroundColor: currentAppearance.backgroundColor,
                              textureIntensity: currentAppearance.textureIntensity,
                              headingColor: currentAppearance.headingColor,
                              textColor: currentAppearance.textColor,
                            },
                          })
                        }
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[11px] font-medium text-[#5B0435] cursor-pointer"
                      >
                        Apply Paper Style to Other Pages…
                      </button>
                    </div>
                  </div>
                )}

                {paperSubTab === 'colors' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'paper', label: 'Paper Color', val: currentAppearance.paperColor },
                          { id: 'background', label: 'Page Mat / Bg', val: currentAppearance.backgroundColor },
                          { id: 'heading', label: 'Heading Ink', val: currentAppearance.headingColor },
                          { id: 'text', label: 'Body Ink', val: currentAppearance.textColor },
                        ] as const
                      ).map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setColorRoleEdit(slot.id)}
                          className={`flex items-center justify-between px-2 py-1.5 rounded-lg border text-[11px] cursor-pointer ${
                            colorRoleEdit === slot.id
                              ? 'border-[#5B0435] bg-[#F3E2CE] font-semibold text-[#5B0435]'
                              : 'border-[#633F34]/20 bg-white/85 text-[#633F34]'
                          }`}
                        >
                          <span className="truncate">{slot.label}</span>
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: slot.val }}
                          />
                        </button>
                      ))}
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/85 border border-[#633F34]/18">
                      <ColorStudioPicker
                        label={
                          colorRoleEdit === 'paper'
                            ? 'Paper Sheet Color'
                            : colorRoleEdit === 'background'
                              ? 'Outer Page Mat / Background'
                              : colorRoleEdit === 'heading'
                                ? 'Page Default Heading Color'
                                : 'Page Default Body Color'
                        }
                        value={
                          colorRoleEdit === 'paper'
                            ? currentAppearance.paperColor
                            : colorRoleEdit === 'background'
                              ? currentAppearance.backgroundColor
                              : colorRoleEdit === 'heading'
                                ? currentAppearance.headingColor
                                : currentAppearance.textColor
                        }
                        onChange={(hex) => {
                          if (colorRoleEdit === 'paper') updateCurrentPage({ paperColor: hex }, false);
                          else if (colorRoleEdit === 'background')
                            updateCurrentPage({ backgroundColor: hex }, false);
                          else if (colorRoleEdit === 'heading')
                            updateCurrentPage({ headingColor: hex }, false);
                          else updateCurrentPage({ textColor: hex }, false);
                        }}
                        palettes={allPalettes}
                        activePaletteColors={currentPagePaletteColors}
                        compact
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setApplyScopeState({
                          open: true,
                          title: 'Apply Page Colors',
                          description: 'Choose whether to keep on this page, selected pages, or the whole book.',
                          patch: {
                            backgroundColor: currentAppearance.backgroundColor,
                            paperColor: currentAppearance.paperColor,
                            headingColor: currentAppearance.headingColor,
                            textColor: currentAppearance.textColor,
                            textureIntensity: currentAppearance.textureIntensity,
                          },
                        })
                      }
                      className="w-full py-2 px-3 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer hover:bg-[#49032B]"
                    >
                      Apply Colors to Pages / Book…
                    </button>
                  </div>
                )}

                {paperSubTab === 'palettes' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#633F34]">
                        Curated & Custom Palettes
                      </span>
                      <button
                        type="button"
                        onClick={() => setPaletteEditorState({ open: true, palette: null })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#5B0435] text-[#FBF4EC] text-[10px] font-medium cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>New Palette</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {allPalettes.map((pal) => {
                        const isActive = currentPage.paletteId === pal.id;
                        return (
                          <div
                            key={pal.id}
                            className={`p-2.5 rounded-xl border transition-all ${
                              isActive
                                ? 'border-[#5B0435] bg-[#F3E2CE]/70 shadow-xs'
                                : 'border-[#633F34]/18 bg-white/85'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#5B0435] truncate">
                                  {pal.name}
                                  {pal.isCustom && (
                                    <span className="ml-1.5 text-[9px] font-normal text-[#A4524C]">
                                      (Custom)
                                    </span>
                                  )}
                                </div>
                                {pal.description && (
                                  <p className="text-[10px] text-[#633F34]/85 line-clamp-1 mt-0.5">
                                    {pal.description}
                                  </p>
                                )}
                              </div>
                              {pal.isCustom && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setPaletteEditorState({ open: true, palette: pal })}
                                    className="px-1.5 py-0.5 text-[10px] rounded border border-[#633F34]/20 text-[#5B0435] hover:bg-[#F3E2CE] cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCustomPalette(pal.id)}
                                    title="Delete custom palette"
                                    className="p-1 text-[#A4524C] hover:bg-[#F3DCD0] rounded cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 mt-2">
                              {[
                                pal.colors.background,
                                pal.colors.paper,
                                pal.colors.heading,
                                pal.colors.text,
                                pal.colors.accent,
                                pal.colors.highlight,
                                pal.colors.border,
                              ].map((sw, idx) => (
                                <span
                                  key={`${pal.id}-sw-${idx}`}
                                  className="h-4 flex-1 rounded-sm border border-black/10"
                                  style={{ backgroundColor: sw }}
                                  title={sw}
                                />
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5 mt-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentPage(
                                    {
                                      paletteId: pal.id,
                                      backgroundColor: pal.colors.background,
                                      paperColor: pal.colors.paper,
                                      headingColor: pal.colors.heading,
                                      textColor: pal.colors.text,
                                      decorativeColors: [
                                        pal.colors.accent,
                                        pal.colors.highlight,
                                        pal.colors.border,
                                      ],
                                    },
                                    true
                                  )
                                }
                                className="flex-1 py-1 rounded-md bg-[#F3E2CE] hover:bg-[#5B0435] hover:text-[#FBF4EC] text-[#5B0435] text-[10px] font-medium cursor-pointer transition-colors"
                              >
                                Apply to Page
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setApplyScopeState({
                                    open: true,
                                    title: `Apply “${pal.name}”`,
                                    description: 'Select which pages should receive this color palette.',
                                    patch: {
                                      paletteId: pal.id,
                                      backgroundColor: pal.colors.background,
                                      paperColor: pal.colors.paper,
                                      headingColor: pal.colors.heading,
                                      textColor: pal.colors.text,
                                      decorativeColors: [
                                        pal.colors.accent,
                                        pal.colors.highlight,
                                        pal.colors.border,
                                      ],
                                    },
                                  })
                                }
                                className="px-2 py-1 rounded-md border border-[#633F34]/20 bg-white hover:bg-[#F3E2CE] text-[#633F34] text-[10px] cursor-pointer"
                              >
                                Multiple…
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {paperSubTab === 'theme' && (
                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-white/85 border border-[#633F34]/18 space-y-2">
                      <div className="font-semibold text-[#5B0435]">Book Starter Theme</div>
                      <p className="text-[11px] text-[#633F34] leading-snug">
                        New pages in “{book.title}” automatically begin with this theme, while every page
                        can override it freely.
                      </p>
                      {book.theme ? (
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: book.theme.defaultPaperColor || '#FBF4EC' }}
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-[#5B0435] truncate">
                                {book.theme.name || 'Custom Book Theme'}
                              </div>
                              <div className="text-[10px] text-[#633F34]">
                                Paper: {PAPER_LIBRARY_MAP[book.theme.defaultPaperStyle]?.label || book.theme.defaultPaperStyle}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onUpdateBook(book.id, { theme: undefined })}
                            className="text-[11px] text-[#A4524C] hover:underline cursor-pointer shrink-0"
                          >
                            Reset
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] italic text-[#633F34]/80">
                          No book starter theme set yet.
                        </p>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-white/85 border border-[#633F34]/18 space-y-2">
                      <label className="block font-medium text-[#5B0435]">
                        Default Photo Frame for This Page
                      </label>
                      <select
                        value={currentPage.defaultFrameStyle ?? book.theme?.defaultFrameStyle ?? 'polaroid'}
                        onChange={(e) =>
                          updateCurrentPage(
                            { defaultFrameStyle: e.target.value as PhotoFrameStyle },
                            true
                          )
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                      >
                        <option value="polaroid">Polaroid Frame</option>
                        <option value="instant">White Instant Border</option>
                        <option value="film">Vintage 35mm Film</option>
                        <option value="torn">Torn-Paper Edge</option>
                        <option value="rounded">Rounded Photograph</option>
                        <option value="none">Clean Borderless</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const nextTheme: BookTheme = {
                          name: `${book.title} Theme`,
                          coverColor: book.coverColor,
                          coverAccent: book.coverAccent,
                          coverPattern: book.coverPattern,
                          defaultPaperStyle: currentAppearance.paperStyle,
                          defaultPaperColor: currentAppearance.paperColor,
                          defaultBackgroundColor: currentAppearance.backgroundColor,
                          defaultTextureIntensity: currentAppearance.textureIntensity,
                          defaultHeadingColor: currentAppearance.headingColor,
                          defaultTextColor: currentAppearance.textColor,
                          defaultPaletteId: currentPage.paletteId,
                          defaultFrameStyle: currentPage.defaultFrameStyle ?? 'polaroid',
                          decorativeColors: currentPage.decorativeColors,
                        };
                        onUpdateBook(book.id, { theme: nextTheme });
                        setDesignSaveFeedback('Updated book starter theme for new pages');
                        setTimeout(() => setDesignSaveFeedback(null), 2400);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer hover:bg-[#49032B]"
                    >
                      Use Current Page as Book Starter Theme
                    </button>

                    {book.theme && (
                      <button
                        type="button"
                        onClick={() =>
                          setApplyScopeState({
                            open: true,
                            title: 'Apply Book Theme to Pages',
                            description: 'Apply your book theme to selected pages or all existing pages.',
                            patch: {
                              paperStyle: book.theme!.defaultPaperStyle,
                              paperColor: book.theme!.defaultPaperColor,
                              backgroundColor: book.theme!.defaultBackgroundColor,
                              textureIntensity: book.theme!.defaultTextureIntensity ?? 82,
                              headingColor: book.theme!.defaultHeadingColor,
                              textColor: book.theme!.defaultTextColor,
                              paletteId: book.theme!.defaultPaletteId,
                              defaultFrameStyle: book.theme!.defaultFrameStyle,
                            },
                          })
                        }
                        className="w-full py-2 px-3 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-medium cursor-pointer"
                      >
                        Apply Book Theme to Existing Pages…
                      </button>
                    )}
                  </div>
                )}

                {paperSubTab === 'library' && (
                  <div className="space-y-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-white/85 border border-[#633F34]/18 space-y-1.5">
                      <div className="font-semibold text-[#5B0435]">Save to Personal Library</div>
                      <p className="text-[10px] text-[#633F34]">
                        Reuse your favorite papers, backgrounds & styles across any scrapbook book.
                      </p>
                      <div className="grid grid-cols-1 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            savePresetToDesignLibrary({
                              name: `${currentAppearance.paperMeta.label} (${currentAppearance.paperColor})`,
                              kind: 'paper',
                              paper: {
                                paperStyle: currentAppearance.paperStyle,
                                paperColor: currentAppearance.paperColor,
                                backgroundColor: currentAppearance.backgroundColor,
                                textureIntensity: currentAppearance.textureIntensity,
                              },
                            })
                          }
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-[11px] font-medium cursor-pointer text-left"
                        >
                          + Save Current Paper & Texture Combo
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            savePresetToDesignLibrary({
                              name: `${currentPage.title} Background`,
                              kind: 'page-background',
                              paper: {
                                paperStyle: currentAppearance.paperStyle,
                                paperColor: currentAppearance.paperColor,
                                backgroundColor: currentAppearance.backgroundColor,
                                textureIntensity: currentAppearance.textureIntensity,
                              },
                            })
                          }
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-[11px] font-medium cursor-pointer text-left"
                        >
                          + Save Page Background Look
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            savePresetToDesignLibrary({
                              name: `${book.title} Theme`,
                              kind: 'book-theme',
                              bookTheme: book.theme ?? {
                                name: `${book.title} Theme`,
                                coverColor: book.coverColor,
                                coverAccent: book.coverAccent,
                                coverPattern: book.coverPattern,
                                defaultPaperStyle: currentAppearance.paperStyle,
                                defaultPaperColor: currentAppearance.paperColor,
                                defaultBackgroundColor: currentAppearance.backgroundColor,
                                defaultTextureIntensity: currentAppearance.textureIntensity,
                                defaultHeadingColor: currentAppearance.headingColor,
                                defaultTextColor: currentAppearance.textColor,
                                defaultFrameStyle: currentPage.defaultFrameStyle ?? 'polaroid',
                              },
                            })
                          }
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-[11px] font-medium cursor-pointer text-left"
                        >
                          + Save as Reusable Book Theme
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-medium text-[#633F34]">
                        Saved Designs ({savedDesigns.length})
                      </div>
                      {savedDesigns.length === 0 ? (
                        <p className="text-[11px] text-[#633F34]/75 italic p-2">
                          No saved designs yet. Save a paper combo, text style, or decorative set to reuse it anywhere.
                        </p>
                      ) : (
                        savedDesigns.map((preset) => (
                          <div
                            key={preset.id}
                            className="p-2.5 rounded-xl bg-white/90 border border-[#633F34]/18 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-[#5B0435] truncate">
                                  {preset.name}
                                </div>
                                <div className="text-[10px] uppercase tracking-wider text-[#A4524C]">
                                  {preset.kind.replace('-', ' ')}
                                </div>
                              </div>
                              {onSaveDesigns && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSaveDesigns(savedDesigns.filter((d) => d.id !== preset.id))
                                  }
                                  className="p-1 text-[#A4524C] hover:bg-[#F3DCD0] rounded cursor-pointer"
                                  title="Delete saved preset"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if ((preset.kind === 'paper' || preset.kind === 'page-background') && preset.paper) {
                                  updateCurrentPage(
                                    {
                                      paperStyle: preset.paper.paperStyle,
                                      paperColor: preset.paper.paperColor,
                                      backgroundColor: preset.paper.backgroundColor,
                                      textureIntensity: preset.paper.textureIntensity,
                                    },
                                    true
                                  );
                                } else if (preset.kind === 'book-theme' && preset.bookTheme) {
                                  onUpdateBook(book.id, { theme: preset.bookTheme });
                                  updateCurrentPage(
                                    {
                                      paperStyle: preset.bookTheme.defaultPaperStyle,
                                      paperColor: preset.bookTheme.defaultPaperColor,
                                      backgroundColor: preset.bookTheme.defaultBackgroundColor,
                                      textureIntensity: preset.bookTheme.defaultTextureIntensity,
                                      headingColor: preset.bookTheme.defaultHeadingColor,
                                      textColor: preset.bookTheme.defaultTextColor,
                                    },
                                    true
                                  );
                                } else if (preset.kind === 'text-style' && preset.textStyle) {
                                  if (selectedElement && selectedElement.type === 'text') {
                                    updateElement(selectedElement.id, { ...preset.textStyle }, true);
                                  } else {
                                    updateCurrentPage(
                                      { textColor: preset.textStyle.textColor },
                                      true
                                    );
                                  }
                                } else if (preset.kind === 'decorative' && preset.decorative) {
                                  if (selectedElement) {
                                    updateElement(
                                      selectedElement.id,
                                      {
                                        washiColor:
                                          selectedElement.type === 'washi'
                                            ? preset.decorative.washiColor
                                            : selectedElement.washiColor,
                                        tintColor:
                                          selectedElement.type === 'sticker'
                                            ? preset.decorative.tintColor
                                            : selectedElement.tintColor,
                                        decorationColor:
                                          selectedElement.type === 'decoration'
                                            ? preset.decorative.decorationColor
                                            : selectedElement.decorationColor,
                                        borderColor: preset.decorative.borderColor,
                                      },
                                      true
                                    );
                                  }
                                }
                              }}
                              className="w-full py-1 rounded-md bg-[#F3E2CE] hover:bg-[#5B0435] hover:text-[#FBF4EC] text-[#5B0435] text-[10px] font-medium cursor-pointer transition-colors"
                            >
                              {preset.kind === 'text-style' && selectedElement?.type === 'text'
                                ? 'Apply to Selected Text'
                                : preset.kind === 'decorative' && selectedElement
                                  ? 'Apply to Selected Element'
                                  : 'Apply to Current Page'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {drawerTab === 'templates' && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">Page Templates</h2>
                  <p className="text-xs text-[#633F34] mt-0.5">
                    Flexible starting layouts—every element stays editable afterwards.
                  </p>
                </div>
                <div className="space-y-2">
                  {PAGE_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="p-3 bg-white/90 border border-[#633F34]/20 rounded-xl flex flex-col justify-between gap-2"
                    >
                      <div>
                        <h3 className="text-xs font-semibold text-[#5B0435]">{tpl.name}</h3>
                        <p className="text-[11px] text-[#633F34] mt-0.5 leading-snug">{tpl.description}</p>
                      </div>
                      <button
                        onClick={() => {
                          if (currentPage.elements.length > 0) setTemplateConfirm(tpl.id);
                          else applyTemplate(tpl.id);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F3E2CE] hover:bg-[#5B0435] hover:text-[#FBF4EC] text-xs font-medium text-[#5B0435] transition-colors cursor-pointer"
                      >
                        Use Layout
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center Scrapbook Page Desk */}
        <main
          className="flex-1 flex flex-col min-w-0 overflow-hidden relative"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleCanvasDrop}
        >
          {/* Floating Privacy & Page Title Bar */}
          <div className="px-5 py-2 flex items-center justify-between text-xs text-[#633F34] bg-[#E8C9AA]/75 border-b border-[#633F34]/15">
            <div className="flex items-center gap-2 min-w-0">
              {renamingPageId === currentPage.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateCurrentPage({ title: renamePageTitle.trim() || 'Untitled Page' }, true);
                    setRenamingPageId(null);
                  }}
                >
                  <input
                    autoFocus
                    value={renamePageTitle}
                    onChange={(e) => setRenamePageTitle(e.target.value)}
                    onBlur={() => {
                      updateCurrentPage({ title: renamePageTitle.trim() || 'Untitled Page' }, true);
                      setRenamingPageId(null);
                    }}
                    className="px-2 py-0.5 bg-white border border-[#5B0435] rounded text-xs text-[#5B0435]"
                  />
                </form>
              ) : (
                <button
                  onClick={() => {
                    setRenamingPageId(currentPage.id);
                    setRenamePageTitle(currentPage.title);
                  }}
                  title="Click to rename page"
                  className="font-semibold text-[#5B0435] hover:underline cursor-pointer truncate"
                >
                  {currentPage.title}
                </button>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Page {safePageIndex + 1} of {book.pages.length}
              </span>
            </div>
            <PrivacyIndicator privacy={currentPage.privacy} />
          </div>

          {/* Scrollable Desk Viewport */}
          <div
            className="flex-1 overflow-auto p-8 sm:p-14 flex justify-center items-start"
            onClick={() => {
              setSelectedElementId(null);
              setEditingTextId(null);
            }}
          >
            <div
              style={{
                width: (CANVAS_W + 132) * zoom,
                height: CANVAS_H * zoom,
                position: 'relative',
                flexShrink: 0,
              }}
            >
              {/* Full Open Two-Page Hardcover Casing & Left Facing Page (outside canvasRef so exports stay crisp) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0"
                style={{
                  width: CANVAS_W + 132,
                  height: CANVAS_H,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
              >
                {/* Open Hardcover Board Jacket Spanning Left & Right Pages */}
                <div
                  className="absolute -top-4 -bottom-4 -left-4 -right-4 rounded-[12px] open-book-board book-cover-bevel border border-[#2C140F]/55"
                  style={{ backgroundColor: book.coverColor || '#5B0435' }}
                >
                  {/* Inner Endpaper / Pastedown Border */}
                  <div className="absolute inset-2 rounded-[8px] border border-[#EDA062]/28" />

                  {/* Four Antique Brass Corner Guards */}
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-[#EDA062]/85 rounded-tr-[11px]" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-[#EDA062]/85 rounded-br-[11px]" />
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-[#EDA062]/85 rounded-tl-[11px]" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-[#EDA062]/85 rounded-bl-[11px]" />
                </div>

                {/* Left-Hand Facing Page Stub (shows physical two-page book spread) */}
                <div
                  className="absolute top-0 bottom-0 left-0 w-[132px] open-book-left-stub rounded-l-[4px] border-y border-l border-[#633F34]/22 overflow-hidden flex flex-col justify-between p-5 pr-7 text-[#633F34]/45 select-none"
                >
                  <div className="text-[10px] font-typewriter tracking-widest uppercase truncate border-b border-[#633F34]/12 pb-2">
                    {book.title}
                  </div>
                  <div className="space-y-3 opacity-35">
                    <div className="h-px bg-[#633F34]/35" />
                    <div className="h-px bg-[#633F34]/25 w-4/5" />
                    <div className="h-px bg-[#633F34]/35 w-5/6" />
                    <div className="h-px bg-[#633F34]/20 w-3/4" />
                  </div>
                  <div className="text-[10px] font-handwritten text-base text-right opacity-65">
                    {safePageIndex > 0 ? `← p. ${safePageIndex}` : 'ex libris'}
                  </div>
                </div>

                {/* Central 3D Sewn Binding Spine Crease */}
                <div
                  className="absolute inset-y-0 left-[122px] w-[20px] z-30"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(44,21,16,0.06) 0%, rgba(28,12,8,0.36) 46%, rgba(255,250,242,0.22) 54%, rgba(28,12,8,0.32) 64%, transparent 100%)',
                  }}
                />
                <div
                  className="absolute inset-y-8 left-[131px] w-[2px] z-30 opacity-40"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(180deg, #FBF4EC 0px, #FBF4EC 8px, transparent 8px, transparent 22px)',
                  }}
                />

                {/* Top & Bottom Woven Cloth Headbands Centered at Binding */}
                <div
                  className="absolute -top-[6px] left-[118px] w-7 h-[6px] rounded-t-xs z-20"
                  style={{
                    background:
                      'repeating-linear-gradient(90deg, #5B0435 0px, #5B0435 3px, #EDA062 3px, #EDA062 6px)',
                    boxShadow: '0 1px 3px rgba(24,10,8,0.45)',
                  }}
                />
                <div
                  className="absolute -bottom-[6px] left-[118px] w-7 h-[6px] rounded-b-xs z-20"
                  style={{
                    background:
                      'repeating-linear-gradient(90deg, #5B0435 0px, #5B0435 3px, #EDA062 3px, #EDA062 6px)',
                    boxShadow: '0 -1px 3px rgba(24,10,8,0.45)',
                  }}
                />

                {/* Satin Ribbon Bookmark Tail Draped Out from the Central Binding */}
                <div
                  className="absolute -bottom-12 left-[146px] w-6 h-13 shadow-[0_7px_12px_rgba(32,14,10,0.45)] z-20"
                  style={{
                    background: 'linear-gradient(90deg, #470329 0%, #5B0435 45%, #49032B 100%)',
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                    borderLeft: '1px solid rgba(237, 160, 98, 0.45)',
                    borderRight: '1px solid rgba(237, 160, 98, 0.25)',
                  }}
                />
              </div>

              <div
                ref={canvasRef}
                className="absolute top-0 open-book-page-stack rounded-r-[3px] overflow-hidden border-y border-r border-[#633F34]/22"
                style={{
                  left: 132 * zoom,
                  width: CANVAS_W,
                  height: CANVAS_H,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
              >
                <ScrapbookPageSurface
                  page={currentPage}
                  bookTheme={book.theme}
                  className="w-full h-full"
                >
                  {/* 3D Page Bow Highlight & Spine Inner Gutter Contour */}
                  <div className="absolute inset-0 open-book-page-curve pointer-events-none z-50" />

                  {currentPage.elements.length === 0 && (
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center pointer-events-none opacity-80"
                      style={{ color: currentAppearance.textColor }}
                    >
                      <Sparkles className="w-8 h-8 mb-2 opacity-75" />
                      <p
                        className="font-serif-display text-2xl"
                        style={{ color: currentAppearance.headingColor }}
                      >
                        An Empty Sheet Waiting for Memories
                      </p>
                      <p className="font-handwritten text-2xl mt-1">
                        Drop photos here or pick stickers, washi tape, or a layout template from the left.
                      </p>
                    </div>
                  )}

                {[...currentPage.elements]
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map((el) => {
                    const isSelected = selectedElementId === el.id;
                    const isEditing = editingTextId === el.id;

                    return (
                      <div
                        key={el.id}
                        onPointerDown={(e) => startDrag(e, el, 'move')}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedElementId(el.id);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (el.type === 'text' && !el.locked) {
                            setEditingTextId(el.id);
                          } else if (el.type === 'pocket' && el.pocket) {
                            setActivePocketElementId(el.id);
                          }
                        }}
                        style={{
                          position: 'absolute',
                          left: el.x,
                          top: el.y,
                          width: el.width,
                          height: el.height,
                          transform: `rotate(${el.rotation}deg)`,
                          opacity: el.opacity,
                          zIndex: el.zIndex,
                          cursor: el.locked ? 'not-allowed' : isEditing ? 'text' : 'grab',
                        }}
                        className={`group select-none ${
                          isSelected
                            ? 'ring-1 ring-[#5B0435] shadow-[0_0_0_2px_rgba(237,160,98,0.45)]'
                            : ''
                        }`}
                      >
                        <ScrapbookElementView
                          element={el}
                          isEditingText={isEditing}
                          onTextChange={(val) => updateElement(el.id, { content: val }, false)}
                          onFinishTextEdit={() => setEditingTextId(null)}
                        />

                        {/* Custom Brass & Crimson Selection Handles */}
                        {isSelected && !el.locked && !isEditing && (
                          <>
                            <span className="absolute -top-1.5 -left-1.5 w-2.5 h-2.5 bg-[#FBF4EC] border border-[#5B0435] rounded-xs pointer-events-none" />
                            <span className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 bg-[#FBF4EC] border border-[#5B0435] rounded-xs pointer-events-none" />
                            <span className="absolute -bottom-1.5 -left-1.5 w-2.5 h-2.5 bg-[#FBF4EC] border border-[#5B0435] rounded-xs pointer-events-none" />
                            <button
                              type="button"
                              aria-label="Rotate element"
                              onPointerDown={(e) => startDrag(e, el, 'rotate')}
                              className="absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#5B0435] text-[#EDA062] border border-[#EDA062]/60 flex items-center justify-center shadow-md cursor-grab"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                            <div
                              onPointerDown={(e) => startDrag(e, el, 'resize')}
                              title="Drag to resize"
                              className="absolute -bottom-2 -right-2 w-4 h-4 rounded-sm bg-[#EDA062] border-2 border-[#5B0435] cursor-nwse-resize shadow-xs"
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
                </ScrapbookPageSurface>
              </div>
            </div>
          </div>

          {/* Responsive Element Selection Toolbar */}
          {selectedElement && (
            <div className="bg-[#FBF4EC] border-t border-[#633F34]/20 px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto shrink-0 text-xs">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-semibold text-[#5B0435] capitalize mr-1">{selectedElement.type}</span>
                <button
                  onClick={() => reorderElement(selectedElement.id, 'backward')}
                  className="px-2 py-1 rounded bg-[#F3E2CE] hover:bg-[#E0AE7F]/60 text-[#5B0435] inline-flex items-center gap-1 cursor-pointer"
                  title="Send backward"
                >
                  <ArrowDown className="w-3 h-3 text-[#A4524C]" />
                  <span className="hidden sm:inline">Back</span>
                </button>
                <button
                  onClick={() => reorderElement(selectedElement.id, 'forward')}
                  className="px-2 py-1 rounded bg-[#F3E2CE] hover:bg-[#E0AE7F]/60 text-[#5B0435] inline-flex items-center gap-1 cursor-pointer"
                  title="Bring forward"
                >
                  <ArrowUp className="w-3 h-3 text-[#A4524C]" />
                  <span className="hidden sm:inline">Forward</span>
                </button>
                <button
                  onClick={() => updateElement(selectedElement.id, { locked: !selectedElement.locked })}
                  className={`px-2 py-1 rounded inline-flex items-center gap-1 cursor-pointer ${
                    selectedElement.locked ? 'bg-[#5B0435] text-[#FBF4EC]' : 'bg-[#F3E2CE] text-[#5B0435]'
                  }`}
                >
                  {selectedElement.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  <span className="hidden sm:inline">{selectedElement.locked ? 'Locked' : 'Lock'}</span>
                </button>
                <button
                  onClick={() => duplicateElement(selectedElement.id)}
                  className="px-2 py-1 rounded bg-[#F3E2CE] hover:bg-[#E0AE7F]/60 text-[#5B0435] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3 text-[#A4524C]" />
                  <span className="hidden sm:inline">Duplicate</span>
                </button>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {selectedElement.type === 'pocket' && selectedElement.pocket && (
                  <button
                    onClick={() => setActivePocketElementId(selectedElement.id)}
                    className="px-2.5 py-1 rounded bg-[#5B0435] text-[#FBF4EC] cursor-pointer font-medium"
                  >
                    Open Pocket ({selectedElement.pocket.items.length})
                  </button>
                )}
                {selectedElement.type === 'photo' && (
                  <button
                    onClick={() => setActivePhotoStoryElementId(selectedElement.id)}
                    className="px-2.5 py-1 rounded bg-[#5B0435] text-[#FBF4EC] cursor-pointer font-medium"
                  >
                    {hasPhotoStoryContent(selectedElement.photoStory)
                      ? 'Edit Photo Story'
                      : 'The Story Behind It'}
                  </button>
                )}
                {selectedElement.type === 'text' && !selectedElement.locked && (
                  <button
                    onClick={() => setEditingTextId(selectedElement.id)}
                    className="px-2.5 py-1 rounded bg-[#5B0435] text-[#FBF4EC] cursor-pointer"
                  >
                    Edit Text
                  </button>
                )}
                <button
                  onClick={() => deleteElement(selectedElement.id)}
                  className="px-2 py-1 rounded bg-[#F3DCD0] text-[#A4524C] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>
          )}

          {/* Bottom Page Thumbnails Strip */}
          <div className="bg-[#FBF4EC] paper-fiber-overlay border-t border-[#633F34]/20 px-4 py-2.5 flex items-center gap-3 overflow-x-auto shrink-0">
            {book.pages.map((pg, idx) => {
              const active = idx === safePageIndex;
              return (
                <div key={pg.id} className="flex items-center gap-1 shrink-0 group">
                  <button
                    onClick={() => {
                      setActivePageIndex(idx);
                      setSelectedElementId(null);
                      setEditingTextId(null);
                    }}
                    className={`relative w-16 h-20 rounded-md overflow-hidden border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-[#5B0435] shadow-md -translate-y-0.5 ring-1 ring-[#EDA062]'
                        : 'border-[#633F34]/25 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div
                      className="origin-top-left pointer-events-none"
                      style={{
                        width: CANVAS_W,
                        height: CANVAS_H,
                        transform: 'scale(0.08)',
                      }}
                    >
                      <ScrapbookPageSurface page={pg} bookTheme={book.theme} className="w-full h-full">
                        {[...pg.elements]
                          .sort((a, b) => a.zIndex - b.zIndex)
                          .map((el) => (
                            <div
                              key={el.id}
                              style={{
                                position: 'absolute',
                                left: el.x,
                                top: el.y,
                                width: el.width,
                                height: el.height,
                                transform: `rotate(${el.rotation}deg)`,
                              }}
                            >
                              <ScrapbookElementView element={el} />
                            </div>
                          ))}
                      </ScrapbookPageSurface>
                    </div>
                    <span className="absolute bottom-0 inset-x-0 bg-[#5B0435]/88 text-[#FBF4EC] text-[9px] py-0.5 px-1 truncate tabular-nums">
                      {idx + 1}. {pg.title}
                    </span>
                  </button>

                  {active && (
                    <div className="flex flex-col gap-0.5">
                      <button
                        onClick={() => movePage(idx, -1)}
                        disabled={idx === 0}
                        title="Move page earlier"
                        className="p-0.5 rounded hover:bg-[#F3E2CE] disabled:opacity-25 cursor-pointer"
                      >
                        <ChevronUp className="w-3.5 h-3.5 text-[#5B0435]" />
                      </button>
                      <button
                        onClick={() => movePage(idx, 1)}
                        disabled={idx === book.pages.length - 1}
                        title="Move page later"
                        className="p-0.5 rounded hover:bg-[#F3E2CE] disabled:opacity-25 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5 text-[#5B0435]" />
                      </button>
                      <button
                        onClick={duplicateCurrentPage}
                        title="Duplicate page"
                        className="p-0.5 rounded hover:bg-[#F3E2CE] cursor-pointer"
                      >
                        <Copy className="w-3 h-3 text-[#633F34]" />
                      </button>
                      {book.pages.length > 1 && (
                        <button
                          onClick={() => deletePageAt(idx)}
                          title="Delete page"
                          className="p-0.5 rounded hover:bg-[#F3DCD0] text-[#A4524C] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={addNewPage}
              className="w-16 h-20 rounded-md border-2 border-dashed border-[#633F34]/30 hover:border-[#5B0435] flex flex-col items-center justify-center text-[#A4524C] hover:text-[#5B0435] shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5">Add Page</span>
            </button>
          </div>
        </main>

        {/* Right Element Selection Inspector */}
        <aside className="hidden lg:flex w-72 bg-[#FBF4EC] paper-fiber-overlay border-l border-[#633F34]/20 flex-col overflow-y-auto p-4 shrink-0">
          {!selectedElement ? (
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#633F34]/15">
                <h2 className="font-serif-display font-semibold text-base text-[#5B0435]">Page Inspector</h2>
                <p className="text-xs text-[#633F34] mt-0.5">
                  Click any photo, text, sticker, or washi tape on the sheet to customize it.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Page Title</label>
                  <input
                    type="text"
                    value={currentPage.title}
                    onChange={(e) => updateCurrentPage({ title: e.target.value }, false)}
                    className="w-full px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Page Privacy</label>
                  <select
                    value={currentPage.privacy}
                    onChange={(e) => updateCurrentPage({ privacy: e.target.value as PrivacyLevel }, true)}
                    className="w-full px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                  >
                    <option value="private">Private (Only me)</option>
                    <option value="shared">Shared (Selected viewers)</option>
                    <option value="collaborative">Collaborative (Suggest additions)</option>
                    <option value="public">Public link</option>
                  </select>
                  <p className="text-[11px] text-[#A4524C] mt-1">{PRIVACY_META[currentPage.privacy].description}</p>
                </div>

                <div className="pt-2 border-t border-[#633F34]/15 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#633F34]">Elements on page</span>
                    <span className="tabular-nums font-semibold text-[#5B0435]">{currentPage.elements.length}</span>
                  </div>
                  <button
                    onClick={handleExportPageImage}
                    className="w-full flex items-center justify-center gap-2 py-2 bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 rounded-lg font-medium text-[#5B0435] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Export Page as PNG</span>
                  </button>
                  <button
                    onClick={() => setShowPrintModal(true)}
                    className="w-full flex items-center justify-center gap-2 py-2 bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 rounded-lg font-medium text-[#5B0435] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#A4524C]" />
                    <span>Export Printable PDF</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              {/* Element Toolbar Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
                <span className="font-serif-display font-semibold text-base text-[#5B0435] capitalize">
                  {selectedElement.type} Options
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => updateElement(selectedElement.id, { locked: !selectedElement.locked })}
                    title={selectedElement.locked ? 'Unlock position' : 'Lock position'}
                    className={`p-1.5 rounded-md cursor-pointer ${
                      selectedElement.locked ? 'bg-[#5B0435] text-[#FBF4EC]' : 'hover:bg-[#F3E2CE] text-[#633F34]'
                    }`}
                  >
                    {selectedElement.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => duplicateElement(selectedElement.id)}
                    title="Duplicate"
                    className="p-1.5 rounded-md hover:bg-[#F3E2CE] text-[#633F34] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteElement(selectedElement.id)}
                    title="Delete"
                    className="p-1.5 rounded-md hover:bg-[#F3DCD0] text-[#A4524C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Layer Order & Transform */}
              <div className="space-y-2.5 pb-3 border-b border-[#633F34]/15">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#633F34] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#A4524C]" />
                    Layering
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => reorderElement(selectedElement.id, 'backward')}
                      className="px-2 py-1 bg-white border border-[#633F34]/20 rounded hover:bg-[#F3E2CE] cursor-pointer"
                      title="Send backward"
                    >
                      <ArrowDown className="w-3 h-3 text-[#5B0435]" />
                    </button>
                    <button
                      onClick={() => reorderElement(selectedElement.id, 'forward')}
                      className="px-2 py-1 bg-white border border-[#633F34]/20 rounded hover:bg-[#F3E2CE] cursor-pointer"
                      title="Bring forward"
                    >
                      <ArrowUp className="w-3 h-3 text-[#5B0435]" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[#633F34] mb-1">
                    <span>Rotation</span>
                    <span className="tabular-nums text-[#5B0435]">{selectedElement.rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={selectedElement.rotation}
                    onChange={(e) => updateElement(selectedElement.id, { rotation: Number(e.target.value) }, false)}
                    className="w-full accent-[#5B0435]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[#633F34] mb-1">
                    <span>Opacity</span>
                    <span className="tabular-nums text-[#5B0435]">{Math.round(selectedElement.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={selectedElement.opacity}
                    onChange={(e) => updateElement(selectedElement.id, { opacity: Number(e.target.value) }, false)}
                    className="w-full accent-[#5B0435]"
                  />
                </div>
              </div>

              {/* Photo-Specific Controls */}
              {selectedElement.type === 'photo' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Photo Frame Style</label>
                    <select
                      value={selectedElement.frameStyle ?? 'polaroid'}
                      onChange={(e) =>
                        updateElement(selectedElement.id, { frameStyle: e.target.value as PhotoFrameStyle })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                    >
                      <option value="polaroid">Polaroid Frame</option>
                      <option value="instant">White Instant Border</option>
                      <option value="film">Vintage 35mm Film</option>
                      <option value="filmstrip">Film Strip</option>
                      <option value="contact">Contact Sheet (2×2)</option>
                      <option value="torn">Torn-Paper Edge</option>
                      <option value="rounded">Rounded Photograph</option>
                      <option value="none">Clean Borderless</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Photo Shape</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['rect', 'circle', 'arch'] as const).map((shape) => (
                        <button
                          key={shape}
                          onClick={() => updateElement(selectedElement.id, { photoShape: shape })}
                          className={`py-1 rounded border capitalize cursor-pointer ${
                            (selectedElement.photoShape ?? 'rect') === shape
                              ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                              : 'bg-white border-[#633F34]/20 text-[#633F34]'
                          }`}
                        >
                          {shape}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Crop & Pan */}
                  <div className="p-2.5 bg-white border border-[#633F34]/15 rounded-lg space-y-2">
                    <div className="flex items-center gap-1.5 font-medium text-[#5B0435]">
                      <Scissors className="w-3.5 h-3.5 text-[#A4524C]" />
                      <span>Crop & Framing</span>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#633F34]">
                        <span>Zoom</span>
                        <span className="tabular-nums">{(selectedElement.crop?.zoom ?? 1).toFixed(1)}×</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2.4}
                        step={0.1}
                        value={selectedElement.crop?.zoom ?? 1}
                        onChange={(e) =>
                          updateElement(
                            selectedElement.id,
                            {
                              crop: {
                                zoom: Number(e.target.value),
                                offsetX: selectedElement.crop?.offsetX ?? 0,
                                offsetY: selectedElement.crop?.offsetY ?? 0,
                              },
                            },
                            false
                          )
                        }
                        className="w-full accent-[#5B0435]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[11px] text-[#633F34]">Pan X</span>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={selectedElement.crop?.offsetX ?? 0}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              {
                                crop: {
                                  zoom: selectedElement.crop?.zoom ?? 1,
                                  offsetX: Number(e.target.value),
                                  offsetY: selectedElement.crop?.offsetY ?? 0,
                                },
                              },
                              false
                            )
                          }
                          className="w-full accent-[#5B0435]"
                        />
                      </div>
                      <div>
                        <span className="text-[11px] text-[#633F34]">Pan Y</span>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={selectedElement.crop?.offsetY ?? 0}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              {
                                crop: {
                                  zoom: selectedElement.crop?.zoom ?? 1,
                                  offsetX: selectedElement.crop?.offsetX ?? 0,
                                  offsetY: Number(e.target.value),
                                },
                              },
                              false
                            )
                          }
                          className="w-full accent-[#5B0435]"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Shadow</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['none', 'soft', 'lifted'] as const).map((sh) => (
                        <button
                          key={sh}
                          onClick={() => updateElement(selectedElement.id, { shadowIntensity: sh })}
                          className={`py-1 rounded border capitalize cursor-pointer ${
                            (selectedElement.shadowIntensity ?? 'lifted') === sh
                              ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                              : 'bg-white border-[#633F34]/20 text-[#633F34]'
                          }`}
                        >
                          {sh}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Caption</label>
                    <input
                      type="text"
                      value={selectedElement.caption ?? ''}
                      onChange={(e) => updateElement(selectedElement.id, { caption: e.target.value }, false)}
                      placeholder="Write a photo caption..."
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#633F34] mb-1">Date</label>
                      <input
                        type="text"
                        value={selectedElement.dateText ?? ''}
                        onChange={(e) => updateElement(selectedElement.id, { dateText: e.target.value }, false)}
                        placeholder="DEC 2026"
                        className="w-full px-2 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#633F34] mb-1">Location</label>
                      <input
                        type="text"
                        value={selectedElement.locationText ?? ''}
                        onChange={(e) => updateElement(selectedElement.id, { locationText: e.target.value }, false)}
                        placeholder="Cornwall"
                        className="w-full px-2 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Handwritten Margin Note</label>
                    <input
                      type="text"
                      value={selectedElement.sideNote ?? ''}
                      onChange={(e) => updateElement(selectedElement.id, { sideNote: e.target.value }, false)}
                      placeholder="Extra little note..."
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Frame / Border Color</label>
                    <ColorStudioPicker
                      value={selectedElement.borderColor || '#FBF4EC'}
                      onChange={(hex) => updateElement(selectedElement.id, { borderColor: hex }, false)}
                      palettes={allPalettes}
                      activePaletteColors={currentPagePaletteColors}
                      compact
                      showHarmony={false}
                    />
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-[11px] text-[#633F34]">Border Width</span>
                      <span className="tabular-nums text-[11px] text-[#5B0435]">
                        {selectedElement.borderWidth ?? 0}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      value={selectedElement.borderWidth ?? 0}
                      onChange={(e) =>
                        updateElement(selectedElement.id, { borderWidth: Number(e.target.value) }, false)
                      }
                      className="w-full accent-[#5B0435]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setActivePhotoStoryElementId(selectedElement.id)}
                    className="w-full py-2 px-3 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer"
                  >
                    {hasPhotoStoryContent(selectedElement.photoStory)
                      ? 'Edit Story Behind Photo'
                      : '+ Add Story Behind Photo'}
                  </button>
                </div>
              )}

              {/* Text-Specific Controls */}
              {selectedElement.type === 'text' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Text Content</label>
                    <textarea
                      rows={4}
                      value={selectedElement.content ?? ''}
                      onChange={(e) => updateElement(selectedElement.id, { content: e.target.value }, false)}
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Font Family</label>
                    <select
                      value={selectedElement.fontFamily ?? 'serif'}
                      onChange={(e) =>
                        updateElement(selectedElement.id, {
                          fontFamily: e.target.value as ScrapbookElement['fontFamily'],
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                    >
                      <option value="serif">Book Serif (Fraunces)</option>
                      <option value="handwritten">Handwritten (Caveat)</option>
                      <option value="typewriter">Typewriter (Courier Prime)</option>
                      <option value="editorial">Vintage Editorial (Playfair)</option>
                      <option value="sans">Clean Sans (Jakarta)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#633F34] mb-1">Size (px)</label>
                      <input
                        type="number"
                        min={10}
                        max={84}
                        value={selectedElement.fontSize ?? 22}
                        onChange={(e) =>
                          updateElement(selectedElement.id, { fontSize: Number(e.target.value) }, false)
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg tabular-nums text-[#5B0435]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#633F34] mb-1">Alignment</label>
                      <div className="flex border border-[#633F34]/25 rounded-lg overflow-hidden bg-white">
                        {(['left', 'center', 'right'] as const).map((al) => (
                          <button
                            key={al}
                            onClick={() => updateElement(selectedElement.id, { textAlign: al })}
                            className={`flex-1 py-1.5 flex justify-center cursor-pointer ${
                              (selectedElement.textAlign ?? 'left') === al
                                ? 'bg-[#5B0435] text-[#FBF4EC]'
                                : 'text-[#633F34]'
                            }`}
                          >
                            {al === 'left' ? (
                              <AlignLeft className="w-3.5 h-3.5" />
                            ) : al === 'center' ? (
                              <AlignCenter className="w-3.5 h-3.5" />
                            ) : (
                              <AlignRight className="w-3.5 h-3.5" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Full Text Color Studio (Ink, Highlight, Box Fill, Border) */}
                  <div className="p-2.5 rounded-xl bg-white/85 border border-[#633F34]/18 space-y-2.5">
                    <div className="grid grid-cols-4 gap-1 text-[10px]">
                      {(
                        [
                          { id: 'ink', label: 'Ink' },
                          { id: 'highlight', label: 'Highlight' },
                          { id: 'box', label: 'Fill' },
                          { id: 'border', label: 'Border' },
                        ] as const
                      ).map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setElementColorSlot(slot.id)}
                          className={`py-1 rounded font-medium cursor-pointer border ${
                            elementColorSlot === slot.id
                              ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                              : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/15'
                          }`}
                        >
                          {slot.label}
                        </button>
                      ))}
                    </div>

                    <ColorStudioPicker
                      label={
                        elementColorSlot === 'ink'
                          ? 'Text / Heading Color'
                          : elementColorSlot === 'highlight'
                            ? 'Text Highlight Color'
                            : elementColorSlot === 'box'
                              ? 'Text Box Background'
                              : 'Text Box Border'
                      }
                      value={
                        elementColorSlot === 'ink'
                          ? selectedElement.textColor || currentAppearance.textColor
                          : elementColorSlot === 'highlight'
                            ? selectedElement.highlightColor || '#E0AE7F'
                            : elementColorSlot === 'box'
                              ? selectedElement.boxBgColor || '#FBF4EC'
                              : selectedElement.borderColor || '#806B5B'
                      }
                      onChange={(hex) => {
                        if (elementColorSlot === 'ink')
                          updateElement(selectedElement.id, { textColor: hex }, false);
                        else if (elementColorSlot === 'highlight')
                          updateElement(selectedElement.id, { highlightColor: hex }, false);
                        else if (elementColorSlot === 'box')
                          updateElement(selectedElement.id, { boxBgColor: hex }, false);
                        else
                          updateElement(
                            selectedElement.id,
                            {
                              borderColor: hex,
                              borderWidth: selectedElement.borderWidth || 2,
                            },
                            false
                          );
                      }}
                      palettes={allPalettes}
                      activePaletteColors={currentPagePaletteColors}
                      compact
                    />

                    {elementColorSlot !== 'ink' && (
                      <div className="flex items-center justify-between gap-2">
                        {elementColorSlot === 'highlight' && selectedElement.highlightColor && (
                          <button
                            type="button"
                            onClick={() => updateElement(selectedElement.id, { highlightColor: undefined })}
                            className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                          >
                            Clear highlight
                          </button>
                        )}
                        {elementColorSlot === 'box' && selectedElement.boxBgColor && (
                          <button
                            type="button"
                            onClick={() => updateElement(selectedElement.id, { boxBgColor: undefined })}
                            className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                          >
                            Clear box fill
                          </button>
                        )}
                        {elementColorSlot === 'border' && (
                          <div className="flex items-center gap-2 w-full">
                            <span className="text-[10px] text-[#633F34]">Width</span>
                            <input
                              type="range"
                              min={0}
                              max={8}
                              value={selectedElement.borderWidth ?? 0}
                              onChange={(e) =>
                                updateElement(
                                  selectedElement.id,
                                  { borderWidth: Number(e.target.value) },
                                  false
                                )
                              }
                              className="flex-1 accent-[#5B0435]"
                            />
                            <span className="tabular-nums text-[10px] text-[#5B0435]">
                              {selectedElement.borderWidth ?? 0}px
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex justify-between text-[#633F34] mb-1">
                      <span>Line Spacing</span>
                      <span className="tabular-nums text-[#5B0435]">{(selectedElement.lineHeight ?? 1.45).toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.05}
                      value={selectedElement.lineHeight ?? 1.45}
                      onChange={(e) =>
                        updateElement(selectedElement.id, { lineHeight: Number(e.target.value) }, false)
                      }
                      className="w-full accent-[#5B0435]"
                    />
                  </div>

                  {onSaveDesigns && (
                    <button
                      type="button"
                      onClick={() =>
                        savePresetToDesignLibrary({
                          name: `${selectedElement.fontFamily || 'serif'} ${selectedElement.textColor || '#333'}`,
                          kind: 'text-style',
                          textStyle: {
                            fontFamily: selectedElement.fontFamily,
                            fontSize: selectedElement.fontSize,
                            textColor: selectedElement.textColor,
                            highlightColor: selectedElement.highlightColor,
                            boxBgColor: selectedElement.boxBgColor,
                            borderColor: selectedElement.borderColor,
                            borderWidth: selectedElement.borderWidth,
                          },
                        })
                      }
                      className="w-full py-1.5 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-[11px] font-medium cursor-pointer"
                    >
                      Save Text Style to Design Library
                    </button>
                  )}
                </div>
              )}

              {/* Washi Tape Custom Color */}
              {selectedElement.type === 'washi' && (
                <div className="space-y-2.5 pt-2 border-t border-[#633F34]/15">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#5B0435]">Washi Tape Color</span>
                    {selectedElement.washiColor && (
                      <button
                        type="button"
                        onClick={() => updateElement(selectedElement.id, { washiColor: undefined })}
                        className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                      >
                        Reset original
                      </button>
                    )}
                  </div>
                  <ColorStudioPicker
                    value={selectedElement.washiColor || '#E8C9C8'}
                    onChange={(hex) => updateElement(selectedElement.id, { washiColor: hex }, false)}
                    palettes={allPalettes}
                    activePaletteColors={currentPagePaletteColors}
                    compact
                  />
                </div>
              )}

              {/* Decoration Custom Color & Label */}
              {selectedElement.type === 'decoration' && (
                <div className="space-y-3 pt-2 border-t border-[#633F34]/15">
                  {DECORATION_LIBRARY.find((d) => d.id === selectedElement.assetId)?.supportsText && (
                    <div>
                      <label className="block font-medium text-[#633F34] mb-1">Note / Label Text</label>
                      <textarea
                        rows={3}
                        value={selectedElement.decorationLabel ?? ''}
                        onChange={(e) =>
                          updateElement(selectedElement.id, { decorationLabel: e.target.value }, false)
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Decoration Color</label>
                    <ColorStudioPicker
                      value={selectedElement.decorationColor || '#EDD2B5'}
                      onChange={(hex) =>
                        updateElement(selectedElement.id, { decorationColor: hex }, false)
                      }
                      palettes={allPalettes}
                      activePaletteColors={currentPagePaletteColors}
                      compact
                    />
                  </div>
                </div>
              )}

              {/* Animated Sticker Effect & Optional Sticker Color Tint */}
              {selectedElement.type === 'sticker' && (
                <div className="pt-3 border-t border-[#633F34]/15 space-y-3">
                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Sticker Motion</label>
                    <select
                      value={selectedElement.animatedEffect ?? 'none'}
                      onChange={(e) =>
                        updateElement(selectedElement.id, {
                          animatedEffect: e.target.value as ScrapbookElement['animatedEffect'],
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg text-[#5B0435]"
                    >
                      <option value="none">Still</option>
                      <option value="float">Gentle Float</option>
                      <option value="pulse">Soft Heartbeat</option>
                      <option value="flutter">Butterfly Flutter</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-medium text-[#633F34]">Sticker Color Tint</label>
                      {selectedElement.tintColor && (
                        <button
                          type="button"
                          onClick={() => updateElement(selectedElement.id, { tintColor: undefined })}
                          className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                        >
                          Clear tint
                        </button>
                      )}
                    </div>
                    <ColorStudioPicker
                      value={selectedElement.tintColor || '#E8C9C8'}
                      onChange={(hex) => updateElement(selectedElement.id, { tintColor: hex }, false)}
                      palettes={allPalettes}
                      activePaletteColors={currentPagePaletteColors}
                      compact
                    />
                  </div>
                </div>
              )}

              {/* Little Pocket Inspector Controls */}
              {selectedElement.type === 'pocket' && selectedElement.pocket && (
                <div className="space-y-3 pt-2 border-t border-[#633F34]/15">
                  <button
                    type="button"
                    onClick={() => setActivePocketElementId(selectedElement.id)}
                    className="w-full py-2 px-3 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer"
                  >
                    Open & Manage Contents ({selectedElement.pocket.items.length})
                  </button>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Pocket Label</label>
                    <input
                      type="text"
                      value={selectedElement.pocket.label ?? ''}
                      onChange={(e) =>
                        updateElement(
                          selectedElement.id,
                          { pocket: { ...selectedElement.pocket!, label: e.target.value } },
                          false
                        )
                      }
                      placeholder="Label on pocket..."
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#633F34] mb-1">Design</label>
                      <select
                        value={selectedElement.pocket.design}
                        onChange={(e) =>
                          updateElement(selectedElement.id, {
                            pocket: {
                              ...selectedElement.pocket!,
                              design: e.target.value as PocketDesign,
                            },
                          })
                        }
                        className="w-full px-2 py-1.5 bg-white border border-[#633F34]/25 rounded-lg"
                      >
                        <option value="vintage-envelope">Vintage Envelope</option>
                        <option value="folded-paper">Folded Paper</option>
                        <option value="floral">Floral Pocket</option>
                        <option value="notebook">Notebook Pocket</option>
                        <option value="vellum">Transparent Vellum</option>
                        <option value="library-card">Library Pocket</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#633F34] mb-1">Shape</label>
                      <select
                        value={selectedElement.pocket.shape}
                        onChange={(e) =>
                          updateElement(selectedElement.id, {
                            pocket: {
                              ...selectedElement.pocket!,
                              shape: e.target.value as PocketShape,
                            },
                          })
                        }
                        className="w-full px-2 py-1.5 bg-white border border-[#633F34]/25 rounded-lg"
                      >
                        <option value="classic">Classic</option>
                        <option value="notch">Thumb Notch</option>
                        <option value="pointed-flap">Pointed Flap</option>
                        <option value="scalloped">Scalloped</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block font-medium text-[#633F34]">Pocket Color (Any Color)</label>
                    <div className="flex flex-wrap gap-1.5">
                      {POCKET_SWATCHES.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() =>
                            updateElement(selectedElement.id, {
                              pocket: { ...selectedElement.pocket!, color: col },
                            })
                          }
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            selectedElement.pocket!.color === col
                              ? 'border-[#5B0435] scale-110'
                              : 'border-[#633F34]/25'
                          }`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                    <ColorStudioPicker
                      value={selectedElement.pocket.color}
                      onChange={(hex) =>
                        updateElement(
                          selectedElement.id,
                          { pocket: { ...selectedElement.pocket!, color: hex } },
                          false
                        )
                      }
                      palettes={allPalettes}
                      activePaletteColors={currentPagePaletteColors}
                      compact
                      showHarmony={false}
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Pattern</label>
                    <select
                      value={selectedElement.pocket.pattern}
                      onChange={(e) =>
                        updateElement(selectedElement.id, {
                          pocket: {
                            ...selectedElement.pocket!,
                            pattern: e.target.value as PocketPattern,
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg"
                    >
                      <option value="solid">Solid Paper</option>
                      <option value="dots">Polka Dots</option>
                      <option value="stripes">Soft Stripes</option>
                      <option value="floral">Floral Sprinkles</option>
                      <option value="grid">Notebook Grid</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-[#633F34]">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedElement.pocket.hasWashiTape)}
                        onChange={(e) =>
                          updateElement(selectedElement.id, {
                            pocket: {
                              ...selectedElement.pocket!,
                              hasWashiTape: e.target.checked,
                              washiAssetId: selectedElement.pocket!.washiAssetId || 'washi-floral',
                            },
                          })
                        }
                        className="accent-[#5B0435]"
                      />
                      <span>Attach decorative washi tape</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-[#633F34]">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedElement.pocket.hasPaperClip)}
                        onChange={(e) =>
                          updateElement(selectedElement.id, {
                            pocket: {
                              ...selectedElement.pocket!,
                              hasPaperClip: e.target.checked,
                            },
                          })
                        }
                        className="accent-[#5B0435]"
                      />
                      <span>Attach paper clip</span>
                    </label>
                  </div>

                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Front Sticker</label>
                    <select
                      value={selectedElement.pocket.stickerId ?? ''}
                      onChange={(e) =>
                        updateElement(selectedElement.id, {
                          pocket: {
                            ...selectedElement.pocket!,
                            stickerId: e.target.value || undefined,
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#633F34]/25 rounded-lg"
                    >
                      <option value="">None</option>
                      {STICKER_LIBRARY.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {(selectedElement.type === 'washi' ||
                selectedElement.type === 'sticker' ||
                selectedElement.type === 'decoration' ||
                selectedElement.type === 'pocket') &&
                onSaveDesigns && (
                  <button
                    type="button"
                    onClick={() =>
                      savePresetToDesignLibrary({
                        name: `${selectedElement.type} Accent`,
                        kind: 'decorative',
                        decorative: {
                          washiColor: selectedElement.washiColor,
                          tintColor: selectedElement.tintColor,
                          decorationColor: selectedElement.decorationColor,
                          borderColor: selectedElement.borderColor,
                          pocketColor: selectedElement.pocket?.color,
                        },
                      })
                    }
                    className="w-full py-1.5 rounded-lg bg-[#F3E2CE] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-[11px] font-medium cursor-pointer"
                  >
                    Save Decorative Style to Library
                  </button>
                )}

              {/* Secret Layers — Hidden Memory Attachment */}
              <div className="pt-3 border-t border-[#633F34]/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#5B0435] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#A4524C]" />
                    Secret Layer
                  </span>
                  {selectedElement.hiddenLayer ? (
                    <button
                      onClick={() => updateElement(selectedElement.id, { hiddenLayer: undefined })}
                      className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        updateElement(selectedElement.id, {
                          hiddenLayer: {
                            id: `hl_${Date.now()}`,
                            title: 'Hidden Memory',
                            story: 'Write the story behind this element...',
                            animation: selectedElement.type === 'photo' ? 'flip' : 'unfold',
                            privacy: 'private',
                            indicatorStyle: 'corner',
                            isSecretDiaryParagraph: false,
                          },
                        })
                      }
                      className="px-2 py-1 rounded bg-[#EDA062]/35 hover:bg-[#EDA062]/60 text-[#5B0435] font-medium cursor-pointer"
                    >
                      + Attach Secret
                    </button>
                  )}
                </div>

                {selectedElement.hiddenLayer && (
                  <div className="p-2.5 rounded-xl bg-white border border-[#5B0435]/20 space-y-2">
                    <input
                      type="text"
                      value={selectedElement.hiddenLayer.title}
                      onChange={(e) =>
                        updateElement(
                          selectedElement.id,
                          { hiddenLayer: { ...selectedElement.hiddenLayer!, title: e.target.value } },
                          false
                        )
                      }
                      placeholder="Secret title..."
                      className="w-full px-2 py-1 border border-[#633F34]/20 rounded text-[#5B0435]"
                    />
                    <textarea
                      rows={3}
                      value={selectedElement.hiddenLayer.story}
                      onChange={(e) =>
                        updateElement(
                          selectedElement.id,
                          { hiddenLayer: { ...selectedElement.hiddenLayer!, story: e.target.value } },
                          false
                        )
                      }
                      placeholder={
                        selectedElement.hiddenLayer.isSecretDiaryParagraph
                          ? 'Write a private diary paragraph hidden beneath this element...'
                          : 'Hidden story, note, or memory...'
                      }
                      className="w-full px-2 py-1 border border-[#633F34]/20 rounded text-[#633F34]"
                    />

                    {/* Optional Hidden Photograph */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#FBF4EC] hover:bg-[#F3E2CE] border border-[#633F34]/20 text-[11px] font-medium text-[#5B0435] cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5 text-[#A4524C]" />
                        <span>{selectedElement.hiddenLayer.photoSrc ? 'Replace Hidden Photo' : 'Attach Hidden Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !selectedElement.hiddenLayer) return;
                            try {
                              const dataUrl = await readAndOptimizeImageFile(file, 900);
                              updateElement(selectedElement.id, {
                                hiddenLayer: { ...selectedElement.hiddenLayer, photoSrc: dataUrl },
                              });
                            } catch {
                              // ignore invalid image
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {selectedElement.hiddenLayer.photoSrc && (
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedElement.id, {
                              hiddenLayer: { ...selectedElement.hiddenLayer!, photoSrc: undefined },
                            })
                          }
                          className="text-[11px] text-[#A4524C] hover:underline cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    <AestheticPhotoPicker
                      selected={selectedElement.hiddenLayer.photoSrc}
                      onSelect={(src) =>
                        updateElement(selectedElement.id, {
                          hiddenLayer: { ...selectedElement.hiddenLayer!, photoSrc: src },
                        })
                      }
                      buttonLabel="Pick Aesthetic Picture"
                      gridCols={2}
                      maxHeightClass="max-h-40"
                    />

                    {selectedElement.hiddenLayer.photoSrc && (
                      <img
                        src={selectedElement.hiddenLayer.photoSrc}
                        alt="Hidden attachment preview"
                        className="w-full h-24 object-cover rounded border border-[#633F34]/15"
                      />
                    )}

                    {/* Secret Diary Paragraph Toggle */}
                    <label className="flex items-center gap-2 px-2 py-1.5 rounded bg-[#FBF4EC] border border-[#633F34]/15 text-[11px] text-[#5B0435] font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedElement.hiddenLayer.isSecretDiaryParagraph)}
                        onChange={(e) =>
                          updateElement(selectedElement.id, {
                            hiddenLayer: {
                              ...selectedElement.hiddenLayer!,
                              isSecretDiaryParagraph: e.target.checked,
                              privacy: e.target.checked ? 'private' : selectedElement.hiddenLayer!.privacy,
                            },
                          })
                        }
                        className="rounded border-[#633F34]"
                      />
                      <Lock className="w-3 h-3 text-[#5B0435]" />
                      <span>Secret Diary Paragraph (Private Journal Ink)</span>
                    </label>

                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={selectedElement.hiddenLayer.animation}
                        onChange={(e) =>
                          updateElement(selectedElement.id, {
                            hiddenLayer: {
                              ...selectedElement.hiddenLayer!,
                              animation: e.target.value as SecretRevealAnimation,
                            },
                          })
                        }
                        className="px-2 py-1 border border-[#633F34]/20 rounded bg-[#FBF4EC] text-[#5B0435]"
                      >
                        <option value="unfold">Unfold Paper</option>
                        <option value="envelope">Open Envelope</option>
                        <option value="flip">Flip Photo</option>
                        <option value="peel">Peel Sticker</option>
                        <option value="compartment">Hidden Drawer</option>
                      </select>
                      <select
                        value={selectedElement.hiddenLayer.indicatorStyle}
                        onChange={(e) =>
                          updateElement(selectedElement.id, {
                            hiddenLayer: {
                              ...selectedElement.hiddenLayer!,
                              indicatorStyle: e.target.value as HiddenLayerContent['indicatorStyle'],
                            },
                          })
                        }
                        className="px-2 py-1 border border-[#633F34]/20 rounded bg-[#FBF4EC] text-[#5B0435]"
                      >
                        <option value="corner">Folded Corner</option>
                        <option value="star">Tiny Star</option>
                        <option value="seal">Wax Dot</option>
                        <option value="subtle">Soft Dot</option>
                      </select>
                    </div>
                    <select
                      value={selectedElement.hiddenLayer.privacy}
                      onChange={(e) =>
                        updateElement(selectedElement.id, {
                          hiddenLayer: {
                            ...selectedElement.hiddenLayer!,
                            privacy: e.target.value as PrivacyLevel,
                          },
                        })
                      }
                      className="w-full px-2 py-1 border border-[#633F34]/20 rounded bg-[#FBF4EC] text-[#5B0435]"
                    >
                      <option value="private">Secret Privacy: Private</option>
                      <option value="shared">Secret Privacy: Shared</option>
                      <option value="public">Secret Privacy: Public</option>
                    </select>
                    <button
                      onClick={() => setPreviewSecret(selectedElement.hiddenLayer!)}
                      className="w-full py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium cursor-pointer"
                    >
                      Preview Reveal Animation
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Template Confirmation Modal */}
      {templateConfirm && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/40 backdrop-blur-[2px] flex items-center justify-center p-4 no-print">
          <div className="stationery-card border border-[#633F34]/25 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Apply Template to Page?</h2>
            <p className="text-sm text-[#633F34] mt-2">
              This will arrange a fresh template on “{currentPage.title}” (reusing any photos currently on the page).
              You can always Undo if you change your mind.
            </p>
            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => setTemplateConfirm(null)}
                className="px-4 py-2 text-sm text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => applyTemplate(templateConfirm)}
                className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-lg cursor-pointer"
              >
                Apply Template
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable PDF Export Modal (Respects Privacy Boundaries) */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/40 backdrop-blur-[2px] flex items-center justify-center p-4 no-print">
          <div className="stationery-card border border-[#633F34]/25 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              Print or Save Book as PDF
            </h2>
            <p className="text-sm text-[#633F34] mt-2 leading-relaxed">
              Choose who this PDF is intended for. Private pages are strictly excluded from share-safe exports.
            </p>

            <div className="space-y-2 mt-4">
              <button
                onClick={() => setPrintMode('owner')}
                className={`w-full p-3 rounded-xl border text-left cursor-pointer ${
                  printMode === 'owner' ? 'bg-[#F3E2CE] border-[#5B0435]' : 'bg-white/90 border-[#633F34]/20'
                }`}
              >
                <div className="text-sm font-medium text-[#5B0435]">Personal Archive ({book.pages.length} pages)</div>
                <div className="text-xs text-[#633F34] mt-0.5">Includes all pages, including your private ones.</div>
              </button>
              <button
                onClick={() => setPrintMode('share-safe')}
                className={`w-full p-3 rounded-xl border text-left cursor-pointer ${
                  printMode === 'share-safe' ? 'bg-[#F3E2CE] border-[#5B0435]' : 'bg-white/90 border-[#633F34]/20'
                }`}
              >
                <div className="text-sm font-medium text-[#5B0435]">
                  Share-Safe Export ({book.pages.filter((p) => p.privacy !== 'private').length} pages)
                </div>
                <div className="text-xs text-[#633F34] mt-0.5">
                  Automatically omits all Private pages so you can share safely with family or friends.
                </div>
              </button>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-2 text-sm text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={printablePages.length === 0}
                onClick={() => {
                  setShowPrintModal(false);
                  setTimeout(() => window.print(), 120);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-lg disabled:opacity-40 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#EDA062]" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {previewSecret && (
        <SecretLayerModal hiddenLayer={previewSecret} onClose={() => setPreviewSecret(null)} />
      )}

      {(() => {
        const pocketEl = activePocketElementId
          ? currentPage.elements.find((e) => e.id === activePocketElementId)
          : null;
        if (!pocketEl?.pocket) return null;
        return (
          <PocketModal
            pocket={pocketEl.pocket}
            editable={true}
            onClose={() => setActivePocketElementId(null)}
            onUpdatePocket={(nextPocket) => updateElement(pocketEl.id, { pocket: nextPocket }, true)}
          />
        );
      })()}

      {(() => {
        const photoEl = activePhotoStoryElementId
          ? currentPage.elements.find((e) => e.id === activePhotoStoryElementId)
          : null;
        if (!photoEl) return null;
        return (
          <PhotoStoryModal
            element={photoEl}
            editable={true}
            onClose={() => setActivePhotoStoryElementId(null)}
            onSaveStory={(nextStory) => {
              const summaryParts = [
                nextStory.before,
                nextStory.during,
                nextStory.after,
                nextStory.whySpecial,
              ].filter((s) => Boolean(s && s.trim()));
              const mirroredLayer: HiddenLayerContent | undefined = nextStory.attachAsSecretLayer
                ? {
                    id: photoEl.hiddenLayer?.id ?? `hl_ps_${Date.now()}`,
                    title: photoEl.caption || 'The story behind this photo',
                    story: summaryParts.join('\n\n') || nextStory.notes || 'Read the full story behind this photograph.',
                    photoSrc: nextStory.extraPhotos[0],
                    animation: 'flip',
                    privacy: nextStory.privacy,
                    indicatorStyle: 'corner',
                  }
                : photoEl.hiddenLayer;
              updateElement(
                photoEl.id,
                { photoStory: nextStory, hiddenLayer: mirroredLayer },
                true
              );
            }}
            onRemoveStory={() =>
              updateElement(photoEl.id, { photoStory: undefined }, true)
            }
          />
        );
      })()}

      <PaletteEditorModal
        open={paletteEditorState.open}
        initialPalette={paletteEditorState.palette}
        allPalettes={allPalettes}
        onClose={() => setPaletteEditorState({ open: false, palette: null })}
        onSave={handleSaveCustomPalette}
        onDelete={handleDeleteCustomPalette}
      />

      {applyScopeState && (
        <ApplyScopeModal
          open={applyScopeState.open}
          title={applyScopeState.title}
          description={applyScopeState.description}
          pages={book.pages}
          currentPageId={currentPage.id}
          onClose={() => setApplyScopeState(null)}
          onConfirmApply={(targetPageIds) => {
            applyStyleToPages(targetPageIds, applyScopeState.patch);
            setDesignSaveFeedback(`Applied style to ${targetPageIds.length} page(s)`);
            setTimeout(() => setDesignSaveFeedback(null), 2400);
          }}
        />
      )}

      {sparkleCelebration && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#5B0435] text-[#EDA062] text-sm font-handwritten shadow-xl pointer-events-none">
          ✦ Page saved & celebrated — another piece of life kept safe ✦
        </div>
      )}
    </div>
  );
};
