import { DriveStoredFileRecord } from '../types/scrapbook';
import {
  DriveAuthExpiredError,
  clearInMemoryDriveAccessToken,
  getInMemoryDriveAccessToken,
} from './googleDriveBackup';

export const APP_STORAGE_FOLDER_NAME = 'My App Storage';
export const MAX_DRIVE_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB
const DIRECT_UPLOAD_THRESHOLD_BYTES = 384 * 1024; // 384 KB
const DEFAULT_CHUNK_SIZE_BYTES = 512 * 1024; // 512 KB (2 x 256 KiB Drive requirement)

interface DriveApiErrorPayload {
  error?: string;
  code?: string;
}

function requireActiveDriveToken(): string {
  const token = getInMemoryDriveAccessToken();
  if (!token) {
    throw new DriveAuthExpiredError(
      'Connect Google Drive first (or reconnect if your session expired).'
    );
  }
  return token;
}

async function handleApiErrorResponse(res: Response): Promise<Error> {
  let payload: DriveApiErrorPayload = {};
  try {
    payload = (await res.json()) as DriveApiErrorPayload;
  } catch {
    payload = {};
  }

  if (
    res.status === 401 ||
    payload.code === 'AUTH_EXPIRED' ||
    payload.code === 'INSUFFICIENT_SCOPE'
  ) {
    clearInMemoryDriveAccessToken();
    return new DriveAuthExpiredError(
      payload.error ||
        'Your Google Drive authorization expired or lacks permission. Click Reconnect Google Drive.'
    );
  }

  return new Error(payload.error || `Google Drive request failed (HTTP ${res.status}).`);
}

export function formatDriveFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export async function ensureMyAppStorageFolder(): Promise<{ folderId: string; name: string }> {
  const token = requireActiveDriveToken();
  const res = await fetch('/api/drive/folder', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw await handleApiErrorResponse(res);
  }

  return (await res.json()) as { folderId: string; name: string };
}

export async function listMyAppStorageFiles(): Promise<{
  folderId: string;
  folderName: string;
  files: DriveStoredFileRecord[];
}> {
  const token = requireActiveDriveToken();
  const res = await fetch('/api/drive/files', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw await handleApiErrorResponse(res);
  }

  return (await res.json()) as {
    folderId: string;
    folderName: string;
    files: DriveStoredFileRecord[];
  };
}

function sendSingleUploadXhr(
  file: File,
  token: string,
  onProgress?: (percent: number) => void
): Promise<{ ok: true; file: DriveStoredFileRecord } | { ok: false; status: number; error: Error }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/drive/files/upload', true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name || 'everpages-file'));
    xhr.setRequestHeader('X-File-Mime-Type', file.type || 'application/octet-stream');

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onProgress(Math.min(96, Math.round((ev.loaded / ev.total) * 100)));
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        try {
          const parsed = JSON.parse(xhr.responseText) as { file?: DriveStoredFileRecord };
          if (!parsed.file?.driveFileId) {
            resolve({
              ok: false,
              status: xhr.status,
              error: new Error('Server did not return uploaded Google Drive file metadata.'),
            });
            return;
          }
          resolve({ ok: true, file: parsed.file });
        } catch {
          resolve({
            ok: false,
            status: xhr.status,
            error: new Error('Unexpected response format after uploading file to Google Drive.'),
          });
        }
        return;
      }

      let payload: DriveApiErrorPayload = {};
      try {
        payload = JSON.parse(xhr.responseText) as DriveApiErrorPayload;
      } catch {
        payload = {};
      }

      if (
        xhr.status === 401 ||
        payload.code === 'AUTH_EXPIRED' ||
        payload.code === 'INSUFFICIENT_SCOPE'
      ) {
        clearInMemoryDriveAccessToken();
        resolve({
          ok: false,
          status: xhr.status,
          error: new DriveAuthExpiredError(
            payload.error ||
              'Your Google Drive session expired. Please reconnect Google Drive and try uploading again.'
          ),
        });
        return;
      }

      resolve({
        ok: false,
        status: xhr.status,
        error: new Error(payload.error || `Upload failed (HTTP ${xhr.status}).`),
      });
    };

    xhr.onerror = () => {
      reject(new Error('Network error uploading file to Google Drive. Please retry.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('File upload timed out. Check your connection and try again.'));
    };

    xhr.send(file);
  });
}

function sendChunkXhr(opts: {
  sessionId: string;
  chunk: Blob;
  start: number;
  end: number;
  total: number;
  token: string;
  onChunkProgress: (loadedInChunk: number) => void;
}): Promise<{ complete: boolean; file?: DriveStoredFileRecord }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `/api/drive/files/upload-chunk/${encodeURIComponent(opts.sessionId)}`, true);
    xhr.setRequestHeader('Authorization', `Bearer ${opts.token}`);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-Chunk-Start', String(opts.start));
    xhr.setRequestHeader('X-Chunk-End', String(opts.end));
    xhr.setRequestHeader('X-Total-Size', String(opts.total));

    if (xhr.upload) {
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          opts.onChunkProgress(ev.loaded);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            complete?: boolean;
            file?: DriveStoredFileRecord;
          };
          resolve({
            complete: Boolean(parsed.complete),
            file: parsed.file,
          });
        } catch {
          reject(new Error('Unexpected response format while uploading file chunk.'));
        }
        return;
      }

      let payload: DriveApiErrorPayload = {};
      try {
        payload = JSON.parse(xhr.responseText) as DriveApiErrorPayload;
      } catch {
        payload = {};
      }

      if (
        xhr.status === 401 ||
        payload.code === 'AUTH_EXPIRED' ||
        payload.code === 'INSUFFICIENT_SCOPE'
      ) {
        clearInMemoryDriveAccessToken();
        reject(
          new DriveAuthExpiredError(
            payload.error ||
              'Your Google Drive session expired. Please reconnect Google Drive and try uploading again.'
          )
        );
        return;
      }

      reject(new Error(payload.error || `Chunk upload failed (HTTP ${xhr.status}).`));
    };

    xhr.onerror = () => {
      reject(new Error('Network error uploading file chunk to Google Drive. Please retry.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Chunk upload timed out. Check your connection and try again.'));
    };

    xhr.send(opts.chunk);
  });
}

async function uploadFileChunkedToMyAppStorage(
  file: File,
  token: string,
  onProgress?: (percent: number) => void
): Promise<DriveStoredFileRecord> {
  onProgress?.(2);

  const initRes = await fetch('/api/drive/files/upload-session', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      filename: file.name || 'everpages-file',
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
    }),
  });

  if (!initRes.ok) {
    throw await handleApiErrorResponse(initRes);
  }

  const session = (await initRes.json()) as {
    sessionId: string;
    chunkSize?: number;
  };
  const chunkSize = session.chunkSize && session.chunkSize > 0 ? session.chunkSize : DEFAULT_CHUNK_SIZE_BYTES;
  const total = file.size;

  let offset = 0;
  let uploadedRecord: DriveStoredFileRecord | undefined;

  while (offset < total) {
    const nextEndExclusive = Math.min(total, offset + chunkSize);
    const chunkBlob = file.slice(offset, nextEndExclusive);
    const start = offset;
    const end = nextEndExclusive - 1;

    const chunkResult = await sendChunkXhr({
      sessionId: session.sessionId,
      chunk: chunkBlob,
      start,
      end,
      total,
      token,
      onChunkProgress: (loadedInChunk) => {
        const totalLoaded = Math.min(total, start + loadedInChunk);
        const pct = Math.min(98, Math.max(4, Math.round((totalLoaded / total) * 100)));
        onProgress?.(pct);
      },
    });

    if (chunkResult.complete && chunkResult.file) {
      uploadedRecord = chunkResult.file;
      break;
    }

    offset = nextEndExclusive;
    onProgress?.(Math.min(99, Math.round((offset / total) * 100)));
  }

  if (!uploadedRecord?.driveFileId) {
    throw new Error('Google Drive did not return file metadata after completing chunked upload.');
  }

  onProgress?.(100);
  return uploadedRecord;
}

export async function uploadFileToMyAppStorage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<DriveStoredFileRecord> {
  const token = requireActiveDriveToken();

  if (file.size === 0) {
    throw new Error('Selected file is empty and cannot be uploaded.');
  }

  if (file.size > MAX_DRIVE_UPLOAD_BYTES) {
    throw new Error(
      `File "${file.name}" (${formatDriveFileSize(file.size)}) exceeds the 100 MB upload limit.`
    );
  }

  if (file.size <= DIRECT_UPLOAD_THRESHOLD_BYTES) {
    const directResult = await sendSingleUploadXhr(file, token, onProgress);
    if (directResult.ok) {
      return directResult.file;
    }
    if (directResult.status !== 413) {
      throw directResult.error;
    }
  }

  return uploadFileChunkedToMyAppStorage(file, token, onProgress);
}

export async function retrieveFileFromMyAppStorage(
  driveFileId: string,
  options?: { download?: boolean }
): Promise<{ blob: Blob; mimeType: string }> {
  const token = requireActiveDriveToken();
  const qs = options?.download ? '?download=1' : '';
  const res = await fetch(`/api/drive/files/${encodeURIComponent(driveFileId)}${qs}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw await handleApiErrorResponse(res);
  }

  const blob = await res.blob();
  const mimeType = res.headers.get('content-type') || blob.type || 'application/octet-stream';
  return { blob, mimeType };
}

export async function deleteFileFromMyAppStorage(driveFileId: string): Promise<void> {
  const token = requireActiveDriveToken();
  const res = await fetch(`/api/drive/files/${encodeURIComponent(driveFileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw await handleApiErrorResponse(res);
  }
}

export function mergeDriveFileRecords(
  existingLocal: DriveStoredFileRecord[],
  remoteFiles: DriveStoredFileRecord[],
  syncedFolderId: string
): DriveStoredFileRecord[] {
  // Keep remote as authoritative for the synced "My App Storage" folder while preserving
  // any local records that belong to an older reference only if needed; here remote represents
  // all live files inside "My App Storage", so sort newest uploadDate first.
  const mergedMap = new Map<string, DriveStoredFileRecord>();
  for (const item of remoteFiles) {
    mergedMap.set(item.driveFileId, item);
  }
  for (const local of existingLocal) {
    if (local.folderId && local.folderId !== syncedFolderId && !mergedMap.has(local.driveFileId)) {
      mergedMap.set(local.driveFileId, local);
    }
  }
  return Array.from(mergedMap.values()).sort((a, b) =>
    (b.uploadDate || '').localeCompare(a.uploadDate || '')
  );
}
