import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Eye,
  HeartHandshake,
  ImagePlus,
  Lock,
  MailOpen,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  OpenWhenEnvelope,
  OpenWhenEnvelopeStyle,
  PrivacyLevel,
} from '../types/scrapbook';
import {
  PALETTE_ACCENT_SWATCHES,
  PALETTE_PAPER_SWATCHES,
  isColorDark,
} from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface OpenWhenViewProps {
  envelopes: OpenWhenEnvelope[];
  onSaveEnvelopes: (notes: OpenWhenEnvelope[]) => void;
}

const PRESET_INSTRUCTIONS = [
  'Open when you are sad',
  'Open on your birthday',
  'Open when you miss me',
  'Open when you need encouragement',
  'Open when you want to remember this day',
  'Open when you need a laugh',
];

const ENVELOPE_STYLES: Array<{
  id: OpenWhenEnvelopeStyle;
  label: string;
  defaultColor: string;
}> = [
  { id: 'vintage-parchment', label: 'Vintage Parchment', defaultColor: '#F3E2CE' },
  { id: 'pressed-botanical', label: 'Pressed Botanical', defaultColor: '#ECE4D2' },
  { id: 'crimson-ribbon', label: 'Crimson Ribbon', defaultColor: '#F7E9D7' },
  { id: 'airmail-stripe', label: 'Airmail Border', defaultColor: '#FBF4EC' },
  { id: 'linen-keepsake', label: 'Linen Keepsake', defaultColor: '#EFE3D3' },
];

const ENVELOPE_COLORS = PALETTE_PAPER_SWATCHES;
const SEAL_COLORS = PALETTE_ACCENT_SWATCHES;

function isEnvelopeUnlocked(env: OpenWhenEnvelope): boolean {
  if (!env.unlockDateISO) return true;
  const today = new Date().toISOString().slice(0, 10);
  return env.unlockDateISO <= today;
}

function daysUntilDate(dateISO: string): number {
  const target = new Date(dateISO + 'T00:00:00');
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00');
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

export const OpenWhenView: React.FC<OpenWhenViewProps> = ({
  envelopes,
  onSaveEnvelopes,
}) => {
  const [viewMode, setViewMode] = useState<'owner' | 'shared-preview'>('owner');
  const [filterMode, setFilterMode] = useState<'all' | 'ready' | 'dated' | 'opened'>('all');
  const [composeOpen, setComposeOpen] = useState(false);
  const [readingEnv, setReadingEnv] = useState<OpenWhenEnvelope | null>(null);
  const [unfolding, setUnfolding] = useState(false);
  const [sealedToast, setSealedToast] = useState<string | null>(null);

  // Composer state
  const [instruction, setInstruction] = useState(PRESET_INSTRUCTIONS[0]);
  const [recipientName, setRecipientName] = useState('You');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [envelopeStyle, setEnvelopeStyle] = useState<OpenWhenEnvelopeStyle>('pressed-botanical');
  const [envelopeColor, setEnvelopeColor] = useState('#ECE4D2');
  const [sealColor, setSealColor] = useState('#5B0435');
  const [unlockDateISO, setUnlockDateISO] = useState('');
  const [privacy, setPrivacy] = useState<PrivacyLevel>('private');

  const visibleEnvelopes = useMemo(() => {
    return envelopes.filter((env) => {
      if (viewMode === 'shared-preview' && env.privacy === 'private') return false;
      const unlocked = isEnvelopeUnlocked(env);
      if (filterMode === 'ready') return unlocked && !env.openedAt;
      if (filterMode === 'dated') return Boolean(env.unlockDateISO && !unlocked);
      if (filterMode === 'opened') return Boolean(env.openedAt);
      return true;
    });
  }, [envelopes, viewMode, filterMode]);

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: string[] = [];
    for (const file of Array.from(files).slice(0, 3)) {
      const dataUrl = await readAndOptimizeImageFile(file, 900);
      added.push(dataUrl);
    }
    setPhotos((prev) => [...prev, ...added].slice(0, 4));
    e.target.value = '';
  };

  const handleSealNewEnvelope = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim() || !message.trim()) return;
    const created: OpenWhenEnvelope = {
      id: `ow_${Date.now()}`,
      instruction: instruction.trim(),
      recipientName: recipientName.trim() || 'You',
      senderName: senderName.trim() || undefined,
      message: message.trim(),
      photos,
      envelopeStyle,
      envelopeColor,
      sealColor,
      unlockDateISO: unlockDateISO || undefined,
      privacy,
      createdAt: new Date().toISOString(),
    };
    onSaveEnvelopes([created, ...envelopes]);
    setMessage('');
    setPhotos([]);
    setUnlockDateISO('');
    setComposeOpen(false);
    setSealedToast('Tucked safely into your memories.');
    window.setTimeout(() => setSealedToast(null), 3500);
  };

  const handleOpenEnvelope = (env: OpenWhenEnvelope) => {
    if (!isEnvelopeUnlocked(env)) {
      const days = env.unlockDateISO ? daysUntilDate(env.unlockDateISO) : 0;
      setSealedToast(
        `This wax seal rests until ${env.unlockDateISO} (${days} day${days === 1 ? '' : 's'} remaining).`
      );
      window.setTimeout(() => setSealedToast(null), 4000);
      return;
    }
    let updated = env;
    if (!env.openedAt && viewMode === 'owner') {
      updated = { ...env, openedAt: new Date().toISOString() };
      onSaveEnvelopes(envelopes.map((item) => (item.id === env.id ? updated : item)));
    }
    setUnfolding(true);
    setReadingEnv(updated);
    window.setTimeout(() => setUnfolding(false), 450);
  };

  const handleDeleteEnvelope = (id: string) => {
    onSaveEnvelopes(envelopes.filter((item) => item.id !== id));
    if (readingEnv?.id === id) setReadingEnv(null);
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-7">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#633F34]/15">
        <div>
          <p className="text-xs font-medium text-[#A4524C]">Sealed Messages for the Right Moment</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Open When...
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2 max-w-2xl">
            Leave sealed letters for tender moments, rainy evenings, birthdays, or days when someone needs your voice nearby.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-[#EEDCC5] p-1 border border-[#633F34]/15 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('owner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                viewMode === 'owner'
                  ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                  : 'text-[#633F34] hover:text-[#5B0435]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Owner View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('shared-preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                viewMode === 'shared-preview'
                  ? 'bg-[#5B0435] text-[#FBF4EC] shadow-xs'
                  : 'text-[#633F34] hover:text-[#5B0435]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Shared Preview</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-xl hover:bg-[#49032B] cursor-pointer shadow-sm whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#EDA062]" />
            <span>Seal an Envelope</span>
          </button>
        </div>
      </header>

      {/* Filter & Toast Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Envelopes' },
              { id: 'ready', label: 'Ready to Break Seal' },
              { id: 'dated', label: 'Date-Locked' },
              { id: 'opened', label: 'Already Opened' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {viewMode === 'shared-preview' && (
          <p className="text-xs text-[#A4524C] flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            <span>Previewing shared envelopes only (private envelopes remain hidden).</span>
          </p>
        )}
      </div>

      {sealedToast && (
        <div className="px-4 py-3 rounded-xl bg-[#EEDCC5] border border-[#A4524C]/30 text-xs text-[#5B0435] flex items-center gap-2 shadow-xs">
          <Sparkles className="w-4 h-4 text-[#A4524C] shrink-0" />
          <span>{sealedToast}</span>
        </div>
      )}

      {visibleEnvelopes.length === 0 ? (
        <div className="stationery-card rounded-2xl p-12 text-center max-w-lg mx-auto">
          <HeartHandshake className="w-10 h-10 text-[#A4524C] mx-auto mb-3 opacity-80" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            Some words are still waiting to be written.
          </h2>
          <p className="text-sm text-[#633F34]/80 mt-2 mb-5">
            {viewMode === 'shared-preview'
              ? 'No envelopes are marked as shared yet. Mark an envelope as shared when sealing it to preview it here.'
              : 'Seal an envelope for a rainy day, a milestone birthday, or someone you love.'}
          </p>
          {viewMode === 'owner' && (
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg hover:bg-[#49032B] cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#EDA062]" />
              <span>Write Your First Envelope</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {visibleEnvelopes.map((env) => {
            const unlocked = isEnvelopeUnlocked(env);
            const daysLeft = env.unlockDateISO ? daysUntilDate(env.unlockDateISO) : 0;
            const darkEnv = isColorDark(env.envelopeColor);
            const darkSeal = isColorDark(env.sealColor);

            return (
              <article
                key={env.id}
                className={`rounded-2xl border p-5 shadow-md hover:shadow-xl flex flex-col justify-between relative overflow-hidden transition-all hover:-translate-y-1 paper-fiber-overlay ${
                  darkEnv ? 'border-[#EDA062]/30' : 'border-[#633F34]/25'
                }`}
                style={{ backgroundColor: env.envelopeColor }}
              >
                {/* Style-specific surface accents */}
                {env.envelopeStyle === 'airmail-stripe' && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-2 opacity-75 pointer-events-none"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(135deg, #A4524C 0 10px, transparent 10px 18px, #5B0435 18px 28px, transparent 28px 36px)',
                    }}
                  />
                )}
                {env.envelopeStyle === 'crimson-ribbon' && (
                  <div
                    aria-hidden="true"
                    className={`absolute inset-y-0 right-7 w-4 pointer-events-none border-x ${
                      darkEnv
                        ? 'bg-[#EDA062]/22 border-[#EDA062]/28'
                        : 'bg-[#5B0435]/18 border-[#5B0435]/20'
                    }`}
                  />
                )}
                {env.envelopeStyle === 'pressed-botanical' && (
                  <svg
                    viewBox="0 0 80 80"
                    className={`absolute bottom-2 right-2 w-16 h-16 opacity-22 pointer-events-none ${
                      darkEnv ? 'text-[#EDA062]' : 'text-[#5B0435]'
                    }`}
                  >
                    <path
                      d="M15 68 C25 45, 42 30, 62 14 M36 48 C48 47, 56 40, 58 32 M30 52 C22 44, 21 34, 26 26"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}

                {/* Folded Triangular Envelope Flap */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 inset-x-0 h-22 pointer-events-none"
                  style={{
                    clipPath: 'polygon(0 0, 50% 74%, 100% 0)',
                    background: darkEnv
                      ? 'linear-gradient(180deg, rgba(255,248,236,0.16) 0%, rgba(16,6,8,0.22) 100%)'
                      : 'linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(99,63,52,0.06) 100%)',
                  }}
                />
                <svg
                  viewBox="0 0 300 88"
                  preserveAspectRatio="none"
                  className="absolute top-0 inset-x-0 w-full h-22 pointer-events-none"
                >
                  <polyline
                    points="0,0 150,64 300,0"
                    fill="none"
                    stroke={darkEnv ? '#F7E9D7' : '#633F34'}
                    strokeOpacity={darkEnv ? '0.28' : '0.22'}
                    strokeWidth="1.5"
                  />
                </svg>

                {/* Top Meta & Wax Seal */}
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#FBF4EC]/90 border border-[#633F34]/15 text-[10px] font-medium text-[#633F34]">
                    {env.privacy === 'private' ? 'Private Keepsake' : 'Shared Keepsake'}
                  </span>

                  <div
                    className="relative w-12 h-12 mt-4 flex items-center justify-center shrink-0 drop-shadow-md"
                    title={unlocked ? 'Ready to open' : `Locked until ${env.unlockDateISO}`}
                  >
                    <svg viewBox="0 0 48 48" className="w-full h-full">
                      <path
                        d="M24 3 C29 2, 34 6, 38 9 C42 13, 45 18, 44 24 C45 30, 41 35, 37 39 C33 43, 28 46, 23 44 C18 46, 13 42, 9 38 C5 34, 3 29, 4 23 C3 17, 7 12, 11 8 C15 5, 19 2, 24 3 Z"
                        fill={env.sealColor}
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="14"
                        fill="none"
                        stroke={darkSeal ? 'rgba(255,255,255,0.28)' : 'rgba(91,4,53,0.24)'}
                        strokeWidth="1.2"
                      />
                    </svg>
                    <span className={`absolute ${darkSeal ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                      {unlocked ? (
                        <MailOpen className="w-4 h-4" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </div>
                </div>

                {/* Envelope Prompt */}
                <div className="relative z-10 mt-3 space-y-1.5">
                  <p className={`font-handwritten text-2xl leading-snug ${darkEnv ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                    {env.instruction}
                  </p>
                  <p className={`text-[11px] ${darkEnv ? 'text-[#F3E2CE]' : 'text-[#633F34]/85'}`}>
                    For <span className={`font-semibold ${darkEnv ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>{env.recipientName}</span>
                    {env.senderName ? ` · From ${env.senderName}` : ''}
                  </p>
                  {env.unlockDateISO && (
                    <p className={`text-[11px] flex items-center gap-1.5 tabular-nums pt-0.5 ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                      <CalendarClock className="w-3.5 h-3.5" />
                      {unlocked
                        ? `Unlocked since ${env.unlockDateISO}`
                        : `Sealed until ${env.unlockDateISO} (${daysLeft}d left)`}
                    </p>
                  )}
                </div>

                {/* Action Footer */}
                <div
                  className={`relative z-10 mt-5 pt-3 border-t flex items-center justify-between ${
                    darkEnv ? 'border-[#FBF4EC]/18' : 'border-[#633F34]/15'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenEnvelope(env)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      unlocked
                        ? darkEnv
                          ? 'bg-[#EDA062] text-[#3D211B] hover:bg-[#E0AE7F]'
                          : 'bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B]'
                        : darkEnv
                          ? 'bg-black/25 text-[#FBF4EC] border border-[#FBF4EC]/25 hover:bg-black/35'
                          : 'bg-[#FBF4EC]/85 text-[#633F34] border border-[#633F34]/18 hover:bg-[#FBF4EC]'
                    }`}
                  >
                    {unlocked ? (
                      <MailOpen className={`w-3.5 h-3.5 ${darkEnv ? 'text-[#5B0435]' : 'text-[#EDA062]'}`} />
                    ) : (
                      <Lock className={`w-3.5 h-3.5 ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
                    )}
                    <span>
                      {unlocked
                        ? env.openedAt
                          ? 'Revisit Letter'
                          : 'Break Wax Seal'
                        : 'Waiting for Date'}
                    </span>
                  </button>

                  {viewMode === 'owner' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteEnvelope(env.id)}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        darkEnv
                          ? 'hover:bg-white/10 text-[#EDA062]'
                          : 'hover:bg-[#633F34]/10 text-[#A4524C]'
                      }`}
                      title="Delete envelope"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Compose Sealed Envelope Modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSealNewEnvelope}
            className="w-full max-w-xl stationery-card rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <div>
                <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                  Seal an Open-When Envelope
                </h2>
                <p className="text-xs text-[#633F34]/80 mt-0.5">
                  Choose a prompt, personalize the stationery, and tuck a note inside.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#633F34]/10 text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#5B0435] block">
                Envelope Prompt ("Open when...")
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_INSTRUCTIONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setInstruction(preset)}
                    className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                      instruction === preset
                        ? 'bg-[#5B0435] text-[#FBF4EC]'
                        : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="Open when..."
                className="w-full px-3.5 py-2 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#633F34]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#5B0435] block mb-1">For</label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Recipient name"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#633F34]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#5B0435] block mb-1">
                  From (optional)
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="e.g. Me, Mom, Older You"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#633F34]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[#5B0435] block mb-1">
                Letter Inside
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write what they will need to read when that day arrives..."
                className="w-full px-3.5 py-2.5 bg-white border border-[#633F34]/20 rounded-xl text-sm text-[#633F34]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#5B0435] block mb-1">
                  Envelope Style
                </label>
                <select
                  value={envelopeStyle}
                  onChange={(e) => {
                    const styleId = e.target.value as OpenWhenEnvelopeStyle;
                    setEnvelopeStyle(styleId);
                    const def = ENVELOPE_STYLES.find((s) => s.id === styleId);
                    if (def) setEnvelopeColor(def.defaultColor);
                  }}
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs text-[#633F34]"
                >
                  {ENVELOPE_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#5B0435] block mb-1">
                  Optional Unlock Date
                </label>
                <input
                  type="date"
                  value={unlockDateISO}
                  onChange={(e) => setUnlockDateISO(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs text-[#633F34]"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-xs font-medium text-[#5B0435] block mb-1.5">Envelope Paper Color:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ENVELOPE_COLORS.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      title={swatch.label}
                      onClick={() => setEnvelopeColor(swatch.value)}
                      style={{ backgroundColor: swatch.value }}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        envelopeColor === swatch.value
                          ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                          : 'border-black/15 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-[#5B0435] block mb-1.5">Wax Seal Color:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {SEAL_COLORS.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      title={swatch.label}
                      onClick={() => setSealColor(swatch.value)}
                      style={{ backgroundColor: swatch.value }}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        sealColor === swatch.value
                          ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                          : 'border-black/15 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-xs font-medium text-[#5B0435] cursor-pointer hover:bg-[#E0AE7F]/50">
                  <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                  <span>Tuck Photos Inside ({photos.length}/4)</span>
                  <input type="file" accept="image/*" multiple onChange={handleUploadPhoto} className="hidden" />
                </label>

                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as PrivacyLevel)}
                  className="px-3 py-1.5 bg-white border border-[#633F34]/20 rounded-lg text-xs text-[#633F34]"
                >
                  <option value="private">Private (Owner Only)</option>
                  <option value="shared">Shared (Visible to Loved Ones)</option>
                </select>
              </div>

              <AestheticPhotoPicker
                selected={photos}
                onSelect={(src) =>
                  setPhotos((prev) =>
                    prev.includes(src)
                      ? prev.filter((p) => p !== src)
                      : [...prev, src].slice(0, 4)
                  )
                }
                buttonLabel="Choose Aesthetic Picture"
                gridCols={4}
                maxHeightClass="max-h-44"
              />
            </div>

            {photos.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pt-1">
                {photos.map((src, i) => (
                  <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#633F34]/20 shrink-0">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-0.5 right-0.5 bg-[#5B0435]/80 text-white rounded-full p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#633F34]/15">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-[#633F34] hover:bg-[#EEDCC5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B] cursor-pointer"
              >
                Seal with Wax
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Letter Reading Modal */}
      {readingEnv && (() => {
        const darkModal = isColorDark(readingEnv.envelopeColor);
        return (
          <div
            onClick={() => setReadingEnv(null)}
            className="fixed inset-0 z-50 bg-[#5B0435]/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <article
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-xl rounded-2xl border p-7 sm:p-9 shadow-2xl space-y-5 relative paper-fiber-overlay transition-all duration-300 ${
                darkModal ? 'border-[#EDA062]/35' : 'border-[#633F34]/25'
              } ${unfolding ? 'scale-95 opacity-80' : 'scale-100 opacity-100'}`}
              style={{ backgroundColor: readingEnv.envelopeColor }}
            >
              <button
                type="button"
                onClick={() => setReadingEnv(null)}
                className={`absolute top-4 right-4 p-1.5 rounded-lg cursor-pointer ${
                  darkModal
                    ? 'hover:bg-white/10 text-[#FBF4EC]'
                    : 'hover:bg-[#633F34]/10 text-[#633F34]'
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <div className={`space-y-1 border-b pb-4 ${darkModal ? 'border-[#FBF4EC]/20' : 'border-[#633F34]/15'}`}>
                <p className={`text-[11px] uppercase tracking-wider font-semibold ${darkModal ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                  {readingEnv.instruction}
                </p>
                <h2 className={`font-serif-display text-2xl font-semibold ${darkModal ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                  Dearest {readingEnv.recipientName},
                </h2>
              </div>

              <div className="bg-[#FBF4EC]/95 rounded-xl p-5 border border-[#633F34]/15 shadow-inner space-y-4 max-h-[55vh] overflow-y-auto">
                <p className="font-serif-display text-base text-[#5B0435] leading-relaxed whitespace-pre-wrap">
                  {readingEnv.message}
                </p>

                {readingEnv.photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {readingEnv.photos.map((src, idx) => (
                      <div
                        key={idx}
                        className="bg-white p-2 rounded-md border border-[#633F34]/15 shadow-xs"
                      >
                        <img src={src} alt="" className="w-full h-36 object-cover rounded-xs" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`flex items-center justify-between text-xs ${darkModal ? 'text-[#F3E2CE]' : 'text-[#633F34]/85'}`}>
                <span className={`font-handwritten text-xl ${darkModal ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                  With love{readingEnv.senderName ? `, ${readingEnv.senderName}` : ''}
                </span>
                <span className="tabular-nums">
                  Sealed {readingEnv.createdAt.slice(0, 10)}
                </span>
              </div>
            </article>
          </div>
        );
      })()}
    </div>
  );
};
