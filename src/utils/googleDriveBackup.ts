import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { EverpagesStore } from '../types/scrapbook';
import { validateImportedStore } from './storage';

export const DRIVE_APPDATA_SCOPES = [
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.file',
] as const;

export const APP_VERSION = '1.0.0';
export const BACKUP_FORMAT_ID = 'everpages-cloud-backup' as const;
export const CURRENT_BACKUP_VERSION = 1;
const DRIVE_BACKUP_FILENAME = 'everpages-backup.json';
const DRIVE_META_STORAGE_KEY = 'everpages_google_drive_backup_meta_v1';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_APPDATA_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'select_account' });

// Strict in-memory OAuth access token cache (never persisted to localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface BackupIntegrityMeta {
  algorithm: 'SHA-256';
  checksumHex: string;
  byteLength: number;
}

export interface BackupContentSummary {
  booksCount: number;
  pagesCount: number;
  diaryEntriesCount: number;
  recipesCount: number;
  champagneGoalsCount: number;
  champagneLettersCount?: number;
  keepsakesCount: number;
  memoryJarCount?: number;
  futureLettersCount?: number;
  openWhenCount?: number;
  unsentLettersCount?: number;
  quotesCount?: number;
  littleDetailsCount?: number;
  readingBooksCount?: number;
  moodboardsCount?: number;
  museumRoomsCount?: number;
  traditionsCount?: number;
  constellationStarsCount?: number;
  memoryPlacesCount?: number;
  familyMembersCount?: number;
  musicMemoriesCount: number;
  customPalettesCount?: number;
  savedDesignsCount?: number;
}

export interface EverpagesCloudBackupEnvelope {
  format: typeof BACKUP_FORMAT_ID;
  backupVersion: number;
  appVersion: string;
  createdAt: string;
  sourceStoreUpdatedAt: string;
  deviceLabel: string;
  summary: BackupContentSummary;
  integrity: BackupIntegrityMeta;
  data: EverpagesStore;
}

export interface LastDriveBackupMeta {
  lastBackupAt: string;
  fileId: string;
  checksumHex: string;
  booksCount: number;
  pagesCount: number;
}

export interface DownloadedBackupPreview {
  fileId: string;
  fileModifiedTime: string;
  envelope: EverpagesCloudBackupEnvelope;
  isOlderThanLocal: boolean;
}

export class DriveAuthExpiredError extends Error {
  constructor(
    message = 'Your Google Drive session expired or needs permission on this device. Please reconnect your Google account.'
  ) {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export function loadLastDriveBackupMeta(): LastDriveBackupMeta | null {
  try {
    const raw = window.localStorage.getItem(DRIVE_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastDriveBackupMeta>;
    if (!parsed || typeof parsed.lastBackupAt !== 'string') return null;
    return {
      lastBackupAt: parsed.lastBackupAt,
      fileId: typeof parsed.fileId === 'string' ? parsed.fileId : '',
      checksumHex: typeof parsed.checksumHex === 'string' ? parsed.checksumHex : '',
      booksCount: typeof parsed.booksCount === 'number' ? parsed.booksCount : 0,
      pagesCount: typeof parsed.pagesCount === 'number' ? parsed.pagesCount : 0,
    };
  } catch {
    return null;
  }
}

function saveLastDriveBackupMeta(meta: LastDriveBackupMeta): void {
  try {
    window.localStorage.setItem(DRIVE_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Non-critical preference write
  }
}

export function initGoogleDriveAuth(
  onStateChange: (state: {
    user: User | null;
    hasDriveAccessToken: boolean;
  }) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      onStateChange({ user: null, hasDriveAccessToken: false });
      return;
    }
    if (cachedAccessToken) {
      onStateChange({ user, hasDriveAccessToken: true });
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onStateChange({ user, hasDriveAccessToken: false });
    }
  });
}

export function hasInMemoryDriveToken(): boolean {
  return Boolean(cachedAccessToken);
}

export function getInMemoryDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearInMemoryDriveAccessToken(): void {
  cachedAccessToken = null;
}

export async function connectGoogleDriveAccount(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Google sign-in completed, but no Google Drive permission token was granted. Please try again and allow Google Drive access.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err) {
      const code = String((err as { code?: unknown }).code || '');
      if (code === 'auth/popup-blocked') {
        throw new Error(
          'The Google sign-in popup was blocked by Safari or your browser. Allow popups for this site and try again.'
        );
      }
      if (code === 'auth/popup-closed-by-user') {
        throw new Error(
          'Google sign-in was closed before completing. If Google showed "Error 403: access_denied", add your Gmail address under Test users in Google Cloud Console (Google Auth Platform > Audience) for project gen-lang-client-0401844785.'
        );
      }
      if (code === 'auth/cancelled-popup-request') {
        throw new Error('Another Google sign-in window is already open.');
      }
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication.`
        );
      }
      if (code === 'auth/network-request-failed') {
        throw new Error('Network error contacting Google sign-in. Check your connection and retry.');
      }
    }
    throw err instanceof Error ? err : new Error('Failed to sign in with Google.');
  } finally {
    isSigningIn = false;
  }
}

export async function disconnectGoogleDriveAccount(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

async function computeSha256Hex(text: string): Promise<{ checksumHex: string; byteLength: number }> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hashArray = Array.from(new Uint8Array(digest));
  const checksumHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return { checksumHex, byteLength: bytes.byteLength };
}

export function summarizeStore(store: EverpagesStore): BackupContentSummary {
  const pagesCount = store.books.reduce((sum, b) => sum + (b.pages?.length ?? 0), 0);
  const champagneGoalsCount =
    store.champagnePromises?.years?.reduce((sum, y) => sum + (y.goals?.length ?? 0), 0) ?? 0;

  return {
    booksCount: store.books.length,
    pagesCount,
    diaryEntriesCount: store.diaryEntries?.length ?? 0,
    recipesCount: store.recipeBook?.recipes?.length ?? 0,
    champagneGoalsCount,
    champagneLettersCount: store.champagnePromises?.futureLetters?.length ?? 0,
    keepsakesCount: store.keepsakes?.length ?? 0,
    memoryJarCount: store.memoryJar?.length ?? 0,
    futureLettersCount: store.futureLetters?.length ?? 0,
    openWhenCount: store.openWhenNotes?.length ?? 0,
    unsentLettersCount: store.unsentLetters?.length ?? 0,
    quotesCount: store.spokenQuotes?.length ?? 0,
    littleDetailsCount: store.littleDetails?.length ?? 0,
    readingBooksCount: store.readingBooks?.length ?? 0,
    moodboardsCount: store.moodboards?.length ?? 0,
    museumRoomsCount: store.museumRooms?.length ?? 0,
    traditionsCount: store.traditions?.length ?? 0,
    constellationStarsCount: store.constellationStars?.length ?? 0,
    memoryPlacesCount: store.memoryPlaces?.length ?? 0,
    familyMembersCount: store.familyMembers?.length ?? 0,
    musicMemoriesCount: store.musicMemories?.length ?? 0,
    customPalettesCount: store.customPalettes?.length ?? 0,
    savedDesignsCount: store.savedDesigns?.length ?? 0,
  };
}

function getReadableDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Everpages Web';
  const ua = navigator.userAgent;
  if (/iPad/i.test(ua)) return 'iPad';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/Macintosh/i.test(ua)) return 'Mac';
  if (/Android/i.test(ua)) return 'Android Device';
  return 'Web Browser';
}

export async function buildStructuredBackup(
  store: EverpagesStore
): Promise<{ envelope: EverpagesCloudBackupEnvelope; serializedJson: string }> {
  const validatedData = validateImportedStore(store);
  if (!validatedData) {
    throw new Error('Current Everpages data failed validation and cannot be backed up safely.');
  }

  const nowIso = new Date().toISOString();
  const cleanStore: EverpagesStore = {
    ...validatedData,
    lastSavedAt: validatedData.lastSavedAt || nowIso,
  };

  const canonicalDataJson = JSON.stringify(cleanStore);
  const integrityData = await computeSha256Hex(canonicalDataJson);

  const envelope: EverpagesCloudBackupEnvelope = {
    format: BACKUP_FORMAT_ID,
    backupVersion: CURRENT_BACKUP_VERSION,
    appVersion: APP_VERSION,
    createdAt: nowIso,
    sourceStoreUpdatedAt: cleanStore.lastSavedAt,
    deviceLabel: getReadableDeviceLabel(),
    summary: summarizeStore(cleanStore),
    integrity: {
      algorithm: 'SHA-256',
      checksumHex: integrityData.checksumHex,
      byteLength: integrityData.byteLength,
    },
    data: cleanStore,
  };

  const serializedJson = JSON.stringify(envelope);
  return { envelope, serializedJson };
}

async function parseDriveErrorResponse(status: number, bodyText: string): Promise<Error> {
  if (status === 401) {
    cachedAccessToken = null;
    return new DriveAuthExpiredError();
  }
  let apiMessage = '';
  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string } };
    apiMessage = parsed?.error?.message || '';
  } catch {
    apiMessage = '';
  }
  if (status === 403) {
    if (apiMessage.toLowerCase().includes('insufficient')) {
      cachedAccessToken = null;
      return new DriveAuthExpiredError(
        'Google Drive app-data permission was not granted. Click Reconnect Google Drive and allow access.'
      );
    }
    return new Error(
      apiMessage || 'Google Drive API access denied. Check that the Google Drive API is enabled in your Google Cloud project.'
    );
  }
  if (status === 404) {
    return new Error('No Everpages backup file was found in your Google Drive app folder yet.');
  }
  return new Error(apiMessage || `Google Drive request failed (HTTP ${status}).`);
}

async function findExistingAppDataBackupFile(accessToken: string): Promise<{
  id: string;
  name: string;
  modifiedTime: string;
} | null> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${DRIVE_BACKUP_FILENAME}' and trashed = false`,
    fields: 'files(id, name, modifiedTime, size)',
    orderBy: 'modifiedTime desc',
    pageSize: '10',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw await parseDriveErrorResponse(res.status, text);
  }

  const data = (await res.json()) as {
    files?: Array<{ id?: string; name?: string; modifiedTime?: string }>;
  };
  const first = data.files?.find((f) => Boolean(f.id));
  if (!first || !first.id) return null;
  return {
    id: first.id,
    name: first.name || DRIVE_BACKUP_FILENAME,
    modifiedTime: first.modifiedTime || new Date().toISOString(),
  };
}

function sendXhrWithProgress(opts: {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT';
  url: string;
  accessToken?: string;
  headers?: Record<string, string>;
  body?: string;
  onProgress?: (percent: number) => void;
  trackUpload?: boolean;
}): Promise<{ status: number; responseText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(opts.method, opts.url, true);
    if (opts.accessToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${opts.accessToken}`);
    }
    if (opts.headers) {
      for (const [k, v] of Object.entries(opts.headers)) {
        xhr.setRequestHeader(k, v);
      }
    }

    if (opts.onProgress) {
      if (opts.trackUpload && xhr.upload) {
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            opts.onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
          }
        };
      } else if (!opts.trackUpload) {
        xhr.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            opts.onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
          }
        };
      }
    }

    xhr.onload = () => {
      opts.onProgress?.(100);
      resolve({ status: xhr.status, responseText: xhr.responseText });
    };
    xhr.onerror = () => {
      reject(new Error('Network error communicating with Google Drive. Check your connection and try again.'));
    };
    xhr.ontimeout = () => {
      reject(new Error('Google Drive transfer timed out. Please try again.'));
    };
    xhr.send(opts.body ?? null);
  });
}

function requireActiveToken(): string {
  if (!cachedAccessToken) {
    throw new DriveAuthExpiredError();
  }
  return cachedAccessToken;
}

const MULTIPART_BACKUP_LIMIT_BYTES = 4 * 1024 * 1024; // Drive multipart cap is 5 MB

async function uploadBackupResumable(opts: {
  accessToken: string;
  existingId?: string;
  metadata: Record<string, unknown>;
  serializedJson: string;
  byteLength: number;
  onProgress?: (percent: number) => void;
}): Promise<{ status: number; responseText: string }> {
  const initUrl = opts.existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(opts.existingId)}?uploadType=resumable&fields=id,name,modifiedTime`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,modifiedTime';

  const initRes = await fetch(initUrl, {
    method: opts.existingId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${opts.accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(opts.byteLength),
    },
    body: JSON.stringify(opts.metadata),
  });

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => '');
    throw await parseDriveErrorResponse(initRes.status, errText);
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error('Google Drive did not return a resumable upload location for the backup.');
  }

  return sendXhrWithProgress({
    method: 'PUT',
    url: uploadUrl,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: opts.serializedJson,
    trackUpload: true,
    onProgress: (pct) => {
      opts.onProgress?.(Math.max(15, pct));
    },
  });
}

/**
 * Uploads a validated Everpages backup to the user's private Google Drive `appDataFolder`.
 * Updates the existing `everpages-backup.json` file if one already exists instead of creating duplicates.
 * Automatically uses Google Drive Resumable Upload for backups over 4 MB so HTTP 413 never occurs.
 */
export async function uploadBackupToGoogleDrive(
  store: EverpagesStore,
  onProgress?: (percent: number) => void
): Promise<{ envelope: EverpagesCloudBackupEnvelope; meta: LastDriveBackupMeta }> {
  const accessToken = requireActiveToken();
  onProgress?.(5);

  const { envelope, serializedJson } = await buildStructuredBackup(store);
  onProgress?.(12);

  const existing = await findExistingAppDataBackupFile(accessToken);

  const metadata: Record<string, unknown> = {
    name: DRIVE_BACKUP_FILENAME,
    mimeType: 'application/json',
    description: `Everpages complete private backup (${envelope.summary.booksCount} books, ${envelope.summary.pagesCount} pages)`,
    appProperties: {
      backupVersion: String(envelope.backupVersion),
      createdAt: envelope.createdAt,
      booksCount: String(envelope.summary.booksCount),
    },
  };
  if (!existing) {
    metadata.parents = ['appDataFolder'];
  }

  const byteLength = new TextEncoder().encode(serializedJson).byteLength;
  let result: { status: number; responseText: string };

  if (byteLength <= MULTIPART_BACKUP_LIMIT_BYTES) {
    const boundary = `everpages_drive_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const multipartBody =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${serializedJson}\r\n` +
      `--${boundary}--`;

    const uploadUrl = existing
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id,name,modifiedTime`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime';

    result = await sendXhrWithProgress({
      method: existing ? 'PATCH' : 'POST',
      url: uploadUrl,
      accessToken,
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
      trackUpload: true,
      onProgress: (pct) => {
        onProgress?.(Math.max(15, pct));
      },
    });

    if (result.status === 413) {
      result = await uploadBackupResumable({
        accessToken,
        existingId: existing?.id,
        metadata,
        serializedJson,
        byteLength,
        onProgress,
      });
    }
  } else {
    result = await uploadBackupResumable({
      accessToken,
      existingId: existing?.id,
      metadata,
      serializedJson,
      byteLength,
      onProgress,
    });
  }

  if (result.status < 200 || result.status >= 300) {
    throw await parseDriveErrorResponse(result.status, result.responseText);
  }

  const uploadedFile = JSON.parse(result.responseText) as { id?: string };
  const meta: LastDriveBackupMeta = {
    lastBackupAt: envelope.createdAt,
    fileId: uploadedFile.id || existing?.id || '',
    checksumHex: envelope.integrity.checksumHex,
    booksCount: envelope.summary.booksCount,
    pagesCount: envelope.summary.pagesCount,
  };
  saveLastDriveBackupMeta(meta);

  return { envelope, meta };
}

/**
 * Downloads and strictly validates the latest backup from the user's Google Drive `appDataFolder`.
 * Does NOT modify local data; returns a verified preview so the user can confirm replacement.
 */
export async function downloadBackupFromGoogleDrive(
  currentLocalStore: EverpagesStore,
  onProgress?: (percent: number) => void
): Promise<DownloadedBackupPreview> {
  const accessToken = requireActiveToken();
  onProgress?.(10);

  const existing = await findExistingAppDataBackupFile(accessToken);
  if (!existing) {
    throw new Error('No Everpages backup was found in your Google Drive account yet.');
  }

  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existing.id)}?alt=media`;
  const result = await sendXhrWithProgress({
    method: 'GET',
    url: downloadUrl,
    accessToken,
    trackUpload: false,
    onProgress: (pct) => onProgress?.(Math.max(20, pct)),
  });

  if (result.status < 200 || result.status >= 300) {
    throw await parseDriveErrorResponse(result.status, result.responseText);
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(result.responseText);
  } catch {
    throw new Error('Downloaded backup file is corrupted (invalid JSON). Your local data was not changed.');
  }

  if (!parsedRaw || typeof parsedRaw !== 'object') {
    throw new Error('Downloaded backup is empty or invalid. Your local data was not changed.');
  }

  const candidate = parsedRaw as Partial<EverpagesCloudBackupEnvelope>;
  if (candidate.format !== BACKUP_FORMAT_ID) {
    throw new Error('This file is not a recognized Everpages cloud backup. Your local data was not changed.');
  }

  if (
    typeof candidate.backupVersion !== 'number' ||
    candidate.backupVersion < 1 ||
    candidate.backupVersion > CURRENT_BACKUP_VERSION
  ) {
    throw new Error(
      `Unsupported backup version (${String(candidate.backupVersion)}). Update Everpages before restoring this backup.`
    );
  }

  const validatedStore = validateImportedStore(candidate.data);
  if (!validatedStore) {
    throw new Error('Backup contents are incomplete or corrupted. Your local data was preserved.');
  }

  // Verify SHA-256 integrity checksum
  const expectedChecksum = candidate.integrity?.checksumHex;
  if (!expectedChecksum || candidate.integrity?.algorithm !== 'SHA-256') {
    throw new Error('Backup integrity metadata is missing. Your local data was preserved.');
  }
  const canonicalDataJson = JSON.stringify(candidate.data);
  const actualIntegrity = await computeSha256Hex(canonicalDataJson);
  if (actualIntegrity.checksumHex !== expectedChecksum) {
    throw new Error('Backup integrity check failed (file checksum mismatch). Your local data was preserved.');
  }

  const verifiedEnvelope: EverpagesCloudBackupEnvelope = {
    format: BACKUP_FORMAT_ID,
    backupVersion: candidate.backupVersion,
    appVersion: candidate.appVersion || APP_VERSION,
    createdAt: candidate.createdAt || existing.modifiedTime,
    sourceStoreUpdatedAt: candidate.sourceStoreUpdatedAt || validatedStore.lastSavedAt,
    deviceLabel: candidate.deviceLabel || 'Another Device',
    summary: candidate.summary || summarizeStore(validatedStore),
    integrity: {
      algorithm: 'SHA-256',
      checksumHex: actualIntegrity.checksumHex,
      byteLength: actualIntegrity.byteLength,
    },
    data: validatedStore,
  };

  const backupMs = Date.parse(verifiedEnvelope.sourceStoreUpdatedAt || verifiedEnvelope.createdAt);
  const localMs = Date.parse(currentLocalStore.lastSavedAt || '');
  const isOlderThanLocal =
    Number.isFinite(backupMs) && Number.isFinite(localMs) && backupMs < localMs - 5000;

  return {
    fileId: existing.id,
    fileModifiedTime: existing.modifiedTime,
    envelope: verifiedEnvelope,
    isOlderThanLocal,
  };
}
