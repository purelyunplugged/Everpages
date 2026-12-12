import { EverpagesStore } from '../types/scrapbook';
import { createSeedStore } from '../data/seedData';
import {
  createSeedChampagnePromises,
  createSeedRecipeBook,
} from '../data/champagneAndRecipeSeed';

const DB_NAME = 'everpages_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const STORE_KEY = 'everpages_state_v1';
const FALLBACK_KEY = 'everpages_fallback_state_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function sanitizeWarmHex(
  input: string | undefined,
  mode: 'surface' | 'accent',
  fallback: string
): string {
  if (!input || typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  const match = /^#([0-9a-fA-F]{6})$/.exec(trimmed);
  if (!match) return fallback;
  const hex = `#${match[1].toUpperCase()}`;
  const exactAllowed = new Set([
    '#5B0435',
    '#49032B',
    '#3E0524',
    '#74184A',
    '#A4524C',
    '#843B37',
    '#B96452',
    '#C67C46',
    '#EDA062',
    '#D58648',
    '#E0AE7F',
    '#633F34',
    '#472A22',
    '#3D211B',
    '#FBF4EC',
    '#F7E9D7',
    '#F6E3CA',
    '#F3E2CE',
    '#F5D6B5',
    '#EEDCC5',
    '#EFC6A8',
    '#E9BFB2',
    '#E8C9AA',
    '#DCACA1',
    '#F5E6D4',
    '#FFFDF9',
    '#FFFDF8',
  ]);
  if (exactAllowed.has(hex)) return hex;

  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const sat = max === 0 ? 0 : d / max;
  let hue = 0;
  if (d !== 0) {
    if (max === r) hue = ((g - b) / d) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue = Math.round(hue * 60);
    if (hue < 0) hue += 360;
  }

  // Keep genuine warm creams / ivories / walnut browns / deep crimson violet
  const isWarmCream = max >= 0.85 && sat <= 0.16 && hue >= 20 && hue <= 36;
  const isWarmBrown = hue >= 10 && hue <= 30 && max <= 0.56 && sat <= 0.62;
  const isCrimsonShade = hue >= 322 && hue <= 332 && max <= 0.39;
  const isTerracottaShade = (hue <= 14 || hue >= 355) && max <= 0.68 && sat >= 0.38 && sat <= 0.65;
  const isSandyShade = hue >= 22 && hue <= 33 && max >= 0.58 && sat <= 0.62;
  if (isWarmCream || isWarmBrown || isCrimsonShade || isTerracottaShade || isSandyShade) {
    return hex;
  }

  // Map off-palette purple, pink, yellow, green, or blue into the 5-color warm palette
  if (mode === 'surface') {
    if (max < 0.36) return '#5B0435';
    if (max < 0.68) return '#E0AE7F';
    if (sat > 0.3) return '#E8C9AA';
    return '#F3E2CE';
  }
  if (hue >= 34 && hue <= 75) return '#EDA062';
  if (hue >= 245 && hue <= 338) return max > 0.62 ? '#A4524C' : '#5B0435';
  if (hue > 338 || hue < 18) return max > 0.78 ? '#E0AE7F' : '#A4524C';
  return '#633F34';
}

export function hydrateStoreWithDefaults(raw: Partial<EverpagesStore>): EverpagesStore {
  const seed = createSeedStore();
  const rawBooks = Array.isArray(raw.books) ? raw.books : seed.books;
  const books = rawBooks.map((b) => ({
    ...b,
    coverColor: sanitizeWarmHex(b.coverColor, 'accent', '#5B0435'),
    theme: b.theme
      ? {
          ...b.theme,
          coverColor: sanitizeWarmHex(b.theme.coverColor, 'accent', '#5B0435'),
          coverAccent: sanitizeWarmHex(b.theme.coverAccent, 'accent', '#EDA062'),
          defaultHeadingColor: sanitizeWarmHex(b.theme.defaultHeadingColor, 'accent', '#5B0435'),
          defaultTextColor: sanitizeWarmHex(b.theme.defaultTextColor, 'accent', '#633F34'),
          defaultPaperColor: b.theme.defaultPaperColor
            ? sanitizeWarmHex(b.theme.defaultPaperColor, 'surface', '#FBF4EC')
            : b.theme.defaultPaperColor,
          defaultBackgroundColor: b.theme.defaultBackgroundColor
            ? sanitizeWarmHex(b.theme.defaultBackgroundColor, 'surface', '#EEDCC5')
            : b.theme.defaultBackgroundColor,
          decorativeColors: Array.isArray(b.theme.decorativeColors)
            ? b.theme.decorativeColors.map((dc) => sanitizeWarmHex(dc, 'accent', '#A4524C'))
            : b.theme.decorativeColors,
        }
      : b.theme,
    pages: Array.isArray(b.pages)
      ? b.pages.map((p) => ({
          ...p,
          paperColor: p.paperColor
            ? sanitizeWarmHex(p.paperColor, 'surface', '#FBF4EC')
            : p.paperColor,
          backgroundColor: p.backgroundColor
            ? sanitizeWarmHex(p.backgroundColor, 'surface', '#EEDCC5')
            : p.backgroundColor,
          headingColor: p.headingColor
            ? sanitizeWarmHex(p.headingColor, 'accent', '#5B0435')
            : p.headingColor,
          textColor: p.textColor
            ? sanitizeWarmHex(p.textColor, 'accent', '#633F34')
            : p.textColor,
          elements: Array.isArray(p.elements)
            ? p.elements.map((el) => ({
                ...el,
                textColor: el.textColor
                  ? sanitizeWarmHex(el.textColor, 'accent', '#633F34')
                  : el.textColor,
                boxBgColor: el.boxBgColor
                  ? sanitizeWarmHex(el.boxBgColor, 'surface', '#FBF4EC')
                  : el.boxBgColor,
                borderColor: el.borderColor
                  ? sanitizeWarmHex(el.borderColor, 'accent', '#633F34')
                  : el.borderColor,
                highlightColor: el.highlightColor
                  ? sanitizeWarmHex(el.highlightColor, 'surface', '#E0AE7F')
                  : el.highlightColor,
                decorationColor: el.decorationColor
                  ? sanitizeWarmHex(el.decorationColor, 'accent', '#A4524C')
                  : el.decorationColor,
                tintColor: el.tintColor
                  ? sanitizeWarmHex(el.tintColor, 'accent', '#A4524C')
                  : el.tintColor,
                washiColor: el.washiColor
                  ? sanitizeWarmHex(el.washiColor, 'surface', '#E0AE7F')
                  : el.washiColor,
                labelColor: el.labelColor
                  ? sanitizeWarmHex(el.labelColor, 'accent', '#633F34')
                  : el.labelColor,
                accentColor: el.accentColor
                  ? sanitizeWarmHex(el.accentColor, 'accent', '#EDA062')
                  : el.accentColor,
                pocket: el.pocket
                  ? {
                      ...el.pocket,
                      color: sanitizeWarmHex(el.pocket.color, 'surface', '#E8C9AA'),
                      items: Array.isArray(el.pocket.items)
                        ? el.pocket.items.map((it) => ({
                            ...it,
                            paperColor: it.paperColor
                              ? sanitizeWarmHex(it.paperColor, 'surface', '#FBF4EC')
                              : it.paperColor,
                          }))
                        : el.pocket.items,
                    }
                  : el.pocket,
              }))
            : [],
        }))
      : [],
  }));

  const futureLetters = (Array.isArray(raw.futureLetters) ? raw.futureLetters : seed.futureLetters).map(
    (ltr) => ({
      ...ltr,
      envelopeColor: sanitizeWarmHex(ltr.envelopeColor, 'surface', '#F3E2CE'),
      sealColor: sanitizeWarmHex(ltr.sealColor, 'accent', '#5B0435'),
    })
  );

  const littleDetails = (Array.isArray(raw.littleDetails) ? raw.littleDetails : seed.littleDetails).map(
    (d) => ({
      ...d,
      paperTint: sanitizeWarmHex(d.paperTint, 'surface', '#FBF4EC'),
    })
  );

  const openWhenNotes = (Array.isArray(raw.openWhenNotes) ? raw.openWhenNotes : seed.openWhenNotes).map(
    (env) => ({
      ...env,
      envelopeColor: sanitizeWarmHex(env.envelopeColor, 'surface', '#F3E2CE'),
      sealColor: sanitizeWarmHex(env.sealColor, 'accent', '#5B0435'),
    })
  );

  const unsentLetters = (Array.isArray(raw.unsentLetters) ? raw.unsentLetters : seed.unsentLetters).map(
    (ltr) => ({
      ...ltr,
      envelopeColor: sanitizeWarmHex(ltr.envelopeColor, 'surface', '#F3E2CE'),
      sealColor: sanitizeWarmHex(ltr.sealColor, 'accent', '#5B0435'),
      ribbonColor: sanitizeWarmHex(ltr.ribbonColor, 'accent', '#EDA062'),
    })
  );

  const memoryJar = (Array.isArray(raw.memoryJar) ? raw.memoryJar : seed.memoryJar).map((note) => ({
    ...note,
    paperColor: sanitizeWarmHex(note.paperColor, 'surface', '#F6E3CA'),
  }));

  const spokenQuotes = (Array.isArray(raw.spokenQuotes) ? raw.spokenQuotes : seed.spokenQuotes).map(
    (q) => ({
      ...q,
      paperColor: q.paperColor
        ? sanitizeWarmHex(q.paperColor, 'surface', '#FBF4EC')
        : q.paperColor,
    })
  );

  const memoryCollections = (
    Array.isArray(raw.memoryCollections) ? raw.memoryCollections : seed.memoryCollections
  ).map((mc) => ({
    ...mc,
    coverColor: sanitizeWarmHex(mc.coverColor, 'accent', '#5B0435'),
    coverAccent: sanitizeWarmHex(mc.coverAccent, 'accent', '#EDA062'),
  }));

  const musicCollections = (
    Array.isArray(raw.musicCollections) ? raw.musicCollections : seed.musicCollections
  ).map((mc) => ({
    ...mc,
    coverColor: sanitizeWarmHex(mc.coverColor, 'accent', '#5B0435'),
    coverAccent: sanitizeWarmHex(mc.coverAccent, 'accent', '#EDA062'),
  }));

  const memoryPlaces = (
    Array.isArray(raw.memoryPlaces) ? raw.memoryPlaces : seed.memoryPlaces
  ).map((pl) => ({
    ...pl,
    pinColor: sanitizeWarmHex(pl.pinColor, 'accent', '#A4524C'),
  }));

  const constellations = (Array.isArray(raw.constellations) ? raw.constellations : seed.constellations).map(
    (c) => ({
      ...c,
      color: sanitizeWarmHex(c.color, 'accent', '#EDA062'),
    })
  );

  const readingBooks = (Array.isArray(raw.readingBooks) ? raw.readingBooks : seed.readingBooks).map(
    (rb) => ({
      ...rb,
      spine: rb.spine
        ? {
            ...rb.spine,
            color: sanitizeWarmHex(rb.spine.color, 'accent', '#5B0435'),
            accentColor: sanitizeWarmHex(rb.spine.accentColor, 'accent', '#EDA062'),
          }
        : rb.spine,
      bookmark: rb.bookmark
        ? {
            ...rb.bookmark,
            color: sanitizeWarmHex(rb.bookmark.color, 'accent', '#5B0435'),
            accentColor: sanitizeWarmHex(rb.bookmark.accentColor, 'accent', '#EDA062'),
          }
        : rb.bookmark,
      bookplate: rb.bookplate
        ? {
            ...rb.bookplate,
            paperColor: sanitizeWarmHex(rb.bookplate.paperColor, 'surface', '#FBF4EC'),
            inkColor: sanitizeWarmHex(rb.bookplate.inkColor, 'accent', '#633F34'),
          }
        : rb.bookplate,
    })
  );

  const moodboards = (Array.isArray(raw.moodboards) ? raw.moodboards : seed.moodboards).map((mb) => ({
    ...mb,
    canvasBgColor: sanitizeWarmHex(mb.canvasBgColor, 'surface', '#FBF4EC'),
    paletteSwatches: Array.isArray(mb.paletteSwatches)
      ? mb.paletteSwatches.map((s) => sanitizeWarmHex(s, 'accent', '#A4524C'))
      : mb.paletteSwatches,
    elements: Array.isArray(mb.elements)
      ? mb.elements.map((el) => ({
          ...el,
          color: el.color ? sanitizeWarmHex(el.color, 'accent', '#A4524C') : el.color,
          textColor: el.textColor ? sanitizeWarmHex(el.textColor, 'accent', '#5B0435') : el.textColor,
          bgColor: el.bgColor ? sanitizeWarmHex(el.bgColor, 'surface', '#FBF4EC') : el.bgColor,
        }))
      : [],
  }));

  const museumRooms = (Array.isArray(raw.museumRooms) ? raw.museumRooms : seed.museumRooms).map(
    (room) => ({
      ...room,
      wallColor: sanitizeWarmHex(room.wallColor, 'surface', '#EFE0CD'),
      accentColor: sanitizeWarmHex(room.accentColor, 'accent', '#5B0435'),
    })
  );

  const customPalettes = (
    Array.isArray(raw.customPalettes) ? raw.customPalettes : seed.customPalettes
  ).map((cp) => ({
    ...cp,
    colors: {
      background: sanitizeWarmHex(cp.colors.background, 'surface', '#EEDCC5'),
      paper: sanitizeWarmHex(cp.colors.paper, 'surface', '#FBF4EC'),
      heading: sanitizeWarmHex(cp.colors.heading, 'accent', '#5B0435'),
      text: sanitizeWarmHex(cp.colors.text, 'accent', '#633F34'),
      accent: sanitizeWarmHex(cp.colors.accent, 'accent', '#A4524C'),
      highlight: sanitizeWarmHex(cp.colors.highlight, 'surface', '#E0AE7F'),
      border: sanitizeWarmHex(cp.colors.border, 'accent', '#633F34'),
    },
  }));

  return {
    version: typeof raw.version === 'number' ? raw.version : 3,
    books,
    diaryEntries: Array.isArray(raw.diaryEntries) ? raw.diaryEntries : seed.diaryEntries,
    invites: Array.isArray(raw.invites) ? raw.invites : seed.invites,
    contributions: Array.isArray(raw.contributions) ? raw.contributions : seed.contributions,
    memoryJar,
    futureLetters,
    littleDetails,
    spokenQuotes,
    keepsakes: Array.isArray(raw.keepsakes) ? raw.keepsakes : seed.keepsakes,
    memoryConnections: Array.isArray(raw.memoryConnections) ? raw.memoryConnections : seed.memoryConnections,
    memoryCollections,
    memoryPlaces,
    musicMemories: Array.isArray(raw.musicMemories) ? raw.musicMemories : seed.musicMemories,
    musicCollections,
    constellations,
    constellationStars: Array.isArray(raw.constellationStars)
      ? raw.constellationStars
      : seed.constellationStars,
    familyMembers: Array.isArray(raw.familyMembers) ? raw.familyMembers : seed.familyMembers,
    customPalettes,
    savedDesigns: Array.isArray(raw.savedDesigns) ? raw.savedDesigns : seed.savedDesigns,
    readingBooks,
    readingCollections: Array.isArray(raw.readingCollections)
      ? raw.readingCollections
      : seed.readingCollections,
    bookOfTheMonthId:
      raw.bookOfTheMonthId !== undefined ? raw.bookOfTheMonthId : seed.bookOfTheMonthId,
    moodboards,
    openWhenNotes,
    museumRooms,
    unsentLetters,
    traditions: Array.isArray(raw.traditions) ? raw.traditions : seed.traditions,
    traditionSubmissions: Array.isArray(raw.traditionSubmissions)
      ? raw.traditionSubmissions
      : seed.traditionSubmissions,
    champagnePromises:
      raw.champagnePromises && Array.isArray(raw.champagnePromises.years)
        ? {
            ...createSeedChampagnePromises(),
            ...raw.champagnePromises,
            activeYear:
              typeof raw.champagnePromises.activeYear === 'number'
                ? raw.champagnePromises.activeYear
                : createSeedChampagnePromises().activeYear,
            years: raw.champagnePromises.years,
            futureLetters: Array.isArray(raw.champagnePromises.futureLetters)
              ? raw.champagnePromises.futureLetters.map((fl) => ({
                  ...fl,
                  waxSealColor: sanitizeWarmHex(fl.waxSealColor, 'accent', '#5B0435'),
                }))
              : [],
          }
        : seed.champagnePromises,
    recipeBook:
      raw.recipeBook && Array.isArray(raw.recipeBook.recipes)
        ? {
            ...createSeedRecipeBook(),
            ...raw.recipeBook,
            cookingSessions: raw.recipeBook.cookingSessions ?? {},
            shoppingList: Array.isArray(raw.recipeBook.shoppingList)
              ? raw.recipeBook.shoppingList
              : [],
            customCategories: Array.isArray(raw.recipeBook.customCategories)
              ? raw.recipeBook.customCategories
              : [],
          }
        : seed.recipeBook,
    driveFiles: Array.isArray(raw.driveFiles) ? raw.driveFiles : [],
    settings: {
      ...seed.settings,
      ...(raw.settings ?? {}),
    },
    lastSavedAt: raw.lastSavedAt ?? new Date().toISOString(),
  };
}

export async function loadEverpagesStore(): Promise<EverpagesStore | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STORE_KEY);
      req.onsuccess = () => {
        db.close();
        const res = req.result as Partial<EverpagesStore> | undefined;
        resolve(res ? hydrateStoreWithDefaults(res) : null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    try {
      const raw = window.localStorage.getItem(FALLBACK_KEY);
      return raw ? hydrateStoreWithDefaults(JSON.parse(raw) as Partial<EverpagesStore>) : null;
    } catch {
      return null;
    }
  }
}

export async function saveEverpagesStore(
  data: EverpagesStore
): Promise<{ engine: 'indexeddb' | 'localstorage'; ok: boolean; error?: string }> {
  const payload: EverpagesStore = {
    ...data,
    lastSavedAt: new Date().toISOString(),
  };

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, STORE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
    return { engine: 'indexeddb', ok: true };
  } catch (err) {
    try {
      window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(payload));
      return { engine: 'localstorage', ok: true };
    } catch (lsErr) {
      return {
        engine: 'localstorage',
        ok: false,
        error: lsErr instanceof Error ? lsErr.message : err instanceof Error ? err.message : 'Storage quota exceeded',
      };
    }
  }
}

export async function estimateStorageUsage(): Promise<{ usedMB: number; quotaMB: number } | null> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usedMB: Math.round(((est.usage ?? 0) / (1024 * 1024)) * 100) / 100,
        quotaMB: Math.round(((est.quota ?? 0) / (1024 * 1024)) * 10) / 10,
      };
    }
  } catch {
    // ignore unsupported browsers
  }
  return null;
}

export function readAndOptimizeImageFile(file: File, maxDimension = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDimension && height <= maxDimension && file.size < 450_000) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetW = Math.round(width * scale);
        const targetH = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function exportStoreAsJson(store: EverpagesStore): void {
  const json = JSON.stringify(store, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `everpages-backup-${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateImportedStore(raw: unknown): EverpagesStore | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<EverpagesStore>;
  if (!Array.isArray(candidate.books)) return null;
  return hydrateStoreWithDefaults(candidate);
}
