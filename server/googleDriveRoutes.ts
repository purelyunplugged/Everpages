import crypto from 'node:crypto';
import express, { type Request, type Response, type Router } from 'express';
import { isAllowedRequestOrigin } from './oauthHelpers.ts';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const APP_STORAGE_FOLDER_NAME = 'My App Storage';
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB limit
const RESUMABLE_CHUNK_BYTES = 512 * 1024; // 512 KB (multiple of Drive's 256 KB requirement)
const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{5,200}$/;

interface ResumableUploadSession {
  uploadUrl: string;
  folderId: string;
  filename: string;
  mimeType: string;
  totalSize: number;
  expiresAt: number;
}

const resumableSessions = new Map<string, ResumableUploadSession>();

function pruneExpiredResumableSessions(): void {
  const now = Date.now();
  for (const [key, entry] of resumableSessions.entries()) {
    if (entry.expiresAt <= now) {
      resumableSessions.delete(key);
    }
  }
}

interface GoogleDriveFileItem {
  id?: string;
  name?: string;
  mimeType?: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  webViewLink?: string;
  trashed?: boolean;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim();
  return token && token.length >= 10 ? token : null;
}

async function parseGoogleDriveFailure(driveRes: globalThis.Response): Promise<{
  status: number;
  code: string;
  message: string;
}> {
  const rawText = await driveRes.text().catch(() => '');
  let apiMessage = '';
  try {
    const parsed = JSON.parse(rawText) as { error?: { message?: string } };
    apiMessage = parsed?.error?.message || '';
  } catch {
    apiMessage = '';
  }

  if (driveRes.status === 401) {
    return {
      status: 401,
      code: 'AUTH_EXPIRED',
      message: 'Your Google Drive session expired. Please reconnect Google Drive to continue.',
    };
  }

  if (driveRes.status === 403) {
    if (apiMessage.toLowerCase().includes('insufficient')) {
      return {
        status: 403,
        code: 'INSUFFICIENT_SCOPE',
        message:
          'Google Drive file storage permission has not been granted yet. Please click Reconnect Google Drive and allow file access.',
      };
    }
    return {
      status: 403,
      code: 'DRIVE_FORBIDDEN',
      message:
        apiMessage ||
        'Google Drive access denied. Make sure the Google Drive API is enabled in your Google Cloud project.',
    };
  }

  if (driveRes.status === 404) {
    return {
      status: 404,
      code: 'FILE_NOT_FOUND',
      message: 'This file could not be found in your Google Drive.',
    };
  }

  return {
    status: driveRes.status >= 400 && driveRes.status < 600 ? driveRes.status : 500,
    code: 'DRIVE_ERROR',
    message: apiMessage || `Google Drive returned HTTP ${driveRes.status}.`,
  };
}

async function ensureMyAppStorageFolder(accessToken: string): Promise<{
  folderId: string;
  name: string;
}> {
  const query = [
    "mimeType = 'application/vnd.google-apps.folder'",
    `name = '${APP_STORAGE_FOLDER_NAME}'`,
    "'root' in parents",
    'trashed = false',
  ].join(' and ');

  const searchParams = new URLSearchParams({
    spaces: 'drive',
    q: query,
    fields: 'files(id, name, createdTime)',
    orderBy: 'createdTime asc',
    pageSize: '10',
  });

  const listRes = await fetch(`${DRIVE_API_BASE}/files?${searchParams.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!listRes.ok) {
    throw await parseGoogleDriveFailure(listRes);
  }

  const listData = (await listRes.json()) as { files?: GoogleDriveFileItem[] };
  const existing = listData.files?.find((item) => Boolean(item.id));
  if (existing?.id) {
    return {
      folderId: existing.id,
      name: existing.name || APP_STORAGE_FOLDER_NAME,
    };
  }

  const createRes = await fetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: APP_STORAGE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
      parents: ['root'],
    }),
  });

  if (!createRes.ok) {
    throw await parseGoogleDriveFailure(createRes);
  }

  const created = (await createRes.json()) as GoogleDriveFileItem;
  if (!created.id) {
    throw {
      status: 500,
      code: 'FOLDER_CREATE_FAILED',
      message: 'Google Drive created the folder response without a folder ID.',
    };
  }

  return {
    folderId: created.id,
    name: created.name || APP_STORAGE_FOLDER_NAME,
  };
}

function sanitizeFilename(rawHeader: string | string[] | undefined): string {
  const raw = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '';
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  const cleaned = decoded.replace(/[\r\n\0\\/]+/g, '_').trim();
  return cleaned.slice(0, 180) || 'everpages-file';
}

function sanitizeMimeType(rawHeader: string | string[] | undefined): string {
  const raw = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '').trim();
  if (/^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+/.test(raw)) {
    return raw.split(';')[0].trim();
  }
  return 'application/octet-stream';
}

function formatContentDisposition(filename: string, asAttachment: boolean): string {
  const mode = asAttachment ? 'attachment' : 'inline';
  const asciiFallback = filename.replace(/[^\x20-\x7E]+/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(filename);
  return `${mode}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

function sendNormalizedError(res: Response, err: unknown, fallbackMessage: string): void {
  if (
    err &&
    typeof err === 'object' &&
    'status' in err &&
    'message' in err &&
    typeof (err as { status: unknown }).status === 'number'
  ) {
    const typed = err as { status: number; code?: string; message: string };
    res.status(typed.status).json({
      error: typed.message,
      code: typed.code || 'DRIVE_ERROR',
    });
    return;
  }
  console.error('Google Drive route error:', err);
  res.status(500).json({
    error: err instanceof Error ? err.message : fallbackMessage,
    code: 'DRIVE_ERROR',
  });
}

export function createGoogleDriveRouter(): Router {
  const router = express.Router();

  // CSRF / Origin check on mutating Drive calls
  router.use((req, res, next) => {
    const isRead = req.method === 'GET' || req.method === 'HEAD';
    if (!isRead && !isAllowedRequestOrigin(req.headers.origin, req.get('host'), req.protocol)) {
      res.status(403).json({ error: 'Forbidden origin', code: 'FORBIDDEN_ORIGIN' });
      return;
    }
    next();
  });

  // POST /api/drive/folder -> ensure "My App Storage" exists in Drive
  router.post('/folder', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Connect Google Drive before accessing My App Storage.',
        code: 'AUTH_EXPIRED',
      });
      return;
    }

    try {
      const folder = await ensureMyAppStorageFolder(token);
      res.json(folder);
    } catch (err) {
      sendNormalizedError(res, err, 'Could not initialize Google Drive folder.');
    }
  });

  // GET /api/drive/files -> ensure folder exists and list stored files
  router.get('/files', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Connect Google Drive to view files stored in My App Storage.',
        code: 'AUTH_EXPIRED',
      });
      return;
    }

    try {
      const folder = await ensureMyAppStorageFolder(token);
      const q = `'${folder.folderId}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed = false`;
      const params = new URLSearchParams({
        spaces: 'drive',
        q,
        fields: 'files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink)',
        orderBy: 'createdTime desc',
        pageSize: '100',
      });

      const listRes = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!listRes.ok) {
        throw await parseGoogleDriveFailure(listRes);
      }

      const data = (await listRes.json()) as { files?: GoogleDriveFileItem[] };
      const files = (data.files || [])
        .filter((f): f is GoogleDriveFileItem & { id: string } => Boolean(f.id))
        .map((f) => ({
          id: `drive_${f.id}`,
          driveFileId: f.id,
          folderId: folder.folderId,
          name: f.name || 'Untitled file',
          mimeType: f.mimeType || 'application/octet-stream',
          size: Number(f.size || 0),
          uploadDate: f.createdTime || f.modifiedTime || new Date().toISOString(),
          webViewLink: f.webViewLink,
        }));

      res.json({
        folderId: folder.folderId,
        folderName: folder.name,
        files,
      });
    } catch (err) {
      sendNormalizedError(res, err, 'Failed to list files from Google Drive.');
    }
  });

  // POST /api/drive/files/upload-session -> initialize resumable upload session for chunked uploads
  router.post('/files/upload-session', express.json({ limit: '64kb' }), async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Google Drive session expired. Please reconnect Google Drive and upload again.',
        code: 'AUTH_EXPIRED',
      });
      return;
    }

    const body = (req.body || {}) as {
      filename?: unknown;
      mimeType?: unknown;
      size?: unknown;
    };
    const filename = sanitizeFilename(typeof body.filename === 'string' ? body.filename : undefined);
    const mimeType = sanitizeMimeType(typeof body.mimeType === 'string' ? body.mimeType : undefined);
    const totalSize = Number(body.size);

    if (!Number.isFinite(totalSize) || totalSize <= 0) {
      res.status(400).json({
        error: 'Selected file is empty and cannot be uploaded.',
        code: 'EMPTY_FILE',
      });
      return;
    }

    if (totalSize > MAX_UPLOAD_BYTES) {
      res.status(413).json({
        error: `File "${filename}" exceeds the ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB upload limit.`,
        code: 'FILE_TOO_LARGE',
      });
      return;
    }

    try {
      pruneExpiredResumableSessions();
      const folder = await ensureMyAppStorageFolder(token);

      const initRes = await fetch(
        `${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&fields=id,name,mimeType,size,createdTime,webViewLink`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Type': mimeType,
            'X-Upload-Content-Length': String(totalSize),
          },
          body: JSON.stringify({
            name: filename,
            mimeType,
            parents: [folder.folderId],
          }),
        }
      );

      if (!initRes.ok) {
        throw await parseGoogleDriveFailure(initRes);
      }

      const uploadUrl = initRes.headers.get('location');
      if (!uploadUrl || !uploadUrl.startsWith('https://www.googleapis.com/upload/drive/v3/')) {
        throw {
          status: 500,
          code: 'UPLOAD_SESSION_FAILED',
          message: 'Google Drive did not return a valid resumable upload session URL.',
        };
      }

      const sessionId = crypto.randomBytes(24).toString('hex');
      resumableSessions.set(sessionId, {
        uploadUrl,
        folderId: folder.folderId,
        filename,
        mimeType,
        totalSize,
        expiresAt: Date.now() + 30 * 60 * 1000,
      });

      res.json({
        sessionId,
        folderId: folder.folderId,
        chunkSize: RESUMABLE_CHUNK_BYTES,
      });
    } catch (err) {
      sendNormalizedError(res, err, 'Could not start Google Drive file upload session.');
    }
  });

  // PUT /api/drive/files/upload-chunk/:sessionId -> relay a 512 KB chunk to Google Drive
  router.put(
    '/files/upload-chunk/:sessionId',
    express.raw({ type: '*/*', limit: '2mb' }),
    async (req, res) => {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({
          error: 'Google Drive session expired. Please reconnect Google Drive and upload again.',
          code: 'AUTH_EXPIRED',
        });
        return;
      }

      pruneExpiredResumableSessions();
      const sessionId = req.params.sessionId;
      const session = sessionId ? resumableSessions.get(sessionId) : undefined;
      if (!session) {
        res.status(410).json({
          error: 'Upload session expired or was not found. Please retry uploading.',
          code: 'UPLOAD_SESSION_EXPIRED',
        });
        return;
      }

      const chunkBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const start = Number(req.headers['x-chunk-start']);
      const end = Number(req.headers['x-chunk-end']);
      const total = Number(req.headers['x-total-size']);

      if (
        chunkBuffer.length === 0 ||
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        !Number.isInteger(total) ||
        start < 0 ||
        end < start ||
        end - start + 1 !== chunkBuffer.length ||
        total !== session.totalSize
      ) {
        res.status(400).json({
          error: 'Invalid upload chunk range.',
          code: 'INVALID_CHUNK',
        });
        return;
      }

      try {
        const chunkRes = await fetch(session.uploadUrl, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': session.mimeType,
            'Content-Length': String(chunkBuffer.length),
            'Content-Range': `bytes ${start}-${end}/${total}`,
          },
          body: new Uint8Array(chunkBuffer),
        });

        if (chunkRes.status === 308) {
          res.json({
            complete: false,
            nextStart: end + 1,
          });
          return;
        }

        if (!chunkRes.ok) {
          if (chunkRes.status === 404 || chunkRes.status === 410) {
            resumableSessions.delete(sessionId);
          }
          throw await parseGoogleDriveFailure(chunkRes);
        }

        resumableSessions.delete(sessionId);
        const created = (await chunkRes.json()) as GoogleDriveFileItem;
        if (!created.id) {
          throw {
            status: 500,
            code: 'UPLOAD_FAILED',
            message: 'Google Drive upload completed without returning a file ID.',
          };
        }

        res.status(201).json({
          complete: true,
          file: {
            id: `drive_${created.id}`,
            driveFileId: created.id,
            folderId: session.folderId,
            name: created.name || session.filename,
            mimeType: created.mimeType || session.mimeType,
            size: Number(created.size ?? session.totalSize),
            uploadDate: created.createdTime || new Date().toISOString(),
            webViewLink: created.webViewLink,
          },
        });
      } catch (err) {
        sendNormalizedError(res, err, 'Could not upload file chunk to Google Drive.');
      }
    }
  );

  // POST /api/drive/files/upload -> upload raw binary payload directly into "My App Storage"
  router.post(
    '/files/upload',
    express.raw({ type: '*/*', limit: MAX_UPLOAD_BYTES }),
    async (req, res) => {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({
          error: 'Google Drive session expired. Please reconnect Google Drive and upload again.',
          code: 'AUTH_EXPIRED',
        });
        return;
      }

      const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (fileBuffer.length === 0) {
        res.status(400).json({
          error: 'Selected file is empty and cannot be uploaded.',
          code: 'EMPTY_FILE',
        });
        return;
      }

      const filename = sanitizeFilename(req.headers['x-file-name']);
      const mimeType = sanitizeMimeType(req.headers['x-file-mime-type']);

      try {
        const folder = await ensureMyAppStorageFolder(token);
        const boundary = `everpages_upload_${Date.now()}_${Math.random().toString(16).slice(2)}`;
        const metadataJson = JSON.stringify({
          name: filename,
          mimeType,
          parents: [folder.folderId],
        });

        const part1 = Buffer.from(
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataJson}\r\n` +
            `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
          'utf8'
        );
        const part3 = Buffer.from(`\r\n--${boundary}--`, 'utf8');
        const multipartBody = Buffer.concat([part1, fileBuffer, part3]);

        const uploadRes = await fetch(
          `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,createdTime,webViewLink`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': `multipart/related; boundary=${boundary}`,
              'Content-Length': String(multipartBody.length),
            },
            body: multipartBody,
          }
        );

        if (!uploadRes.ok) {
          throw await parseGoogleDriveFailure(uploadRes);
        }

        const created = (await uploadRes.json()) as GoogleDriveFileItem;
        if (!created.id) {
          throw {
            status: 500,
            code: 'UPLOAD_FAILED',
            message: 'Google Drive upload succeeded without returning a file ID.',
          };
        }

        res.status(201).json({
          file: {
            id: `drive_${created.id}`,
            driveFileId: created.id,
            folderId: folder.folderId,
            name: created.name || filename,
            mimeType: created.mimeType || mimeType,
            size: Number(created.size ?? fileBuffer.length),
            uploadDate: created.createdTime || new Date().toISOString(),
            webViewLink: created.webViewLink,
          },
        });
      } catch (err) {
        sendNormalizedError(res, err, 'Could not upload file to Google Drive.');
      }
    }
  );

  // GET /api/drive/files/:fileId -> open/retrieve or download file content by Google Drive file ID
  router.get('/files/:fileId', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Google Drive session expired. Reconnect Google Drive to open this file.',
        code: 'AUTH_EXPIRED',
      });
      return;
    }

    const fileId = req.params.fileId;
    if (!fileId || !DRIVE_FILE_ID_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID.', code: 'INVALID_FILE_ID' });
      return;
    }

    const asDownload = req.query['download'] === '1' || req.query['download'] === 'true';

    try {
      const metaRes = await fetch(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,trashed`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!metaRes.ok) {
        throw await parseGoogleDriveFailure(metaRes);
      }

      const meta = (await metaRes.json()) as GoogleDriveFileItem;
      if (meta.trashed) {
        res.status(404).json({
          error: 'This file was moved to Trash in Google Drive.',
          code: 'FILE_NOT_FOUND',
        });
        return;
      }

      const filename = sanitizeFilename(meta.name);
      const isGoogleWorkspaceDoc = Boolean(
        meta.mimeType && meta.mimeType.startsWith('application/vnd.google-apps.')
      );

      const contentUrl = isGoogleWorkspaceDoc
        ? `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/export?mimeType=application/pdf`
        : `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`;

      const mediaRes = await fetch(contentUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!mediaRes.ok) {
        throw await parseGoogleDriveFailure(mediaRes);
      }

      const contentType = isGoogleWorkspaceDoc
        ? 'application/pdf'
        : meta.mimeType || mediaRes.headers.get('content-type') || 'application/octet-stream';
      const arrayBuf = await mediaRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);

      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', contentType);
      res.setHeader(
        'Content-Disposition',
        formatContentDisposition(
          isGoogleWorkspaceDoc && !filename.toLowerCase().endsWith('.pdf')
            ? `${filename}.pdf`
            : filename,
          asDownload
        )
      );
      res.send(buffer);
    } catch (err) {
      sendNormalizedError(res, err, 'Failed to retrieve file from Google Drive.');
    }
  });

  // DELETE /api/drive/files/:fileId -> delete file from Google Drive
  router.delete('/files/:fileId', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Google Drive session expired. Reconnect Google Drive before deleting files.',
        code: 'AUTH_EXPIRED',
      });
      return;
    }

    const fileId = req.params.fileId;
    if (!fileId || !DRIVE_FILE_ID_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID.', code: 'INVALID_FILE_ID' });
      return;
    }

    try {
      const delRes = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!delRes.ok) {
        throw await parseGoogleDriveFailure(delRes);
      }

      res.json({ ok: true, deletedFileId: fileId });
    } catch (err) {
      sendNormalizedError(res, err, 'Could not delete file from Google Drive.');
    }
  });

  return router;
}
