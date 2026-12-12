import { EverpagesStore } from '../types/scrapbook';
import { hydrateStoreWithDefaults, validateImportedStore } from './storage';
import {
  APP_VERSION,
  BACKUP_FORMAT_ID,
  CURRENT_BACKUP_VERSION,
  type EverpagesCloudBackupEnvelope,
  buildStructuredBackup,
} from './googleDriveBackup';

export const SECTION_BACKUP_FORMAT_ID = 'everpages-section-backup' as const;
export const CURRENT_SECTION_BACKUP_VERSION = 1;

export type CustomizableSectionKey =
  | 'books'
  | 'memoryJar'
  | 'futureLetters'
  | 'openWhenNotes'
  | 'unsentLetters'
  | 'keepsakes'
  | 'champagnePromises'
  | 'diaryEntries'
  | 'spokenQuotes'
  | 'littleDetails'
  | 'readingRoom'
  | 'recipeBook'
  | 'moodboards'
  | 'museumRooms'
  | 'traditions'
  | 'constellations'
  | 'memoryPlaces'
  | 'familyMembers'
  | 'music'
  | 'memoryCollections'
  | 'contributions'
  | 'designs'
  | 'settings';

export interface CustomizableSectionDescriptor {
  key: CustomizableSectionKey;
  label: string;
  description: string;
  filenameSlug: string;
  getCountLabel: (store: EverpagesStore) => string;
  extractPayload: (store: EverpagesStore) => Partial<EverpagesStore>;
  validateAndPick: (raw: Record<string, unknown>) => Partial<EverpagesStore> | null;
}

export interface EverpagesSectionBackupEnvelope {
  format: typeof SECTION_BACKUP_FORMAT_ID;
  sectionKey: CustomizableSectionKey;
  sectionLabel: string;
  backupVersion: number;
  appVersion: string;
  createdAt: string;
  integrity: {
    algorithm: 'SHA-256';
    checksumHex: string;
    byteLength: number;
  };
  payload: Partial<EverpagesStore>;
}

export type ParsedUploadImport =
  | {
      kind: 'full';
      label: string;
      createdAt: string;
      details: string;
      nextStore: EverpagesStore;
    }
  | {
      kind: 'section';
      sectionKey: CustomizableSectionKey;
      label: string;
      createdAt: string;
      details: string;
      patch: Partial<EverpagesStore>;
    };

async function computeSha256Hex(text: string): Promise<{ checksumHex: string; byteLength: number }> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hashArray = Array.from(new Uint8Array(digest));
  const checksumHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return { checksumHex, byteLength: bytes.byteLength };
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export const CUSTOMIZABLE_SECTIONS: CustomizableSectionDescriptor[] = [
  {
    key: 'books',
    label: 'My Books & Scrapbooks',
    description: 'Books, covers, page themes, photos, pockets, stickers & hidden layers',
    filenameSlug: 'scrapbooks',
    getCountLabel: (s) => {
      const pages = s.books.reduce((n, b) => n + (b.pages?.length ?? 0), 0);
      return `${s.books.length} books (${pages} pages)`;
    },
    extractPayload: (s) => ({ books: s.books }),
    validateAndPick: (r) => (Array.isArray(r.books) ? { books: r.books as EverpagesStore['books'] } : null),
  },
  {
    key: 'memoryJar',
    label: 'Memory Jar',
    description: 'All jar notes, moods, people tags, photos & paper colors',
    filenameSlug: 'memory-jar',
    getCountLabel: (s) => `${s.memoryJar.length} notes`,
    extractPayload: (s) => ({ memoryJar: s.memoryJar }),
    validateAndPick: (r) =>
      Array.isArray(r.memoryJar) ? { memoryJar: r.memoryJar as EverpagesStore['memoryJar'] } : null,
  },
  {
    key: 'futureLetters',
    label: 'Future Letters',
    description: 'Time-locked letters, wax seals, stamps, envelopes & photos',
    filenameSlug: 'future-letters',
    getCountLabel: (s) => `${s.futureLetters.length} letters`,
    extractPayload: (s) => ({ futureLetters: s.futureLetters }),
    validateAndPick: (r) =>
      Array.isArray(r.futureLetters)
        ? { futureLetters: r.futureLetters as EverpagesStore['futureLetters'] }
        : null,
  },
  {
    key: 'openWhenNotes',
    label: 'Open When... Envelopes',
    description: 'All sealed prompt envelopes, messages & photos',
    filenameSlug: 'open-when-envelopes',
    getCountLabel: (s) => `${s.openWhenNotes.length} envelopes`,
    extractPayload: (s) => ({ openWhenNotes: s.openWhenNotes }),
    validateAndPick: (r) =>
      Array.isArray(r.openWhenNotes)
        ? { openWhenNotes: r.openWhenNotes as EverpagesStore['openWhenNotes'] }
        : null,
  },
  {
    key: 'unsentLetters',
    label: 'Unsent Letters',
    description: 'Private letters, stationery styles, postmarks & ribbons',
    filenameSlug: 'unsent-letters',
    getCountLabel: (s) => `${s.unsentLetters.length} letters`,
    extractPayload: (s) => ({ unsentLetters: s.unsentLetters }),
    validateAndPick: (r) =>
      Array.isArray(r.unsentLetters)
        ? { unsentLetters: r.unsentLetters as EverpagesStore['unsentLetters'] }
        : null,
  },
  {
    key: 'keepsakes',
    label: 'Keepsake Drawer',
    description: 'Tickets, postcards, pressed flowers, scans & drawer compartments',
    filenameSlug: 'keepsake-drawer',
    getCountLabel: (s) => `${s.keepsakes.length} keepsakes`,
    extractPayload: (s) => ({ keepsakes: s.keepsakes }),
    validateAndPick: (r) =>
      Array.isArray(r.keepsakes) ? { keepsakes: r.keepsakes as EverpagesStore['keepsakes'] } : null,
  },
  {
    key: 'champagnePromises',
    label: 'Champagne Promises',
    description: 'Annual bottles, goals, golden stars, reflections & champagne letters',
    filenameSlug: 'champagne-promises',
    getCountLabel: (s) => {
      const goals = s.champagnePromises.years.reduce((n, y) => n + (y.goals?.length ?? 0), 0);
      const letters = s.champagnePromises.futureLetters?.length ?? 0;
      return `${s.champagnePromises.years.length} years, ${goals} promises, ${letters} letters`;
    },
    extractPayload: (s) => ({ champagnePromises: s.champagnePromises }),
    validateAndPick: (r) => {
      const cp = r.champagnePromises;
      if (!isObjectRecord(cp) || !Array.isArray(cp.years)) return null;
      const hydrated = hydrateStoreWithDefaults({ champagnePromises: cp as unknown as EverpagesStore['champagnePromises'] });
      return { champagnePromises: hydrated.champagnePromises };
    },
  },
  {
    key: 'diaryEntries',
    label: 'Secret Diary',
    description: 'Private diary entries, moods, tags & attached photos',
    filenameSlug: 'secret-diary',
    getCountLabel: (s) => `${s.diaryEntries.length} entries`,
    extractPayload: (s) => ({ diaryEntries: s.diaryEntries }),
    validateAndPick: (r) =>
      Array.isArray(r.diaryEntries)
        ? { diaryEntries: r.diaryEntries as EverpagesStore['diaryEntries'] }
        : null,
  },
  {
    key: 'spokenQuotes',
    label: 'Things People Said',
    description: 'Saved quotes, speakers, visual cards & linked pages',
    filenameSlug: 'things-people-said',
    getCountLabel: (s) => `${s.spokenQuotes.length} quotes`,
    extractPayload: (s) => ({ spokenQuotes: s.spokenQuotes }),
    validateAndPick: (r) =>
      Array.isArray(r.spokenQuotes)
        ? { spokenQuotes: r.spokenQuotes as EverpagesStore['spokenQuotes'] }
        : null,
  },
  {
    key: 'littleDetails',
    label: 'Ordinary Days & Little Details',
    description: 'Daily notes, inside jokes, small wins & paper tints',
    filenameSlug: 'ordinary-days',
    getCountLabel: (s) => `${s.littleDetails.length} notes`,
    extractPayload: (s) => ({ littleDetails: s.littleDetails }),
    validateAndPick: (r) =>
      Array.isArray(r.littleDetails)
        ? { littleDetails: r.littleDetails as EverpagesStore['littleDetails'] }
        : null,
  },
  {
    key: 'readingRoom',
    label: 'The Reading Room',
    description: 'Library shelves, custom spines, bookmarks, bookplates & book notes',
    filenameSlug: 'reading-room',
    getCountLabel: (s) => `${s.readingBooks.length} books, ${s.readingCollections.length} shelves`,
    extractPayload: (s) => ({
      readingBooks: s.readingBooks,
      readingCollections: s.readingCollections,
      bookOfTheMonthId: s.bookOfTheMonthId ?? null,
    }),
    validateAndPick: (r) => {
      if (!Array.isArray(r.readingBooks)) return null;
      return {
        readingBooks: r.readingBooks as EverpagesStore['readingBooks'],
        ...(Array.isArray(r.readingCollections)
          ? { readingCollections: r.readingCollections as EverpagesStore['readingCollections'] }
          : {}),
        ...(r.bookOfTheMonthId !== undefined
          ? { bookOfTheMonthId: r.bookOfTheMonthId as string | null }
          : {}),
      };
    },
  },
  {
    key: 'recipeBook',
    label: 'Recipe Book',
    description: 'Recipes, family provenance, custom categories & shopping list',
    filenameSlug: 'recipe-book',
    getCountLabel: (s) => `${s.recipeBook.recipes.length} recipes`,
    extractPayload: (s) => ({ recipeBook: s.recipeBook }),
    validateAndPick: (r) => {
      if (!isObjectRecord(r.recipeBook) || !Array.isArray(r.recipeBook.recipes)) return null;
      const hydrated = hydrateStoreWithDefaults({
        recipeBook: r.recipeBook as unknown as EverpagesStore['recipeBook'],
      });
      return { recipeBook: hydrated.recipeBook };
    },
  },
  {
    key: 'moodboards',
    label: 'Moodboards',
    description: 'Visual boards, color swatches, textures & pinned elements',
    filenameSlug: 'moodboards',
    getCountLabel: (s) => `${s.moodboards.length} boards`,
    extractPayload: (s) => ({ moodboards: s.moodboards }),
    validateAndPick: (r) =>
      Array.isArray(r.moodboards) ? { moodboards: r.moodboards as EverpagesStore['moodboards'] } : null,
  },
  {
    key: 'museumRooms',
    label: 'Secret Museum',
    description: 'Curated exhibition rooms, wall colors & museum exhibits',
    filenameSlug: 'secret-museum',
    getCountLabel: (s) => {
      const exhibits = s.museumRooms.reduce((n, rm) => n + (rm.exhibits?.length ?? 0), 0);
      return `${s.museumRooms.length} rooms (${exhibits} exhibits)`;
    },
    extractPayload: (s) => ({ museumRooms: s.museumRooms }),
    validateAndPick: (r) =>
      Array.isArray(r.museumRooms)
        ? { museumRooms: r.museumRooms as EverpagesStore['museumRooms'] }
        : null,
  },
  {
    key: 'traditions',
    label: 'Tiny Traditions Archive',
    description: 'Rituals, stories, tradition recipes & guest submissions',
    filenameSlug: 'tiny-traditions',
    getCountLabel: (s) => `${s.traditions.length} traditions`,
    extractPayload: (s) => ({
      traditions: s.traditions,
      traditionSubmissions: s.traditionSubmissions,
    }),
    validateAndPick: (r) => {
      if (!Array.isArray(r.traditions)) return null;
      return {
        traditions: r.traditions as EverpagesStore['traditions'],
        ...(Array.isArray(r.traditionSubmissions)
          ? { traditionSubmissions: r.traditionSubmissions as EverpagesStore['traditionSubmissions'] }
          : {}),
      };
    },
  },
  {
    key: 'constellations',
    label: 'Memory Observatory (Constellations)',
    description: 'Custom constellations, star coordinates & constellation links',
    filenameSlug: 'memory-observatory',
    getCountLabel: (s) => `${s.constellations.length} constellations, ${s.constellationStars.length} stars`,
    extractPayload: (s) => ({
      constellations: s.constellations,
      constellationStars: s.constellationStars,
    }),
    validateAndPick: (r) => {
      if (!Array.isArray(r.constellations) || !Array.isArray(r.constellationStars)) return null;
      return {
        constellations: r.constellations as EverpagesStore['constellations'],
        constellationStars: r.constellationStars as EverpagesStore['constellationStars'],
      };
    },
  },
  {
    key: 'memoryPlaces',
    label: 'Memory Map',
    description: 'Pinned map places, coordinates & travel stories',
    filenameSlug: 'memory-map',
    getCountLabel: (s) => `${s.memoryPlaces.length} places`,
    extractPayload: (s) => ({ memoryPlaces: s.memoryPlaces }),
    validateAndPick: (r) =>
      Array.isArray(r.memoryPlaces)
        ? { memoryPlaces: r.memoryPlaces as EverpagesStore['memoryPlaces'] }
        : null,
  },
  {
    key: 'familyMembers',
    label: 'Family Memory Tree',
    description: 'Family members, birthdays, bios & relationships',
    filenameSlug: 'family-tree',
    getCountLabel: (s) => `${s.familyMembers.length} members`,
    extractPayload: (s) => ({ familyMembers: s.familyMembers }),
    validateAndPick: (r) =>
      Array.isArray(r.familyMembers)
        ? { familyMembers: r.familyMembers as EverpagesStore['familyMembers'] }
        : null,
  },
  {
    key: 'music',
    label: 'Everpages Radio (Music Memories)',
    description: 'Saved song memories, vinyl stories & music collections',
    filenameSlug: 'everpages-radio-music',
    getCountLabel: (s) => `${s.musicMemories.length} songs, ${s.musicCollections.length} playlists`,
    extractPayload: (s) => ({
      musicMemories: s.musicMemories,
      musicCollections: s.musicCollections,
    }),
    validateAndPick: (r) => {
      if (!Array.isArray(r.musicMemories)) return null;
      return {
        musicMemories: r.musicMemories as EverpagesStore['musicMemories'],
        ...(Array.isArray(r.musicCollections)
          ? { musicCollections: r.musicCollections as EverpagesStore['musicCollections'] }
          : {}),
      };
    },
  },
  {
    key: 'memoryCollections',
    label: 'Memory Collections & Connections',
    description: 'Themed memory collections & cross-linked memory threads',
    filenameSlug: 'memory-collections',
    getCountLabel: (s) =>
      `${s.memoryCollections.length} collections, ${s.memoryConnections.length} links`,
    extractPayload: (s) => ({
      memoryCollections: s.memoryCollections,
      memoryConnections: s.memoryConnections,
    }),
    validateAndPick: (r) => {
      if (!Array.isArray(r.memoryCollections)) return null;
      return {
        memoryCollections: r.memoryCollections as EverpagesStore['memoryCollections'],
        ...(Array.isArray(r.memoryConnections)
          ? { memoryConnections: r.memoryConnections as EverpagesStore['memoryConnections'] }
          : {}),
      };
    },
  },
  {
    key: 'contributions',
    label: 'Invites & Contributions',
    description: 'Guest invite codes & submitted friend contributions',
    filenameSlug: 'contributions',
    getCountLabel: (s) => `${s.invites.length} invites, ${s.contributions.length} contributions`,
    extractPayload: (s) => ({
      invites: s.invites,
      contributions: s.contributions,
    }),
    validateAndPick: (r) => {
      if (!Array.isArray(r.invites) || !Array.isArray(r.contributions)) return null;
      return {
        invites: r.invites as EverpagesStore['invites'],
        contributions: r.contributions as EverpagesStore['contributions'],
      };
    },
  },
  {
    key: 'designs',
    label: 'Custom Palettes & Saved Designs',
    description: 'Your Color Studio palettes, paper presets & book theme presets',
    filenameSlug: 'custom-designs',
    getCountLabel: (s) => `${s.customPalettes.length} palettes, ${s.savedDesigns.length} presets`,
    extractPayload: (s) => ({
      customPalettes: s.customPalettes,
      savedDesigns: s.savedDesigns,
    }),
    validateAndPick: (r) => {
      if (!Array.isArray(r.customPalettes) || !Array.isArray(r.savedDesigns)) return null;
      return {
        customPalettes: r.customPalettes as EverpagesStore['customPalettes'],
        savedDesigns: r.savedDesigns as EverpagesStore['savedDesigns'],
      };
    },
  },
  {
    key: 'settings',
    label: 'Preferences & Settings',
    description: 'Keeper name, Diary PIN, Living Season & workspace toggles',
    filenameSlug: 'settings',
    getCountLabel: (s) => `Owner: ${s.settings.ownerName}`,
    extractPayload: (s) => ({ settings: s.settings }),
    validateAndPick: (r) => {
      if (!isObjectRecord(r.settings)) return null;
      const hydrated = hydrateStoreWithDefaults({
        settings: r.settings as unknown as EverpagesStore['settings'],
      });
      return { settings: hydrated.settings };
    },
  },
];

export function getSectionDescriptor(key: CustomizableSectionKey): CustomizableSectionDescriptor {
  const found = CUSTOMIZABLE_SECTIONS.find((s) => s.key === key);
  if (!found) {
    throw new Error(`Unknown customizable section: ${key}`);
  }
  return found;
}

export async function buildSectionBackupFile(
  store: EverpagesStore,
  sectionKey: CustomizableSectionKey
): Promise<{
  envelope: EverpagesSectionBackupEnvelope;
  filename: string;
  serializedJson: string;
}> {
  const desc = getSectionDescriptor(sectionKey);
  const payload = desc.extractPayload(store);
  const canonicalPayload = JSON.stringify(payload);
  const integrityData = await computeSha256Hex(canonicalPayload);
  const nowIso = new Date().toISOString();

  const envelope: EverpagesSectionBackupEnvelope = {
    format: SECTION_BACKUP_FORMAT_ID,
    sectionKey,
    sectionLabel: desc.label,
    backupVersion: CURRENT_SECTION_BACKUP_VERSION,
    appVersion: APP_VERSION,
    createdAt: nowIso,
    integrity: {
      algorithm: 'SHA-256',
      checksumHex: integrityData.checksumHex,
      byteLength: integrityData.byteLength,
    },
    payload,
  };

  const dateStamp = nowIso.slice(0, 10);
  const filename = `everpages-${desc.filenameSlug}-${dateStamp}.json`;
  return {
    envelope,
    filename,
    serializedJson: JSON.stringify(envelope, null, 2),
  };
}

export async function buildFullWorkspaceFile(store: EverpagesStore): Promise<{
  filename: string;
  serializedJson: string;
}> {
  const { envelope, serializedJson } = await buildStructuredBackup(store);
  const dateStamp = envelope.createdAt.slice(0, 10);
  return {
    filename: `everpages-complete-workspace-${dateStamp}.json`,
    serializedJson,
  };
}

export function triggerJsonFileDownload(filename: string, serializedJson: string): void {
  const blob = new Blob([serializedJson], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function parseUploadedBackupJson(
  rawText: string,
  expectedSectionKey?: CustomizableSectionKey
): Promise<ParsedUploadImport> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!isObjectRecord(parsed)) {
    throw new Error('Backup JSON must be an object.');
  }

  // Case 1: Cloud / structured full-workspace envelope
  if (parsed.format === BACKUP_FORMAT_ID) {
    if (
      typeof parsed.backupVersion !== 'number' ||
      parsed.backupVersion < 1 ||
      parsed.backupVersion > CURRENT_BACKUP_VERSION
    ) {
      throw new Error(`Unsupported workspace backup version (${String(parsed.backupVersion)}).`);
    }

    const dataObj = parsed.data;
    const validatedStore = validateImportedStore(dataObj);
    if (!validatedStore) {
      throw new Error('Workspace backup contents are incomplete or invalid.');
    }

    const integrity = parsed.integrity;
    if (isObjectRecord(integrity) && typeof integrity.checksumHex === 'string') {
      const actual = await computeSha256Hex(JSON.stringify(dataObj));
      if (actual.checksumHex !== integrity.checksumHex) {
        throw new Error('Backup integrity check failed (file checksum mismatch).');
      }
    }

    // If user explicitly uploaded a full backup inside a single-section slot, extract just that section!
    if (expectedSectionKey) {
      const desc = getSectionDescriptor(expectedSectionKey);
      return {
        kind: 'section',
        sectionKey: expectedSectionKey,
        label: desc.label,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : validatedStore.lastSavedAt,
        details: `${desc.getCountLabel(validatedStore)} (extracted from full workspace backup)`,
        patch: desc.extractPayload(validatedStore),
      };
    }

    return {
      kind: 'full',
      label: 'Complete Everpages Workspace',
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : validatedStore.lastSavedAt,
      details: `${validatedStore.books.length} books, ${validatedStore.memoryJar.length} jar notes, ${validatedStore.futureLetters.length + validatedStore.openWhenNotes.length + validatedStore.unsentLetters.length} letters, ${validatedStore.keepsakes.length} keepsakes`,
      nextStore: validatedStore,
    };
  }

  // Case 2: Section-specific envelope
  if (parsed.format === SECTION_BACKUP_FORMAT_ID) {
    const key = parsed.sectionKey as CustomizableSectionKey;
    const desc = CUSTOMIZABLE_SECTIONS.find((s) => s.key === key);
    if (!desc) {
      throw new Error(`Unrecognized Everpages section key "${String(parsed.sectionKey)}".`);
    }

    if (expectedSectionKey && expectedSectionKey !== key) {
      const expectedDesc = getSectionDescriptor(expectedSectionKey);
      throw new Error(
        `This file belongs to "${desc.label}", not "${expectedDesc.label}". Upload it under "${desc.label}" or via Google Drive Restore.`
      );
    }

    if (!isObjectRecord(parsed.payload)) {
      throw new Error('Section backup payload is missing or corrupted.');
    }

    const integrity = parsed.integrity;
    if (isObjectRecord(integrity) && typeof integrity.checksumHex === 'string') {
      const actual = await computeSha256Hex(JSON.stringify(parsed.payload));
      if (actual.checksumHex !== integrity.checksumHex) {
        throw new Error('Section backup integrity check failed (file checksum mismatch).');
      }
    }

    const patch = desc.validateAndPick(parsed.payload);
    if (!patch) {
      throw new Error(`The "${desc.label}" data inside this file is incomplete or invalid.`);
    }

    const previewStore = hydrateStoreWithDefaults(patch);
    return {
      kind: 'section',
      sectionKey: key,
      label: desc.label,
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      details: desc.getCountLabel(previewStore),
      patch,
    };
  }

  // Case 3: Raw EverpagesStore JSON (exported from "Export Full JSON Backup")
  const rawFullStore = validateImportedStore(parsed);
  if (rawFullStore) {
    if (expectedSectionKey) {
      const desc = getSectionDescriptor(expectedSectionKey);
      return {
        kind: 'section',
        sectionKey: expectedSectionKey,
        label: desc.label,
        createdAt: rawFullStore.lastSavedAt,
        details: `${desc.getCountLabel(rawFullStore)} (extracted from full JSON export)`,
        patch: desc.extractPayload(rawFullStore),
      };
    }
    return {
      kind: 'full',
      label: 'Complete Everpages JSON Export',
      createdAt: rawFullStore.lastSavedAt,
      details: `${rawFullStore.books.length} books, ${rawFullStore.memoryJar.length} jar notes, ${rawFullStore.keepsakes.length} keepsakes`,
      nextStore: rawFullStore,
    };
  }

  // Case 4: Raw section payload (if expectedSectionKey was explicitly chosen)
  if (expectedSectionKey) {
    const desc = getSectionDescriptor(expectedSectionKey);
    const patch = desc.validateAndPick(parsed);
    if (patch) {
      const previewStore = hydrateStoreWithDefaults(patch);
      return {
        kind: 'section',
        sectionKey: expectedSectionKey,
        label: desc.label,
        createdAt: new Date().toISOString(),
        details: desc.getCountLabel(previewStore),
        patch,
      };
    }
  }

  throw new Error('This JSON file is not a recognized Everpages workspace or section backup.');
}
