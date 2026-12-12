import React, { useMemo, useState } from 'react';
import {
  Check,
  CloudUpload,
  Download,
  Layers,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { DriveStoredFileRecord, EverpagesStore } from '../types/scrapbook';
import { DriveAuthExpiredError } from '../utils/googleDriveBackup';
import { APP_STORAGE_FOLDER_NAME, uploadFileToMyAppStorage } from '../utils/googleDriveFiles';
import {
  CUSTOMIZABLE_SECTIONS,
  type CustomizableSectionDescriptor,
  type CustomizableSectionKey,
  type ParsedUploadImport,
  buildFullWorkspaceFile,
  buildSectionBackupFile,
  parseUploadedBackupJson,
  triggerJsonFileDownload,
} from '../utils/sectionBackup';

interface CustomizableBackupPanelProps {
  store: EverpagesStore;
  onImportStore: (imported: EverpagesStore) => void;
  onApplyStorePatch: (patch: Partial<EverpagesStore>) => void;
  onSaveDriveFiles: (files: DriveStoredFileRecord[]) => void;
  onEnsureDriveSession: () => Promise<boolean>;
  onDriveTokenExpired: () => void;
}

export const CustomizableBackupPanel: React.FC<CustomizableBackupPanelProps> = ({
  store,
  onImportStore,
  onApplyStorePatch,
  onSaveDriveFiles,
  onEnsureDriveSession,
  onDriveTokenExpired,
}) => {
  const [filterText, setFilterText] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<ParsedUploadImport | null>(null);

  const filteredSections = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return CUSTOMIZABLE_SECTIONS;
    return CUSTOMIZABLE_SECTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.filenameSlug.includes(q)
    );
  }, [filterText]);

  const handleDownloadFull = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyKey('full-download');
    try {
      const { filename, serializedJson } = await buildFullWorkspaceFile(store);
      triggerJsonFileDownload(filename, serializedJson);
      setSuccessMsg(`Downloaded complete workspace backup (${filename}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not download full backup.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveFullToDrive = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyKey('full-drive');
    setUploadProgress(0);
    try {
      await onEnsureDriveSession();
      const { filename, serializedJson } = await buildFullWorkspaceFile(store);
      const file = new File([serializedJson], filename, { type: 'application/json' });
      const uploaded = await uploadFileToMyAppStorage(file, setUploadProgress);
      const nextFiles = [
        uploaded,
        ...store.driveFiles.filter((f) => f.driveFileId !== uploaded.driveFileId),
      ];
      onSaveDriveFiles(nextFiles);
      setSuccessMsg(
        `Uploaded complete Everpages workspace ("${filename}") to "${APP_STORAGE_FOLDER_NAME}" in Google Drive.`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onDriveTokenExpired();
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not upload workspace to Google Drive.'
      );
    } finally {
      setBusyKey(null);
      setUploadProgress(null);
    }
  };

  const handleDownloadSection = async (desc: CustomizableSectionDescriptor) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyKey(`dl-${desc.key}`);
    try {
      const { filename, serializedJson } = await buildSectionBackupFile(store, desc.key);
      triggerJsonFileDownload(filename, serializedJson);
      setSuccessMsg(`Downloaded ${desc.label} (${filename}).`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Could not download ${desc.label}.`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleUploadSectionToDrive = async (desc: CustomizableSectionDescriptor) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyKey(`drive-${desc.key}`);
    setUploadProgress(0);
    try {
      await onEnsureDriveSession();
      const { filename, serializedJson } = await buildSectionBackupFile(store, desc.key);
      const file = new File([serializedJson], filename, { type: 'application/json' });
      const uploaded = await uploadFileToMyAppStorage(file, setUploadProgress);
      const nextFiles = [
        uploaded,
        ...store.driveFiles.filter((f) => f.driveFileId !== uploaded.driveFileId),
      ];
      onSaveDriveFiles(nextFiles);
      setSuccessMsg(
        `Saved ${desc.label} ("${filename}") to "${APP_STORAGE_FOLDER_NAME}" in Google Drive.`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onDriveTokenExpired();
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `Could not upload ${desc.label} to Google Drive.`
      );
    } finally {
      setBusyKey(null);
      setUploadProgress(null);
    }
  };

  const handleFileChosen = async (
    e: React.ChangeEvent<HTMLInputElement>,
    expectedSectionKey?: CustomizableSectionKey
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setPendingImport(null);
    setBusyKey(expectedSectionKey ? `ul-${expectedSectionKey}` : 'full-upload');

    try {
      const text = await file.text();
      const parsed = await parseUploadedBackupJson(text, expectedSectionKey);
      setPendingImport(parsed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Selected file could not be validated.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    if (pendingImport.kind === 'full') {
      onImportStore(pendingImport.nextStore);
      setSuccessMsg(`Restored ${pendingImport.label} (${pendingImport.details}).`);
    } else {
      onApplyStorePatch(pendingImport.patch);
      setSuccessMsg(`Updated "${pendingImport.label}" (${pendingImport.details}).`);
    }
    setPendingImport(null);
  };

  return (
    <section className="stationery-card rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#5B0435]" />
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              All Customizable Data &mdash; Upload &amp; Download
            </h2>
          </div>
          <p className="text-xs text-[#633F34] leading-relaxed max-w-2xl">
            Every customizable part of Everpages&mdash;Scrapbooks, Memory Jar, Future Letters, Open When...
            envelopes, Unsent Letters, Keepsake Drawer, Champagne Promises, Secret Diary, Reading Room, Recipe Book,
            Moodboards, Secret Museum, Tiny Traditions, Observatory, Memory Map, Family Tree, Everpages Radio,
            custom palettes, design presets, and preferences&mdash;can be downloaded or uploaded individually or all
            together, either as a file or directly into your Google Drive{' '}
            <strong>&ldquo;{APP_STORAGE_FOLDER_NAME}&rdquo;</strong> folder.
          </p>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-[#633F34]/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter sections…"
            aria-label="Filter customizable sections"
            className="w-full pl-8 pr-3 py-1.5 bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg text-xs text-[#633F34] focus:outline-none focus:border-[#5B0435]"
          />
        </div>
      </div>

      {/* All-in-one snapshot actions */}
      <div className="rounded-xl bg-[#FBF4EC] border border-[#633F34]/18 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-[#5B0435]">
            Complete Workspace Snapshot (All {CUSTOMIZABLE_SECTIONS.length} Sections + Settings)
          </p>
          <p className="text-[11px] text-[#633F34]/85">
            Download or upload everything in one checksum-verified file, or save a snapshot copy to Google Drive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadFull}
            disabled={busyKey !== null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#EDA062]" />
            <span>Download All</span>
          </button>

          <label
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-medium rounded-lg ${
              busyKey !== null ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload All</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => handleFileChosen(e)}
              disabled={busyKey !== null}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleSaveFullToDrive}
            disabled={busyKey !== null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#F5E6D4] text-[#5B0435] border border-[#633F34]/25 text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
          >
            <CloudUpload className="w-3.5 h-3.5 text-[#5B0435]" />
            <span>Save All to Drive</span>
          </button>
        </div>
      </div>

      {uploadProgress !== null && (
        <div className="space-y-1.5 bg-[#FBF4EC] border border-[#633F34]/15 rounded-xl p-3">
          <div className="flex items-center justify-between text-xs font-medium text-[#5B0435]">
            <span>Uploading to Google Drive &ldquo;{APP_STORAGE_FOLDER_NAME}&rdquo;…</span>
            <span className="tabular-nums">{uploadProgress}%</span>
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
          className="rounded-xl bg-[#A4524C]/12 border border-[#A4524C]/40 px-4 py-3 text-xs text-[#5B0435]"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl bg-[#FBF4EC] border border-[#EDA062]/45 px-4 py-3 text-xs text-[#5B0435] flex items-center gap-2">
          <Check className="w-4 h-4 text-[#A4524C] shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {pendingImport && (
        <div className="rounded-2xl bg-[#FBF4EC] border-2 border-[#5B0435]/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-[#5B0435] font-serif-display text-base font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#A4524C] shrink-0" />
            <span>
              Confirm Upload:{' '}
              {pendingImport.kind === 'full'
                ? 'Replace Complete Workspace'
                : `Replace "${pendingImport.label}"`}
            </span>
          </div>
          <p className="text-xs text-[#633F34]">
            {pendingImport.kind === 'full'
              ? 'This validated backup will replace your entire local Everpages workspace.'
              : `This validated file will update only "${pendingImport.label}" while keeping every other section untouched.`}
          </p>
          <div className="text-xs text-[#633F34] bg-white/80 rounded-xl px-3.5 py-2.5 border border-[#633F34]/12 space-y-1">
            <p>
              <strong>Contents:</strong> {pendingImport.details}
            </p>
            <p>
              <strong>File timestamp:</strong> {new Date(pendingImport.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConfirmImport}
              className="px-3.5 py-1.5 bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold rounded-lg cursor-pointer"
            >
              Confirm &amp; Apply Upload
            </button>
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              className="px-3.5 py-1.5 bg-[#EEDCC5] hover:bg-[#E0AE7F]/50 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* All customizable sections grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredSections.map((section) => (
          <div
            key={section.key}
            className="rounded-xl bg-[#FBF4EC]/85 border border-[#633F34]/16 p-3.5 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#5B0435]">{section.label}</h3>
                <span className="text-[11px] font-medium text-[#A4524C] tabular-nums shrink-0">
                  {section.getCountLabel(store)}
                </span>
              </div>
              <p className="text-[11px] text-[#633F34]/85 leading-snug">{section.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleDownloadSection(section)}
                disabled={busyKey !== null}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-[11px] font-medium cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3 h-3 text-[#EDA062]" />
                <span>Download</span>
              </button>

              <label
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-[11px] font-medium ${
                  busyKey !== null ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                }`}
              >
                <Upload className="w-3 h-3" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => handleFileChosen(e, section.key)}
                  disabled={busyKey !== null}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => handleUploadSectionToDrive(section)}
                disabled={busyKey !== null}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#F5E6D4] text-[#5B0435] border border-[#633F34]/20 text-[11px] font-medium cursor-pointer disabled:opacity-60"
              >
                <CloudUpload className="w-3 h-3" />
                <span>Save to Drive</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
