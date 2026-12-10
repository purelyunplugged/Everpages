import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  HardDrive,
  Lock,
  LogIn,
  LogOut,
  RotateCcw,
  Shield,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AppSettings, EverpagesStore } from '../types/scrapbook';
import {
  estimateStorageUsage,
  exportStoreAsJson,
  validateImportedStore,
} from '../utils/storage';
import {
  backupEverpagesStoreToCloud,
  getFileDownloadUrl,
  isFirebaseConfigured,
  restoreEverpagesStoreFromCloud,
  signInWithGoogle,
  signOutFromGoogle,
  subscribeToAuthChanges,
  uploadPrivateFileToCloud,
} from '../utils/firebaseCloud';

interface SettingsViewProps {
  store: EverpagesStore;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportStore: (imported: EverpagesStore) => void;
  onResetSampleData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  store,
  onUpdateSettings,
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

  // Firebase Google Sign-In & Cloud Storage state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudBusy, setCloudBusy] = useState<'auth' | 'backup' | 'restore' | 'upload' | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudFileResult, setCloudFileResult] = useState<{
    filePath: string;
    downloadUrl: string;
    label: string;
  } | null>(null);
  const [copiedCloudUrl, setCopiedCloudUrl] = useState(false);
  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    estimateStorageUsage().then(setStorageEst);
  }, [store]);

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((user) => {
      setCloudUser(user);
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

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        const validated = validateImportedStore(parsed);
        if (!validated) {
          setStatusMessage('That file does not look like a valid Everpages backup JSON.');
          return;
        }
        onImportStore(validated);
        setStatusMessage(`Restored ${validated.books.length} books and ${validated.diaryEntries.length} diary entries.`);
      } catch {
        setStatusMessage('Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGoogleSignIn = async () => {
    setCloudError(null);
    setCloudBusy('auth');
    try {
      const signedInUser = await signInWithGoogle();
      setStatusMessage(`Signed in with Google as ${signedInUser.email || signedInUser.displayName || 'Keeper'}.`);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleGoogleSignOut = async () => {
    setCloudError(null);
    setCloudBusy('auth');
    try {
      await signOutFromGoogle();
      setCloudFileResult(null);
      setStatusMessage('Signed out of Google.');
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Could not sign out.');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleCloudBackup = async () => {
    setCloudError(null);
    setCloudBusy('backup');
    try {
      const res = await backupEverpagesStoreToCloud(store);
      setCloudFileResult({
        filePath: res.filePath,
        downloadUrl: res.downloadUrl,
        label: 'Latest Workspace Cloud Backup',
      });
      setStatusMessage('Everpages workspace backed up privately to Firebase Cloud Storage.');
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Cloud backup failed.');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleCloudRestore = async () => {
    setCloudError(null);
    setCloudBusy('restore');
    try {
      const res = await restoreEverpagesStoreFromCloud();
      onImportStore(res.store);
      setCloudFileResult({
        filePath: 'backups/everpages-workspace.json',
        downloadUrl: res.downloadUrl,
        label: 'Restored Cloud Backup',
      });
      setStatusMessage(
        `Restored ${res.store.books.length} books and ${res.store.diaryEntries.length} diary entries from Cloud Storage.`
      );
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Cloud restore failed.');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleCloudFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCloudError(null);
    setCloudBusy('upload');
    try {
      const uploaded = await uploadPrivateFileToCloud(file);
      const verifiedUrl = await getFileDownloadUrl(uploaded.fullPath);
      setCloudFileResult({
        filePath: uploaded.fullPath,
        downloadUrl: verifiedUrl,
        label: file.name,
      });
      setStatusMessage(`Uploaded “${file.name}” privately to Cloud Storage.`);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Cloud file upload failed.');
    } finally {
      setCloudBusy(null);
    }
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
          className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#720A45] cursor-pointer"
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
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#720A45] cursor-pointer"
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

      {/* Private Cloud Storage & Google Sign-In (Firebase) */}
      <section className="stationery-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-[#5B0435]" />
            <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
              Private Cloud Storage &amp; Google Sign-In
            </h2>
          </div>

          {cloudUser ? (
            <div className="flex items-center gap-2.5 bg-[#FBF4EC] border border-[#633F34]/20 rounded-xl px-3 py-1.5">
              {cloudUser.photoURL && (
                <img
                  src={cloudUser.photoURL}
                  alt={cloudUser.displayName || 'Google account'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover"
                />
              )}
              <div className="text-xs leading-tight">
                <p className="font-semibold text-[#5B0435]">
                  {cloudUser.displayName || 'Google User'}
                </p>
                {cloudUser.email && (
                  <p className="text-[#633F34]/80 text-[11px]">{cloudUser.email}</p>
                )}
              </div>
              <button
                type="button"
                onClick={handleGoogleSignOut}
                disabled={cloudBusy !== null}
                className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5E6D4] hover:bg-[#A4524C] hover:text-[#FBF4EC] text-xs font-medium text-[#633F34] cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={cloudBusy !== null || !firebaseReady}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] hover:bg-[#720A45] text-[#FBF4EC] text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-55"
            >
              <LogIn className="w-4 h-4 text-[#EDA062]" />
              <span>{cloudBusy === 'auth' ? 'Signing in…' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>

        <p className="text-xs text-[#633F34] leading-relaxed">
          Sign in with Google to back up your Everpages workspace and upload private keepsake files to Cloud Storage
          for Firebase (<span className="font-medium text-[#5B0435]">everpages-88119</span>). Files are stored
          under your personal account folder so your memories stay private across devices.
        </p>

        {!firebaseReady && (
          <div className="rounded-xl bg-[#FBF4EC] border border-[#A4524C]/35 p-4 text-xs text-[#633F34] space-y-1.5 leading-relaxed">
            <p className="font-semibold text-[#5B0435]">Firebase Console Keys Needed</p>
            <p>
              Replace <code className="text-[#5B0435]">YOUR_API_KEY_FROM_CONSOLE</code> and{' '}
              <code className="text-[#5B0435]">YOUR_APP_ID_FROM_CONSOLE</code> in{' '}
              <code className="text-[#5B0435]">src/utils/firebaseCloud.ts</code> (or add{' '}
              <code className="text-[#5B0435]">VITE_FIREBASE_API_KEY</code> and{' '}
              <code className="text-[#5B0435]">VITE_FIREBASE_APP_ID</code> in environment variables), and enable{' '}
              <strong>Google Sign-In</strong> plus your app domain in Firebase Authentication.
            </p>
          </div>
        )}

        {cloudError && (
          <div
            role="alert"
            className="rounded-xl bg-[#A4524C]/12 border border-[#A4524C]/40 px-4 py-3 text-xs text-[#5B0435]"
          >
            {cloudError}
          </div>
        )}

        {cloudUser && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCloudBackup}
              disabled={cloudBusy !== null}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] hover:bg-[#720A45] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
            >
              <CloudUpload className="w-4 h-4 text-[#EDA062]" />
              <span>{cloudBusy === 'backup' ? 'Backing up…' : 'Back up Workspace to Cloud'}</span>
            </button>

            <button
              type="button"
              onClick={handleCloudRestore}
              disabled={cloudBusy !== null}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
            >
              <CloudDownload className="w-4 h-4" />
              <span>{cloudBusy === 'restore' ? 'Restoring…' : 'Restore Backup from Cloud'}</span>
            </button>

            <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#FBF4EC] border border-[#633F34]/25 hover:border-[#5B0435] text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer">
              <Upload className="w-4 h-4 text-[#A4524C]" />
              <span>{cloudBusy === 'upload' ? 'Uploading…' : 'Upload File to Cloud'}</span>
              <input
                type="file"
                onChange={handleCloudFileUpload}
                disabled={cloudBusy !== null}
                className="hidden"
              />
            </label>
          </div>
        )}

        {cloudFileResult && (
          <div className="rounded-xl bg-[#FBF4EC] border border-[#633F34]/20 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#5B0435]">{cloudFileResult.label}</span>
              <span className="text-[11px] text-[#633F34]/80 truncate max-w-full">
                {cloudFileResult.filePath}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={cloudFileResult.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] font-medium hover:bg-[#720A45]"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#EDA062]" />
                <span>Download on Any Device</span>
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(cloudFileResult.downloadUrl).catch(() => {});
                  setCopiedCloudUrl(true);
                  setTimeout(() => setCopiedCloudUrl(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5E6D4] hover:bg-[#EDA062]/35 text-[#5B0435] font-medium cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedCloudUrl ? 'Copied Link' : 'Copy Secure Link'}</span>
              </button>
            </div>
          </div>
        )}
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
