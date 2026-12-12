import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  File,
  FileImage,
  FileText,
  FolderOpen,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { DriveStoredFileRecord, EverpagesStore } from '../types/scrapbook';
import { DriveAuthExpiredError } from '../utils/googleDriveBackup';
import {
  type ParsedUploadImport,
  parseUploadedBackupJson,
} from '../utils/sectionBackup';
import {
  APP_STORAGE_FOLDER_NAME,
  deleteFileFromMyAppStorage,
  formatDriveFileSize,
  listMyAppStorageFiles,
  mergeDriveFileRecords,
  retrieveFileFromMyAppStorage,
  uploadFileToMyAppStorage,
} from '../utils/googleDriveFiles';

interface GoogleDriveFileManagerProps {
  driveFiles: DriveStoredFileRecord[];
  onSaveDriveFiles: (files: DriveStoredFileRecord[]) => void;
  onImportStore: (imported: EverpagesStore) => void;
  onApplyStorePatch: (patch: Partial<EverpagesStore>) => void;
  googleUser: User | null;
  hasDriveToken: boolean;
  onEnsureSession: () => Promise<boolean>;
  onTokenExpired: () => void;
  onReconnectClick: () => void;
}

interface PreviewState {
  record: DriveStoredFileRecord;
  objectUrl: string;
  mimeType: string;
  textContent?: string;
}

function getFileCategoryIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) {
    return <FileImage className="w-4 h-4 text-[#5B0435] shrink-0" />;
  }
  if (
    mimeType.startsWith('text/') ||
    mimeType.includes('pdf') ||
    mimeType.includes('json') ||
    mimeType.includes('document')
  ) {
    return <FileText className="w-4 h-4 text-[#A4524C] shrink-0" />;
  }
  return <File className="w-4 h-4 text-[#633F34] shrink-0" />;
}

export const GoogleDriveFileManager: React.FC<GoogleDriveFileManagerProps> = ({
  driveFiles,
  onSaveDriveFiles,
  onImportStore,
  onApplyStorePatch,
  googleUser,
  hasDriveToken,
  onEnsureSession,
  onTokenExpired,
  onReconnectClick,
}) => {
  const [busyAction, setBusyAction] = useState<'upload' | 'sync' | 'open' | 'delete' | 'restore' | null>(null);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [folderId, setFolderId] = useState<string | null>(
    driveFiles.find((f) => Boolean(f.folderId))?.folderId ?? null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [confirmDeleteFile, setConfirmDeleteFile] = useState<DriveStoredFileRecord | null>(null);
  const [pendingDriveRestore, setPendingDriveRestore] = useState<{
    file: DriveStoredFileRecord;
    parsed: ParsedUploadImport;
  } | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  useEffect(() => {
    return () => {
      if (preview?.objectUrl) {
        URL.revokeObjectURL(preview.objectUrl);
      }
    };
  }, [preview]);

  const closePreview = () => {
    if (preview?.objectUrl) {
      URL.revokeObjectURL(preview.objectUrl);
    }
    setPreview(null);
  };

  const handleSyncList = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction('sync');
    try {
      await onEnsureSession();
      const result = await listMyAppStorageFiles();
      setFolderId(result.folderId);
      const merged = mergeDriveFileRecords(driveFiles, result.files, result.folderId);
      onSaveDriveFiles(merged);
      setSuccessMsg(
        `Synced "${APP_STORAGE_FOLDER_NAME}" folder (${result.files.length} ${
          result.files.length === 1 ? 'file' : 'files'
        } in Google Drive).`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not list files from Google Drive.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (selected.length === 0) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction('upload');

    try {
      await onEnsureSession();
      let updatedList = [...driveFiles];

      for (const file of selected) {
        setUploadingName(file.name);
        setUploadProgress(0);
        const uploaded = await uploadFileToMyAppStorage(file, (pct) => {
          setUploadProgress(pct);
        });
        setFolderId(uploaded.folderId);
        updatedList = [
          uploaded,
          ...updatedList.filter((item) => item.driveFileId !== uploaded.driveFileId),
        ];
        onSaveDriveFiles(updatedList);
      }

      setSuccessMsg(
        selected.length === 1
          ? `Uploaded "${selected[0].name}" to "${APP_STORAGE_FOLDER_NAME}" in Google Drive.`
          : `Uploaded ${selected.length} files to "${APP_STORAGE_FOLDER_NAME}" in Google Drive.`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setBusyAction(null);
      setUploadProgress(null);
      setUploadingName(null);
    }
  };

  const handleOpenFile = async (record: DriveStoredFileRecord) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction('open');
    setActiveFileId(record.driveFileId);

    try {
      await onEnsureSession();
      const { blob, mimeType } = await retrieveFileFromMyAppStorage(record.driveFileId, {
        download: false,
      });
      const resolvedMime = mimeType || record.mimeType || 'application/octet-stream';
      const objectUrl = URL.createObjectURL(blob);

      let textContent: string | undefined;
      if (
        resolvedMime.startsWith('text/') ||
        resolvedMime.includes('json') ||
        resolvedMime.includes('xml') ||
        resolvedMime.includes('csv')
      ) {
        textContent = await blob.text();
      }

      if (preview?.objectUrl) {
        URL.revokeObjectURL(preview.objectUrl);
      }
      setPreview({
        record,
        objectUrl,
        mimeType: resolvedMime,
        textContent,
      });
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `Could not open "${record.name}" from Google Drive.`
      );
    } finally {
      setBusyAction(null);
      setActiveFileId(null);
    }
  };

  const handleDownloadFile = async (record: DriveStoredFileRecord) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction('open');
    setActiveFileId(record.driveFileId);

    try {
      await onEnsureSession();
      const { blob } = await retrieveFileFromMyAppStorage(record.driveFileId, {
        download: true,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = record.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setSuccessMsg(`Downloaded "${record.name}" from Google Drive.`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `Could not download "${record.name}" from Google Drive.`
      );
    } finally {
      setBusyAction(null);
      setActiveFileId(null);
    }
  };

  const handleRestoreJsonFromDrive = async (record: DriveStoredFileRecord) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setPendingDriveRestore(null);
    setBusyAction('restore');
    setActiveFileId(record.driveFileId);
    try {
      await onEnsureSession();
      const { blob } = await retrieveFileFromMyAppStorage(record.driveFileId, { download: false });
      const text = await blob.text();
      const parsed = await parseUploadedBackupJson(text);
      setPendingDriveRestore({ file: record, parsed });
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `Could not validate "${record.name}" for restoration.`
      );
    } finally {
      setBusyAction(null);
      setActiveFileId(null);
    }
  };

  const handleConfirmDriveRestore = () => {
    if (!pendingDriveRestore) return;
    const { parsed, file } = pendingDriveRestore;
    if (parsed.kind === 'full') {
      onImportStore(parsed.nextStore);
      setSuccessMsg(`Restored "${file.name}" into Everpages (${parsed.details}).`);
    } else {
      onApplyStorePatch(parsed.patch);
      setSuccessMsg(`Restored "${parsed.label}" from "${file.name}" (${parsed.details}).`);
    }
    setPendingDriveRestore(null);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteFile) return;
    const target = confirmDeleteFile;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction('delete');
    setActiveFileId(target.driveFileId);

    try {
      await onEnsureSession();
      await deleteFileFromMyAppStorage(target.driveFileId);
      onSaveDriveFiles(driveFiles.filter((f) => f.driveFileId !== target.driveFileId));
      if (preview?.record.driveFileId === target.driveFileId) {
        closePreview();
      }
      setConfirmDeleteFile(null);
      setSuccessMsg(`Deleted "${target.name}" from Google Drive and removed it from app storage.`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `Could not delete "${target.name}" from Google Drive.`
      );
    } finally {
      setBusyAction(null);
      setActiveFileId(null);
    }
  };

  return (
    <div className="pt-5 border-t border-[#633F34]/15 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#5B0435]" />
            <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
              Google Drive Folder: &ldquo;{APP_STORAGE_FOLDER_NAME}&rdquo;
            </h3>
          </div>
          <p className="text-xs text-[#633F34] leading-relaxed">
            Upload, retrieve, open, download, and delete photos, PDFs, documents, or keepsake files stored inside
            your dedicated Google Drive folder <strong>&ldquo;{APP_STORAGE_FOLDER_NAME}&rdquo;</strong>. File IDs
            and metadata remain saved in Everpages even after you sign out.
          </p>
          {folderId && (
            <p className="text-[11px] text-[#633F34]/80 font-mono">
              Drive Folder ID: {folderId}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-medium rounded-lg ${
              busyAction !== null ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>{busyAction === 'upload' ? 'Uploading…' : 'Upload File'}</span>
            <input
              type="file"
              multiple
              onChange={handleUploadFiles}
              disabled={busyAction !== null}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleSyncList}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'sync' ? 'animate-spin' : ''}`} />
            <span>{busyAction === 'sync' ? 'Listing…' : 'List Drive Files'}</span>
          </button>
        </div>
      </div>

      {uploadProgress !== null && (
        <div className="space-y-1.5 bg-[#FBF4EC] border border-[#633F34]/15 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5B0435]">
            <span className="truncate pr-3">
              Uploading {uploadingName ? `"${uploadingName}"` : 'file'} to {APP_STORAGE_FOLDER_NAME}…
            </span>
            <span className="tabular-nums shrink-0">{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#EEDCC5] overflow-hidden">
            <div
              className="h-full bg-[#5B0435] transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-[#A4524C]/12 border border-[#A4524C]/40 px-4 py-3 text-xs text-[#5B0435] space-y-2"
        >
          <p>{errorMsg}</p>
          {(!googleUser || !hasDriveToken) && (
            <button
              type="button"
              onClick={onReconnectClick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#EDA062]" />
              <span>{googleUser ? 'Reconnect Google Drive' : 'Connect Google Drive'}</span>
            </button>
          )}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl bg-[#FBF4EC] border border-[#EDA062]/45 px-4 py-3 text-xs text-[#5B0435] flex items-center gap-2">
          <Check className="w-4 h-4 text-[#A4524C] shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {pendingDriveRestore && (
        <div className="rounded-xl bg-[#FBF4EC] border-2 border-[#5B0435]/45 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B0435]">
            <ShieldCheck className="w-4 h-4 text-[#A4524C] shrink-0" />
            <span>
              Restore &ldquo;{pendingDriveRestore.parsed.label}&rdquo; from &ldquo;
              {pendingDriveRestore.file.name}&rdquo;?
            </span>
          </div>
          <p className="text-xs text-[#633F34]">
            <strong>Validated contents:</strong> {pendingDriveRestore.parsed.details} &bull;{' '}
            {new Date(pendingDriveRestore.parsed.createdAt).toLocaleString()}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConfirmDriveRestore}
              className="px-3.5 py-1.5 bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold rounded-lg cursor-pointer"
            >
              Confirm Restore into App
            </button>
            <button
              type="button"
              onClick={() => setPendingDriveRestore(null)}
              className="px-3.5 py-1.5 bg-[#EEDCC5] hover:bg-[#E0AE7F]/50 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {confirmDeleteFile && (
        <div className="rounded-xl bg-[#FBF4EC] border-2 border-[#A4524C]/55 p-4 space-y-3">
          <p className="text-xs font-semibold text-[#5B0435]">
            Delete &ldquo;{confirmDeleteFile.name}&rdquo; from Google Drive?
          </p>
          <p className="text-xs text-[#633F34]">
            This permanently deletes the file (Drive ID: {confirmDeleteFile.driveFileId}) from your Google Drive{' '}
            &ldquo;{APP_STORAGE_FOLDER_NAME}&rdquo; folder and removes its saved record from Everpages.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={busyAction === 'delete'}
              className="px-3.5 py-1.5 bg-[#A4524C] hover:bg-[#8E403A] text-[#FBF4EC] text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60"
            >
              {busyAction === 'delete' ? 'Deleting…' : 'Confirm Delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteFile(null)}
              disabled={busyAction === 'delete'}
              className="px-3.5 py-1.5 bg-[#EEDCC5] hover:bg-[#E0AE7F]/50 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {driveFiles.length === 0 ? (
        <div className="rounded-xl bg-[#FBF4EC] border border-[#633F34]/15 px-4 py-6 text-center space-y-1">
          <p className="text-xs font-medium text-[#5B0435]">No files saved in &ldquo;{APP_STORAGE_FOLDER_NAME}&rdquo; yet</p>
          <p className="text-xs text-[#633F34]/80">
            Click <strong>Upload File</strong> above to store a file in Google Drive, or <strong>List Drive Files</strong> to sync existing files.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#633F34]/18 bg-[#FBF4EC]/75 divide-y divide-[#633F34]/12 overflow-hidden">
          {driveFiles.map((file) => {
            const isRowBusy = activeFileId === file.driveFileId;
            return (
              <div
                key={file.driveFileId}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/60 hover:bg-[#FBF4EC] transition-colors"
              >
                <div className="min-w-0 flex items-start gap-2.5">
                  <div className="mt-0.5">{getFileCategoryIcon(file.mimeType)}</div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-[#5B0435] truncate">{file.name}</p>
                    <p className="text-[11px] text-[#633F34]/85 flex flex-wrap gap-x-2 gap-y-0.5 tabular-nums">
                      <span>{file.mimeType || 'application/octet-stream'}</span>
                      <span>&bull;</span>
                      <span>{formatDriveFileSize(file.size)}</span>
                      <span>&bull;</span>
                      <span>{new Date(file.uploadDate).toLocaleString()}</span>
                    </p>
                    <p className="text-[10px] text-[#633F34]/65 font-mono truncate">
                      ID: {file.driveFileId}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {(file.mimeType.includes('json') || file.name.toLowerCase().endsWith('.json')) && (
                    <button
                      type="button"
                      onClick={() => handleRestoreJsonFromDrive(file)}
                      disabled={busyAction !== null}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EDA062]/25 hover:bg-[#EDA062]/45 text-[#5B0435] border border-[#EDA062]/60 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isRowBusy && busyAction === 'restore' ? 'Checking…' : 'Restore'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenFile(file)}
                    disabled={busyAction !== null}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-[11px] font-medium cursor-pointer disabled:opacity-60"
                  >
                    <ExternalLink className="w-3 h-3 text-[#EDA062]" />
                    <span>{isRowBusy && busyAction === 'open' ? 'Opening…' : 'Open'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadFile(file)}
                    disabled={busyAction !== null}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-[11px] font-medium cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteFile(file)}
                    disabled={busyAction !== null}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5E6D4] hover:bg-[#A4524C] hover:text-[#FBF4EC] text-[#A4524C] text-[11px] font-medium cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App File Preview Modal retrieved from Google Drive via fileId */}
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-[#2C1810]/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${preview.record.name}`}
        >
          <div className="w-full max-w-3xl max-h-[88vh] bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#633F34]/15 flex items-center justify-between gap-3 bg-[#F5E6D4]">
              <div className="min-w-0">
                <h4 className="font-serif-display text-base font-semibold text-[#5B0435] truncate">
                  {preview.record.name}
                </h4>
                <p className="text-[11px] text-[#633F34]/85 tabular-nums">
                  {preview.mimeType} &bull; {formatDriveFileSize(preview.record.size)} &bull; Drive ID:{' '}
                  <span className="font-mono">{preview.record.driveFileId}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={preview.objectUrl}
                  download={preview.record.name}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5 text-[#EDA062]" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="Close file preview"
                  className="p-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-white/80 flex items-center justify-center min-h-[260px]">
              {preview.mimeType.startsWith('image/') ? (
                <img
                  src={preview.objectUrl}
                  alt={preview.record.name}
                  className="max-w-full max-h-[68vh] rounded-lg object-contain shadow-xs"
                />
              ) : preview.mimeType === 'application/pdf' ? (
                <iframe
                  src={preview.objectUrl}
                  title={preview.record.name}
                  className="w-full h-[68vh] rounded-lg border border-[#633F34]/15"
                />
              ) : preview.mimeType.startsWith('audio/') ? (
                <audio controls src={preview.objectUrl} className="w-full max-w-md" />
              ) : preview.mimeType.startsWith('video/') ? (
                <video controls src={preview.objectUrl} className="max-w-full max-h-[68vh] rounded-lg" />
              ) : preview.textContent !== undefined ? (
                <pre className="w-full max-h-[68vh] overflow-auto p-4 rounded-xl bg-[#FBF4EC] border border-[#633F34]/15 text-xs text-[#633F34] whitespace-pre-wrap font-mono">
                  {preview.textContent}
                </pre>
              ) : (
                <div className="text-center space-y-3 py-8">
                  <File className="w-10 h-10 text-[#A4524C] mx-auto" />
                  <p className="text-xs text-[#633F34]">
                    Inline preview isn&rsquo;t available for <strong>{preview.mimeType}</strong> files. Use the
                    Download button above to open it on your device.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
