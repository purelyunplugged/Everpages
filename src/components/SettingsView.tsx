import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  HardDrive,
  Lock,
  RotateCcw,
  Shield,
  Upload,
} from 'lucide-react';
import { AppSettings, EverpagesStore } from '../types/scrapbook';
import {
  estimateStorageUsage,
  exportStoreAsJson,
  validateImportedStore,
} from '../utils/storage';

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

  useEffect(() => {
    estimateStorageUsage().then(setStorageEst);
  }, [store]);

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
