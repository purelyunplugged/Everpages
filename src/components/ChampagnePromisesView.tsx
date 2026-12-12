import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Type,
  Wine,
  X,
} from 'lucide-react';
import {
  ChalkFontOption,
  ChampagneAnnualCollection,
  ChampagneBottleCelebration,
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
import { PALETTE_ACCENT_SWATCHES, isColorDark } from '../data/scrapbookPalettes';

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
  { id: 'caveat', label: 'Handwritten Marker' },
  { id: 'fraunces-italic', label: 'Vintage Serif Italic' },
  { id: 'playfair-italic', label: 'Editorial Script' },
  { id: 'typewriter', label: 'Typewriter Marker' },
];

const SIP_TOAST_MESSAGES = [
  'Freshly poured! Raise your glass to every promise kept.',
  'First crisp sip — to your patience, courage, and quiet dedication.',
  'Golden effervescence — savoring how far you have come.',
  'Halfway through the glass — every small step counted.',
  'Almost the final drop — a beautiful chapter celebrated.',
  'Glass finished! Cheers to every promise honored this year.',
];

function isBottleReadyToPop(goals: ChampagneGoal[]): boolean {
  if (goals.length === 0) return false;
  const hasAchieved = goals.some((g) => g.status === 'achieved');
  const allSettled = goals.every((g) => g.status === 'achieved' || g.status === 'released');
  return hasAchieved && allSettled;
}

function playChampagnePopSound(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Cork thump + pop harmonic
    const osc = ctx.createOscillator();
    const popGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
    popGain.gain.setValueAtTime(0.32, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(popGain);
    popGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    // Gentle fizz noise
    const bufferSize = Math.floor(ctx.sampleRate * 0.75);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3200;
    const fizzGain = ctx.createGain();
    fizzGain.gain.setValueAtTime(0.14, now + 0.04);
    fizzGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    noise.connect(filter);
    filter.connect(fizzGain);
    fizzGain.connect(ctx.destination);
    noise.start(now + 0.04);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1000);
  } catch {
    // AudioContext optional
  }
}

function playChampagneClinkSound(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [1760, 2637];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.02);
      gain.gain.setValueAtTime(0.08, now + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.02);
      osc.stop(now + 0.48);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // AudioContext optional
  }
}

function playChampagnePourSound(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 1.15);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / ctx.sampleRate;
      const envelope = Math.sin(Math.min(1, t / 1.15) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * envelope * 0.55;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.linearRampToValueAtTime(2900, now + 1.0);
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.004, now + 1.15);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1300);
  } catch {
    // AudioContext optional
  }
}

type BottleAnimationPhase = 'idle' | 'shaking' | 'popping' | 'pouring';

const SPRAY_DROPLETS: Array<{ dx: string; dy: string; delay: string; size: string }> = [
  { dx: '-34px', dy: '-92px', delay: '0ms', size: 'w-2 h-2' },
  { dx: '-18px', dy: '-124px', delay: '40ms', size: 'w-1.5 h-1.5' },
  { dx: '-6px', dy: '-138px', delay: '20ms', size: 'w-2.5 h-2.5' },
  { dx: '8px', dy: '-142px', delay: '50ms', size: 'w-2 h-2' },
  { dx: '22px', dy: '-126px', delay: '30ms', size: 'w-1.5 h-1.5' },
  { dx: '38px', dy: '-96px', delay: '70ms', size: 'w-2 h-2' },
  { dx: '-46px', dy: '-68px', delay: '90ms', size: 'w-1.5 h-1.5' },
  { dx: '48px', dy: '-72px', delay: '60ms', size: 'w-1.5 h-1.5' },
  { dx: '-14px', dy: '-98px', delay: '110ms', size: 'w-1.5 h-1.5' },
  { dx: '16px', dy: '-104px', delay: '100ms', size: 'w-2 h-2' },
];

export const ChampagnePromisesView: React.FC<ChampagnePromisesViewProps> = ({
  state,
  ownerName,
  onSaveState,
}) => {
  const [selectedBottleKey, setSelectedBottleKey] = useState<ChampagneBottleKey | null>(null);
  const [bottleViewSide, setBottleViewSide] = useState<'front' | 'back'>('front');
  const [animBottleKey, setAnimBottleKey] = useState<ChampagneBottleKey | null>(null);
  const [animPhase, setAnimPhase] = useState<BottleAnimationPhase>('idle');
  const [animNonce, setAnimNonce] = useState(0);
  const [pouringVisualEmpty, setPouringVisualEmpty] = useState(false);
  const [sippingBottleKey, setSippingBottleKey] = useState<ChampagneBottleKey | null>(null);
  const [sipAnimNonce, setSipAnimNonce] = useState(0);
  const animTimersRef = useRef<number[]>([]);
  const [openYearModalOpen, setOpenYearModalOpen] = useState(false);
  const [letterModalOpen, setLetterModalOpen] = useState(false);
  const [guestPreview, setGuestPreview] = useState(false);

  const clearAnimTimers = () => {
    animTimersRef.current.forEach((id) => window.clearTimeout(id));
    animTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearAnimTimers();
  }, []);

  // White Marker Studio draft inputs
  const markerInputRef = useRef<HTMLInputElement | null>(null);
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

  const poppedMap = activeCollection.poppedBottles ?? {};

  const totalGoalsCount = activeCollection.goals.length;
  const achievedCount = activeCollection.goals.filter((g) => g.status === 'achieved').length;
  const goldenStarsCount = activeCollection.goals.filter((g) => g.goldenStarAttached).length;
  const poppedBottlesCount = CHAMPAGNE_BOTTLES.filter((b) => Boolean(poppedMap[b.key])).length;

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

  const updateBottleCelebration = (
    bottleKey: ChampagneBottleKey,
    nextVal: ChampagneBottleCelebration | undefined
  ) => {
    onSaveState({
      ...state,
      years: state.years.map((col) => {
        if (col.year !== activeCollection.year) return col;
        const currentPopped = { ...(col.poppedBottles ?? {}) };
        if (nextVal) {
          currentPopped[bottleKey] = nextVal;
        } else {
          delete currentPopped[bottleKey];
        }
        return {
          ...col,
          poppedBottles: currentPopped,
        };
      }),
    });
  };

  const runPopAndPourAnimation = (bottleKey: ChampagneBottleKey, saveNewPop: boolean) => {
    clearAnimTimers();
    setBottleViewSide('front');
    setSelectedBottleKey(bottleKey);
    setAnimBottleKey(bottleKey);
    setAnimPhase('shaking');
    setAnimNonce((n) => n + 1);
    setPouringVisualEmpty(true);

    const t1 = window.setTimeout(() => {
      playChampagnePopSound();
      setAnimPhase('popping');
      if (saveNewPop) {
        updateBottleCelebration(bottleKey, {
          poppedAt: new Date().toISOString(),
          sipsTaken: 0,
          toastedNote: poppedMap[bottleKey]?.toastedNote ?? '',
        });
      } else if (poppedMap[bottleKey]) {
        updateBottleCelebration(bottleKey, {
          ...poppedMap[bottleKey]!,
          sipsTaken: 0,
        });
      }
    }, 380);

    const t2 = window.setTimeout(() => {
      playChampagnePourSound();
      setAnimPhase('pouring');
      const tFill = window.setTimeout(() => {
        setPouringVisualEmpty(false);
      }, 90);
      animTimersRef.current.push(tFill);
    }, 1350);

    const t3 = window.setTimeout(() => {
      setAnimPhase('idle');
      setAnimBottleKey(null);
      setPouringVisualEmpty(false);
    }, 3250);

    animTimersRef.current.push(t1, t2, t3);
  };

  const handlePopBottle = (bottleKey: ChampagneBottleKey) => {
    const goals = goalsByBottle[bottleKey];
    if (!isBottleReadyToPop(goals)) return;
    runPopAndPourAnimation(bottleKey, true);
  };

  const handleReplayPopBottle = (bottleKey: ChampagneBottleKey) => {
    if (!poppedMap[bottleKey]) return;
    runPopAndPourAnimation(bottleKey, false);
  };

  const handleSipBottle = (bottleKey: ChampagneBottleKey) => {
    const current = poppedMap[bottleKey];
    if (!current || current.sipsTaken >= 5) return;
    clearAnimTimers();
    setAnimPhase('idle');
    setAnimBottleKey(null);
    setPouringVisualEmpty(false);
    playChampagneClinkSound();
    const nextSips = Math.min(5, (current.sipsTaken ?? 0) + 1);
    setSippingBottleKey(bottleKey);
    setSipAnimNonce((n) => n + 1);
    const tSip = window.setTimeout(() => {
      setSippingBottleKey((prev) => (prev === bottleKey ? null : prev));
    }, 1250);
    animTimersRef.current.push(tSip);
    updateBottleCelebration(bottleKey, {
      ...current,
      sipsTaken: nextSips,
    });
  };

  const handlePourFreshGlass = (bottleKey: ChampagneBottleKey) => {
    const current = poppedMap[bottleKey];
    if (!current) return;
    clearAnimTimers();
    setAnimBottleKey(bottleKey);
    setAnimPhase('pouring');
    setAnimNonce((n) => n + 1);
    setPouringVisualEmpty(true);
    playChampagnePourSound();

    updateBottleCelebration(bottleKey, {
      ...current,
      sipsTaken: 0,
    });

    const tFill = window.setTimeout(() => {
      setPouringVisualEmpty(false);
    }, 90);
    const tDone = window.setTimeout(() => {
      setAnimPhase('idle');
      setAnimBottleKey(null);
      setPouringVisualEmpty(false);
    }, 1900);
    animTimersRef.current.push(tFill, tDone);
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
      poppedBottles: {},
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

  const renderChampagneFlute = (
    sipsTaken: number,
    size: 'sm' | 'lg' = 'lg',
    isSipping = false,
    sipKey = 0
  ) => {
    const clampedSips = Math.max(0, Math.min(5, sipsTaken));
    const isEmpty = clampedSips >= 5;
    // GPU-composited vertical shift inside the crystal bowl clipPath:
    // 0 = brim-full (y=38), 88 = emptied below bowl tip (y=124)
    const offsets = [0, 15, 31, 47, 64, 88];
    const translateY = offsets[clampedSips] ?? 0;
    const widthCls = size === 'lg' ? 'w-[78px] sm:w-[90px]' : 'w-[38px]';

    return (
      <div className={`relative select-none ${widthCls}`} aria-hidden="true">
        {isSipping && size === 'lg' && (
          <div
            key={`cheers_${sipKey}`}
            className="pointer-events-none absolute -top-7 inset-x-0 flex justify-center z-30 animate-cheers-float"
          >
            <span className="px-2 py-0.5 rounded-full bg-[#EDA062] text-[#2B120C] text-[10px] font-bold tracking-wide shadow-md whitespace-nowrap">
              {isEmpty ? 'Cheers! ✨' : 'Sip ✨'}
            </span>
          </div>
        )}

        <div
          key={isSipping ? `flute_sip_${size}_${sipKey}` : `flute_rest_${size}`}
          className={isSipping ? 'animate-flute-sip' : ''}
        >
          <svg
            viewBox="0 0 90 220"
            className="w-full h-auto drop-shadow-[0_12px_16px_rgba(0,0,0,0.48)]"
          >
            <defs>
              <linearGradient id={`flute_liquid_${size}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#C47844" />
                <stop offset="35%" stopColor="#F5C99B" />
                <stop offset="70%" stopColor="#EDA062" />
                <stop offset="100%" stopColor="#9B5630" />
              </linearGradient>
              <linearGradient id={`flute_glass_${size}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
                <stop offset="22%" stopColor="rgba(255,255,255,0.08)" />
                <stop offset="78%" stopColor="rgba(255,255,255,0.05)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.28)" />
              </linearGradient>
              <clipPath id={`flute_bowl_clip_${size}`}>
                <path d="M24 22 L66 22 C65 78, 56 116, 45 124 C34 116, 25 78, 24 22 Z" />
              </clipPath>
            </defs>

            {/* Foot shadow */}
            <ellipse cx="45" cy="212" rx="22" ry="4" fill="rgba(0,0,0,0.45)" />

            {/* Champagne warm liquid smoothly animated via compositor transform */}
            <g clipPath={`url(#flute_bowl_clip_${size})`}>
              <g
                style={{
                  transform: `translateY(${translateY}px)`,
                  transition: 'transform 1.05s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <rect
                  x="18"
                  y="38"
                  width="54"
                  height="96"
                  fill={`url(#flute_liquid_${size})`}
                  opacity="0.93"
                />
                {/* Frothy foam meniscus */}
                <ellipse cx="45" cy="38" rx="19" ry="3" fill="#FBF4EC" opacity="0.92" />
                {/* Effervescent micro-bubbles */}
                <circle cx="38" cy="56" r="1.4" fill="#FFFDF9" opacity="0.88" />
                <circle cx="48" cy="49" r="1.1" fill="#FFFDF9" opacity="0.84" />
                <circle cx="44" cy="66" r="1.3" fill="#FFFDF9" opacity="0.78" />
                <circle cx="51" cy="59" r="1" fill="#FFFDF9" opacity="0.84" />
                <circle cx="41" cy="78" r="1.2" fill="#FFFDF9" opacity="0.72" />
              </g>
            </g>

            {/* Crystal bowl outline & specular reflection */}
            <path
              d="M24 22 L66 22 C65 78, 56 116, 45 124 C34 116, 25 78, 24 22 Z"
              fill={`url(#flute_glass_${size})`}
              stroke="rgba(255,250,238,0.68)"
              strokeWidth="1.4"
            />
            <ellipse
              cx="45"
              cy="22"
              rx="21"
              ry="3.6"
              fill="none"
              stroke="rgba(255,252,244,0.8)"
              strokeWidth="1.4"
            />
            <path
              d="M29 28 C30 72, 36 102, 42 114"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />

            {/* Slender crystal stem & foot */}
            <path d="M45 124 L45 202" stroke="rgba(255,250,238,0.65)" strokeWidth="2.8" />
            <path d="M44 124 L44 202" stroke="rgba(255,255,255,0.85)" strokeWidth="1" />
            <ellipse
              cx="45"
              cy="206"
              rx="21"
              ry="5"
              fill="rgba(255,250,238,0.16)"
              stroke="rgba(255,250,238,0.68)"
              strokeWidth="1.3"
            />
          </svg>

          {!isEmpty && (
            <div className="pointer-events-none absolute inset-x-0 top-1 flex justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FBF4EC] animate-champagne-bubble" />
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderBottleGraphic = (
    bottle: ChampagneBottleDefinition,
    bottleGoals: ChampagneGoal[],
    isSelected: boolean,
    isSpotlight = false,
    side: 'front' | 'back' = 'front'
  ) => {
    const achievedInBottle = bottleGoals.filter((g) => g.status === 'achieved').length;
    const starsInBottle = bottleGoals.filter((g) => g.goldenStarAttached).length;
    const celebration = poppedMap[bottle.key];
    const readyToPop = isBottleReadyToPop(bottleGoals);
    const isAnimatingThis = animBottleKey === bottle.key;
    const isShaking = isAnimatingThis && animPhase === 'shaking';
    const isPopBurst = isAnimatingThis && animPhase === 'popping';
    const isPouring = isAnimatingThis && animPhase === 'pouring';
    // Keep sealed look during shaking phase, then blow open on popping
    const isPopped = isShaking ? false : Boolean(celebration);
    const maxLines =
      isSpotlight && side === 'back' ? 10 : isSpotlight ? 5 : 4;
    const visibleLines = bottleGoals.slice(0, maxLines);
    const uid = `bot_${bottle.key}_${isSpotlight ? 'spot' : 'shelf'}_${side}`;

    const motionClass = isSpotlight
      ? isShaking
        ? 'animate-bottle-shake'
        : isPouring
          ? 'animate-bottle-pour'
          : ''
      : '';

    return (
      <div
        className={`relative select-none transition-all duration-300 ${
          isSpotlight
            ? 'w-[228px] sm:w-[258px] mx-auto'
            : isSelected
              ? 'w-[160px] sm:w-[178px] -translate-y-3 scale-[1.04]'
              : 'w-[152px] sm:w-[170px] hover:-translate-y-2 hover:scale-[1.02]'
        }`}
      >
        {/* Warm Ambient Glow (intensifies with champagne gold when Ready to Pop) */}
        <div
          aria-hidden="true"
          className={`absolute -inset-x-3 top-10 bottom-2 rounded-full transition-opacity duration-300 pointer-events-none ${
            readyToPop && !isPopped
              ? 'opacity-80'
              : 'opacity-0 group-hover:opacity-100'
          }`}
          style={{
            background:
              readyToPop && !isPopped
                ? 'radial-gradient(ellipse at center, rgba(237,160,98,0.34) 0%, transparent 72%)'
                : 'radial-gradient(ellipse at center, rgba(237,160,98,0.22) 0%, transparent 72%)',
          }}
        />

        {/* Animated Flying Cork + Golden Foam Spray Burst When Popped */}
        {isPopBurst && (
          <div
            key={`burst_${bottle.key}_${animNonce}`}
            className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-30"
          >
            {/* Flying Mushroom Cork */}
            <div className="animate-cork-pop flex flex-col items-center">
              <div className="w-6 h-7 rounded-t-full rounded-b-sm bg-gradient-to-b from-[#E0AE7F] to-[#9E6840] border border-[#633F34] shadow-lg" />
            </div>

            {/* Golden Effervescent Foam Plume */}
            <div
              className="animate-champagne-spray absolute -top-12 left-1/2 -translate-x-1/2 w-16 h-24 rounded-full blur-[2px]"
              style={{
                background:
                  'radial-gradient(ellipse at bottom, rgba(251,244,236,0.95) 0%, rgba(237,160,98,0.75) 45%, rgba(237,160,98,0) 78%)',
              }}
            />

            {/* Sparkling Champagne Spray Droplets */}
            {SPRAY_DROPLETS.map((d, idx) => (
              <span
                key={idx}
                className={`animate-champagne-droplet absolute top-2 left-1/2 rounded-full bg-[#FBF4EC] shadow-[0_0_8px_rgba(237,160,98,0.95)] ${d.size}`}
                style={
                  {
                    '--drop-x': d.dx,
                    '--drop-y': d.dy,
                    animationDelay: d.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div key={`${uid}_${isPouring ? animNonce : 'rest'}`} className={`relative ${motionClass}`}>
          {/* Realistic Classic Champagne Bottle SVG */}
          <svg
            viewBox="0 0 240 580"
            className="w-full h-auto drop-shadow-[0_22px_24px_rgba(16,6,4,0.58)]"
            aria-hidden="true"
          >
            <defs>
              {/* Multi-stop cylindrical dark bottle glass */}
              <linearGradient id={`${uid}_glass`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={bottle.glassTo} />
                <stop offset="11%" stopColor={bottle.glassFrom} />
                <stop offset="28%" stopColor={bottle.glassMid} />
                <stop offset="46%" stopColor={bottle.glassFrom} />
                <stop offset="68%" stopColor={bottle.glassMid} />
                <stop offset="88%" stopColor={bottle.glassFrom} />
                <stop offset="100%" stopColor={bottle.glassTo} />
              </linearGradient>

              {/* Brushed metallic champagne foil */}
              <linearGradient id={`${uid}_foil`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={bottle.foilTo} />
                <stop offset="22%" stopColor={bottle.foilFrom} />
                <stop offset="44%" stopColor="#FBF4EC" />
                <stop offset="65%" stopColor={bottle.foilFrom} />
                <stop offset="86%" stopColor="#8E5332" />
                <stop offset="100%" stopColor={bottle.foilTo} />
              </linearGradient>

              {/* Sweeping glass shoulder catchlight */}
              <linearGradient id={`${uid}_shine`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                <stop offset="30%" stopColor="rgba(255,250,240,0.34)" />
                <stop offset="58%" stopColor="rgba(255,250,240,0.12)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>

              {/* Secondary glass specular rim */}
              <linearGradient id={`${uid}_rim`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,244,218,0.46)" />
                <stop offset="65%" stopColor="rgba(255,244,218,0.16)" />
                <stop offset="100%" stopColor="rgba(255,244,218,0.04)" />
              </linearGradient>

              {/* Curved baseline centered inside the neck collar etiquette */}
              <path id={`${uid}_neck_curve`} d="M90 147 Q120 156 150 147" />
            </defs>

            {/* Realistic contact shadow on oak shelf */}
            <ellipse cx="120" cy="566" rx="86" ry="9" fill="rgba(12,5,3,0.62)" />

            {/* Top: Sealed Cork + Wire Muselet Cage OR Popped Open Neck with Bubbles */}
            {!isPopped ? (
              <g>
                {/* Natural Champagne Mushroom Cork Crown */}
                <path
                  d="M101 24 C101 12, 139 12, 139 24 L137 42 L103 42 Z"
                  fill="#CFA876"
                  stroke="#7D5830"
                  strokeWidth="1.2"
                />
                <ellipse cx="120" cy="18" rx="16" ry="4" fill="#E0AE7F" opacity="0.72" />
                {/* Wire Muselet Cap & Twisted Cage */}
                <ellipse
                  cx="120"
                  cy="16"
                  rx="13"
                  ry="3"
                  fill="none"
                  stroke="#E0AE7F"
                  strokeWidth="1.4"
                />
                <path
                  d="M105 17 L101 41 M135 17 L139 41 M120 14 L120 42"
                  stroke="#EDA062"
                  strokeWidth="1.15"
                  opacity="0.9"
                />
                <path
                  d="M100 39 Q120 43 140 39"
                  fill="none"
                  stroke="#C67C46"
                  strokeWidth="1.5"
                />
                {/* Full Sealed Metallic Foil Capsule */}
                <path
                  d="M99 41 L141 41 L144 52 L140 56 L149 144 Q120 152 91 144 L100 56 L96 52 Z"
                  fill={`url(#${uid}_foil)`}
                />
                {/* Foil seam pleat highlights */}
                <path
                  d="M108 55 L103 142 M132 55 L137 142"
                  stroke="rgba(99,63,52,0.28)"
                  strokeWidth="1"
                />
              </g>
            ) : (
              <g>
                {/* Open Champagne Bottle Glass Rim + Torn Foil Collar */}
                <ellipse
                  cx="120"
                  cy="34"
                  rx="17"
                  ry="4.8"
                  fill="#0A0605"
                  stroke={bottle.glassFrom}
                  strokeWidth="3.5"
                />
                <path
                  d="M101 35 L100 56 L96 59 L91 144 Q120 152 149 144 L144 59 L140 56 L139 35"
                  fill={`url(#${uid}_glass)`}
                  stroke="rgba(255,244,218,0.22)"
                  strokeWidth="1"
                />
                {/* Torn Gold Foil Shoulder Wrap below open lip */}
                <path
                  d="M97 64 L108 69 L118 62 L129 70 L143 63 L149 144 Q120 152 91 144 Z"
                  fill={`url(#${uid}_foil)`}
                  opacity="0.95"
                />
                {/* Effervescent rising golden bubbles from open neck */}
                <circle cx="115" cy="23" r="2.2" fill="#EDA062" opacity="0.85" />
                <circle cx="124" cy="17" r="1.7" fill="#FBF4EC" opacity="0.8" />
                <circle cx="119" cy="11" r="1.4" fill="#E0AE7F" opacity="0.7" />
              </g>
            )}

            {/* Embossed Vintage Neck Collar Band */}
            <path
              d="M88 135 Q120 144 152 135 L154 155 Q120 164 86 155 Z"
              fill={bottle.labelAccent}
              stroke="#EDA062"
              strokeWidth="1.2"
            />
            <path
              d="M90 137.5 Q120 146 150 137.5 M88.5 152.5 Q120 161 151.5 152.5"
              fill="none"
              stroke="#E0AE7F"
              strokeWidth="0.5"
              opacity="0.7"
            />
            <text
              fill="#FFF8EB"
              fontSize="4.8"
              fontWeight="600"
              letterSpacing="0.55"
              fontFamily="Fraunces, Georgia, serif"
            >
              <textPath href={`#${uid}_neck_curve`} startOffset="50%" textAnchor="middle">
                MILLÉSIME {activeCollection.year}
              </textPath>
            </text>

            {/* Classic Champagne Glass Body Contour */}
            <path
              d="M88 152
                 C84 186, 44 202, 38 254
                 L36 534
                 C36 556, 54 565, 120 565
                 C186 565, 204 556, 204 534
                 L202 254
                 C196 202, 156 186, 152 152 Z"
              fill={`url(#${uid}_glass)`}
              stroke="rgba(255,244,218,0.18)"
              strokeWidth="1.1"
            />

            {/* Subtle champagne liquid shimmer along bottom heel */}
            <path
              d="M42 528 Q120 538 198 528 L198 540 Q120 554 42 540 Z"
              fill="rgba(237,160,98,0.09)"
            />

            {/* Authentic Deep Bottle Punt Shadow */}
            <path
              d="M58 552 Q120 518 182 552"
              fill="none"
              stroke="rgba(255,240,210,0.14)"
              strokeWidth="2.2"
            />

            {/* Curved Shoulder & Barrel Specular Glass Reflection */}
            <path
              d="M94 162 C88 192, 54 208, 51 258 L49 528 L66 528 L68 260 C70 210, 99 192, 104 162 Z"
              fill={`url(#${uid}_shine)`}
            />
            <path
              d="M186 258 L188 524"
              stroke={`url(#${uid}_rim)`}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M44 260 L43 522"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />

            {/* Subtle Embossed Glass Shoulder Seal Crest (front only) */}
            {side === 'front' && (
              <g opacity="0.86">
                <circle
                  cx="120"
                  cy="196"
                  r="12"
                  fill="none"
                  stroke="#E0AE7F"
                  strokeWidth="1"
                />
                <circle
                  cx="120"
                  cy="196"
                  r="8.8"
                  fill="none"
                  stroke="#E0AE7F"
                  strokeWidth="0.55"
                  strokeDasharray="1.5 1.5"
                />
                <text
                  x="120"
                  y="199.5"
                  textAnchor="middle"
                  fill="#EDA062"
                  fontSize="9"
                  fontWeight="600"
                  fontFamily="Fraunces, Georgia, serif"
                >
                  {bottle.numberRoman}
                </text>
              </g>
            )}
          </svg>

          {/* FRONT VIEW: Beautiful Centered Luxury Paper Etiquette + Glass Marker Space Below */}
          {side === 'front' ? (
            <>
              {/* Realistic Textured Arched Champagne Etiquette Centered in Middle of Bottle */}
              <div
                className="absolute left-[19%] right-[19%] top-[41.5%] rounded-t-[13px] rounded-b-[5px] shadow-[0_6px_16px_rgba(0,0,0,0.52)] border border-[#E0AE7F] overflow-hidden"
                style={{
                  backgroundColor: bottle.labelTint,
                  backgroundImage:
                    'linear-gradient(90deg, rgba(66,40,22,0.18) 0%, rgba(255,255,255,0.44) 36%, rgba(255,255,255,0.68) 50%, rgba(255,255,255,0.34) 68%, rgba(66,40,22,0.22) 100%)',
                }}
              >
                {/* Inner engraved double gold border frame */}
                <div
                  className={`m-[3px] border border-[#A4524C]/75 rounded-t-[10px] rounded-b-[3px] px-2 flex flex-col items-center justify-center text-center ${
                    isSpotlight ? 'py-3 min-h-[106px]' : 'py-2 min-h-[68px]'
                  }`}
                >
                  {/* Filigree crest flourish */}
                  <div className="flex items-center justify-center gap-1 w-full">
                    <span className="h-px flex-1 bg-[#A4524C]/45" />
                    <span
                      className={`${
                        isSpotlight ? 'text-[7.5px]' : 'text-[5.5px]'
                      } uppercase tracking-[0.18em] font-semibold whitespace-nowrap`}
                      style={{ color: bottle.labelAccent }}
                    >
                      {bottle.vintageTag}
                    </span>
                    <span className="h-px flex-1 bg-[#A4524C]/45" />
                  </div>

                  {/* Centered Bottle Title with balanced middle fit */}
                  <h3
                    className={`font-serif-display font-bold tracking-[0.03em] text-[#2A130D] leading-tight mt-1 px-0.5 ${
                      isSpotlight
                        ? 'text-[14px] sm:text-[15px]'
                        : 'text-[9px] sm:text-[10px]'
                    }`}
                  >
                    {bottle.title}
                  </h3>

                  {/* Fine divider & centered meta */}
                  <div className="w-8 h-px bg-[#A4524C]/55 my-1" />

                  <div
                    className={`flex items-center justify-center gap-1 font-semibold tracking-wider text-[#633F34] uppercase ${
                      isSpotlight ? 'text-[8.5px]' : 'text-[6.5px]'
                    }`}
                  >
                    <span>
                      {bottleGoals.length} {bottleGoals.length === 1 ? 'Promise' : 'Promises'}
                    </span>
                    {starsInBottle > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[#A4524C]">
                        · <Star className="w-2 h-2 fill-[#EDA062] text-[#A4524C]" />
                        {starsInBottle}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* White Marker Handwriting Centered in the Middle of Dark Glass Below the Etiquette */}
              <div
                onClick={isSpotlight ? () => markerInputRef.current?.focus() : undefined}
                className={`absolute left-[18.5%] right-[18.5%] top-[64.5%] bottom-[6.5%] flex flex-col items-center justify-center text-center gap-1.5 overflow-hidden px-2 ${
                  isSpotlight ? 'cursor-text' : 'pointer-events-none'
                }`}
              >
                {visibleLines.length === 0 ? (
                  <p className="font-handwritten text-[12px] sm:text-[13px] text-white/65 text-center leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                    Write on dark glass with white marker…
                  </p>
                ) : (
                  visibleLines.map((goal) => {
                    const fontCls = CHALK_FONT_CLASS[goal.fontFamily] || 'font-handwritten';
                    const clampedPreviewSize = isSpotlight
                      ? Math.min(15, Math.max(11, Math.round(goal.fontSizePx * 0.78)))
                      : Math.min(12.5, Math.max(9.5, Math.round(goal.fontSizePx * 0.64)));

                    return (
                      <div
                        key={goal.id}
                        className={`flex items-center justify-center gap-1 text-center leading-tight max-w-full ${
                          goal.status === 'released' ? 'opacity-45 line-through' : 'opacity-95'
                        }`}
                      >
                        {goal.goldenStarAttached && (
                          <Star className="w-2.5 h-2.5 text-[#EDA062] fill-[#EDA062] shrink-0 drop-shadow-[0_0_4px_rgba(237,160,98,0.85)]" />
                        )}
                        <span
                          className={`${fontCls} text-white line-clamp-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]`}
                          style={{ fontSize: `${clampedPreviewSize}px` }}
                        >
                          {goal.text}
                        </span>
                      </div>
                    );
                  })
                )}
                {bottleGoals.length > visibleLines.length && (
                  <p className="text-[8px] text-[#E0AE7F] text-center tracking-wide mt-0.5">
                    +{bottleGoals.length - visibleLines.length} more on glass
                  </p>
                )}
              </div>
            </>
          ) : (
            /* BACK VIEW (Spotlight Only): Pure Unobstructed Dark Glass Canvas Centered in the Middle */
            <div
              onClick={() => markerInputRef.current?.focus()}
              className="absolute left-[18%] right-[18%] top-[41%] bottom-[6.5%] flex flex-col items-center text-center overflow-y-auto no-scrollbar px-2.5 py-2 cursor-text"
            >
              <div className="my-auto w-full flex flex-col items-center justify-center gap-2 text-center">
                <div className="w-full text-center pb-1 border-b border-white/15">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-[#EDA062]/85 font-semibold">
                    Back Glass · White Marker Canvas
                  </p>
                </div>
                {visibleLines.length === 0 ? (
                  <p className="font-handwritten text-base text-white/65 text-center leading-snug mt-3">
                    Click here to write your {bottle.title.toLowerCase()} directly on the glass in white marker…
                  </p>
                ) : (
                  visibleLines.map((goal) => {
                    const fontCls = CHALK_FONT_CLASS[goal.fontFamily] || 'font-handwritten';
                    const previewSize = Math.min(18, Math.max(12, Math.round(goal.fontSizePx * 0.88)));
                    return (
                      <div
                        key={goal.id}
                        className={`flex items-center justify-center gap-1.5 text-center leading-snug max-w-full ${
                          goal.status === 'released' ? 'opacity-45 line-through' : 'opacity-95'
                        }`}
                      >
                        {goal.goldenStarAttached && (
                          <Star className="w-3 h-3 text-[#EDA062] fill-[#EDA062] shrink-0 drop-shadow-[0_0_4px_rgba(237,160,98,0.85)]" />
                        )}
                        <span
                          className={`${fontCls} text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.88)]`}
                          style={{ fontSize: `${previewSize}px` }}
                        >
                          {goal.text}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Small Shelf Crystal Flute Beside Bottle When Popped */}
          {celebration && !isSpotlight && (
            <div
              title="Champagne popped & poured!"
              className="absolute -right-2 bottom-2 z-20 pointer-events-none"
            >
              {renderChampagneFlute(
                pouringVisualEmpty && animBottleKey === bottle.key ? 5 : celebration.sipsTaken,
                'sm',
                sippingBottleKey === bottle.key,
                sipAnimNonce
              )}
            </div>
          )}

          {/* Top-Right Status Badge on Shelf Bottle */}
          {!isSpotlight && (isPopped || readyToPop || achievedInBottle > 0) && (
            <div
              className={`absolute top-[10%] right-[8%] px-1.5 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-0.5 shadow-md border ${
                isPopped
                  ? 'bg-[#5B0435] border-[#EDA062] text-[#FBF4EC]'
                  : readyToPop
                    ? 'bg-[#EDA062] border-[#FBF4EC] text-[#2B120C]'
                    : 'bg-[#3D1D14]/90 border-[#EDA062]/80 text-[#EDA062]'
              }`}
            >
              {isPopped ? (
                <>
                  <Wine className="w-2.5 h-2.5" />
                  <span>Popped</span>
                </>
              ) : readyToPop ? (
                <>
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>Ready!</span>
                </>
              ) : (
                <>
                  <Star className="w-2.5 h-2.5 fill-[#EDA062] text-[#EDA062]" />
                  <span className="tabular-nums">{achievedInBottle}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Architectural Champagne Cellar Shelf Container */}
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
              Private Cellar Reserve · Annual Tradition
            </p>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#FFF8EF]">
              The Champagne Promises
            </h1>
            <p className="font-handwritten text-xl sm:text-2xl text-[#EBD2B7]">
              Five bottles. Write with white marker on dark glass—and pop the champagne when your promises come true.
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0435] hover:bg-[#49032B] border border-[#EDA062]/60 text-[#FFF8EF] text-xs font-semibold cursor-pointer shadow-sm"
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
                  onClick={() => {
                    setBottleViewSide('front');
                    setSelectedBottleKey(bottle.key);
                  }}
                  className="group shrink-0 flex flex-col items-center focus:outline-none cursor-pointer pb-1"
                  aria-label={`Open bottle ${bottle.title} (${bottleGoals.length} promises)`}
                >
                  {renderBottleGraphic(bottle, bottleGoals, isSelected, false, 'front')}
                </button>
              );
            })}

            {/* Decorative Future Self Wax-Sealed Envelope Beside the Bottles */}
            <div className="shrink-0 pl-2 sm:pl-4 pb-2 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setLetterModalOpen(true)}
                className="group relative w-[138px] h-[96px] rounded-md bg-gradient-to-br from-[#FBF4EC] to-[#EBD2B7] border border-[#E0AE7F] shadow-[0_14px_24px_rgba(12,4,2,0.5)] hover:-translate-y-1.5 transition-transform duration-300 cursor-pointer overflow-hidden"
                aria-label="Open Letter to My Future Self"
              >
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
              className="hidden sm:block absolute left-12 -bottom-3 w-5 h-3 rounded-b-sm bg-[#633F34] shadow-sm"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute right-12 -bottom-3 w-5 h-3 rounded-b-sm bg-[#633F34] shadow-sm"
            />
          </div>

          {/* Engraved Warm Plaque Beneath the Bottles */}
          <div className="bg-[#231012] px-5 sm:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-black/35">
            <div className="px-5 py-2.5 rounded-lg bg-gradient-to-b from-[#EDA062] via-[#C67C46] to-[#633F34] text-[#FBF4EC] shadow-[inset_0_1px_0_rgba(255,248,220,0.45),0_6px_16px_rgba(0,0,0,0.45)] border border-[#633F34] text-center md:text-left">
              <p className="font-serif-display text-xs sm:text-sm font-bold tracking-[0.14em] uppercase drop-shadow-[0_1px_1px_rgba(45,20,14,0.45)]">
                Private Reserve · {activeCollection.year} Intentions
              </p>
              <p className="text-[11px] font-medium opacity-95">
                Click any bottle to write with a white marker directly on the dark glass, attach golden stars, or pop &amp; drink!
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#F3E2CE]">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/25 border border-[#EDA062]/25">
                <Award className="w-4 h-4 text-[#EDA062]" />
                <span className="tabular-nums font-semibold">
                  {achievedCount} / {totalGoalsCount} Completed
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/25 border border-[#EDA062]/25">
                <Star className="w-4 h-4 text-[#EDA062] fill-[#EDA062]" />
                <span className="tabular-nums font-semibold">
                  {goldenStarsCount} {goldenStarsCount === 1 ? 'Star' : 'Stars'}
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/25 border border-[#EDA062]/25">
                <Wine className="w-4 h-4 text-[#EDA062]" />
                <span className="tabular-nums font-semibold">
                  {poppedBottlesCount} / 5 Popped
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

      {/* Five Bottle Guide Cards Below Shelf (Including Direct Pop & Drink Controls!) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {CHAMPAGNE_BOTTLES.map((bottle) => {
          const goals = goalsByBottle[bottle.key];
          const done = goals.filter((g) => g.status === 'achieved').length;
          const celebration = poppedMap[bottle.key];
          const ready = isBottleReadyToPop(goals);

          return (
            <div
              key={bottle.key}
              className="stationery-card rounded-xl p-4 border border-[#633F34]/20 hover:border-[#5B0435] transition-all flex flex-col justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => {
                  setBottleViewSide('front');
                  setSelectedBottleKey(bottle.key);
                }}
                className="text-left cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold">
                  <span>Bottle {bottle.numberRoman}</span>
                  <span className="tabular-nums">{done}/{goals.length} done</span>
                </div>
                <h3 className="font-serif-display text-base font-semibold text-[#5B0435]">
                  {bottle.title}
                </h3>
                <p className="text-xs text-[#633F34]/85 leading-relaxed">
                  {bottle.description}
                </p>
              </button>

              <div className="pt-2 border-t border-[#633F34]/12 space-y-2">
                {celebration ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#5B0435] flex items-center gap-1">
                      <Wine className="w-3.5 h-3.5 text-[#A4524C]" />
                      {celebration.sipsTaken >= 5
                        ? 'Toasted & Finished!'
                        : `Pouring (${5 - celebration.sipsTaken}/5 sips)`}
                    </span>
                    {celebration.sipsTaken < 5 ? (
                      <button
                        type="button"
                        onClick={() => handleSipBottle(bottle.key)}
                        className="px-2.5 py-1 rounded-lg bg-[#5B0435] hover:bg-[#49032B] text-[#FBF4EC] text-[11px] font-semibold cursor-pointer"
                      >
                        Drink Sip
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePourFreshGlass(bottle.key)}
                        className="px-2.5 py-1 rounded-lg bg-[#EDA062]/30 hover:bg-[#EDA062]/50 text-[#5B0435] text-[11px] font-semibold cursor-pointer"
                      >
                        Pour Again
                      </button>
                    )}
                  </div>
                ) : ready ? (
                  <button
                    type="button"
                    onClick={() => handlePopBottle(bottle.key)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDA062] hover:bg-[#e5924f] text-[#2B120C] text-xs font-bold cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Pop the Champagne!</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setBottleViewSide('front');
                      setSelectedBottleKey(bottle.key);
                    }}
                    className="text-[11px] font-semibold text-[#5B0435] inline-flex items-center gap-1 cursor-pointer hover:underline"
                  >
                    <PenTool className="w-3 h-3 text-[#A4524C]" />
                    <span>Write on glass with white marker</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* BOTTLE WHITE MARKER STUDIO & POP CELEBRATION MODAL */}
      {selectedBottle && (() => {
        const currentGoals = goalsByBottle[selectedBottle.key];
        const currentCelebration = poppedMap[selectedBottle.key];
        const currentReadyToPop = isBottleReadyToPop(currentGoals);

        return (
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
              {/* Left Dark Glass Spotlight Preview + Crystal Champagne Flute */}
              <div className="lg:col-span-5 bg-gradient-to-b from-[#231013] via-[#2F171B] to-[#1D0D0F] p-6 flex flex-col items-center justify-between text-[#FBF4EC] border-b lg:border-b-0 lg:border-r border-[#633F34]/25 gap-4">
                <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-[#EDA062]">
                  <span className="uppercase tracking-[0.16em] font-semibold">
                    Bottle {selectedBottle.numberRoman} · {activeCollection.year}
                  </span>
                  {/* Front Etiquette vs Back Dark Glass Switcher */}
                  <div className="inline-flex rounded-lg bg-black/35 border border-[#EDA062]/30 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setBottleViewSide('front')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        bottleViewSide === 'front'
                          ? 'bg-[#EDA062] text-[#2B120C] font-semibold'
                          : 'text-[#F3E2CE]/80 hover:text-white'
                      }`}
                    >
                      Front Etiquette
                    </button>
                    <button
                      type="button"
                      onClick={() => setBottleViewSide('back')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        bottleViewSide === 'back'
                          ? 'bg-[#EDA062] text-[#2B120C] font-semibold'
                          : 'text-[#F3E2CE]/80 hover:text-white'
                      }`}
                    >
                      Back Glass
                    </button>
                  </div>
                </div>

                {/* Bottle + Animated Pouring Stream + Crystal Champagne Flute Side-by-Side */}
                <div className="relative flex items-end justify-center gap-3 my-2 min-h-[340px]">
                  {renderBottleGraphic(
                    selectedBottle,
                    currentGoals,
                    true,
                    true,
                    bottleViewSide
                  )}

                  {/* Shimmering Golden Pour Stream Arcing from Tilted Bottle Lip into Flute */}
                  {animBottleKey === selectedBottle.key &&
                    animPhase === 'pouring' &&
                    currentCelebration && (
                      <svg
                        key={`pour_stream_${animNonce}`}
                        viewBox="0 0 110 220"
                        className="pointer-events-none animate-champagne-stream absolute left-[52%] bottom-[132px] w-[108px] h-[200px] z-30"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="champagne_pour_grad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#FBF4EC" />
                            <stop offset="45%" stopColor="#EDA062" />
                            <stop offset="100%" stopColor="#C67C46" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M12 18 Q48 34 62 195"
                          fill="none"
                          stroke="url(#champagne_pour_grad)"
                          strokeWidth="6"
                          strokeLinecap="round"
                          opacity="0.92"
                        />
                        <path
                          d="M13 18 Q48 34 62 195"
                          fill="none"
                          stroke="#FFFDF9"
                          strokeWidth="2"
                          strokeLinecap="round"
                          opacity="0.85"
                        />
                      </svg>
                    )}

                  {currentCelebration && (
                    <button
                      type="button"
                      onClick={() =>
                        currentCelebration.sipsTaken < 5
                          ? handleSipBottle(selectedBottle.key)
                          : handlePourFreshGlass(selectedBottle.key)
                      }
                      title={
                        currentCelebration.sipsTaken < 5
                          ? 'Click glass to take a sip'
                          : 'Click glass to pour another'
                      }
                      className="pb-2 flex flex-col items-center gap-1 cursor-pointer group focus:outline-none"
                    >
                      {renderChampagneFlute(
                        pouringVisualEmpty && animBottleKey === selectedBottle.key
                          ? 5
                          : currentCelebration.sipsTaken,
                        'lg',
                        sippingBottleKey === selectedBottle.key,
                        sipAnimNonce
                      )}
                      <span className="text-[10px] text-[#EDA062] font-medium tabular-nums group-hover:underline">
                        {animBottleKey === selectedBottle.key && animPhase === 'pouring'
                          ? 'Pouring…'
                          : currentCelebration.sipsTaken >= 5
                            ? 'Tap to pour'
                            : `${5 - currentCelebration.sipsTaken}/5 sips`}
                      </span>
                    </button>
                  )}
                </div>

                {/* Live Stage Action Caption during Pop & Pour */}
                <div className="text-center max-w-xs space-y-1.5">
                  {animBottleKey === selectedBottle.key && animPhase !== 'idle' ? (
                    <p className="text-xs text-[#F3E2CE] font-semibold tracking-wide">
                      {animPhase === 'shaking' && 'Uncaging the wire & building pressure…'}
                      {animPhase === 'popping' && 'Pop! Cork flies as champagne fizzes!'}
                      {animPhase === 'pouring' && 'Pouring champagne into your flute…'}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#E0AE7F] font-medium">
                      Etiquette stays pristine · White marker writes only on the dark bottle glass
                    </p>
                  )}
                  <p className="text-xs text-[#F3E2CE]/80 leading-relaxed">
                    {selectedBottle.description}
                  </p>
                </div>
              </div>

              {/* Right Interactive White Marker Studio & Celebration Desk */}
              <div className="lg:col-span-7 p-5 sm:p-7 space-y-5 bg-[#FBF4EC]">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#633F34]/15">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#A4524C] font-semibold flex items-center gap-1.5">
                      <PenTool className="w-3.5 h-3.5 text-[#5B0435]" />
                      <span>White Bottle Marker Studio</span>
                    </p>
                    <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                      {selectedBottle.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearAnimTimers();
                      setAnimPhase('idle');
                      setAnimBottleKey(null);
                      setPouringVisualEmpty(false);
                      setSelectedBottleKey(null);
                      setEditingGoalId(null);
                    }}
                    aria-label="Close bottle"
                    className="p-2 rounded-lg hover:bg-[#EEDCC5] text-[#633F34] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Celebration Banner: Pop & Drink Champagne Once Goals Accomplished */}
                <div
                  className={`rounded-xl p-4 border space-y-3 ${
                    currentCelebration
                      ? 'bg-gradient-to-r from-[#5B0435] to-[#3B171D] text-[#FFF8EF] border-[#EDA062]/60 shadow-md'
                      : currentReadyToPop
                        ? 'bg-[#EDA062]/22 text-[#3B171D] border-[#EDA062]'
                        : 'bg-[#F3E2CE]/60 text-[#633F34] border-[#633F34]/18'
                  }`}
                >
                  {currentCelebration ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-[10px] uppercase tracking-[0.16em] text-[#EDA062] font-semibold flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              Popped on {new Date(currentCelebration.poppedAt).toLocaleDateString()}
                            </span>
                          </p>
                          <p className="font-serif-display text-base font-semibold">
                            {SIP_TOAST_MESSAGES[currentCelebration.sipsTaken] ??
                              SIP_TOAST_MESSAGES[0]}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {currentCelebration.sipsTaken < 5 ? (
                            <button
                              type="button"
                              onClick={() => handleSipBottle(selectedBottle.key)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EDA062] hover:bg-[#e5924f] text-[#2B120C] text-xs font-bold cursor-pointer shadow-xs"
                            >
                              <Wine className="w-4 h-4" />
                              <span>Take a Sip ({5 - currentCelebration.sipsTaken} left)</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePourFreshGlass(selectedBottle.key)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EDA062] hover:bg-[#e5924f] text-[#2B120C] text-xs font-bold cursor-pointer shadow-xs"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Pour Another Glass</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleReplayPopBottle(selectedBottle.key)}
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-[#EDA062] font-medium cursor-pointer"
                            title="Replay the pop & pour animation"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Replay Pop</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBottleCelebration(selectedBottle.key, undefined)}
                            className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-[#FBF4EC] cursor-pointer"
                            title="Re-seal bottle"
                          >
                            Re-seal
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={currentCelebration.toastedNote ?? ''}
                        onChange={(e) =>
                          updateBottleCelebration(selectedBottle.key, {
                            ...currentCelebration,
                            toastedNote: e.target.value,
                          })
                        }
                        placeholder="Add a celebration memory or toast note for this popped bottle..."
                        className="w-full px-3 py-1.5 rounded-lg bg-black/25 border border-[#EDA062]/35 text-xs text-[#FFFDF7] placeholder:text-[#F3E2CE]/55"
                      />
                    </>
                  ) : currentReadyToPop ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="font-serif-display text-base font-semibold text-[#5B0435]">
                          All promises on this bottle are accomplished!
                        </p>
                        <p className="text-xs text-[#633F34]">
                          Your bottle is chilled and ready—pop the cork and raise a glass to yourself.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePopBottle(selectedBottle.key)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5B0435] hover:bg-[#49032B] text-[#FFF8EF] text-xs font-semibold cursor-pointer shadow-sm"
                      >
                        <Sparkles className="w-4 h-4 text-[#EDA062]" />
                        <span>Pop &amp; Pour Champagne</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex items-center gap-2">
                        <Wine className="w-4 h-4 text-[#A4524C] shrink-0" />
                        <span>
                          Mark every promise on this bottle as <strong>Achieved</strong> to unlock popping and drinking the champagne!
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums text-[#5B0435] shrink-0">
                        {currentGoals.filter((g) => g.status === 'achieved').length}/{currentGoals.length}
                      </span>
                    </div>
                  )}
                </div>

                {/* Add a New White-Marker Promise Form */}
                <form
                  onSubmit={handleAddGoal}
                  className="rounded-xl p-4 bg-[#3B1E19] text-[#FFFFFF] border border-[#633F34]/40 shadow-inner space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#E0AE7F]">
                    <span className="uppercase tracking-[0.14em] font-semibold">
                      Write on Bottle Glass with White Marker (Not on Etiquette)
                    </span>
                    <div className="flex items-center gap-2">
                      <Type className="w-3.5 h-3.5" />
                      <select
                        value={newGoalFont}
                        onChange={(e) => setNewGoalFont(e.target.value as ChalkFontOption)}
                        aria-label="White marker font"
                        className="bg-black/35 border border-[#E0AE7F]/35 rounded px-2 py-1 text-[11px] text-[#FFF8EF]"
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
                        aria-label="Marker text size"
                        className="w-16 accent-[#EDA062]"
                      />
                      <span className="tabular-nums text-[10px]">{newGoalSize}px</span>
                    </div>
                  </div>

                  <input
                    ref={markerInputRef}
                    type="text"
                    required
                    value={newGoalText}
                    onChange={(e) => setNewGoalText(e.target.value)}
                    placeholder="Write directly on the dark glass with your white marker..."
                    className={`w-full px-3 py-2 rounded-lg bg-black/25 border border-white/25 text-white placeholder:text-white/45 focus:outline-none focus:border-[#EDA062] ${CHALK_FONT_CLASS[newGoalFont]}`}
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
                      <span>Write on Glass</span>
                    </button>
                  </div>
                </form>

                {/* Saved Goals List for Selected Bottle */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#633F34]">
                    <span className="font-semibold text-[#5B0435]">
                      Promises Written on Bottle ({currentGoals.length})
                    </span>
                    <span className="text-[11px] text-[#A4524C]">
                      All changes save automatically
                    </span>
                  </div>

                  {currentGoals.length === 0 ? (
                    <p className="text-sm text-[#633F34]/75 py-6 text-center bg-white/60 rounded-xl border border-[#633F34]/15">
                      No promises written on this bottle glass yet for {activeCollection.year}. Use the white marker above to add your first intention.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {currentGoals.map((goal) => {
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
                                      className={`w-full px-3 py-1.5 rounded-lg bg-[#3B1E19] text-white border border-[#5B0435]/40 ${CHALK_FONT_CLASS[goal.fontFamily]}`}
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
                                        ? 'fill-[#EDA062] text-[#A4524C]'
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
        );
      })()}

      {/* OPEN MY YEAR — Annual Reveal & Reflections Modal */}
      {openYearModalOpen && (
        <div
          onClick={() => setOpenYearModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#2C1310]/72 backdrop-blur-[3px] flex items-center justify-center p-4"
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
                  const popped = poppedMap[bottle.key];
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
                        <div className="flex items-center gap-3 text-xs font-semibold text-[#633F34] tabular-nums">
                          {popped && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EDA062]/25 text-[#5B0435]">
                              <Wine className="w-3 h-3" />
                              Popped
                            </span>
                          )}
                          <span>
                            {items.filter((g) => g.status === 'achieved').length} of {items.length}{' '}
                            achieved
                          </span>
                        </div>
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
                                      <Star className="w-3.5 h-3.5 fill-[#EDA062] text-[#A4524C] shrink-0" />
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
          className="fixed inset-0 z-50 bg-[#2C1310]/72 backdrop-blur-[3px] flex items-center justify-center p-4"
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    <label className="block text-[11px] uppercase tracking-wider text-[#A4524C] font-semibold mb-1.5">
                      Wax Seal Color
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {PALETTE_ACCENT_SWATCHES.map((sw) => (
                        <button
                          key={sw.value}
                          type="button"
                          title={sw.label}
                          onClick={() => setLetterSealColor(sw.value)}
                          style={{ backgroundColor: sw.value }}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                            letterSealColor.toUpperCase() === sw.value
                              ? 'border-[#5B0435] ring-2 ring-[#EDA062] scale-110'
                              : 'border-black/15 hover:scale-105'
                          }`}
                        />
                      ))}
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
                              : 'paper-cream text-[#5B0435] border-[#E0AE7F]';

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
                                  <Lock
                                    className={`w-4 h-4 ${
                                      isColorDark(activeLetter.waxSealColor)
                                        ? 'text-[#FBF4EC]'
                                        : 'text-[#5B0435]'
                                    }`}
                                  />
                                ) : (
                                  <Feather
                                    className={`w-4 h-4 ${
                                      isColorDark(activeLetter.waxSealColor)
                                        ? 'text-[#EDA062]'
                                        : 'text-[#5B0435]'
                                    }`}
                                  />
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
