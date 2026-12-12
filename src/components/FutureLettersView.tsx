import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarClock,
  ImagePlus,
  Lock,
  Mail,
  MailOpen,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { FutureLetter } from '../types/scrapbook';
import { STICKER_LIBRARY } from '../data/stickersAndWashi';
import {
  PALETTE_ACCENT_SWATCHES,
  PALETTE_PAPER_SWATCHES,
  isColorDark,
} from '../data/scrapbookPalettes';
import { readAndOptimizeImageFile } from '../utils/storage';
import { AestheticPhotoPicker } from './AestheticPhotoPicker';

interface FutureLettersViewProps {
  letters: FutureLetter[];
  onSaveLetters: (letters: FutureLetter[]) => void;
}

const RECIPIENT_LABELS: Record<FutureLetter['recipientType'], string> = {
  'future-self': 'My future self',
  'younger-self': 'My younger self',
  'future-family': 'My future family',
  friend: 'A friend',
  'family-member': 'A family member',
};

const ENVELOPE_COLORS = PALETTE_PAPER_SWATCHES;
const SEAL_COLORS = PALETTE_ACCENT_SWATCHES;

export const FutureLettersView: React.FC<FutureLettersViewProps> = ({ letters, onSaveLetters }) => {
  const [composeOpen, setComposeOpen] = useState(false);
  const [activeLetter, setActiveLetter] = useState<FutureLetter | null>(null);
  const [celebratingOpen, setCelebratingOpen] = useState(false);
  const [sealedNotice, setSealedNotice] = useState<string | null>(null);

  // Compose state
  const [title, setTitle] = useState('');
  const [recipientType, setRecipientType] = useState<FutureLetter['recipientType']>('future-self');
  const [recipientName, setRecipientName] = useState('');
  const [body, setBody] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [envelopeColor, setEnvelopeColor] = useState(ENVELOPE_COLORS[3].value);
  const [sealColor, setSealColor] = useState(SEAL_COLORS[0].value);
  const [stampId, setStampId] = useState('stamp-botanical');
  const [openDateISO, setOpenDateISO] = useState(() => {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    return nextYear.toISOString().slice(0, 10);
  });

  const todayISO = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const isDateUnlocked = (letter: FutureLetter) => todayISO >= letter.openDateISO;

  const daysUntil = (targetISO: string) => {
    const nowMs = new Date(`${todayISO}T00:00:00`).getTime();
    const targetMs = new Date(`${targetISO}T00:00:00`).getTime();
    return Math.max(0, Math.ceil((targetMs - nowMs) / (1000 * 60 * 60 * 24)));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files).filter((f) => f.type.startsWith('image/'));
    const added: string[] = [];
    for (const f of files) added.push(await readAndOptimizeImageFile(f, 1000));
    setPhotos((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleSealLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const created: FutureLetter = {
      id: `fl_${Date.now()}`,
      title: title.trim(),
      recipientType,
      recipientName: recipientName.trim() || RECIPIENT_LABELS[recipientType],
      body: body.trim(),
      photos,
      envelopeColor,
      stampId,
      sealColor,
      openDateISO,
      createdAt: new Date().toISOString(),
    };
    onSaveLetters([created, ...letters]);
    setTitle('');
    setRecipientName('');
    setBody('');
    setPhotos([]);
    setComposeOpen(false);
  };

  const handleOpenLetter = (letter: FutureLetter) => {
    // Enforce stored opening date before revealing content
    if (!isDateUnlocked(letter)) {
      const days = daysUntil(letter.openDateISO);
      setSealedNotice(
        `“${letter.title}” is sealed until ${letter.openDateISO} (${days} ${
          days === 1 ? 'day' : 'days'
        } remaining).`
      );
      setTimeout(() => setSealedNotice(null), 3200);
      return;
    }

    if (!letter.openedAt) {
      const updated = letters.map((l) =>
        l.id === letter.id ? { ...l, openedAt: new Date().toISOString() } : l
      );
      onSaveLetters(updated);
      setCelebratingOpen(true);
      setTimeout(() => setCelebratingOpen(false), 2600);
      setActiveLetter({ ...letter, openedAt: new Date().toISOString() });
    } else {
      setActiveLetter(letter);
    }
  };

  const handleDeleteLetter = (id: string) => {
    onSaveLetters(letters.filter((l) => l.id !== id));
    if (activeLetter?.id === id) setActiveLetter(null);
  };

  const stamps = STICKER_LIBRARY.filter((s) => s.category === 'Postage stamps');

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full">
      <header className="pb-6 border-b border-[#633F34]/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#A4524C]">Sealed Digital Time Capsules</p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1">
            Letters to the Future
          </h1>
          <p className="text-sm text-[#633F34]/85 mt-2 leading-relaxed">
            Write letters to your future self, younger self, or loved ones, decorate the envelope with stamps and wax
            seals, and lock them until a chosen opening date.
          </p>
        </div>

        <button
          onClick={() => setComposeOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-xl hover:bg-[#49032B] cursor-pointer shrink-0 whitespace-nowrap shadow-xs"
        >
          <Plus className="w-4 h-4 text-[#EDA062]" />
          <span>Write & Seal a Letter</span>
        </button>
      </header>

      {sealedNotice && (
        <div className="mt-5 px-4 py-3 rounded-xl bg-[#EEDCC5] border border-[#A4524C]/30 text-xs text-[#5B0435] flex items-center gap-2 shadow-xs">
          <Lock className="w-4 h-4 text-[#A4524C] shrink-0" />
          <span>{sealedNotice}</span>
        </div>
      )}

      {/* Envelopes Grid */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {letters.map((letter) => {
          const unlocked = isDateUnlocked(letter);
          const daysLeft = daysUntil(letter.openDateISO);
          const stamp = STICKER_LIBRARY.find((s) => s.id === letter.stampId) ?? stamps[0];
          const darkEnv = isColorDark(letter.envelopeColor);
          const darkSeal = isColorDark(letter.sealColor);

          return (
            <article
              key={letter.id}
              className={`rounded-2xl border p-5 shadow-md hover:shadow-xl flex flex-col justify-between relative overflow-hidden transition-all hover:-translate-y-1 paper-fiber-overlay ${
                darkEnv ? 'border-[#EDA062]/30' : 'border-[#633F34]/25'
              }`}
              style={{ backgroundColor: letter.envelopeColor }}
            >
              {/* Folded Triangular V-Flap + Inner Seam Shadow */}
              <div
                className="absolute top-0 inset-x-0 h-24 pointer-events-none"
                style={{
                  clipPath: 'polygon(0 0, 50% 72%, 100% 0)',
                  background: darkEnv
                    ? 'linear-gradient(180deg, rgba(255,248,236,0.16) 0%, rgba(16,6,8,0.22) 100%)'
                    : 'linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(99,63,52,0.06) 100%)',
                }}
              />
              <svg
                viewBox="0 0 300 96"
                preserveAspectRatio="none"
                className="absolute top-0 inset-x-0 w-full h-24 pointer-events-none"
              >
                <polyline
                  points="0,0 150,70 300,0"
                  fill="none"
                  stroke={darkEnv ? '#F7E9D7' : '#633F34'}
                  strokeOpacity={darkEnv ? '0.28' : '0.22'}
                  strokeWidth="1.5"
                />
              </svg>

              {/* Postage Stamp & Melted SVG Wax Seal */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="w-12 h-14 p-1 bg-[#FBF4EC]/90 border border-dotted border-[#633F34]/45 rounded-xs shadow-xs">
                  {stamp?.render()}
                </div>

                {/* Scalloped melted wax seal emblem */}
                <div
                  className="relative w-12 h-12 mt-5 flex items-center justify-center shrink-0 drop-shadow-md"
                  title={unlocked ? 'Ready to open' : 'Sealed until opening date'}
                >
                  <svg viewBox="0 0 48 48" className="w-full h-full">
                    <path
                      d="M24 3 C29 2, 34 6, 38 9 C42 13, 45 18, 44 24 C45 30, 41 35, 37 39 C33 43, 28 46, 23 44 C18 46, 13 42, 9 38 C5 34, 3 29, 4 23 C3 17, 7 12, 11 8 C15 5, 19 2, 24 3 Z"
                      fill={letter.sealColor}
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
                    {unlocked ? <MailOpen className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                  </span>
                </div>
              </div>

              <div className="relative z-10 mt-5 space-y-1">
                <p className={`text-[11px] font-medium ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`}>
                  To: {letter.recipientName} ({RECIPIENT_LABELS[letter.recipientType]})
                </p>
                <h2 className={`font-serif-display text-xl font-semibold ${darkEnv ? 'text-[#FBF4EC]' : 'text-[#5B0435]'}`}>
                  {letter.title}
                </h2>
                <p
                  className={`text-xs flex items-center gap-1.5 pt-1 tabular-nums ${
                    darkEnv ? 'text-[#F7E9D7]/90' : 'text-[#633F34]/85'
                  }`}
                >
                  <CalendarClock className={`w-3.5 h-3.5 ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
                  {unlocked
                    ? letter.openedAt
                      ? `Opened on ${letter.openedAt.slice(0, 10)}`
                      : `Ready to open (since ${letter.openDateISO})`
                    : `Sealed until ${letter.openDateISO} (${daysLeft}d left)`}
                </p>
              </div>

              <div
                className={`relative z-10 mt-5 pt-3 border-t flex items-center justify-between ${
                  darkEnv ? 'border-[#FBF4EC]/18' : 'border-[#633F34]/15'
                }`}
              >
                <button
                  onClick={() => handleOpenLetter(letter)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    unlocked
                      ? darkEnv
                        ? 'bg-[#EDA062] text-[#3D211B] hover:bg-[#E0AE7F]'
                        : 'bg-[#5B0435] text-[#FBF4EC] hover:bg-[#49032B]'
                      : darkEnv
                        ? 'bg-black/25 text-[#FBF4EC] border border-[#FBF4EC]/25 hover:bg-black/35'
                        : 'bg-[#FBF4EC]/80 text-[#633F34] border border-[#633F34]/15 hover:bg-[#FBF4EC]'
                  }`}
                >
                  {unlocked ? (
                    <MailOpen className={`w-3.5 h-3.5 ${darkEnv ? 'text-[#5B0435]' : 'text-[#EDA062]'}`} />
                  ) : (
                    <Lock className={`w-3.5 h-3.5 ${darkEnv ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
                  )}
                  <span>
                    {unlocked ? (letter.openedAt ? 'Read Letter' : 'Break Seal & Open') : 'Locked Until Date'}
                  </span>
                </button>

                <button
                  onClick={() => handleDeleteLetter(letter.id)}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    darkEnv
                      ? 'hover:bg-white/10 text-[#F7E9D7]/80 hover:text-[#FBF4EC]'
                      : 'hover:bg-[#633F34]/10 text-[#A4524C]'
                  }`}
                  title="Delete letter"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Opened Letter Modal (Strictly guarded by isDateUnlocked) */}
      <AnimatePresence>
        {activeLetter && isDateUnlocked(activeLetter) && (
          <div
            className="fixed inset-0 z-50 bg-[#2C1310]/65 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setActiveLetter(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 36, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full max-h-[90vh] overflow-y-auto stationery-card paper-sheet-shadow rounded-2xl p-6 sm:p-10 relative"
            >
              {celebratingOpen && (
                <div className="mb-4 px-4 py-2 rounded-xl bg-[#EDA062]/30 border border-[#EDA062]/60 text-[#5B0435] text-xs font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#A4524C]" />
                  <span>Time capsule seal broken — welcome back to this letter!</span>
                </div>
              )}

              <button
                onClick={() => setActiveLetter(null)}
                className="absolute top-5 right-5 p-1.5 rounded-lg hover:bg-[#F3E2CE] text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <p className="font-typewriter text-xs text-[#A4524C] uppercase tracking-wider">
                Written {activeLetter.createdAt.slice(0, 10)} · Scheduled for {activeLetter.openDateISO}
              </p>
              <h2 className="font-serif-display text-3xl font-semibold text-[#5B0435] mt-2">
                {activeLetter.title}
              </h2>
              <p className="font-handwritten text-2xl text-[#633F34] mt-1">
                To {activeLetter.recipientName}
              </p>

              {/* Folded paper crease letter sheet */}
              <div className="mt-6 p-6 bg-[#FFFDF9] border border-[#633F34]/15 rounded-xl relative shadow-xs">
                <div className="absolute inset-x-6 top-1/2 h-px bg-[#633F34]/10 pointer-events-none" />
                <p className="font-serif-display text-base sm:text-lg leading-relaxed text-[#633F34] whitespace-pre-wrap">
                  {activeLetter.body}
                </p>
              </div>

              {activeLetter.photos.length > 0 && (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeLetter.photos.map((src, idx) => (
                    <div key={idx} className="bg-[#FFFDF9] p-2.5 pb-4 border border-[#633F34]/20 shadow-sm photo-gloss-sheen">
                      <img
                        src={src}
                        alt="Enclosed letter keepsake"
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[4/3] object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Compose & Seal Letter Modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C1310]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="stationery-card rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-[#A4524C]" />
                <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">Seal a Future Letter</h2>
              </div>
              <button onClick={() => setComposeOpen(false)} className="p-1 text-[#633F34] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSealLetter} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-medium text-[#633F34] mb-1">Letter Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Open on My 30th Birthday"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Recipient Type</label>
                  <select
                    value={recipientType}
                    onChange={(e) => setRecipientType(e.target.value as FutureLetter['recipientType'])}
                    className="w-full px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                  >
                    {Object.entries(RECIPIENT_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Recipient Name</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Optional name"
                    className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#633F34] mb-1">Opening Date</label>
                  <input
                    type="date"
                    required
                    value={openDateISO}
                    onChange={(e) => setOpenDateISO(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg tabular-nums text-[#633F34]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#633F34] mb-1">Letter Message</label>
                <textarea
                  rows={5}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write what you want them (or yourself) to read when the seal opens..."
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-sm text-[#633F34]"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-medium text-[#633F34] mb-1.5">Envelope Color</label>
                  <div className="flex flex-wrap gap-1.5">
                    {ENVELOPE_COLORS.map((swatch) => (
                      <button
                        type="button"
                        key={swatch.value}
                        title={swatch.label}
                        onClick={() => setEnvelopeColor(swatch.value)}
                        style={{ backgroundColor: swatch.value }}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                          envelopeColor === swatch.value
                            ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                            : 'border-black/15 hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <div>
                    <label className="block font-medium text-[#633F34] mb-1.5">Wax Seal</label>
                    <div className="flex flex-wrap gap-1.5">
                      {SEAL_COLORS.map((swatch) => (
                        <button
                          type="button"
                          key={swatch.value}
                          title={swatch.label}
                          onClick={() => setSealColor(swatch.value)}
                          style={{ backgroundColor: swatch.value }}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                            sealColor === swatch.value
                              ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                              : 'border-black/15 hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-[#633F34] mb-1">Postage Stamp</label>
                    <select
                      value={stampId}
                      onChange={(e) => setStampId(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-[#633F34]/25 rounded-lg text-[#633F34]"
                    >
                      {stamps.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#633F34]/25 rounded-lg cursor-pointer hover:bg-[#F3E2CE] text-[#5B0435]">
                    <ImagePlus className="w-4 h-4 text-[#A4524C]" />
                    <span>Attach Photographs ({photos.length})</span>
                    <input type="file" multiple accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setComposeOpen(false)}
                      className="px-4 py-2 text-[#633F34] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#5B0435] text-[#FBF4EC] font-medium rounded-lg cursor-pointer hover:bg-[#49032B]"
                    >
                      Seal Envelope
                    </button>
                  </div>
                </div>

                {photos.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {photos.map((src, idx) => (
                      <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#633F34]/25 shrink-0">
                        <img src={src} alt="Attached" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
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
                      prev.includes(src) ? prev.filter((p) => p !== src) : [...prev, src]
                    )
                  }
                  buttonLabel="Choose Aesthetic Picture"
                  gridCols={4}
                  maxHeightClass="max-h-44"
                />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
