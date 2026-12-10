import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  ListChecks,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  RecipeBookEntry,
  RecipeCookingSession,
} from '../types/scrapbook';

interface RecipeCookingModeModalProps {
  recipe: RecipeBookEntry;
  session: RecipeCookingSession | undefined;
  onSaveSession: (session: RecipeCookingSession) => void;
  onResetSession: (recipeId: string) => void;
  onMarkCookedToday: (recipeId: string) => void;
  onClose: () => void;
}

interface TimerState {
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
}

export function formatRecipeQuantity(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const whole = Math.floor(value);
  const frac = value - whole;

  const fractions: Array<[number, string]> = [
    [0.125, '1/8'],
    [0.25, '1/4'],
    [0.333, '1/3'],
    [0.375, '3/8'],
    [0.5, '1/2'],
    [0.625, '5/8'],
    [0.667, '2/3'],
    [0.75, '3/4'],
    [0.875, '7/8'],
  ];

  if (frac < 0.04) return String(whole);
  if (frac > 0.96) return String(whole + 1);

  for (const [target, label] of fractions) {
    if (Math.abs(frac - target) < 0.05) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }

  return Number(value.toFixed(2)).toString();
}

function playGentleKitchenChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.6);
    });
  } catch {
    // Silent fallback if browser blocks Web Audio
  }
}

export const RecipeCookingModeModal: React.FC<RecipeCookingModeModalProps> = ({
  recipe,
  session,
  onSaveSession,
  onResetSession,
  onMarkCookedToday,
  onClose,
}) => {
  const currentSession: RecipeCookingSession = useMemo(
    () =>
      session ?? {
        recipeId: recipe.id,
        checkedIngredientIds: [],
        checkedStepIds: [],
        activePortions: Math.max(1, recipe.portions || 1),
        manualIngredientOverrides: {},
        focusMode: false,
        focusStepIndex: 0,
        updatedAt: new Date().toISOString(),
      },
    [session, recipe.id, recipe.portions]
  );

  const [showIngredientsInFocus, setShowIngredientsInFocus] = useState(true);
  const [timers, setTimers] = useState<Record<string, TimerState>>({});
  const [customTimerInputs, setCustomTimerInputs] = useState<Record<string, string>>({});
  const [finishedBannerStep, setFinishedBannerStep] = useState<{
    stepNumber: number;
    stepId: string;
  } | null>(null);

  // Initialize timers from recipe steps without auto-starting
  useEffect(() => {
    setTimers((prev) => {
      const next = { ...prev };
      recipe.steps.forEach((step) => {
        if (step.timerMinutes && step.timerMinutes > 0 && !next[step.id]) {
          const secs = Math.round(step.timerMinutes * 60);
          next[step.id] = {
            totalSeconds: secs,
            remainingSeconds: secs,
            running: false,
            finished: false,
          };
        }
      });
      return next;
    });
  }, [recipe.steps]);

  // Countdown tick loop every 1 second for running timers
  useEffect(() => {
    const hasRunning = Object.values(timers).some((t) => t.running);
    if (!hasRunning) return;

    const id = window.setInterval(() => {
      setTimers((prev) => {
        const next: Record<string, TimerState> = { ...prev };
        let completedStepId: string | null = null;
        Object.keys(next).forEach((stepId) => {
          const t = next[stepId];
          if (!t.running) return;
          if (t.remainingSeconds <= 1) {
            next[stepId] = {
              ...t,
              remainingSeconds: 0,
              running: false,
              finished: true,
            };
            completedStepId = stepId;
          } else {
            next[stepId] = {
              ...t,
              remainingSeconds: t.remainingSeconds - 1,
            };
          }
        });
        if (completedStepId) {
          const stepObj = recipe.steps.find((s) => s.id === completedStepId);
          setFinishedBannerStep({
            stepNumber: stepObj?.stepNumber ?? 1,
            stepId: completedStepId,
          });
          playGentleKitchenChime();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [timers, recipe.steps]);

  const updateSession = (patch: Partial<RecipeCookingSession>) => {
    onSaveSession({
      ...currentSession,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleIngredient = (ingId: string) => {
    const exists = currentSession.checkedIngredientIds.includes(ingId);
    const next = exists
      ? currentSession.checkedIngredientIds.filter((id) => id !== ingId)
      : [...currentSession.checkedIngredientIds, ingId];
    updateSession({ checkedIngredientIds: next });
  };

  const toggleStep = (stepId: string) => {
    const exists = currentSession.checkedStepIds.includes(stepId);
    const next = exists
      ? currentSession.checkedStepIds.filter((id) => id !== stepId)
      : [...currentSession.checkedStepIds, stepId];
    updateSession({ checkedStepIds: next });
  };

  const ratio =
    (currentSession.activePortions || recipe.portions || 1) /
    Math.max(1, recipe.portions || 1);

  const getScaledQty = (ingId: string, baseQty: number): number => {
    const override = currentSession.manualIngredientOverrides?.[ingId];
    if (typeof override === 'number' && !Number.isNaN(override)) return override;
    return baseQty * ratio;
  };

  const setManualOverride = (ingId: string, val: number) => {
    updateSession({
      manualIngredientOverrides: {
        ...(currentSession.manualIngredientOverrides ?? {}),
        [ingId]: Math.max(0, val),
      },
    });
  };

  const totalIngredients = recipe.ingredients.length;
  const completedIngredients = recipe.ingredients.filter((i) =>
    currentSession.checkedIngredientIds.includes(i.id)
  ).length;

  const totalSteps = recipe.steps.length;
  const completedSteps = recipe.steps.filter((s) =>
    currentSession.checkedStepIds.includes(s.id)
  ).length;

  const focusIdx = Math.min(
    Math.max(0, currentSession.focusStepIndex ?? 0),
    Math.max(0, recipe.steps.length - 1)
  );
  const focusStep = recipe.steps[focusIdx];

  const startOrPauseTimer = (stepId: string, fallbackMinutes?: number) => {
    setTimers((prev) => {
      const existing = prev[stepId];
      if (!existing && fallbackMinutes) {
        const secs = Math.round(fallbackMinutes * 60);
        return {
          ...prev,
          [stepId]: {
            totalSeconds: secs,
            remainingSeconds: secs,
            running: true,
            finished: false,
          },
        };
      }
      if (!existing) return prev;
      return {
        ...prev,
        [stepId]: {
          ...existing,
          running: !existing.running,
          finished: false,
        },
      };
    });
  };

  const resetTimer = (stepId: string, minutes?: number) => {
    setTimers((prev) => {
      const existing = prev[stepId];
      const total = existing
        ? existing.totalSeconds
        : Math.max(60, Math.round((minutes ?? 5) * 60));
      return {
        ...prev,
        [stepId]: {
          totalSeconds: total,
          remainingSeconds: total,
          running: false,
          finished: false,
        },
      };
    });
    if (finishedBannerStep?.stepId === stepId) {
      setFinishedBannerStep(null);
    }
  };

  const attachCustomTimer = (stepId: string) => {
    const mins = Number(customTimerInputs[stepId]);
    if (!Number.isFinite(mins) || mins <= 0) return;
    const secs = Math.round(mins * 60);
    setTimers((prev) => ({
      ...prev,
      [stepId]: {
        totalSeconds: secs,
        remainingSeconds: secs,
        running: false,
        finished: false,
      },
    }));
    setCustomTimerInputs((prev) => ({ ...prev, [stepId]: '' }));
  };

  const formatClock = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const renderStepTimerWidget = (stepId: string, defaultMinutes?: number) => {
    const t = timers[stepId];
    if (!t) {
      return (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Clock className="w-3.5 h-3.5 text-[#A4524C]" />
          <input
            type="number"
            min={1}
            max={360}
            value={customTimerInputs[stepId] ?? ''}
            onChange={(e) =>
              setCustomTimerInputs((prev) => ({ ...prev, [stepId]: e.target.value }))
            }
            placeholder="Add timer (mins)"
            className="w-32 px-2.5 py-1.5 rounded-lg bg-white border border-[#633F34]/20 text-xs text-[#5B0435]"
          />
          <button
            type="button"
            onClick={() => attachCustomTimer(stepId)}
            className="px-3 py-1.5 rounded-lg bg-[#EEDCC5] hover:bg-[#E0AE7F]/55 text-[#5B0435] text-xs font-semibold cursor-pointer min-h-[36px]"
          >
            Set Timer
          </button>
        </div>
      );
    }

    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border ${
          t.finished
            ? 'bg-[#5B0435] text-[#FBF4EC] border-[#EDA062]'
            : t.running
              ? 'bg-[#FFF5E8] text-[#5B0435] border-[#EDA062]'
              : 'bg-[#F3E2CE]/70 text-[#5B0435] border-[#633F34]/20'
        }`}
      >
        <div className="flex items-center gap-2">
          <Clock className={`w-4 h-4 ${t.finished ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
          <span className="font-typewriter text-lg font-bold tabular-nums">
            {formatClock(t.remainingSeconds)}
          </span>
          {t.finished && (
            <span className="text-xs font-semibold text-[#EDA062]">
              Time is up!
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => startOrPauseTimer(stepId, defaultMinutes)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-[40px] ${
              t.running
                ? 'bg-[#A4524C] text-[#FBF4EC]'
                : 'bg-[#5B0435] text-[#FBF4EC]'
            }`}
          >
            {t.running ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#EDA062]" />
                <span>Start</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => resetTimer(stepId, defaultMinutes)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/90 text-[#633F34] border border-[#633F34]/20 text-xs font-semibold cursor-pointer min-h-[40px]"
            title="Reset timer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#240B14]/78 backdrop-blur-[3px] flex flex-col">
      {/* Sticky High-Contrast Kitchen Top Bar */}
      <header className="bg-[#5B0435] text-[#FBF4EC] px-4 sm:px-8 py-3.5 border-b border-[#EDA062]/30 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#EDA062] font-semibold">
            Kitchen Counter Cooking Mode · Auto-Saved
          </p>
          <h2 className="font-serif-display text-lg sm:text-2xl font-semibold truncate">
            {recipe.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Focus Mode Toggle */}
          <button
            type="button"
            onClick={() =>
              updateSession({ focusMode: !currentSession.focusMode })
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer min-h-[44px] ${
              currentSession.focusMode
                ? 'bg-[#EDA062] text-[#3B171D] border-[#EDA062]'
                : 'bg-black/25 text-[#FBF4EC] border-[#EDA062]/40 hover:border-[#EDA062]'
            }`}
          >
            {currentSession.focusMode ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>Full Recipe View</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 text-[#EDA062]" />
                <span>Focus Cooking Mode</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onResetSession(recipe.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/25 hover:bg-black/40 border border-white/20 text-[#F3E2CE] text-xs font-semibold cursor-pointer min-h-[44px]"
            title="Clear all checkboxes for a fresh cooking session"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Session</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onMarkCookedToday(recipe.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#A4524C] hover:bg-[#8E433E] text-[#FBF4EC] text-xs font-semibold cursor-pointer min-h-[44px]"
          >
            <Check className="w-4 h-4" />
            <span className="hidden sm:inline">Finished Cooking</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit cooking mode"
            className="p-2.5 rounded-xl hover:bg-white/10 text-[#FBF4EC] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Finished Timer Alert Banner */}
      {finishedBannerStep && (
        <div className="bg-[#EDA062] text-[#3B171D] px-4 sm:px-8 py-3 flex items-center justify-between gap-3 shadow-md shrink-0">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <BellRing className="w-5 h-5 animate-bounce shrink-0" />
            <span>
              Timer Finished for Step {finishedBannerStep.stepNumber}! Check your dish.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFinishedBannerStep(null)}
            className="px-3 py-1.5 rounded-lg bg-[#5B0435] text-[#FBF4EC] text-xs font-semibold cursor-pointer min-h-[36px]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Scrollable Kitchen Body */}
      <div className="flex-1 overflow-y-auto bg-[#FBF4EC] text-[#5B0435]">
        {currentSession.focusMode && focusStep ? (
          /* DISTRACTION-FREE FOCUS COOKING MODE */
          <div className="max-w-6xl mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              {/* Step Progress Bar */}
              <div className="stationery-card rounded-2xl p-4 sm:p-5 border border-[#633F34]/20 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A4524C]">
                  STEPS: {completedSteps} OF {totalSteps} COMPLETED · STEP {focusIdx + 1} OF{' '}
                  {totalSteps}
                </div>
                <button
                  type="button"
                  onClick={() => setShowIngredientsInFocus((v) => !v)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEDCC5] text-[#5B0435] text-xs font-semibold cursor-pointer min-h-[40px]"
                >
                  <ListChecks className="w-4 h-4 text-[#A4524C]" />
                  <span>
                    {showIngredientsInFocus ? 'Hide' : 'Show'} Ingredients ({completedIngredients}/
                    {totalIngredients})
                  </span>
                </button>
              </div>

              {/* Single Prominent Step Canvas */}
              {(() => {
                const isDone = currentSession.checkedStepIds.includes(focusStep.id);
                return (
                  <div
                    className={`rounded-2xl border-2 p-6 sm:p-10 shadow-sm space-y-6 transition-colors ${
                      isDone
                        ? 'bg-[#F3E2CE]/75 border-[#EDA062]'
                        : 'bg-[#FFFDF8] border-[#633F34]/22'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-serif-display text-sm uppercase tracking-[0.16em] text-[#A4524C] font-semibold">
                        STEP {focusStep.stepNumber}
                      </span>
                      {isDone && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B0435] bg-[#EDA062]/35 px-3 py-1 rounded-lg">
                          <Check className="w-4 h-4" />
                          <span>Step Completed</span>
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-xl sm:text-3xl leading-relaxed font-serif-display ${
                        isDone ? 'text-[#633F34]/75 line-through' : 'text-[#5B0435]'
                      }`}
                    >
                      {focusStep.instruction}
                    </p>

                    {renderStepTimerWidget(focusStep.id, focusStep.timerMinutes)}

                    <div className="pt-4 border-t border-[#633F34]/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={focusIdx <= 0}
                          onClick={() =>
                            updateSession({ focusStepIndex: Math.max(0, focusIdx - 1) })
                          }
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#F3E2CE] disabled:opacity-40 text-[#5B0435] text-sm font-semibold cursor-pointer min-h-[48px]"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          <span>Previous</span>
                        </button>
                        <button
                          type="button"
                          disabled={focusIdx >= recipe.steps.length - 1}
                          onClick={() =>
                            updateSession({
                              focusStepIndex: Math.min(recipe.steps.length - 1, focusIdx + 1),
                            })
                          }
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#F3E2CE] disabled:opacity-40 text-[#5B0435] text-sm font-semibold cursor-pointer min-h-[48px]"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          toggleStep(focusStep.id);
                          if (!isDone && focusIdx < recipe.steps.length - 1) {
                            updateSession({
                              checkedStepIds: [...currentSession.checkedStepIds, focusStep.id],
                              focusStepIndex: focusIdx + 1,
                            });
                          }
                        }}
                        className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold cursor-pointer min-h-[48px] shadow-sm ${
                          isDone
                            ? 'bg-white border border-[#633F34]/25 text-[#633F34]'
                            : 'bg-[#5B0435] text-[#FBF4EC]'
                        }`}
                      >
                        <Check className="w-5 h-5 text-[#EDA062]" />
                        <span>
                          {isDone ? 'Unmark Completed' : 'Mark Current Step Complete'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Side Ingredients Panel in Focus Mode */}
            <aside
              className={`lg:col-span-4 stationery-card rounded-2xl border border-[#633F34]/20 p-5 space-y-4 ${
                showIngredientsInFocus ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#633F34]/15">
                <h3 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                  Ingredients
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A4524C] tabular-nums">
                  {completedIngredients} of {totalIngredients}
                </span>
              </div>

              <div className="space-y-2">
                {recipe.ingredients.map((ing) => {
                  const checked = currentSession.checkedIngredientIds.includes(ing.id);
                  const qty = getScaledQty(ing.id, ing.quantity);
                  return (
                    <button
                      key={ing.id}
                      type="button"
                      onClick={() => toggleIngredient(ing.id)}
                      className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-colors cursor-pointer min-h-[48px] ${
                        checked
                          ? 'bg-[#EEDCC5]/75 border-[#EDA062]/70 opacity-75'
                          : 'bg-white border-[#633F34]/15 hover:border-[#A4524C]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#5B0435] border-[#5B0435] text-[#EDA062]'
                            : 'border-[#633F34]/40 bg-[#FBF4EC]'
                        }`}
                      >
                        {checked && <Check className="w-4 h-4" />}
                      </span>
                      <span
                        className={`text-sm ${checked ? 'line-through text-[#633F34]' : 'text-[#5B0435]'}`}
                      >
                        <strong className="tabular-nums">
                          {formatRecipeQuantity(qty)} {ing.unit}
                        </strong>{' '}
                        {ing.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        ) : (
          /* STANDARD KITCHEN COUNTER DUAL-PANEL COOKING MODE */
          <div className="max-w-7xl mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* A. INGREDIENT CHECKLIST + PORTION CALCULATOR */}
            <section className="lg:col-span-5 stationery-card rounded-2xl border border-[#633F34]/22 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#633F34]/15">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold tabular-nums">
                    INGREDIENTS: {completedIngredients} OF {totalIngredients} COMPLETED
                  </p>
                  <h3 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                    Ingredient Checklist
                  </h3>
                </div>

                {/* Portion Calculator Controls */}
                <div className="flex items-center gap-1.5 bg-[#EEDCC5] px-2.5 py-1.5 rounded-xl border border-[#633F34]/15">
                  <span className="text-[11px] font-semibold text-[#633F34] mr-1">
                    Portions:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSession({
                        activePortions: Math.max(1, (currentSession.activePortions || 1) - 1),
                        manualIngredientOverrides: {},
                      })
                    }
                    aria-label="Decrease portions"
                    className="w-8 h-8 rounded-lg bg-white text-[#5B0435] flex items-center justify-center cursor-pointer border border-[#633F34]/20"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-7 text-center text-sm font-bold text-[#5B0435] tabular-nums">
                    {currentSession.activePortions}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSession({
                        activePortions: (currentSession.activePortions || 1) + 1,
                        manualIngredientOverrides: {},
                      })
                    }
                    aria-label="Increase portions"
                    className="w-8 h-8 rounded-lg bg-white text-[#5B0435] flex items-center justify-center cursor-pointer border border-[#633F34]/20"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {currentSession.activePortions !== recipe.portions && (
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#EDA062]/20 text-[#5B0435]">
                  <span>
                    Scaled from original {recipe.portions} portions to{' '}
                    <strong>{currentSession.activePortions}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSession({
                        activePortions: recipe.portions,
                        manualIngredientOverrides: {},
                      })
                    }
                    className="underline font-semibold cursor-pointer"
                  >
                    Restore original
                  </button>
                </div>
              )}

              {/* Ingredient Tap Rows */}
              <div className="space-y-2.5">
                {recipe.ingredients.map((ing) => {
                  const checked = currentSession.checkedIngredientIds.includes(ing.id);
                  const qty = getScaledQty(ing.id, ing.quantity);

                  return (
                    <div
                      key={ing.id}
                      className={`rounded-xl border p-3 transition-all flex items-center justify-between gap-2 ${
                        checked
                          ? 'bg-[#EEDCC5]/75 border-[#EDA062]/75'
                          : 'bg-white border-[#633F34]/18'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleIngredient(ing.id)}
                        className="flex-1 flex items-center gap-3 text-left cursor-pointer min-h-[44px]"
                      >
                        <span
                          className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-[#5B0435] border-[#5B0435] text-[#EDA062]'
                              : 'border-[#633F34]/40 bg-[#FBF4EC]'
                          }`}
                        >
                          {checked && <Check className="w-4 h-4" />}
                        </span>
                        <span
                          className={`text-sm sm:text-base leading-snug ${
                            checked ? 'line-through text-[#633F34]/75' : 'text-[#5B0435]'
                          }`}
                        >
                          <strong className="tabular-nums font-semibold">
                            {formatRecipeQuantity(qty)} {ing.unit}
                          </strong>{' '}
                          {ing.name}
                        </span>
                      </button>

                      {/* Optional Manual Adjustment */}
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        value={Number(qty.toFixed(2))}
                        onChange={(e) => setManualOverride(ing.id, Number(e.target.value))}
                        aria-label={`Adjust quantity for ${ing.name}`}
                        title="Adjust quantity manually"
                        className="w-16 px-2 py-1.5 rounded-lg bg-[#FBF4EC] border border-[#633F34]/20 text-xs text-right tabular-nums text-[#5B0435]"
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* B. STEP-BY-STEP COOKING INSTRUCTIONS */}
            <section className="lg:col-span-7 space-y-4">
              <div className="stationery-card rounded-2xl border border-[#633F34]/22 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#A4524C] font-semibold tabular-nums">
                    STEPS: {completedSteps} OF {totalSteps} COMPLETED
                  </p>
                  <h3 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                    Step-by-Step Instructions
                  </h3>
                </div>
                <div className="w-full sm:w-44 h-2.5 rounded-full bg-[#EEDCC5] overflow-hidden">
                  <div
                    className="h-full bg-[#5B0435] transition-all duration-300"
                    style={{
                      width: `${totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-4">
                {recipe.steps.map((step, sIdx) => {
                  const done = currentSession.checkedStepIds.includes(step.id);
                  return (
                    <article
                      key={step.id}
                      className={`rounded-2xl border-2 p-5 sm:p-6 transition-all space-y-4 ${
                        done
                          ? 'bg-[#F3E2CE]/80 border-[#EDA062]'
                          : 'bg-[#FFFDF8] border-[#633F34]/20 shadow-xs'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-serif-display text-xs uppercase tracking-[0.16em] font-bold text-[#A4524C]">
                          STEP {step.stepNumber}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateSession({
                                focusMode: true,
                                focusStepIndex: sIdx,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FBF4EC] border border-[#633F34]/18 text-[11px] font-medium text-[#633F34] hover:text-[#5B0435] cursor-pointer"
                            title="Focus on this step"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Focus</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleStep(step.id)}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer min-h-[44px] transition-colors ${
                              done
                                ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                                : 'bg-white text-[#5B0435] border-[#633F34]/25 hover:border-[#5B0435]'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded flex items-center justify-center border ${
                                done
                                  ? 'bg-[#EDA062] border-[#EDA062] text-[#3B171D]'
                                  : 'border-[#633F34]/40'
                              }`}
                            >
                              {done && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <span>{done ? 'Completed' : 'Completed'}</span>
                          </button>
                        </div>
                      </div>

                      <p
                        className={`text-base sm:text-lg leading-relaxed ${
                          done ? 'text-[#633F34]/75 line-through' : 'text-[#3D211B]'
                        }`}
                      >
                        {step.instruction}
                      </p>

                      {renderStepTimerWidget(step.id, step.timerMinutes)}
                    </article>
                  );
                })}
              </div>

              {totalSteps > 0 && completedSteps === totalSteps && (
                <div className="rounded-2xl bg-[#5B0435] text-[#FBF4EC] p-6 text-center space-y-3 shadow-md">
                  <UtensilsCrossed className="w-8 h-8 text-[#EDA062] mx-auto" />
                  <h4 className="font-serif-display text-2xl font-semibold">
                    Every Step Complete — Enjoy Your Dish!
                  </h4>
                  <p className="text-xs text-[#F3E2CE]/85 max-w-md mx-auto">
                    Record who you cooked it for or jot notes in this recipe’s Personal Notebook.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onMarkCookedToday(recipe.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EDA062] text-[#3B171D] text-xs font-semibold cursor-pointer min-h-[44px]"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save &amp; Return to Cookbook</span>
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
