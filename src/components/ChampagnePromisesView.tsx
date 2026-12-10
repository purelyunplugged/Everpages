import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  Edit3,
  Eye,
  Feather,
  History,
  Lock,
  Mail,
  MailOpen,
  PenTool,
  Plus,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  ChalkFontOption,
  ChampagneAnnualCollection,
  ChampagneBottleKey,
  ChampagneFutureLetter,
  ChampagneGoal,
  ChampagneGoalStatus,
  ChampagnePromisesState,
  PrivacyLevel,
} from '../types/scrapbook';
import {
  CHAMPAGNE_BOTTLES,
  ChampagneBottleDefinition,
} from '../data/champagneAndRecipeSeed';

interface ChampagnePromisesViewProps {
  state: ChampagnePromisesState;
  ownerName: string;
  onSaveState: (next: ChampagnePromisesState) => void;
}

const STATUS_META: Record<
  ChampagneGoalStatus,
  { label: string; shortLabel: string; toneClass: string }
> = {
  working: {
    label: 'Still working towards it',
    shortLabel: 'In Progress',
    toneClass: 'bg-[#F3E2CE] text-[#5B0435] border-[#E0AE7F]',
  },
  achieved: {
    label: 'Achieved',
    shortLabel: 'Achieved',
    toneClass: 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]',
  },
  changed: {
    label: 'Changed along the way',
    shortLabel: 'Evolved',
    toneClass: 'bg-[#EDA062]/30 text-[#633F34] border-[#EDA062]',
  },
  released: {
    label: 'No longer important to me',
    shortLabel: 'Let Go',
    toneClass: 'bg-[#E5E0DA] text-[#633F34] border-[#633F34]/25',
  },
};

const CHALK_FONT_CLASS: Record<ChalkFontOption, string> = {
  caveat: 'font-handwritten',
  'fraunces-italic': 'font-serif-display italic',
  'playfair-italic': 'font-editorial italic',
  typewriter: 'font-typewriter',
};

const CHALK_FONT_LABELS: Array<{ id: ChalkFontOption; label: string }> = [
  { id: 'caveat', label: 'Handwritten Chalk' },
  { id: 'fraunces-italic', label: 'Vintage Serif Italic' },
  { id: 'playfair-italic', label: 'Editorial Script' },
  { id: 'typewriter', label: 'Typewriter Marker' },
];

export const ChampagnePromisesView: React.FC<ChampagnePromisesViewProps> = ({
  state,
  ownerName,
  onSaveState,
}) => {
  const [selectedBottleKey, setSelectedBottleKey] = useState<ChampagneBottleKey | null>(null);
  const [openYearModalOpen, setOpenYearModalOpen] = useState(false);
  const [letterModalOpen, setLetterModalOpen] = useState(false);
  const [guestPreview, setGuestPreview] = useState(false);

  // Chalk Pen Studio draft inputs
  const [newGoalText, setNewGoalText] = useState('');
  const [newGoalNote, setNewGoalNote] = useState('');
  const [newGoalFont, setNewGoalFont] = useState<ChalkFontOption>('caveat');
  const [newGoalSize, setNewGoalSize] = useState<number>(18);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);

  // New Year creator inline toggle
  const [addingYear, setAddingYear] = useState(false);
  const [nextYearInput, setNextYearInput] = useState(
    String(Math.max(...state.years.map((y) => y.year), new Date().getFullYear()) + 1)
  );

  // Future Letter draft / edit state
  const [editingLetterId, setEditingLetterId] = useState<string | null>(null);
  const [creatingLetter, setCreatingLetter] = useState(false);
  const [letterTitle, setLetterTitle] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [letterOpenDate, setLetterOpenDate] = useState('');
  const [letterStyle, setLetterStyle] = useState<ChampagneFutureLetter['envelopeStyle']>('cream-gold');
  const [letterSealColor, setLetterSealColor] = useState('#5B0435');
  const [letterPrivacy, setLetterPrivacy] = useState<PrivacyLevel>('private');
  const [activeLetterId, setActiveLetterId] = useState<string | null>(
    state.futureLetters[0]?.id ?? null
  );

  const todayISO = new Date().toISOString().slice(0, 10);

  const activeCollection = useMemo<ChampagneAnnualCollection>(() => {
    return (
      state.years.find((y) => y.year === state.activeYear) ??
      state.years[0] ?? {
        year: new Date().getFullYear(),
        goals: [],
        createdAt: new Date().toISOString(),
      }
    );
  }, [state.years, state.activeYear]);

  const sortedYears = useMemo(
    () => [...state.years].sort((a, b) => b.year - a.year),
    [state.years]
  );

  const selectedBottle = useMemo(
    () => CHAMPAGNE_BOTTLES.find((b) => b.key === selectedBottleKey) ?? null,
    [selectedBottleKey]
  );

  const goalsByBottle = useMemo(() => {
    const map: Record<ChampagneBottleKey, ChampagneGoal[]> = {
      dreams: [],
      adventures: [],
      growth: [],
      happiness: [],
      wishes: [],
    };
    activeCollection.goals.forEach((g) => {
      if (map[g.bottleKey]) map[g.bottleKey].push(g);
    });
    return map;
  }, [activeCollection.goals]);

  const totalGoalsCount = activeCollection.goals.length;
  const achievedCount = activeCollection.goals.filter((g) => g.status === 'achieved').length;
  const goldenStarsCount = activeCollection.goals.filter((g) => g.goldenStarAttached).length;

  const visibleLetters = useMemo(
    () =>
      state.futureLetters.filter((ltr) => {
        if (guestPreview && ltr.privacy === 'private') return false;
        return true;
      }),
    [state.futureLetters, guestPreview]
  );

  const activeLetter = useMemo(
    () =>
      visibleLetters.find((l) => l.id === activeLetterId) ?? visibleLetters[0] ?? null,
    [visibleLetters, activeLetterId]
  );

  const updateActiveYearGoals = (updater: (goals: ChampagneGoal[]) => ChampagneGoal[]) => {
    onSaveState({
      ...state,
      years: state.years.map((col) =>
        col.year === activeCollection.year
          ? { ...col, goals: updater(col.goals) }
          : col
      ),
    });
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBottleKey || !newGoalText.trim()) return;
    const now = new Date().toISOString();
    const created: ChampagneGoal = {
      id: `cg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      bottleKey: selectedBottleKey,
      text: newGoalText.trim(),
      originalText: newGoalText.trim(),
      status: 'working',
      goldenStarAttached: false,
      personalNote: newGoalNote.trim() || undefined,
      fontFamily: newGoalFont,
      fontSizePx: newGoalSize,
      createdAt: now,
      updatedAt: now,
    };
    updateActiveYearGoals((goals) => [...goals, created]);
    setNewGoalText('');
    setNewGoalNote('');
  };

  const handleUpdateGoal = (goalId: string, patch: Partial<ChampagneGoal>) => {
    const now = new Date().toISOString();
    updateActiveYearGoals((goals) =>
      goals.map((g) => (g.id === goalId ? { ...g, ...patch, updatedAt: now } : g))
    );
  };

  const handleDeleteGoal = (goalId: string) => {
    updateActiveYearGoals((goals) => goals.filter((g) => g.id !== goalId));
    if (editingGoalId === goalId) setEditingGoalId(null);
  };

  const handleCreateAnnualCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const yr = Number(nextYearInput);
    if (!Number.isInteger(yr) || yr < 2000 || yr > 2150) return;
    if (state.years.some((y) => y.year === yr)) {
      onSaveState({ ...state, activeYear: yr });
      setAddingYear(false);
      return;
    }
    const created: ChampagneAnnualCollection = {
      year: yr,
      goals: [],
      yearEndSummary: '',
      createdAt: new Date().toISOString(),
    };
    onSaveState({
      ...state,
      activeYear: yr,
      years: [created, ...state.years],
    });
    setAddingYear(false);
  };

  const handleUpdateYearSummary = (year: number, summary: string) => {
    onSaveState({
      ...state,
      years: state.years.map((col) =>
        col.year === year ? { ...col, yearEndSummary: summary } : col
      ),
    });
  };

  const handleUpdateYearGoalReflection = (year: number, goalId: string, reflection: string) => {
    const now = new Date().toISOString();
    onSaveState({
      ...state,
      years: state.years.map((col) =>
        col.year === year
          ? {
              ...col,
              goals: col.goals.map((g) =>
                g.id === goalId ? { ...g, yearReflection: reflection, updatedAt: now } : g
              ),
            }
          : col
      ),
    });
  };

  const openLetterComposer = (existing?: ChampagneFutureLetter) => {
    if (existing) {
      setEditingLetterId(existing.id);
      setLetterTitle(existing.title);
      setLetterBody(existing.content);
      setLetterOpenDate(existing.openDateISO ?? '');
      setLetterStyle(existing.envelopeStyle);
      setLetterSealColor(existing.waxSealColor);
      setLetterPrivacy(existing.privacy);
    } else {
      setEditingLetterId(null);
      setLetterTitle(`New Year’s Reflection · ${activeCollection.year}`);
      setLetterBody('');
      setLetterOpenDate(`${activeCollection.year}-12-31`);
      setLetterStyle('cream-gold');
      setLetterSealColor('#5B0435');
      setLetterPrivacy('private');
    }
    setCreatingLetter(true);
  };

  const handleSaveFutureLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!letterTitle.trim() || !letterBody.trim()) return;
    const now = new Date().toISOString();
    if (editingLetterId) {
      onSaveState({
        ...state,
        futureLetters: state.futureLetters.map((ltr) =>
          ltr.id === editingLetterId
            ? {
                ...ltr,
                title: letterTitle.trim(),
                content: letterBody.trim(),
                openDateISO: letterOpenDate || undefined,
                envelopeStyle: letterStyle,
                waxSealColor: letterSealColor,
                privacy: letterPrivacy,
                updatedAt: now,
              }
            : ltr
        ),
      });
      setActiveLetterId(editingLetterId);
    } else {
      const created: ChampagneFutureLetter = {
        id: `cfl_${Date.now()}`,
        year: activeCollection.year,
        title: letterTitle.trim(),
        dateWrittenISO: todayISO,
        openDateISO: letterOpenDate || undefined,
        content: letterBody.trim(),
        waxSealColor: letterSealColor,
        envelopeStyle: letterStyle,
        privacy: letterPrivacy,
        createdAt: now,
        updatedAt: now,
      };
      onSaveState({
        ...state,
        futureLetters: [created, ...state.futureLetters],
      });
      setActiveLetterId(created.id);
    }
    setCreatingLetter(false);
  };

  const handleDeleteFutureLetter = (id: string) => {
    const remaining = state.futureLetters.filter((l) => l.id !== id);
    onSaveState({
      ...state,
      futureLetters: remaining,
    });
    setActiveLetterId(remaining[0]?.id ?? null);
  };

  const renderBottleGraphic = (
    bottle: ChampagneBottleDefinition,
    bottleGoals: ChampagneGoal[],
    isSelected: boolean,
    isSpotlight = false
  ) => {
    const achievedInBottle = bottleGoals.filter((g) => g.status === 'achieved').length;
    const starsInBottle = bottleGoals.filter((g) => g.goldenStarAttached).length;
    const visibleLines = bottleGoals.slice(0, isSpotlight ? 6 : 4);
    const uid = `bot_${bottle.key}_${isSpotlight ? 'spot' : 'shelf'}`;

    return (
      <div
        className={`relative select-none transition-all duration-300 ${
          isSpotlight
            ? 'w-[220px] sm:w-[248px] mx-auto'
            : isSelected
              ? 'w-[154px] sm:w-[170px] -translate-y-3 scale-[1.04]'
              : 'w-[148px] sm:w-[164px] hover:-translate-y-2 hover:scale-[1.02]'
        }`}
      >
        {/* Warm Ambient Shelf Aura on Hover / Focus */}
        <div
          aria-hidden="true"
          className="absolute -inset-x-3 top-12 bottom-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(237,160,98,0.22) 0%, transparent 72%)',
          }}
        />

        {/* Realistic Layered Glass Bottle Silhouette SVG */}
        <div className="relative">
          <svg
            viewBox="0 0 200 470"
            className="w-full h-auto drop-shadow-[0_18px_20px_rgba(24,10,6,0.48)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${uid}_glass`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={bottle.glassTo} />
                <stop offset="18%" stopColor={bottle.glassFrom} />
                <stop offset="44%" stopColor={bottle.glassMid} />
                <stop offset="76%" stopColor={bottle.glassFrom} />
                <stop offset="100%" stopColor={bottle.glassTo} />
              </linearGradient>
              <linearGradient id={`${uid}_foil`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={bottle.foilTo} />
                <stop offset="32%" stopColor={bottle.foilFrom} />
                <stop offset="56%" stopColor="#FFF0C4" />
                <stop offset="82%" stopColor={bottle.foilFrom} />
                <stop offset="100%" stopColor={bottle.foilTo} />
              </linearGradient>
              <linearGradient id={`${uid}_shine`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                <stop offset="35%" stopColor="rgba(255,250,240,0.28)" />
                <stop offset="65%" stopColor="rgba(255,250,240,0.08)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>
              <linearGradient id={`${uid}_rim`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,244,218,0.42)" />
                <stop offset="100%" stopColor="rgba(255,244,218,0.02)" />
              </linearGradient>
            </defs>

            {/* Contact shadow on oak shelf */}
            <ellipse cx="100" cy="458" rx="68" ry="8" fill="rgba(18,8,5,0.52)" />

            {/* Natural Champagne Cork Crown */}
            <path
              d="M84 18 C84 10, 116 10, 116 18 L115 32 L85 32 Z"
              fill="#C79F70"
              stroke="#7A5734"
              strokeWidth="1"
            />
            <ellipse cx="100" cy="14" rx="14" ry="3.5" fill="#DFBE92" opacity="0.65" />

            {/* Gold Foil Capsule & Lip Ring */}
            <path
              d="M82 31 L118 31 L120 42 L117 45 L122 108 C110 112, 90 112, 78 108 L83 45 L80 42 Z"
              fill={`url(#${uid}_foil)`}
            />
            {/* Embossed Neck Collar Ribbon */}
            <path
              d="M78 104 Q100 111 122 104 L123 116 Q100 123 77 116 Z"
              fill={bottle.labelAccent}
              stroke="#EDA062"
              strokeWidth="1.2"
            />
            <text
              x="100"
              y="113"
              textAnchor="middle"
              fill="#FBF4EC"
              fontSize="7.5"
              letterSpacing="1.8"
              fontFamily="Fraunces, Georgia, serif"
            >
              {activeCollection.year}
            </text>

            {/* Champagne Bottle Dark Glass Body */}
            <path
              d="M77 115
                 C74 146, 40 165, 36 218
                 L34 432
                 C34 450, 48 456, 100 456
                 C152 456, 166 450, 166 432
                 L164 218
                 C160 165, 126 146, 123 115 Z"
              fill={`url(#${uid}_glass)`}
              stroke="rgba(255,244,218,0.16)"
              strokeWidth="1"
            />

            {/* Bottle Base Punt Reflection */}
            <path
              d="M46 438 Q100 422 154 438"
              fill="none"
              stroke="rgba(255,240,210,0.12)"
              strokeWidth="2"
            />

            {/* Left Shoulder & Body Specular Glass Highlights */}
            <path
              d="M81 126 C77 156, 49 175, 47 220 L46 426 L60 426 L61 222 C63 178, 86 156, 89 126 Z"
              fill={`url(#${uid}_shine)`}
            />
            <path
              d="M148 220 L150 424"
              stroke={`url(#${uid}_rim)`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M42 222 L41 424"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />

            {/* Gold Foil Crest Medallion on Upper Shoulder */}
            <circle
              cx="100"
              cy="158"
              r="11"
              fill="none"
              stroke="#E8C478"
              strokeWidth="1"
              opacity="0.78"
            />
            <text
              x="100"
              y="161.5"
              textAnchor="middle"
              fill="#E8C478"
              fontSize="9"
              fontWeight="600"
              fontFamily="Fraunces, Georgia, serif"
            >
              {bottle.numberRoman}
            </text>
          </svg>

          {/* Cream / Ivory Textured Paper Label Positioned Directly on the Bottle */}
          <div
            className="absolute left-[19%] right-[19%] top-[39%] rounded-[4px] px-2 py-2.5 text-center shadow-[0_3px_10px_rgba(0,0,0,0.42)] border border-[#D4AF6A]"
            style={{
              backgroundColor: bottle.labelTint,
              backgroundImage:
                'radial-gradient(circle at 30% 20%, rgba(255,255,255,0.65), transparent 65%)',
            }}
          >
            <div className="border border-[#B8934A]/55 rounded-[2px] px-1.5 py-1.5">
              <p
                className="text-[7px] uppercase tracking-[0.18em] font-medium"
                style={{ color: bottle.labelAccent }}
              >
                {bottle.vintageTag}
              </p>
              <h3 className="font-serif-display text-[10px] sm:text-[11px] font-bold tracking-wide text-[#2E1610] leading-tight mt-0.5">
                {bottle.title}
              </h3>
              <div className="mt-1 pt-1 border-t border-[#B8934A]/35 flex items-center justify-center gap-1.5 text-[8px] font-semibold text-[#633F34]">
                <span>{bottleGoals.length} {bottleGoals.length === 1 ? 'wish' : 'wishes'}</span>
                {starsInBottle > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#9B6B16]">
                    · <Star className="w-2.5 h-2.5 fill-[#EDA062] text-[#9B6B16]" />
                    {starsInBottle}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* White Chalk-Pen Handwriting Directly on Dark Glass Below Label */}
          <div className="absolute left-[20%] right-[20%] top-[61%] bottom-[8%] flex flex-col justify-start gap-1 overflow-hidden pointer-events-none px-1">
            {visibleLines.length === 0 ? (
              <p className="font-handwritten text-[13px] text-[#FBF4EC]/55 text-center leading-tight mt-2">
                Click to write in chalk...
              </p>
            ) : (
              visibleLines.map((goal) => {
                const fontCls = CHALK_FONT_CLASS[goal.fontFamily] || 'font-handwritten';
                const clampedPreviewSize = isSpotlight
                  ? Math.min(15, Math.max(11, Math.round(goal.fontSizePx * 0.78)))
                  : Math.min(13, Math.max(10, Math.round(goal.fontSizePx * 0.68)));

                return (
                  <div
                    key={goal.id}
                    className={`flex items-start gap-1 leading-tight ${
                      goal.status === 'released' ? 'opacity-45 line-through' : 'opacity-95'
                    }`}
                  >
                    {goal.goldenStarAttached ? (
                      <Star className="w-2.5 h-2.5 text-[#F6D37A] fill-[#F6D37A] shrink-0 mt-0.5 drop-shadow-[0_0_4px_rgba(237,160,98,0.85)]" />
                    ) : (
                      <span className="text-[#FBF4EC]/70 text-[9px] mt-0.5 shrink-0">•</span>
                    )}
                    <span
                      className={`${fontCls} text-[#FFFDF7] line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]`}
                      style={{ fontSize: `${clampedPreviewSize}px` }}
                    >
                      {goal.text}
                    </span>
                  </div>
                );
              })
            )}
            {bottleGoals.length > visibleLines.length && (
              <p className="text-[8px] text-[#F2D696] text-center tracking-wide mt-0.5">
                +{bottleGoals.length - visibleLines.length} more
              </p>
            )}
          </div>

          {/* Floating Golden Star Seal Badge when Goals Achieved */}
          {achievedInBottle > 0 && !isSpotlight && (
            <div
              title={`${achievedInBottle} achieved`}
              className="absolute top-[11%] right-[12%] px-1.5 py-0.5 rounded-full bg-[#3D1D14]/90 border border-[#EDA062]/80 text-[#F6D37A] text-[9px] font-semibold flex items-center gap-0.5 shadow-md"
            >
              <Star className="w-2.5 h-2.5 fill-[#EDA062] text-[#EDA062]" />
              <span className="tabular-nums">{achievedInBottle}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Architectural Champagne Installation Container */}
      <section className="rounded-2xl border border-[#633F34]/28 overflow-hidden shadow-[0_22px_48px_-14px_rgba(45,16,22,0.34)] bg-gradient-to-b from-[#2A1519] via-[#3A1D22] to-[#291416] text-[#FBF4EC] relative">
        {/* Warm Sconce Library Lighting Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 22% 12%, rgba(237,160,98,0.16), transparent 48%), radial-gradient(ellipse at 78% 12%, rgba(224,174,127,0.15), transparent 48%)',
          }}
        />

        {/* Header & Year Controls */}
        <div className="relative z-10 px-5 sm:px-8 pt-7 pb-5 border-b border-[#EDA062]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#EDA062] font-semibold">
              Private Cellar Shelf · Reading Room Reserve
            </p>
            <h2 className="font-serif-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#FFF8EF]">
              THE CHAMPAGNE PROMISES
            </h2>
            <p className="font-handwritten text-xl sm:text-2xl text-[#EBD2B7]">
              Five bottles. Five intentions. One beautiful new beginning.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Year Switcher preserving past years */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/25 border border-[#EDA062]/25">
              {sortedYears.map((col) => (
                <button
                  key={col.year}
                  type="button"
                  onClick={() => onSaveState({ ...state, activeYear: col.year })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                    col.year === activeCollection.year
                      ? 'bg-[#EDA062] text-[#3B171D] shadow-xs'
                      : 'text-[#F3E2CE]/80 hover:text-white'
                  }`}
                >
                  {col.year}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAddingYear((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#EDA062] hover:bg-white/10 cursor-pointer flex items-center gap-1"
                title="Create a new year collection"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Year</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setGuestPreview((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                guestPreview
                  ? 'bg-[#EDA062] text-[#3B171D] border-[#EDA062]'
                  : 'bg-black/25 text-[#F3E2CE] border-[#EDA062]/30 hover:border-[#EDA062]'
              }`}
            >
              {guestPreview ? <Eye className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
              <span>{guestPreview ? 'Guest Preview' : 'Private Cellar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setOpenYearModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] hover:bg-[#700743] border border-[#EDA062]/60 text-[#FFF8EF] text-xs font-semibold cursor-pointer shadow-sm"
            >
              <History className="w-3.5 h-3.5 text-[#EDA062]" />
              <span>OPEN MY YEAR</span>
            </button>
          </div>
        </div>

        {/* Inline New Year Form */}
        {addingYear && (
          <form
            onSubmit={handleCreateAnnualCollection}
            className="relative z-10 mx-5 sm:mx-8 mt-4 p-3.5 rounded-xl bg-black/30 border border-[#EDA062]/35 flex flex-wrap items-center gap-3 text-xs"
          >
            <span className="text-[#F3E2CE]">
              Start a fresh five-bottle cellar for a new year (all past years stay preserved):
            </span>
            <input
              type="number"
              min={2020}
              max={2150}
              value={nextYearInput}
              onChange={(e) => setNextYearInput(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg bg-[#FBF4EC] text-[#5B0435] font-semibold tabular-nums"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-[#EDA062] text-[#3B171D] font-semibold cursor-pointer"
            >
              Create Year Shelf
            </button>
            <button
              type="button"
              onClick={() => setAddingYear(false)}
              className="text-[#E0AE7F] hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}

        {/* The Five Bottles Display Shelf + Decorative Future Letter Envelope */}
        <div className="relative z-10 pt-8">
          <div className="px-4 sm:px-8 flex items-end justify-start lg:justify-between gap-4 sm:gap-5 overflow-x-auto pb-2 no-scrollbar">
            {CHAMPAGNE_BOTTLES.map((bottle) => {
              const bottleGoals = goalsByBottle[bottle.key];
              const isSelected = selectedBottleKey === bottle.key;
              return (
                <button
                  key={bottle.key}
                  type="button"
                  onClick={() => setSelectedBottleKey(bottle.key)}
                  className="group shrink-0 flex flex-col items-center focus:outline-none cursor-pointer pb-1"
                  aria-label={`Open bottle ${bottle.title} (${bottleGoals.length} promises)`}
                >
                  {renderBottleGraphic(bottle, bottleGoals, isSelected, false)}
                </button>
              );
            })}

            {/* Decorative Future Self Wax-Sealed Envelope Beside the Bottles */}
            <div className="shrink-0 pl-2 sm:pl-4 pb-2 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setLetterModalOpen(true)}
                className="group relative w-[138px] h-[96px] rounded-md bg-gradient-to-br from-[#FBF4EC] to-[#EBD2B7] border border-[#D4AF6A] shadow-[0_14px_24px_rgba(12,4,2,0.5)] hover:-translate-y-1.5 transition-transform duration-300 cursor-pointer overflow-hidden"
                aria-label="Open Letter to My Future Self"
              >
                {/* Diagonal Envelope Flap */}
                <svg viewBox="0 0 140 96" className="absolute inset-0 w-full h-full pointer-events-none">
                  <path
                    d="M0 0 L70 50 L140 0"
                    fill="rgba(224,174,127,0.32)"
                    stroke="rgba(164,82,76,0.35)"
                    strokeWidth="1"
                  />
                  <path
                    d="M0 96 L52 52 M140 96 L88 52"
                    stroke="rgba(99,63,52,0.22)"
                    strokeWidth="1"
                  />
                </svg>

                {/* Wax Seal */}
                <span className="relative z-10 inline-flex w-8 h-8 rounded-full bg-[#5B0435] border-2 border-[#EDA062]/75 shadow-md items-center justify-center text-[#EDA062] mt-3">
                  <Feather className="w-3.5 h-3.5" />
                </span>

                <p className="relative z-10 font-handwritten text-[14px] text-[#5B0435] font-semibold mt-1 px-2 truncate">
                  To Future {ownerName}
                </p>
                <p className="relative z-10 text-[8px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold">
                  {guestPreview
                    ? `${visibleLetters.length} Shared`
                    : `${state.futureLetters.length} Letter${state.futureLetters.length === 1 ? '' : 's'}`}
                </p>
              </button>
            </div>
          </div>

          {/* Solid Antique Wooden Shelf Plank */}
          <div className="relative h-8 w-full shelf-plank-walnut border-t border-[#EDA062]/30">
            <span
              aria-hidden="true"
              className="hidden sm:block absolute left-12 -bottom-3 w-5 h-3 rounded-b-sm bg-[#8C6226] shadow-sm"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute right-12 -bottom-3 w-5 h-3 rounded-b-sm bg-[#8C6226] shadow-sm"
            />
          </div>

          {/* Engraved Brass Plaque Beneath the Bottles */}
          <div className="bg-[#231012] px-5 sm:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-black/35">
            <div className="px-5 py-2.5 rounded-lg bg-gradient-to-b from-[#DFB96E] via-[#C69B4A] to-[#9B722A] text-[#2B140C] shadow-[inset_0_1px_0_rgba(255,248,220,0.65),0_6px_16px_rgba(0,0,0,0.45)] border border-[#6E4D14] text-center md:text-left">
              <p className="font-serif-display text-xs sm:text-sm font-bold tracking-[0.14em] uppercase">
                Private Reserve · {activeCollection.year} Intentions
              </p>
              <p className="text-[11px] font-medium opacity-85">
                Click any bottle to write with white chalk pen, track progress, or attach golden stars.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#F3E2CE]">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/25 border border-[#EDA062]/25">
                <Award className="w-4 h-4 text-[#EDA062]" />
                <span className="tabular-nums font-semibold">
                  {achievedCount} / {totalGoalsCount} Completed
                </span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/25 border border-[#EDA062]/25">
                <Star className="w-4 h-4 text-[#F6D37A] fill-[#F6D37A]" />
                <span className="tabular-nums font-semibold">
                  {goldenStarsCount} Golden {goldenStarsCount === 1 ? 'Star' : 'Stars'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLetterModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FBF4EC]/10 hover:bg-[#FBF4EC]/20 border border-[#EDA062]/35 text-[#EDA062] font-semibold cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Letter to Future Self</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Five Bottle Guide Cards Below Shelf (Quick Access & Category Clarity) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {CHAMPAGNE_BOTTLES.map((bottle) => {
          const goals = goalsByBottle[bottle.key];
          const done = goals.filter((g) => g.status === 'achieved').length;
          return (
            <button
              key={bottle.key}
              type="button"
              onClick={() => setSelectedBottleKey(bottle.key)}
              className="text-left stationery-card rounded-xl p-4 border border-[#633F34]/20 hover:border-[#5B0435] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold">
                  <span>Bottle {bottle.numberRoman}</span>
                  <span className="tabular-nums">{done}/{goals.length} done</span>
                </div>
                <h3 className="font-serif-display text-base font-semibold text-[#5B0435] mt-1">
                  {bottle.title}
                </h3>
                <p className="text-xs text-[#633F34]/85 mt-1 leading-relaxed">
                  {bottle.description}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#5B0435] inline-flex items-center gap-1">
                <PenTool className="w-3 h-3 text-[#A4524C]" />
                <span>Write with chalk pen</span>
              </span>
            </button>
          );
        })}
      </section>

      {/* BOTTLE WHITE CHALK PEN STUDIO MODAL */}
      {selectedBottle && (
        <div
          onClick={() => {
            setSelectedBottleKey(null);
            setEditingGoalId(null);
          }}
          className="fixed inset-0 z-50 bg-[#1B090E]/75 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#EDA062]/40 bg-[#FBF4EC] shadow-2xl grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Left Dark Glass Spotlight Preview */}
            <div className="lg:col-span-5 bg-gradient-to-b from-[#231013] via-[#2F171B] to-[#1D0D0F] p-6 flex flex-col items-center justify-between text-[#FBF4EC] border-b lg:border-b-0 lg:border-r border-[#633F34]/25">
              <div className="w-full flex items-center justify-between text-xs text-[#EDA062]">
                <span className="uppercase tracking-[0.16em] font-semibold">
                  Bottle {selectedBottle.numberRoman} · {activeCollection.year}
                </span>
                <span className="tabular-nums">
                  {goalsByBottle[selectedBottle.key].filter((g) => g.goldenStarAttached).length} Stars
                </span>
              </div>

              <div className="my-4">
                {renderBottleGraphic(
                  selectedBottle,
                  goalsByBottle[selectedBottle.key],
                  true,
                  true
                )}
              </div>

              <div className="text-center max-w-xs space-y-1">
                <h3 className="font-serif-display text-lg font-semibold text-[#FFF8EF]">
                  {selectedBottle.title}
                </h3>
                <p className="text-xs text-[#F3E2CE]/80 leading-relaxed">
                  {selectedBottle.description}
                </p>
              </div>
            </div>

            {/* Right Interactive White Chalk Writing Desk */}
            <div className="lg:col-span-7 p-5 sm:p-7 space-y-5 bg-[#FBF4EC]">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#633F34]/15">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#A4524C] font-semibold flex items-center gap-1.5">
                    <PenTool className="w-3.5 h-3.5 text-[#5B0435]" />
                    <span>White Chalk Pen Studio</span>
                  </p>
                  <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                    {selectedBottle.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBottleKey(null);
                    setEditingGoalId(null);
                  }}
                  aria-label="Close bottle"
                  className="p-2 rounded-lg hover:bg-[#EEDCC5] text-[#633F34] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Add a New Chalk Promise Form */}
              <form
                onSubmit={handleAddGoal}
                className="rounded-xl p-4 bg-[#1F2D23] text-[#FFFDF7] border border-[#633F34]/35 shadow-inner space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#E8C478]">
                  <span className="uppercase tracking-[0.14em] font-semibold">
                    Write Directly on Dark Glass
                  </span>
                  <div className="flex items-center gap-2">
                    <Type className="w-3.5 h-3.5" />
                    <select
                      value={newGoalFont}
                      onChange={(e) => setNewGoalFont(e.target.value as ChalkFontOption)}
                      aria-label="Chalk pen font"
                      className="bg-black/30 border border-[#E8C478]/35 rounded px-2 py-1 text-[11px] text-[#FFF8EF]"
                    >
                      {CHALK_FONT_LABELS.map((f) => (
                        <option key={f.id} value={f.id} className="text-[#3D211B]">
                          {f.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="range"
                      min={14}
                      max={24}
                      value={newGoalSize}
                      onChange={(e) => setNewGoalSize(Number(e.target.value))}
                      aria-label="Chalk text size"
                      className="w-16 accent-[#EDA062]"
                    />
                    <span className="tabular-nums text-[10px]">{newGoalSize}px</span>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={newGoalText}
                  onChange={(e) => setNewGoalText(e.target.value)}
                  placeholder="Write a promise, dream, or wish with the white chalk pen..."
                  className={`w-full px-3 py-2 rounded-lg bg-black/25 border border-white/20 text-[#FFFDF7] placeholder:text-white/45 focus:outline-none focus:border-[#EDA062] ${CHALK_FONT_CLASS[newGoalFont]}`}
                  style={{ fontSize: `${newGoalSize}px` }}
                />

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newGoalNote}
                    onChange={(e) => setNewGoalNote(e.target.value)}
                    placeholder="Personal note or why this matters (optional)..."
                    className="flex-1 px-3 py-2 rounded-lg bg-black/20 border border-white/15 text-xs text-[#F3E2CE] placeholder:text-white/40"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#EDA062] hover:bg-[#e5924f] text-[#3B171D] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add to Bottle</span>
                  </button>
                </div>
              </form>

              {/* Saved Goals List for Selected Bottle */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#633F34]">
                  <span className="font-semibold text-[#5B0435]">
                    Promises on This Bottle ({goalsByBottle[selectedBottle.key].length})
                  </span>
                  <span className="text-[11px] text-[#A4524C]">
                    All changes save automatically
                  </span>
                </div>

                {goalsByBottle[selectedBottle.key].length === 0 ? (
                  <p className="text-sm text-[#633F34]/75 py-6 text-center bg-white/60 rounded-xl border border-[#633F34]/15">
                    No promises chalked onto this bottle yet for {activeCollection.year}. Use the white pen above to add your first intention.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {goalsByBottle[selectedBottle.key].map((goal) => {
                      const isEditing = editingGoalId === goal.id;
                      const meta = STATUS_META[goal.status];
                      return (
                        <div
                          key={goal.id}
                          className="rounded-xl bg-white border border-[#633F34]/20 p-4 space-y-3 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 space-y-1.5">
                              {isEditing ? (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={goal.text}
                                    onChange={(e) =>
                                      handleUpdateGoal(goal.id, { text: e.target.value })
                                    }
                                    className={`w-full px-3 py-1.5 rounded-lg bg-[#1F2D23] text-[#FFFDF7] border border-[#5B0435]/40 ${CHALK_FONT_CLASS[goal.fontFamily]}`}
                                    style={{ fontSize: `${goal.fontSizePx}px` }}
                                  />
                                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                    <select
                                      value={goal.fontFamily}
                                      onChange={(e) =>
                                        handleUpdateGoal(goal.id, {
                                          fontFamily: e.target.value as ChalkFontOption,
                                        })
                                      }
                                      className="px-2 py-1 rounded border border-[#633F34]/20 bg-[#FBF4EC]"
                                    >
                                      {CHALK_FONT_LABELS.map((f) => (
                                        <option key={f.id} value={f.id}>
                                          {f.label}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="range"
                                      min={14}
                                      max={24}
                                      value={goal.fontSizePx}
                                      onChange={(e) =>
                                        handleUpdateGoal(goal.id, {
                                          fontSizePx: Number(e.target.value),
                                        })
                                      }
                                      className="w-20 accent-[#5B0435]"
                                    />
                                    <span className="tabular-nums text-[#633F34]">
                                      {goal.fontSizePx}px
                                    </span>
                                  </div>
                                  <input
                                    type="text"
                                    value={goal.personalNote ?? ''}
                                    onChange={(e) =>
                                      handleUpdateGoal(goal.id, { personalNote: e.target.value })
                                    }
                                    placeholder="Personal note..."
                                    className="w-full px-3 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs text-[#633F34]"
                                  />
                                </div>
                              ) : (
                                <>
                                  <p
                                    className={`${CHALK_FONT_CLASS[goal.fontFamily]} text-[#5B0435] leading-snug`}
                                    style={{ fontSize: `${goal.fontSizePx}px` }}
                                  >
                                    {goal.text}
                                  </p>
                                  {goal.originalText && goal.originalText !== goal.text && (
                                    <p className="text-[11px] text-[#A4524C]">
                                      Originally written: &ldquo;{goal.originalText}&rdquo;
                                    </p>
                                  )}
                                  {goal.personalNote && (
                                    <p className="text-xs text-[#633F34]/85">
                                      {goal.personalNote}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingGoalId(isEditing ? null : goal.id)
                                }
                                className="p-2 rounded-lg hover:bg-[#F3E2CE] text-[#5B0435] cursor-pointer"
                                title={isEditing ? 'Done editing' : 'Edit goal'}
                              >
                                {isEditing ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <Edit3 className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteGoal(goal.id)}
                                className="p-2 rounded-lg hover:bg-[#F3E2CE] text-[#A4524C] cursor-pointer"
                                title="Delete goal"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Status Selector + Golden Star Toggle */}
                          <div className="pt-2.5 border-t border-[#633F34]/12 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(Object.keys(STATUS_META) as ChampagneGoalStatus[]).map((st) => {
                                const active = goal.status === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => handleUpdateGoal(goal.id, { status: st })}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                                      active
                                        ? STATUS_META[st].toneClass
                                        : 'bg-[#FBF4EC] text-[#633F34] border-[#633F34]/15 hover:border-[#A4524C]'
                                    }`}
                                  >
                                    {STATUS_META[st].label}
                                  </button>
                                );
                              })}
                            </div>

                            {goal.status === 'achieved' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateGoal(goal.id, {
                                    goldenStarAttached: !goal.goldenStarAttached,
                                  })
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-all ${
                                  goal.goldenStarAttached
                                    ? 'bg-[#EDA062]/30 border-[#EDA062] text-[#5B0435]'
                                    : 'bg-white border-[#633F34]/20 text-[#633F34]'
                                }`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    goal.goldenStarAttached
                                      ? 'fill-[#EDA062] text-[#9B6B16]'
                                      : 'text-[#A4524C]'
                                  }`}
                                />
                                <span>
                                  {goal.goldenStarAttached
                                    ? 'Golden Star on Bottle'
                                    : 'Attach Golden Star'}
                                </span>
                              </button>
                            )}

                            {goal.status !== 'achieved' && (
                              <span className="text-[10px] text-[#A4524C] font-medium">
                                {meta.shortLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OPEN MY YEAR — Annual Reveal & Reflections Modal */}
      {openYearModalOpen && (
        <div
          onClick={() => setOpenYearModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#230916]/72 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto stationery-card rounded-2xl border border-[#633F34]/25 shadow-2xl"
          >
            <div className="bg-[#5B0435] text-[#FBF4EC] px-6 py-5 flex items-center justify-between gap-3 sticky top-0 z-10 border-b border-[#EDA062]/30">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#EDA062] font-semibold">
                  Annual Reveal · Preserving Original Promises
                </p>
                <h2 className="font-serif-display text-2xl font-semibold">
                  Opening {activeCollection.year}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={activeCollection.year}
                  onChange={(e) =>
                    onSaveState({ ...state, activeYear: Number(e.target.value) })
                  }
                  aria-label="Choose year to review"
                  className="px-3 py-1.5 rounded-lg bg-black/25 border border-[#EDA062]/40 text-xs text-[#FFF8EF] font-semibold"
                >
                  {sortedYears.map((y) => (
                    <option key={y.year} value={y.year} className="text-[#3D211B]">
                      {y.year} Collection ({y.goals.length} goals)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setOpenYearModalOpen(false)}
                  className="p-2 rounded-lg hover:bg-white/10 text-[#FBF4EC] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Year-End Overall Reflection */}
              <div className="rounded-xl bg-white border border-[#633F34]/20 p-5 space-y-2">
                <label className="block text-xs uppercase tracking-[0.14em] text-[#A4524C] font-semibold">
                  How {activeCollection.year} Unfolded — Personal Overview
                </label>
                <textarea
                  rows={3}
                  value={activeCollection.yearEndSummary ?? ''}
                  onChange={(e) =>
                    handleUpdateYearSummary(activeCollection.year, e.target.value)
                  }
                  placeholder={`Look back at the five bottles you sealed for ${activeCollection.year} and write about what surprised you...`}
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-sm text-[#5B0435]"
                />
              </div>

              {/* All Five Bottles Review */}
              <div className="space-y-5">
                {CHAMPAGNE_BOTTLES.map((bottle) => {
                  const items = goalsByBottle[bottle.key];
                  return (
                    <div
                      key={bottle.key}
                      className="rounded-xl bg-white border border-[#633F34]/18 p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#633F34]/12">
                        <div>
                          <span className="text-[10px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold">
                            Bottle {bottle.numberRoman}
                          </span>
                          <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                            {bottle.title}
                          </h3>
                        </div>
                        <span className="text-xs font-semibold text-[#633F34] tabular-nums">
                          {items.filter((g) => g.status === 'achieved').length} of {items.length}{' '}
                          achieved
                        </span>
                      </div>

                      {items.length === 0 ? (
                        <p className="text-xs text-[#633F34]/70">
                          No promises were recorded in this bottle for {activeCollection.year}.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {items.map((goal) => (
                            <div
                              key={goal.id}
                              className="p-3.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/15 space-y-2"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <p className="font-medium text-sm text-[#5B0435] flex items-center gap-1.5">
                                    {goal.goldenStarAttached && (
                                      <Star className="w-3.5 h-3.5 fill-[#EDA062] text-[#9B6B16] shrink-0" />
                                    )}
                                    <span>{goal.text}</span>
                                  </p>
                                  {goal.originalText !== goal.text && (
                                    <p className="text-[11px] text-[#A4524C] mt-0.5">
                                      Original promise: &ldquo;{goal.originalText}&rdquo;
                                    </p>
                                  )}
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${STATUS_META[goal.status].toneClass}`}
                                >
                                  {STATUS_META[goal.status].label}
                                </span>
                              </div>

                              <input
                                type="text"
                                value={goal.yearReflection ?? ''}
                                onChange={(e) =>
                                  handleUpdateYearGoalReflection(
                                    activeCollection.year,
                                    goal.id,
                                    e.target.value
                                  )
                                }
                                placeholder="Write a reflection on what happened with this intention..."
                                className="w-full px-3 py-1.5 rounded bg-white border border-[#633F34]/20 text-xs text-[#633F34]"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LETTER TO MY FUTURE SELF MODAL */}
      {letterModalOpen && (
        <div
          onClick={() => {
            setLetterModalOpen(false);
            setCreatingLetter(false);
          }}
          className="fixed inset-0 z-50 bg-[#230916]/72 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto stationery-card rounded-2xl border border-[#633F34]/25 shadow-2xl"
          >
            <div className="bg-[#5B0435] text-[#FBF4EC] px-6 py-4 flex items-center justify-between gap-3 border-b border-[#EDA062]/25">
              <div className="flex items-center gap-2.5">
                <MailOpen className="w-5 h-5 text-[#EDA062]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#EDA062] font-semibold">
                    Champagne Cellar Correspondence
                  </p>
                  <h2 className="font-serif-display text-xl font-semibold">
                    Letters to My Future Self
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!guestPreview && (
                  <button
                    type="button"
                    onClick={() => openLetterComposer()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EDA062] text-[#3B171D] text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Write Letter</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setLetterModalOpen(false);
                    setCreatingLetter(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-[#FBF4EC] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {creatingLetter ? (
                <form onSubmit={handleSaveFutureLetter} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                        Letter Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={letterTitle}
                        onChange={(e) => setLetterTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-sm text-[#5B0435]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                        Optional Opening Date Lock
                      </label>
                      <input
                        type="date"
                        value={letterOpenDate}
                        onChange={(e) => setLetterOpenDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-sm text-[#5B0435]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                        Envelope Design
                      </label>
                      <select
                        value={letterStyle}
                        onChange={(e) =>
                          setLetterStyle(
                            e.target.value as ChampagneFutureLetter['envelopeStyle']
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                      >
                        <option value="cream-gold">Cream &amp; Gold Crest</option>
                        <option value="crimson-velvet">Crimson Velvet</option>
                        <option value="parchment-botanical">Parchment Botanical</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                        Wax Seal
                      </label>
                      <select
                        value={letterSealColor}
                        onChange={(e) => setLetterSealColor(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                      >
                        <option value="#5B0435">Crimson Violet</option>
                        <option value="#A4524C">Terracotta Wax</option>
                        <option value="#C69B4A">Antique Gold</option>
                        <option value="#633F34">Chocolate Seal</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                        Privacy
                      </label>
                      <select
                        value={letterPrivacy}
                        onChange={(e) => setLetterPrivacy(e.target.value as PrivacyLevel)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
                      >
                        <option value="private">Private (Only Me)</option>
                        <option value="shared">Shared (When Unlocked)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1">
                      Letter Contents *
                    </label>
                    <textarea
                      rows={6}
                      required
                      value={letterBody}
                      onChange={(e) => setLetterBody(e.target.value)}
                      placeholder="Write honestly to the person you will be when this envelope is opened..."
                      className="w-full px-4 py-3 rounded-xl bg-white border border-[#633F34]/20 font-handwritten text-2xl text-[#5B0435] leading-relaxed"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreatingLetter(false)}
                      className="px-4 py-2 rounded-xl bg-[#F3E2CE] text-[#633F34] text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                    >
                      Seal &amp; Save Letter
                    </button>
                  </div>
                </form>
              ) : visibleLetters.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <Sparkles className="w-8 h-8 text-[#A4524C] mx-auto opacity-80" />
                  <p className="font-serif-display text-xl text-[#5B0435]">
                    {guestPreview
                      ? 'Private letters are sealed away in Guest Preview.'
                      : 'No letters sealed beside the champagne shelf yet.'}
                  </p>
                  {!guestPreview && (
                    <button
                      type="button"
                      onClick={() => openLetterComposer()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-[#EDA062]" />
                      <span>Write First Letter</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Letter Switcher Chips if multiple */}
                  {visibleLetters.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {visibleLetters.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setActiveLetterId(l.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                            activeLetter?.id === l.id
                              ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                              : 'bg-white text-[#633F34] border-[#633F34]/20'
                          }`}
                        >
                          {l.title}
                        </button>
                      ))}
                    </div>
                  )}

                  {activeLetter && (
                    <div className="space-y-4">
                      {(() => {
                        const isDateLocked =
                          Boolean(activeLetter.openDateISO) &&
                          activeLetter.openDateISO! > todayISO;

                        const envColors =
                          activeLetter.envelopeStyle === 'crimson-velvet'
                            ? 'bg-[#5B0435] text-[#FBF4EC] border-[#EDA062]/50'
                            : activeLetter.envelopeStyle === 'parchment-botanical'
                              ? 'paper-botanical text-[#5B0435] border-[#A4524C]/35'
                              : 'paper-cream text-[#5B0435] border-[#D4AF6A]';

                        return (
                          <div
                            className={`rounded-2xl border-2 p-6 sm:p-8 shadow-md space-y-5 ${envColors}`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] opacity-85">
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5" />
                                    Written {activeLetter.dateWrittenISO}
                                  </span>
                                  <span>·</span>
                                  <span>
                                    {activeLetter.privacy === 'private'
                                      ? 'Private'
                                      : 'Shared'}
                                  </span>
                                  {activeLetter.openDateISO && (
                                    <>
                                      <span>·</span>
                                      <span>Opens {activeLetter.openDateISO}</span>
                                    </>
                                  )}
                                </div>
                                <h3 className="font-serif-display text-2xl font-semibold mt-1">
                                  {activeLetter.title}
                                </h3>
                              </div>

                              <div
                                className="w-11 h-11 rounded-full flex items-center justify-center shadow-md border-2 border-[#FBF4EC]/50 shrink-0"
                                style={{ backgroundColor: activeLetter.waxSealColor }}
                                title="Wax seal"
                              >
                                {isDateLocked ? (
                                  <Lock className="w-4 h-4 text-[#FBF4EC]" />
                                ) : (
                                  <Feather className="w-4 h-4 text-[#EDA062]" />
                                )}
                              </div>
                            </div>

                            {isDateLocked ? (
                              <div className="rounded-xl bg-black/10 border border-current/15 p-6 text-center space-y-2">
                                <Lock className="w-7 h-7 mx-auto opacity-85" />
                                <p className="font-serif-display text-lg font-semibold">
                                  Sealed Until {activeLetter.openDateISO}
                                </p>
                                <p className="text-xs opacity-80 max-w-md mx-auto">
                                  This wax seal remains unbroken until the opening date arrives, keeping your message waiting safely for your future self.
                                </p>
                              </div>
                            ) : (
                              <div className="rounded-xl bg-[#FFFDF8] text-[#5B0435] p-5 sm:p-6 border border-[#633F34]/18 shadow-inner">
                                <p className="font-handwritten text-2xl leading-relaxed whitespace-pre-wrap">
                                  {activeLetter.content}
                                </p>
                              </div>
                            )}

                            {!guestPreview && (
                              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                                <button
                                  type="button"
                                  onClick={() => openLetterComposer(activeLetter)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FBF4EC] text-[#5B0435] border border-[#633F34]/20 text-xs font-semibold cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit Letter</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFutureLetter(activeLetter.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FBF4EC] text-[#A4524C] border border-[#633F34]/20 text-xs font-semibold cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
