import React, { useMemo, useState } from 'react';
import {
  Archive,
  CalendarClock,
  Edit3,
  Eye,
  Feather,
  ImagePlus,
  Lock,
  MailOpen,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  UnsentLetter,
  UnsentLetterStatus,
  UnsentRecipientCategory,
} from '../types/scrapbook';
import { STICKER_LIBRARY } from '../data/stickersAndWashi';
import {
  PALETTE_ACCENT_SWATCHES,
  PALETTE_PAPER_SWATCHES,
  isColorDark,
} from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface UnsentLettersViewProps {
  letters: UnsentLetter[];
  onSaveLetters: (letters: UnsentLetter[]) => void;
}

const RECIPIENT_LABELS: Record<UnsentRecipientCategory, string> = {
  'younger-self': 'My Younger Self',
  'future-self': 'My Future Self',
  'family-member': 'A Family Member',
  friend: 'A Friend',
  'someone-i-miss': 'Someone I Miss',
  'someone-to-thank': 'Someone I Want to Thank',
  'someone-i-cannot-speak-to': 'Someone I Cannot Speak To',
};

const PAPER_STYLES: Array<{
  id: UnsentLetter['paperStyle'];
  label: string;
  bg: string;
  ink: string;
}> = [
  { id: 'cream', label: 'Warm Cream', bg: '#FBF4EC', ink: '#5B0435' },
  { id: 'parchment', label: 'Antique Parchment', bg: '#F3E2CE', ink: '#4A2C23' },
  { id: 'lined', label: 'Notebook Lined', bg: '#FDF9F2', ink: '#4A3628' },
  { id: 'floral', label: 'Warm Ivory Blossom', bg: '#F7E9D7', ink: '#5B0435' },
  { id: 'vintage', label: 'Tea-Stained Vintage', bg: '#EEDCC5', ink: '#4A2C23' },
  { id: 'dark', label: 'Crimson Nocturne Paper', bg: '#49032B', ink: '#FBF4EC' },
];

const ENVELOPE_COLORS = PALETTE_PAPER_SWATCHES;
const SEAL_COLORS = PALETTE_ACCENT_SWATCHES;
const RIBBON_COLORS = PALETTE_ACCENT_SWATCHES;

function isLetterDateUnlocked(letter: UnsentLetter): boolean {
  if (!letter.openDateISO) return true;
  const today = new Date().toISOString().slice(0, 10);
  return letter.openDateISO <= today;
}

function daysRemaining(dateISO: string): number {
  const target = new Date(dateISO + 'T00:00:00');
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00');
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

export const UnsentLettersView: React.FC<UnsentLettersViewProps> = ({
  letters,
  onSaveLetters,
}) => {
  const [viewMode, setViewMode] = useState<'owner' | 'shared-preview'>('owner');
  const [statusFilter, setStatusFilter] = useState<UnsentLetterStatus | 'all'>('all');
  const [recipientFilter, setRecipientFilter] = useState<UnsentRecipientCategory | 'all'>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const [readingLetter, setReadingLetter] = useState<UnsentLetter | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Composer form fields
  const [title, setTitle] = useState('');
  const [recipientCategory, setRecipientCategory] =
    useState<UnsentRecipientCategory>('someone-i-miss');
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [body, setBody] = useState('');
  const [paperStyle, setPaperStyle] = useState<UnsentLetter['paperStyle']>('parchment');
  const [fontFamily, setFontFamily] = useState<UnsentLetter['fontFamily']>('handwritten');
  const [envelopeColor, setEnvelopeColor] = useState('#F3E2CE');
  const [sealColor, setSealColor] = useState('#5B0435');
  const [ribbonColor, setRibbonColor] = useState('#EDA062');
  const [stampId, setStampId] = useState('stamp-botanical');
  const [postmarkLabel, setPostmarkLabel] = useState('NEVER HAD TO BE SENT');
  const [writtenDateISO, setWrittenDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<UnsentLetterStatus>('private');
  const [openDateISO, setOpenDateISO] = useState('');
  const [sealed, setSealed] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);

  const stamps = useMemo(
    () => STICKER_LIBRARY.filter((s) => s.category === 'Postage stamps' || s.id.includes('stamp')),
    []
  );

  const visibleLetters = useMemo(() => {
    return letters.filter((ltr) => {
      if (viewMode === 'shared-preview') {
        if (ltr.status !== 'shared') return false;
        if (!isLetterDateUnlocked(ltr)) return false;
      }
      if (statusFilter !== 'all' && ltr.status !== statusFilter) return false;
      if (recipientFilter !== 'all' && ltr.recipientCategory !== recipientFilter) return false;
      return true;
    });
  }, [letters, viewMode, statusFilter, recipientFilter]);

  const openComposeModal = (existing?: UnsentLetter) => {
    if (existing) {
      setEditingId(existing.id);
      setTitle(existing.title);
      setRecipientCategory(existing.recipientCategory);
      setRecipientName(existing.recipientName);
      setSenderName(existing.senderName || '');
      setBody(existing.body);
      setPaperStyle(existing.paperStyle);
      setFontFamily(existing.fontFamily);
      setEnvelopeColor(existing.envelopeColor);
      setSealColor(existing.sealColor);
      setRibbonColor(existing.ribbonColor);
      setStampId(existing.stampId);
      setPostmarkLabel(existing.postmarkLabel || '');
      setWrittenDateISO(existing.writtenDateISO);
      setStatus(existing.status);
      setOpenDateISO(existing.openDateISO || '');
      setSealed(existing.sealed);
      setPhotos(existing.photos);
    } else {
      setEditingId(null);
      setTitle('');
      setRecipientCategory('someone-i-miss');
      setRecipientName('');
      setSenderName('');
      setBody('');
      setPaperStyle('parchment');
      setFontFamily('handwritten');
      setEnvelopeColor('#F3E2CE');
      setSealColor('#5B0435');
      setRibbonColor('#EDA062');
      setStampId(stamps[0]?.id ?? 'stamp-botanical');
      setPostmarkLabel('QUIET CORRESPONDENCE');
      setWrittenDateISO(new Date().toISOString().slice(0, 10));
      setStatus('private');
      setOpenDateISO('');
      setSealed(true);
      setPhotos([]);
    }
    setComposeOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const next: string[] = [];
    for (const file of Array.from(files).slice(0, 3)) {
      const url = await readAndOptimizeImageFile(file, 900);
      next.push(url);
    }
    setPhotos((prev) => [...prev, ...next].slice(0, 4));
    e.target.value = '';
  };

  const handleSaveLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const now = new Date().toISOString();
    const record: UnsentLetter = {
      id: editingId || `ul_${Date.now()}`,
      title: title.trim(),
      recipientCategory,
      recipientName: recipientName.trim() || RECIPIENT_LABELS[recipientCategory],
      senderName: senderName.trim() || undefined,
      body: body.trim(),
      paperStyle,
      fontFamily,
      envelopeColor,
      sealColor,
      ribbonColor,
      stampId,
      postmarkLabel: postmarkLabel.trim() || undefined,
      writtenDateISO: writtenDateISO || now.slice(0, 10),
      openDateISO: openDateISO || undefined,
      status,
      sealed,
      photos,
      openedAt: editingId ? letters.find((l) => l.id === editingId)?.openedAt : undefined,
      createdAt: editingId ? letters.find((l) => l.id === editingId)?.createdAt ?? now : now,
      updatedAt: now,
    };

    if (editingId) {
      onSaveLetters(letters.map((l) => (l.id === editingId ? record : l)));
    } else {
      onSaveLetters([record, ...letters]);
    }
    setComposeOpen(false);
    setNotice('Tucked safely into your memories.');
    window.setTimeout(() => setNotice(null), 3200);
  };

  const handleOpenLetter = (ltr: UnsentLetter) => {
    if (!isLetterDateUnlocked(ltr)) {
      const days = ltr.openDateISO ? daysRemaining(ltr.openDateISO) : 0;
      setNotice(
        `This letter is scheduled for ${ltr.openDateISO} (${days} day${days === 1 ? '' : 's'} remaining) and stays sealed until then.`
      );
      window.setTimeout(() => setNotice(null), 4000);
      return;
    }

    if (ltr.sealed && viewMode === 'owner') {
      const updated: UnsentLetter = {
        ...ltr,
        sealed: false,
        openedAt: new Date().toISOString(),
      };
      onSaveLetters(letters.map((item) => (item.id === ltr.id ? updated : item)));
      setReadingLetter(updated);
    } else {
      setReadingLetter(ltr);
    }
  };

  const handleToggleSeal = (ltr: UnsentLetter) => {
    const updated: UnsentLetter = {
      ...ltr,
      sealed: !ltr.sealed,
      updatedAt: new Date().toISOString(),
    };
    onSaveLetters(letters.map((l) => (l.id === ltr.id ? updated : l)));
    if (readingLetter?.id === ltr.id) {
      setReadingLetter(updated.sealed ? null : updated);
    }
  };

  const handleToggleArchive = (ltr: UnsentLetter) => {
    const nextStatus: UnsentLetterStatus = ltr.status === 'archived' ? 'private' : 'archived';
    const updated = { ...ltr, status: nextStatus, updatedAt: new Date().toISOString() };
    onSaveLetters(letters.map((l) => (l.id === ltr.id ? updated : l)));
    setReadingLetter(null);
  };

  const handleDelete = (id: string) => {
    onSaveLetters(letters.filter((l) => l.id !== id));
    if (readingLetter?.id === id) setReadingLetter(null);
  };

  const paperMeta = (style: UnsentLetter['paperStyle']) =>
    PAPER_STYLES.find((p) => p.id === style) ?? PAPER_STYLES[0];

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#633F34]/15">
        <div>
          <p className="text-xs font-medium text-[#A4524C]">Personal Correspondence Desk</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Letters That Never Had to Be Sent
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2 max-w-2xl">
            Write words of gratitude, closure, encouragement, or remembrance on quiet stationery—kept private, shared when ready, or sealed until a meaningful date.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-[#EEDCC5] p-1 border border-[#633F34]/15 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('owner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                viewMode === 'owner'
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'text-[#633F34] hover:text-[#5B0435]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Private Desk</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('shared-preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                viewMode === 'shared-preview'
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'text-[#633F34] hover:text-[#5B0435]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Shared Preview</span>
            </button>
          </div>

          {viewMode === 'owner' && (
            <button
              type="button"
              onClick={() => openComposeModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold rounded-xl hover:bg-[#49032B] cursor-pointer shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#EDA062]" />
              <span>Write a Letter</span>
            </button>
          )}
        </div>
      </header>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Letters' },
              { id: 'private', label: 'Private' },
              { id: 'shared', label: 'Shared' },
              { id: 'future', label: 'Scheduled' },
              { id: 'archived', label: 'Archived' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#5B0435] text-[#FBF4EC]'
                  : 'bg-[#EEDCC5] text-[#633F34] hover:bg-[#E0AE7F]/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={recipientFilter}
          onChange={(e) => setRecipientFilter(e.target.value as UnsentRecipientCategory | 'all')}
          className="px-3 py-1.5 bg-[#FBF4EC] border border-[#633F34]/20 rounded-lg text-xs text-[#633F34]"
        >
          <option value="all">All Recipients</option>
          {Object.entries(RECIPIENT_LABELS).map(([k, lbl]) => (
            <option key={k} value={k}>
              {lbl}
            </option>
          ))}
        </select>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#EEDCC5] border border-[#A4524C]/30 text-xs text-[#5B0435] flex items-center gap-2 shadow-xs">
          <Sparkles className="w-4 h-4 text-[#A4524C] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {visibleLetters.length === 0 ? (
        <div className="stationery-card rounded-2xl p-12 text-center max-w-lg mx-auto">
          <Feather className="w-10 h-10 text-[#A4524C] mx-auto mb-3 opacity-80" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            Some words are still waiting to be written.
          </h2>
          <p className="text-sm text-[#633F34]/80 mt-2 mb-5">
            {viewMode === 'shared-preview'
              ? 'No letters are shared right now. Private, archived, and future-locked letters remain tucked away.'
              : 'Write an unhurried letter to someone you miss, someone to thank, or your younger self.'}
          </p>
          {viewMode === 'owner' && (
            <button
              type="button"
              onClick={() => openComposeModal()}
              className="px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
            >
              Compose First Letter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {visibleLetters.map((ltr) => {
            const dateUnlocked = isLetterDateUnlocked(ltr);
            const daysLeft = ltr.openDateISO ? daysRemaining(ltr.openDateISO) : 0;
            const stamp = stamps.find((s) => s.id === ltr.stampId) ?? stamps[0];
            const darkEnv = isColorDark(ltr.envelopeColor);
            const darkSeal = isColorDark(ltr.sealColor);

            return (
              <article
                key={ltr.id}
                className={`rounded-2xl border p-5 shadow-md hover:shadow-xl flex flex-col justify-between relative overflow-hidden transition-all hover:-translate-y-1 paper-fiber-overlay ${
                  darkEnv ? 'border-[#EDA062]/30' : 'border-[#633F34]/25'
                }`}
                style={{ backgroundColor: ltr.envelopeColor }}
              >
                {/* Decorative vertical satin ribbon */}
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-7 w-3 opacity-45 pointer-events-none"
                  style={{ backgroundColor: ltr.ribbonColor }}
                />

                {/* Triangular Envelope Flap */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 inset-x-0 h-22 pointer-events-none"
                  style={{
                    clipPath: 'polygon(0 0, 50% 74%, 100% 0)',
                    background: darkEnv
                      ? 'linear-gradient(180deg, rgba(255,248,236,0.16) 0%, rgba(16,6,8,0.22) 100%)'
                      : 'linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(99,63,52,0.07) 100%)',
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

                {/* Stamp + Wax Seal */}
                <div className="relative z-10 flex items-start justify-between gap-2 pl-4">
                  <div className="w-11 h-13 p-1 bg-[#FBF4EC]/90 border border-dotted border-[#633F34]/40 rounded-xs shadow-xs">
                    {stamp?.render()}
                  </div>

                  <div className="relative w-11 h-11 mt-4 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-sm">
                      <path
                        d="M24 3 C29 2, 34 6, 38 9 C42 13, 45 18, 44 24 C45 30, 41 35, 37 39 C33 43, 28 46, 23 44 C18 46, 13 42, 9 38 C5 34, 3 29, 4 23 C3 17, 7 12, 11 8 C15 5, 19 2, 24 3 Z"
                        fill={ltr.sealColor}
                      />
                    </svg>
                    <span className={`absolute ${darkSeal ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                      {!dateUnlocked || ltr.sealed ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <MailOpen className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </div>
                </div>

                {/* Envelope Address & Details */}
                <div className="relative z-10 mt-3 pl-4 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-[#FBF4EC]/90 text-[#5B0435] font-semibold uppercase tracking-wider">
                      {ltr.status}
                    </span>
                    <span className={`font-medium ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                      {RECIPIENT_LABELS[ltr.recipientCategory]}
                    </span>
                  </div>
                  <h2 className={`font-serif-display text-xl font-semibold leading-snug ${darkEnv ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                    {ltr.title}
                  </h2>
                  <p className={`font-handwritten text-xl ${darkEnv ? 'text-[#F5E6D4]' : 'text-[#633F34]'}`}>
                    To {ltr.recipientName}
                  </p>
                  {ltr.postmarkLabel && (
                    <p className={`font-typewriter text-[10px] tracking-wider ${darkEnv ? 'text-[#F3E2CE]/75' : 'text-[#633F34]/70'}`}>
                      [{ltr.postmarkLabel} · {ltr.writtenDateISO}]
                    </p>
                  )}
                  {ltr.openDateISO && (
                    <p className={`text-[11px] flex items-center gap-1 tabular-nums ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                      <CalendarClock className="w-3.5 h-3.5" />
                      {dateUnlocked
                        ? `Available since ${ltr.openDateISO}`
                        : `Locked until ${ltr.openDateISO} (${daysLeft}d left)`}
                    </p>
                  )}
                </div>

                <div
                  className={`relative z-10 mt-5 pt-3 pl-4 border-t flex items-center justify-between gap-2 ${
                    darkEnv ? 'border-[#FBF4EC]/18' : 'border-[#633F34]/15'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenLetter(ltr)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                      dateUnlocked
                        ? darkEnv
                          ? 'bg-[#EDA062] text-[#3D211B] hover:bg-[#E0AE7F]'
                          : 'bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B]'
                        : darkEnv
                          ? 'bg-black/25 text-[#FBF4EC] border border-[#FBF4EC]/25'
                          : 'bg-[#FBF4EC]/85 text-[#633F34] border border-[#633F34]/20'
                    }`}
                  >
                    {dateUnlocked ? (
                      <MailOpen className={`w-3.5 h-3.5 ${darkEnv ? 'text-[#5B0435]' : 'text-[#EDA062]'}`} />
                    ) : (
                      <Lock className={`w-3.5 h-3.5 ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
                    )}
                    <span>
                      {!dateUnlocked
                        ? 'Sealed Until Date'
                        : ltr.sealed
                          ? 'Break Wax Seal'
                          : 'Read Letter'}
                    </span>
                  </button>

                  {viewMode === 'owner' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openComposeModal(ltr)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          darkEnv
                            ? 'hover:bg-white/10 text-[#F3E2CE]'
                            : 'hover:bg-[#633F34]/10 text-[#633F34]'
                        }`}
                        title="Edit letter"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ltr.id)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          darkEnv
                            ? 'hover:bg-white/10 text-[#EDA062]'
                            : 'hover:bg-[#633F34]/10 text-[#A4524C]'
                        }`}
                        title="Delete letter"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Letter Reading Paper Modal */}
      {readingLetter && (() => {
        const paper = paperMeta(readingLetter.paperStyle);
        const fontClass =
          readingLetter.fontFamily === 'handwritten'
            ? 'font-handwritten text-2xl'
            : readingLetter.fontFamily === 'typewriter'
              ? 'font-typewriter text-sm'
              : 'font-serif-display text-base';
        return (
          <div
            onClick={() => setReadingLetter(null)}
            className="fixed inset-0 z-50 bg-[#230916]/65 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <article
              onClick={(e) => e.stopPropagation()}
              style={{ backgroundColor: paper.bg, color: paper.ink }}
              className="w-full max-w-2xl rounded-2xl border border-[#633F34]/25 p-7 sm:p-10 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto paper-fiber-overlay"
            >
              <button
                type="button"
                onClick={() => setReadingLetter(null)}
                className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/15 pr-8">
                <div>
                  <p className="font-typewriter text-[11px] uppercase tracking-wider opacity-75">
                    {readingLetter.postmarkLabel || RECIPIENT_LABELS[readingLetter.recipientCategory]} ·{' '}
                    {readingLetter.writtenDateISO}
                  </p>
                  <h2 className="font-serif-display text-2xl font-semibold mt-1">
                    {readingLetter.title}
                  </h2>
                </div>
              </div>

              <p className={`leading-relaxed whitespace-pre-wrap ${fontClass}`}>
                Dear {readingLetter.recipientName},{'\n\n'}
                {readingLetter.body}
              </p>

              {readingLetter.photos.length > 0 && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {readingLetter.photos.map((src, idx) => (
                    <div key={idx} className="bg-white p-2 rounded shadow-sm">
                      <img src={src} alt="" className="w-full h-40 object-cover rounded-xs" />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-current/15 text-xs">
                <span className="font-handwritten text-2xl">
                  {readingLetter.senderName ? `Always, ${readingLetter.senderName}` : 'Kept inside Everpages'}
                </span>
                {viewMode === 'owner' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSeal(readingLetter)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Re-seal Envelope</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleArchive(readingLetter)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-[#5B0435] cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{readingLetter.status === 'archived' ? 'Restore' : 'Archive'}</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
          </div>
        );
      })()}

      {/* Letter Stationery Composer Modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 bg-[#5B0435]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveLetter}
            className="w-full max-w-2xl stationery-card rounded-2xl p-6 space-y-3.5 max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                {editingId ? 'Edit Letter' : 'Write a Letter That Never Had to Be Sent'}
              </h2>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#EEDCC5] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Recipient Category
                </label>
                <select
                  value={recipientCategory}
                  onChange={(e) => setRecipientCategory(e.target.value as UnsentRecipientCategory)}
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs"
                >
                  {Object.entries(RECIPIENT_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Recipient Name
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Who is this letter addressed to?"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Letter Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. What I wish I had said at the airport"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Signed From (optional)
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your signature"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/20 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#5B0435] block mb-1">Letter Text</label>
              <textarea
                rows={6}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write freely without needing to send..."
                className="w-full px-3.5 py-2.5 bg-white border border-[#633F34]/20 rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">Paper</label>
                <select
                  value={paperStyle}
                  onChange={(e) => setPaperStyle(e.target.value as UnsentLetter['paperStyle'])}
                  className="w-full px-2 py-1.5 bg-white border border-[#633F34]/20 rounded-lg"
                >
                  {PAPER_STYLES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">Handwriting</label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value as UnsentLetter['fontFamily'])}
                  className="w-full px-2 py-1.5 bg-white border border-[#633F34]/20 rounded-lg"
                >
                  <option value="handwritten">Handwritten</option>
                  <option value="serif">Literary Serif</option>
                  <option value="typewriter">Typewriter</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Privacy / Folder
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UnsentLetterStatus)}
                  className="w-full px-2 py-1.5 bg-white border border-[#633F34]/20 rounded-lg"
                >
                  <option value="private">Private</option>
                  <option value="shared">Shared</option>
                  <option value="future">Scheduled Date</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#5B0435] block mb-1">
                  Unlock Date (optional)
                </label>
                <input
                  type="date"
                  value={openDateISO}
                  onChange={(e) => setOpenDateISO(e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-[#633F34]/20 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-2.5 text-xs pt-1">
              <div>
                <span className="font-medium text-[#5B0435] block mb-1.5">Envelope Color</span>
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
                          ? 'ring-2 ring-[#5B0435] scale-110 border-[#EDA062]'
                          : 'border-black/15 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="font-medium text-[#5B0435] block mb-1.5">Wax Seal</span>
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
                            ? 'ring-2 ring-[#EDA062] scale-110 border-[#5B0435]'
                            : 'border-black/15 hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-medium text-[#5B0435] block mb-1.5">Ribbon Accent</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {RIBBON_COLORS.map((swatch) => (
                      <button
                        key={swatch.value}
                        type="button"
                        title={swatch.label}
                        onClick={() => setRibbonColor(swatch.value)}
                        style={{ backgroundColor: swatch.value }}
                        className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                          ribbonColor === swatch.value
                            ? 'ring-2 ring-[#5B0435] scale-110 border-[#EDA062]'
                            : 'border-black/15 hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-[#5B0435] font-medium cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                  <span>Attach Photos ({photos.length}/4)</span>
                  <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="hidden" />
                </label>

                <label className="inline-flex items-center gap-2 text-[#5B0435] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sealed}
                    onChange={(e) => setSealed(e.target.checked)}
                  />
                  <span>Keep envelope sealed until opened</span>
                </label>
              </div>

              {photos.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {photos.map((src, idx) => (
                    <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#633F34]/20 shrink-0">
                      <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 bg-[#5B0435]/85 text-white rounded-full p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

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
                className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#5B0435] text-[#FBF4EC] cursor-pointer"
              >
                Save Correspondence
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
