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

export function hydrateStoreWithDefaults(raw: Partial<EverpagesStore>): EverpagesStore {
  const seed = createSeedStore();
  return {
    version: typeof raw.version === 'number' ? raw.version : 3,
    books: Array.isArray(raw.books) ? raw.books : seed.books,
    diaryEntries: Array.isArray(raw.diaryEntries) ? raw.diaryEntries : seed.diaryEntries,
    invites: Array.isArray(raw.invites) ? raw.invites : seed.invites,
    contributions: Array.isArray(raw.contributions) ? raw.contributions : seed.contributions,
    memoryJar: Array.isArray(raw.memoryJar) ? raw.memoryJar : seed.memoryJar,
    futureLetters: Array.isArray(raw.futureLetters) ? raw.futureLetters : seed.futureLetters,
    littleDetails: Array.isArray(raw.littleDetails) ? raw.littleDetails : seed.littleDetails,
    spokenQuotes: Array.isArray(raw.spokenQuotes) ? raw.spokenQuotes : seed.spokenQuotes,
    keepsakes: Array.isArray(raw.keepsakes) ? raw.keepsakes : seed.keepsakes,
    memoryConnections: Array.isArray(raw.memoryConnections) ? raw.memoryConnections : seed.memoryConnections,
    memoryCollections: Array.isArray(raw.memoryCollections) ? raw.memoryCollections : seed.memoryCollections,
    musicMemories: Array.isArray(raw.musicMemories) ? raw.musicMemories : seed.musicMemories,
    musicCollections: Array.isArray(raw.musicCollections) ? raw.musicCollections : seed.musicCollections,
    constellations: Array.isArray(raw.constellations) ? raw.constellations : seed.constellations,
    constellationStars: Array.isArray(raw.constellationStars)
      ? raw.constellationStars
      : seed.constellationStars,
    memoryPlaces: Array.isArray(raw.memoryPlaces) ? raw.memoryPlaces : seed.memoryPlaces,
    familyMembers: Array.isArray(raw.familyMembers) ? raw.familyMembers : seed.familyMembers,
    customPalettes: Array.isArray(raw.customPalettes) ? raw.customPalettes : seed.customPalettes,
    savedDesigns: Array.isArray(raw.savedDesigns) ? raw.savedDesigns : seed.savedDesigns,
    readingBooks: Array.isArray(raw.readingBooks) ? raw.readingBooks : seed.readingBooks,
    readingCollections: Array.isArray(raw.readingCollections)
      ? raw.readingCollections
      : seed.readingCollections,
    bookOfTheMonthId:
      raw.bookOfTheMonthId !== undefined ? raw.bookOfTheMonthId : seed.bookOfTheMonthId,
    moodboards: Array.isArray(raw.moodboards) ? raw.moodboards : seed.moodboards,
    openWhenNotes: Array.isArray(raw.openWhenNotes) ? raw.openWhenNotes : seed.openWhenNotes,
    museumRooms: Array.isArray(raw.museumRooms) ? raw.museumRooms : seed.museumRooms,
    unsentLetters: Array.isArray(raw.unsentLetters) ? raw.unsentLetters : seed.unsentLetters,
    traditions: Array.isArray(raw.traditions) ? raw.traditions : seed.traditions,
    traditionSubmissions: Array.isArray(raw.traditionSubmissions)
      ? raw.traditionSubmissions
      : seed.traditionSubmissions,
    champagnePromises:
      raw.champagnePromises && Array.isArray(raw.champagnePromises.years)
        ? {
            ...createSeedChampagnePromises(),
            ...raw.champagnePromises,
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
