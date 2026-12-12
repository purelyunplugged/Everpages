import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  HardDrive,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AppSettings, DriveStoredFileRecord, EverpagesStore } from '../types/scrapbook';
import { CustomizableBackupPanel } from './CustomizableBackupPanel';
import { GoogleDriveFileManager } from './GoogleDriveFileManager';
import {
  estimateStorageUsage,
  exportStoreAsJson,
  validateImportedStore,
} from '../utils/storage';
import {
  type DownloadedBackupPreview,
  type LastDriveBackupMeta,
  DriveAuthExpiredError,
  connectGoogleDriveAccount,
  disconnectGoogleDriveAccount,
  downloadBackupFromGoogleDrive,
  hasInMemoryDriveToken,
  initGoogleDriveAuth,
  loadLastDriveBackupMeta,
  uploadBackupToGoogleDrive,
} from '../utils/googleDriveBackup';

import {
  listMyAppStorageFiles,
  mergeDriveFileRecords,
} from '../utils/googleDriveFiles';
import { parseUploadedBackupJson } from '../utils/sectionBackup';

interface SettingsViewProps {
  store: EverpagesStore;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSaveDriveFiles: (files: DriveStoredFileRecord[]) => void;
  onApplyStorePatch: (patch: Partial<EverpagesStore>) => void;
  onImportStore: (imported: EverpagesStore) => void;
  onResetSampleData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  store,
  onUpdateSettings,
  onSaveDriveFiles,
  onApplyStorePatch,
  onImportStore,
  onResetSampleData,
}) => {
  const [storageEst, setStorageEst] = useState<{ usedMB: number; quotaMB: number } | null>(null);
  const [ownerName, setOwnerName] = useState(store.settings.ownerName);
  const [diaryPin, setDiaryPin] = useState(store.settings.diaryPin);
  const [diaryLockEnabled, setDiaryLockEnabled] = useState(store.settings.diaryLockEnabled);
  const [familyTreeEnabled, setFamilyTreeEnabled] = useState(store.settings.familyTreeEnabled ?? true);
  const [subtleSurprisesEnabled, setSubtleSurprisesEnabled] = useState(
    store.settings.subtleSurprisesEnabled ?? true
  );
  const [todaysCornerEnabled, setTodaysCornerEnabled] = useState(
    store.settings.todaysCornerEnabled ?? true
  );
  const [seasonalSuggestionEnabled, setSeasonalSuggestionEnabled] = useState(
    store.settings.seasonalSuggestionEnabled ?? true
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Google Drive Cloud Backup & Sync state
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasDriveToken, setHasDriveToken] = useState<boolean>(hasInMemoryDriveToken());
  const [driveBusy, setDriveBusy] = useState<'auth' | 'upload' | 'download' | null>(null);
  const [driveProgress, setDriveProgress] = useState<number | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveSuccess, setDriveSuccess] = useState<string | null>(null);
  const [lastBackupMeta, setLastBackupMeta] = useState<LastDriveBackupMeta | null>(() =>
    loadLastDriveBackupMeta()
  );
  const [pendingRestore, setPendingRestore] = useState<DownloadedBackupPreview | null>(null);

  useEffect(() => {
    estimateStorageUsage().then(setStorageEst);
  }, [store]);

  useEffect(() => {
    const unsubscribe = initGoogleDriveAuth(({ user, hasDriveAccessToken }) => {
      setGoogleUser(user);
      setHasDriveToken(hasDriveAccessToken);
    });
    return () => unsubscribe();
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ownerName: ownerName.trim() || 'Keeper',
      diaryPin: diaryPin.trim() || '1234',
      diaryLockEnabled,
      familyTreeEnabled,
      subtleSurprisesEnabled,
      todaysCornerEnabled,
      seasonalSuggestionEnabled,
    });
    setStatusMessage('Preferences saved.');
    setTimeout(() => setStatusMessage(null), 2200);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = await parseUploadedBackupJson(text);
      if (parsed.kind === 'full') {
        onImportStore(parsed.nextStore);
        setStatusMessage(
          `Restored full workspace (${parsed.details}).`
        );
      } else {
        onApplyStorePatch(parsed.patch);
        setStatusMessage(`Restored "${parsed.label}" (${parsed.details}).`);
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'That file does not look like a valid Everpages backup JSON.'
      );
    }
  };

  const handleConnectGoogle = async () => {
    setDriveError(null);
    setDriveSuccess(null);
    setDriveBusy('auth');
    try {
      const { user } = await connectGoogleDriveAccount();
      setGoogleUser(user);
      setHasDriveToken(true);
      try {
        const listed = await listMyAppStorageFiles();
        onSaveDriveFiles(mergeDriveFileRecords(store.driveFiles, listed.files, listed.folderId));
      } catch {
        // Non-blocking: Drive folder/list sync can also be triggered anytime from the file manager
      }
      setDriveSuccess(
        `Connected Google Drive (${user.email || user.displayName || 'Google User'}) with My App Storage & private backup access.`
      );
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setDriveBusy(null);
    }
  };

  const handleDisconnectGoogle = async () => {
    setDriveError(null);
    setDriveSuccess(null);
    setPendingRestore(null);
    setDriveBusy('auth');
    try {
      await disconnectGoogleDriveAccount();
      setGoogleUser(null);
      setHasDriveToken(false);
      setDriveSuccess('Disconnected Google account. Your local Everpages data remains safe on this device.');
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Could not disconnect Google account.');
    } finally {
      setDriveBusy(null);
    }
  };

  const ensureDriveSessionFromClick = async (): Promise<boolean> => {
    if (googleUser && hasDriveToken) return true;
    const { user } = await connectGoogleDriveAccount();
    setGoogleUser(user);
    setHasDriveToken(true);
    return true;
  };

  const handleUploadBackupToDrive = async () => {
    setDriveError(null);
    setDriveSuccess(null);
    setPendingRestore(null);
    setDriveBusy('upload');
    setDriveProgress(0);
    try {
      await ensureDriveSessionFromClick();
      const { envelope, meta } = await uploadBackupToGoogleDrive(store, (pct) => {
        setDriveProgress(pct);
      });
      setLastBackupMeta(meta);
      setDriveSuccess(
        `Backup uploaded to Google Drive (${envelope.summary.booksCount} books, ${envelope.summary.pagesCount} pages).`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setHasDriveToken(false);
      }
      setDriveError(err instanceof Error ? err.message : 'Could not upload backup to Google Drive.');
    } finally {
      setDriveBusy(null);
      setDriveProgress(null);
    }
  };

  const handleDownloadBackupFromDrive = async () => {
    setDriveError(null);
    setDriveSuccess(null);
    setPendingRestore(null);
    setDriveBusy('download');
    setDriveProgress(0);
    try {
      await ensureDriveSessionFromClick();
      const preview = await downloadBackupFromGoogleDrive(store, (pct) => {
        setDriveProgress(pct);
      });
      setPendingRestore(preview);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setHasDriveToken(false);
      }
      setDriveError(
        err instanceof Error ? err.message : 'Could not download backup from Google Drive.'
      );
    } finally {
      setDriveBusy(null);
      setDriveProgress(null);
    }
  };

  const handleConfirmRestoreBackup = () => {
    if (!pendingRestore) return;
    const validated = validateImportedStore(pendingRestore.envelope.data);
    if (!validated) {
      setDriveError('Downloaded backup failed final integrity check. Local data was preserved.');
      setPendingRestore(null);
      return;
    }
    onImportStore(validated);
    const { booksCount, pagesCount, diaryEntriesCount } = pendingRestore.envelope.summary;
    setPendingRestore(null);
    setDriveError(null);
    setDriveSuccess(
      `Restored backup from ${new Date(pendingRestore.envelope.createdAt).toLocaleString()} (${booksCount} books, ${pagesCount} pages, ${diaryEntriesCount} diary entries).`
    );
    setStatusMessage('Everpages workspace restored from Google Drive.');
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-4xl mx-auto w-full space-y-8">
      <header className="pb-6 border-b border-[#633F34]/18">
        <p className="text-xs font-medium text-[#A4524C]">Personal Workspace & Backups</p>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">Settings</h1>
      </header>

      {statusMessage && (
        <div className="px-4 py-3 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-[#EDA062]" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Personalization & Secret Diary PIN */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-[#5B0435]" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Keeper & Diary Lock</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#633F34] mb-1">Your Name</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#633F34] mb-1">Secret Diary PIN</label>
            <input
              type="text"
              value={diaryPin}
              onChange={(e) => setDiaryPin(e.target.value)}
              placeholder="4 digits"
              className="w-full px-3.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm tabular-nums"
            />
          </div>
        </div>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={diaryLockEnabled}
            onChange={(e) => setDiaryLockEnabled(e.target.checked)}
            className="mt-1 accent-[#5B0435]"
          />
          <span className="text-xs text-[#633F34] leading-relaxed">
            Require PIN when opening the Secret Diary tab. Note: client-side PIN locks provide local convenience
            privacy on shared screens, not cryptographic encryption or multi-user authentication.
          </span>
        </label>

        <div className="pt-2 border-t border-[#633F34]/15 space-y-2.5">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={familyTreeEnabled}
              onChange={(e) => setFamilyTreeEnabled(e.target.checked)}
              className="accent-[#5B0435]"
            />
            <span className="text-xs text-[#633F34]">
              Show <strong>Family Memory Tree</strong> in sidebar (kept private on your device by default)
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={todaysCornerEnabled}
              onChange={(e) => setTodaysCornerEnabled(e.target.checked)}
              className="accent-[#5B0435]"
            />
            <span className="text-xs text-[#633F34]">
              Show <strong>Today’s Little Corner</strong> discovery collage on Home
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={seasonalSuggestionEnabled}
              onChange={(e) => setSeasonalSuggestionEnabled(e.target.checked)}
              className="accent-[#5B0435]"
            />
            <span className="text-xs text-[#633F34]">
              Show <strong>Living Seasons</strong> collection bar on Home
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={subtleSurprisesEnabled}
              onChange={(e) => setSubtleSurprisesEnabled(e.target.checked)}
              className="accent-[#5B0435]"
            />
            <span className="text-xs text-[#633F34]">
              Show daily memory prompt and upcoming birthday notes
            </span>
          </label>
        </div>

        <button
          type="submit"
          className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
        >
          Save Preferences
        </button>
      </form>

      {/* Local Storage & JSON Backup */}
      <section className="stationery-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-[#A4524C]" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Local Storage & Backups</h2>
        </div>

        <div className="text-xs text-[#633F34] space-y-2 leading-relaxed">
          <p>
            Everpages saves your books, pages, uploaded photos, diary entries, and contributions automatically in your
            browser’s local IndexedDB storage.
          </p>
          <p className="text-[#A4524C]">
            <strong>Important limitation:</strong> Browser storage stays strictly on this device and browser profile.
            Clearing site data or switching browsers will not carry your books over unless you export a JSON backup
            below.
          </p>
          {storageEst && (
            <p className="tabular-nums font-medium text-[#5B0435]">
              Browser storage used: {storageEst.usedMB} MB (approx. {storageEst.quotaMB} MB available)
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => exportStoreAsJson(store)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#EDA062]" />
            <span>Export Full JSON Backup</span>
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Import JSON Backup</span>
            <input type="file" accept="application/json,.json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
      </section>

      {/* Per-section & All-in-one Upload / Download for Every Customizable Feature */}
      <CustomizableBackupPanel
        store={store}
        onImportStore={onImportStore}
        onApplyStorePatch={onApplyStorePatch}
        onSaveDriveFiles={onSaveDriveFiles}
        onEnsureDriveSession={ensureDriveSessionFromClick}
        onDriveTokenExpired={() => setHasDriveToken(false)}
      />

      {/* Google Drive Cloud Backup & Sync */}
      <section className="stationery-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[#5B0435]" />
              <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
                Google Drive Cloud Backup &amp; Sync
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  googleUser && hasDriveToken
                    ? 'bg-[#EDA062]'
                    : googleUser
                      ? 'bg-[#E0AE7F]'
                      : 'bg-[#633F34]/35'
                }`}
              />
              <span className="text-[#633F34]">
                {googleUser && hasDriveToken
                  ? 'Connected to Google Drive ("My App Storage" & Private Backup)'
                  : googleUser
                    ? 'Google account signed in — reconnect to refresh Google Drive access'
                    : 'Not connected'}
              </span>
            </div>
          </div>

          {googleUser ? (
            <div className="flex flex-wrap items-center gap-2 bg-[#FBF4EC] border border-[#633F34]/20 rounded-xl px-3 py-1.5">
              {googleUser.photoURL && (
                <img
                  src={googleUser.photoURL}
                  alt={googleUser.displayName || 'Google account'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover"
                />
              )}
              <div className="text-xs leading-tight">
                <p className="font-semibold text-[#5B0435]">
                  {googleUser.displayName || 'Google Account'}
                </p>
                {googleUser.email && (
                  <p className="text-[#633F34]/80 text-[11px]">{googleUser.email}</p>
                )}
              </div>
              {!hasDriveToken && (
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  disabled={driveBusy !== null}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-medium cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  <RefreshCw className="w-3 h-3 text-[#EDA062]" />
                  <span>Reconnect Drive</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDisconnectGoogle}
                disabled={driveBusy !== null}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5E6D4] hover:bg-[#A4524C] hover:text-[#FBF4EC] text-xs font-medium text-[#633F34] cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect Google Account</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleConnectGoogle}
              disabled={driveBusy !== null}
              className="inline-flex items-center gap-2.5 px-4 py-2 bg-white hover:bg-[#FBF4EC] text-[#3C4043] border border-[#633F34]/25 rounded-lg text-xs font-semibold shadow-xs cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{driveBusy === 'auth' ? 'Connecting…' : 'Connect Google Drive'}</span>
            </button>
          )}
        </div>

        <p className="text-xs text-[#633F34] leading-relaxed">
          Back up your complete Everpages workspace—including scrapbooks, photos, diary entries, Champagne Promises,
          Recipe Book, keepsakes, constellations, music memories, and preferences—into your Google account’s private{' '}
          <strong>App Data folder</strong> so you can sync across your iPhones and iPads. Only Everpages can read
          this hidden backup.
        </p>

        {(!googleUser || !hasDriveToken) && (
          <p className="text-[11px] text-[#633F34]/85 bg-[#FBF4EC] border border-[#633F34]/15 rounded-xl px-3.5 py-2.5 leading-relaxed">
            <strong>Seeing &ldquo;Access blocked (Error 403)&rdquo;?</strong> Everpages does not use Firebase Storage
            or a Firebase database—Google Sign-In only uses this app&rsquo;s AI Studio project handler (
            <code className="font-mono">gen-lang-client-0401844785</code>) while the Google app is in{' '}
            <strong>Testing</strong> mode. Add the Gmail address you sign in with under{' '}
            <strong>Google Cloud Console &rarr; Google Auth Platform &rarr; Audience &rarr; Test users</strong>.
          </p>
        )}

        <div className="text-xs text-[#633F34] bg-[#FBF4EC] border border-[#633F34]/15 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Last successful Google Drive backup:</strong>{' '}
            {lastBackupMeta
              ? `${new Date(lastBackupMeta.lastBackupAt).toLocaleString()} (${lastBackupMeta.booksCount} books, ${lastBackupMeta.pagesCount} pages)`
              : 'No backup uploaded from this browser yet'}
          </span>
        </div>

        {driveProgress !== null && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#5B0435] font-medium">
              <span>
                {driveBusy === 'upload'
                  ? 'Uploading validated backup to Google Drive…'
                  : 'Downloading & verifying backup from Google Drive…'}
              </span>
              <span className="tabular-nums">{driveProgress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EEDCC5] overflow-hidden">
              <div
                className="h-full bg-[#5B0435] transition-all duration-200"
                style={{ width: `${driveProgress}%` }}
              />
            </div>
          </div>
        )}

        {driveError && (
          <div
            role="alert"
            className="rounded-xl bg-[#A4524C]/12 border border-[#A4524C]/40 px-4 py-3 text-xs text-[#5B0435] space-y-2"
          >
            <p>{driveError}</p>
            {googleUser && !hasDriveToken && (
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={driveBusy !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-medium cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#EDA062]" />
                <span>Reconnect Google Drive</span>
              </button>
            )}
          </div>
        )}

        {driveSuccess && (
          <div className="rounded-xl bg-[#FBF4EC] border border-[#EDA062]/45 px-4 py-3 text-xs text-[#5B0435] flex items-center gap-2">
            <Check className="w-4 h-4 text-[#A4524C] shrink-0" />
            <span>{driveSuccess}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleUploadBackupToDrive}
            disabled={driveBusy !== null}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
          >
            <CloudUpload className="w-4 h-4 text-[#EDA062]" />
            <span>
              {driveBusy === 'upload' ? 'Uploading Backup…' : 'Upload Backup to Google Drive'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBackupFromDrive}
            disabled={driveBusy !== null}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
          >
            <CloudDownload className="w-4 h-4" />
            <span>
              {driveBusy === 'download' ? 'Downloading Backup…' : 'Download Backup from Google Drive'}
            </span>
          </button>
        </div>

        {/* Verified Restore Confirmation Dialog */}
        {pendingRestore && (
          <div className="rounded-2xl bg-[#FBF4EC] border-2 border-[#5B0435]/35 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#5B0435] font-serif-display text-lg font-semibold">
                  <ShieldCheck className="w-5 h-5 text-[#A4524C] shrink-0" />
                  <span>Confirm Google Drive Restore</span>
                </div>
                <p className="text-xs text-[#633F34]">
                  This backup passed version and SHA-256 integrity verification. Replacing local data will overwrite
                  the workspace currently stored on this device.
                </p>
              </div>
            </div>

            {pendingRestore.isOlderThanLocal && (
              <div className="rounded-xl bg-[#EDA062]/25 border border-[#A4524C]/45 px-3.5 py-2.5 text-xs text-[#5B0435] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#A4524C] shrink-0 mt-0.5" />
                <span>
                  <strong>Older backup warning:</strong> This Google Drive backup was created at{' '}
                  {new Date(pendingRestore.envelope.createdAt).toLocaleString()}, which is older than your latest
                  local changes ({new Date(store.lastSavedAt).toLocaleString()}).
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#633F34] bg-white/75 rounded-xl p-3.5 border border-[#633F34]/12">
              <p>
                <strong>Created:</strong>{' '}
                {new Date(pendingRestore.envelope.createdAt).toLocaleString()}
              </p>
              <p>
                <strong>Source device:</strong> {pendingRestore.envelope.deviceLabel}
              </p>
              <p>
                <strong>Backup version:</strong> v{pendingRestore.envelope.backupVersion} (App{' '}
                {pendingRestore.envelope.appVersion})
              </p>
              <p className="sm:col-span-2">
                <strong>Contents:</strong> {pendingRestore.envelope.summary.booksCount} books (
                {pendingRestore.envelope.summary.pagesCount} pages),{' '}
                {pendingRestore.envelope.summary.memoryJarCount ??
                  pendingRestore.envelope.data.memoryJar.length}{' '}
                memory jar notes,{' '}
                {(pendingRestore.envelope.summary.futureLettersCount ??
                  pendingRestore.envelope.data.futureLetters.length) +
                  (pendingRestore.envelope.summary.openWhenCount ??
                    pendingRestore.envelope.data.openWhenNotes.length) +
                  (pendingRestore.envelope.summary.unsentLettersCount ??
                    pendingRestore.envelope.data.unsentLetters.length)}{' '}
                letters &amp; envelopes,{' '}
                {pendingRestore.envelope.summary.keepsakesCount} keepsakes,{' '}
                {pendingRestore.envelope.summary.champagneGoalsCount} champagne promises (
                {pendingRestore.envelope.summary.champagneLettersCount ??
                  pendingRestore.envelope.data.champagnePromises.futureLetters.length}{' '}
                letters), {pendingRestore.envelope.summary.diaryEntriesCount} diary entries,{' '}
                {pendingRestore.envelope.summary.recipesCount} recipes,{' '}
                {pendingRestore.envelope.summary.readingBooksCount ??
                  pendingRestore.envelope.data.readingBooks.length}{' '}
                reading room books,{' '}
                {pendingRestore.envelope.summary.musicMemoriesCount} music memories &amp; all studio customizations
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleConfirmRestoreBackup}
                className="px-4 py-2 bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Confirm &amp; Replace Local Data
              </button>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-4 py-2 bg-[#F5E6D4] hover:bg-[#E0AE7F]/45 text-[#633F34] text-xs font-medium rounded-lg cursor-pointer"
              >
                Cancel (Keep Local Data)
              </button>
            </div>
          </div>
        )}

        <GoogleDriveFileManager
          driveFiles={store.driveFiles}
          onSaveDriveFiles={onSaveDriveFiles}
          onImportStore={onImportStore}
          onApplyStorePatch={onApplyStorePatch}
          googleUser={googleUser}
          hasDriveToken={hasDriveToken}
          onEnsureSession={ensureDriveSessionFromClick}
          onTokenExpired={() => setHasDriveToken(false)}
          onReconnectClick={handleConnectGoogle}
        />
      </section>

      {/* Privacy & Future Sync Readiness */}
      <section className="stationery-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#5B0435]" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Privacy Architecture</h2>
        </div>
        <p className="text-xs text-[#633F34] leading-relaxed">
          Every book and individual page stores an explicit visibility level (Private, Shared, Collaborative, or Public
          link). Private pages are automatically filtered out of Guest/Public Reading Mode previews and Share-Safe PDF
          exports. Multi-user access enforcement requires connecting a real authenticated backend in a future version.
        </p>

        <div className="pt-3 border-t border-[#633F34]/15">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#A4524C] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore default example books</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#A4524C]">Replace current workspace with the 6 starter books?</span>
              <button
                onClick={() => {
                  onResetSampleData();
                  setConfirmReset(false);
                  setStatusMessage('Starter books restored.');
                }}
                className="px-3 py-1 bg-[#A4524C] text-[#FBF4EC] text-xs rounded-lg cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="text-xs text-[#633F34] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
