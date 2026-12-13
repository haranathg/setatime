import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  TaskBlock,
  SubTask,
  SubStep,
  Pin,
  PredictionEntry,
  BasicIndicator,
  IndicatorMode,
  SpiralCadence,
  SpiralSchedule,
  NorthStar,
  BrainDumpTask,
  StateLogEntry,
  RegulationZone,
  ResetActivity,
  TodaySectionKey,
  ActivateKey,
  DailyPlanTask,
  DailyPlanSize,
  WeekBoardItem,
  Project,
  PlanPhoto,
  GardenEntry,
} from '../types';
import { effectiveZone, DAILY_PLAN_CAPS } from '../types';
import { formatTime24to12, formatFullDate } from '../utils/dateHelpers';
import { isCheckedToday } from '../hooks/usePins';
import type { IndicatorView } from '../hooks/useDashboard';
import { colorFor } from '../hooks/useNorthStars';
import { IndicatorIcon } from './IndicatorIcons';
import { ProjectChip, ProjectPicker } from './ProjectChip';
import { downscaleForStorage } from '../utils/imageDownscale';
import { formatDaysUntil, isStalled, nextDeadline } from '../hooks/useProjects';
import GardenStrip from './GardenStrip';
import type { GardenNudge } from '../hooks/useGarden';

interface TodayViewProps {
  todaysBlocks: TaskBlock[];
  onToggleSubTask: (blockId: string, subTaskId: string) => void;
  onToggleSubStep: (blockId: string, subTaskId: string, stepId: string) => void;
  onSwitchToCalendar: () => void;
  pins: Pin[];
  onAddPin: (label: string) => void;
  onTogglePin: (id: string) => void;
  onEditPin: (id: string, label: string) => void;
  onRemovePin: (id: string) => void;
  overduePredictions: PredictionEntry[];
  onReflectPrediction: (id: string) => void;
  // Upward Spirals (formerly "daily basics")
  dashboardIndicators: BasicIndicator[];
  dashboardViews: IndicatorView[];
  onLogIndicator: (id: string) => void;
  onUndoLastIndicatorLog: (id: string) => void;
  onToggleIndicatorEnabled: (id: string) => void;
  onAddCustomIndicator: (input: {
    name: string;
    icon: string;
    mode: IndicatorMode;
    hint?: string;
    dailyTarget?: number;
    warnAfterMinutes?: number;
    urgentAfterMinutes?: number;
    warnAfterHourOfDay?: number;
    urgentAfterHourOfDay?: number;
  }) => BasicIndicator;
  onRemoveIndicator: (id: string) => void;
  onPushIndicatorToDump: (label: string) => void;
  onSetCadence: (id: string, cadence: SpiralCadence, daysOfWeek?: number[]) => void;
  onSetSchedule: (id: string, schedule: SpiralSchedule | null) => void;
  onSetPause: (id: string, until: string | null | undefined) => void;
  // North Stars
  northStars: NorthStar[];
  onOpenStar: (id: string) => void;
  onOpenAllStars: () => void;
  onToggleIndicatorStar: (indicatorId: string, starId: string) => void;
  // Aged BrainDump tasks (>= 5 days old) surfaced for schedule-or-drop triage
  agedDumpTasks: BrainDumpTask[];
  onScheduleDumpTask: (task: BrainDumpTask) => void;
  onDropDumpTask: (id: string) => void;
  // State log — periodic "Feeling ___ because ___" entries
  stateLogTodaysEntries: StateLogEntry[];
  stateLogRecentReasons: string[];
  resetsFor: (zone: RegulationZone) => ResetActivity[];
  // Today layout — see useTodayLayout.
  todayOrder: TodaySectionKey[];
  isTucked: (key: TodaySectionKey) => boolean;
  tuckedCount: number;
  onOpenCustomise: () => void;
  onUseReset: (entryId: string, label: string) => void;
  onOpenRegulate: () => void;
  onAddStateLogEntry: (input: {
    zone: RegulationZone;
    reasons: string[];
    note?: string;
  }) => StateLogEntry;
  onDeleteStateLogEntry: (id: string) => void;
  // Activation menu — external memory of the strategies the user forgets
  // when overwhelmed. Rendered at the top of the view; each button fast-
  // paths into a specific mode.
  underwayMantra: string;
  onGoStuck: () => void;         // → Underway, jump to stuck phase
  onGoStart: () => void;         // → Underway, jump to quickstart phase
  onGoKnockOne: () => void;      // → Underway, auto-picks a small dump task
  onGoTriage: () => void;        // → Triage session (batch cards)
  onGoPredict: () => void;       // → Predictions
  onGoReflect: () => void;       // → Chart notes (SOAP weekly reflection)
  onGoMaps: () => void;          // → Maps
  /** How many lectures are due — the card hides itself when nothing is. */
  dueLectureCount: number;
  /** Weekly study still owed. The card is worth showing for this alone — a
   *  day with no lectures due is exactly when Qbank time should be planned. */
  weeklyStudyMinutes: number;
  onPlanDay: () => void;
  onGoSort: () => void;          // → Compass
  onGoBreathe: () => void;       // → Grounding
  // The Activate now menu's stored shape, and the way into editing it.
  /** The brain dump card, built by the caller, which owns the Hold. */
  brainDumpCard?: React.ReactNode;
  activateOrder: ActivateKey[];
  /** Yesterday's blocks still to be answered for, and tomorrow's to decide on. */
  reviewQueue?: TaskBlock[];
  lockableTomorrow?: TaskBlock[];
  lockedTomorrowCount?: number;
  trustLine?: string | null;
  onReviewBlock?: (blockId: string, outcome: 'kept' | 'partly' | 'missed') => void;
  onLockBlock?: (block: TaskBlock) => void;
  isActivateTucked: (key: ActivateKey) => boolean;
  onArrangeActivate: () => void;
  // Count of active (non-someday) dump tasks — surfaced as a badge on
  // the Triage button so the size of the pile is visible.
  activeDumpCount: number;
  // Today's plan — 1/3/5 daily commitment surface. Renders as its own
  // card between Activate now and North Stars.
  todaysPlan: DailyPlanTask[];
  planCounts: { total: Record<DailyPlanSize, number>; done: Record<DailyPlanSize, number> };
  activeDumpTasks: BrainDumpTask[];  // for the plan's Add picker
  onAddToPlan: (size: DailyPlanSize, label: string, sourceDumpId?: string) => DailyPlanTask | null;
  onCompletePlanTask: (id: string) => void;
  onRemovePlanTask: (id: string) => void;
  onUpdatePlanTask: (id: string, updates: Partial<Pick<DailyPlanTask, 'helpByTime' | 'resources'>>) => void;
  onStartPlanTask: (task: DailyPlanTask) => void;  // launches Underway with this task
  // Week board — loose weekly dump. Items get promoted into today's
  // 1/3/5 (with a size) or dropped intentionally.
  weekBoardItems: WeekBoardItem[];
  weekBoardDropsThisWeek: number;
  onAddWeekBoardItem: (label: string, day?: string) => WeekBoardItem | null;
  onDropWeekBoardItem: (id: string) => void;
  onPromoteWeekBoardItem: (id: string, size: DailyPlanSize) => void;
  onSetWeekBoardItemDay: (id: string, day: string | undefined) => void;
  // Projects — the container layer. Plan rows and week-board rows can be
  // filed under one, and anything due soon or stalled surfaces as a strip
  // above the plan so deadlines inform what gets committed today.
  projects: Project[];
  onSetPlanTaskProject: (id: string, projectId: string | undefined) => void;
  // Handwritten plan photo — see PlanPhoto in types.ts. Ephemeral by design.
  todaysPhoto?: PlanPhoto;
  tomorrowsPhoto?: PlanPhoto;
  planTodayKey: string;
  planTomorrowKey: string;
  onSetPlanPhoto: (when: string, dataUrl: string) => void;
  onRemovePlanPhoto: (when: string) => void;
  planPhotoError?: string | null;
  onClearPlanPhotoError: () => void;
  onSetWeekBoardItemProject: (id: string, projectId: string | undefined) => void;
  onOpenProjects: () => void;
  // Garden — positive-action log. Surfaced right below Activate so the
  // "log a good thing" habit lives at the top of the primary home surface.
  gardenTodaysEntries: GardenEntry[];
  gardenStreak: number;
  gardenYearTotal: number;
  gardenTopCategories: { primary: string; total: number }[];
  onAddGardenEntry: (text: string) => void;
  onOpenGarden: () => void;
  gardenNudge?: GardenNudge | null;
  onCompleteGardenNudge?: () => void;
}

function effectiveCompleted(sub: SubTask): boolean {
  if (sub.steps && sub.steps.length > 0) return sub.steps.every((st) => st.done);
  return sub.completed;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function currentMinutes(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

interface BlockState {
  block: TaskBlock;
  startMin: number;
  endMin: number;
  status: 'past' | 'current' | 'upcoming';
  todaySubTasks: SubTask[];
  doneCount: number;
}

export default function TodayView({
  todaysBlocks,
  onToggleSubTask,
  onToggleSubStep,
  onSwitchToCalendar,
  pins,
  onAddPin,
  onTogglePin,
  onEditPin,
  onRemovePin,
  overduePredictions,
  onReflectPrediction,
  dashboardIndicators,
  dashboardViews,
  onLogIndicator,
  onUndoLastIndicatorLog,
  onToggleIndicatorEnabled,
  onAddCustomIndicator,
  onRemoveIndicator,
  onPushIndicatorToDump,
  onSetCadence,
  onSetSchedule,
  onSetPause,
  northStars,
  onOpenStar,
  onOpenAllStars,
  onToggleIndicatorStar,
  agedDumpTasks,
  onScheduleDumpTask,
  onDropDumpTask,
  stateLogTodaysEntries,
  stateLogRecentReasons,
  resetsFor,
  onUseReset,
  onOpenRegulate,
  todayOrder,
  isTucked,
  tuckedCount,
  onOpenCustomise,
  onAddStateLogEntry,
  onDeleteStateLogEntry,
  underwayMantra,
  onGoStuck,
  onGoStart,
  onGoKnockOne,
  onGoTriage,
  onGoPredict,
  onGoReflect,
  onGoMaps,
  dueLectureCount,
  weeklyStudyMinutes,
  onPlanDay,
  onGoSort,
  onGoBreathe,
  reviewQueue = [],
  lockableTomorrow = [],
  lockedTomorrowCount = 0,
  trustLine = null,
  onReviewBlock,
  onLockBlock,
  brainDumpCard = null,
  activateOrder,
  isActivateTucked,
  onArrangeActivate,
  activeDumpCount,
  todaysPlan,
  planCounts,
  activeDumpTasks,
  onAddToPlan,
  onCompletePlanTask,
  onRemovePlanTask,
  onUpdatePlanTask,
  onStartPlanTask,
  weekBoardItems,
  weekBoardDropsThisWeek,
  onAddWeekBoardItem,
  onDropWeekBoardItem,
  onPromoteWeekBoardItem,
  onSetWeekBoardItemDay,
  projects,
  onSetPlanTaskProject,
  todaysPhoto,
  tomorrowsPhoto,
  planTodayKey,
  planTomorrowKey,
  onSetPlanPhoto,
  onRemovePlanPhoto,
  planPhotoError,
  onClearPlanPhotoError,
  onSetWeekBoardItemProject,
  onOpenProjects,
  gardenTodaysEntries,
  gardenStreak,
  gardenYearTotal,
  gardenTopCategories,
  onAddGardenEntry,
  onOpenGarden,
  gardenNudge,
  onCompleteGardenNudge,
}: TodayViewProps) {
  // "Show more on today" — collapses the secondary widgets (State log,
  // Basics, Overdue predictions, Aged dump, Pins, North Stars) below a
  // toggle so the default surface is only the essential workflow
  // (Activate → Plan → Week). Preference persists per-user via
  // localStorage.
  const [showMoreToday, setShowMoreToday] = useState<boolean>(() => {
    try {
      return localStorage.getItem('setatime.today.showMore') === 'true';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('setatime.today.showMore', String(showMoreToday));
    } catch {
      // storage unavailable — non-fatal
    }
  }, [showMoreToday]);

  // Gmail-style "Logged · Undo" toast at the bottom; auto-dismisses after 5s.
  const [undoToast, setUndoToast] = useState<{ id: string; spiralId: string; label: string } | null>(null);
  useEffect(() => {
    if (!undoToast) return;
    const id = setTimeout(() => setUndoToast(null), 5000);
    return () => clearTimeout(id);
  }, [undoToast]);

  // Re-render every minute so 'current' / 'past' / 'upcoming' stays accurate.
  // The tick state value isn't read; setTick just forces a re-render.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const now = currentMinutes(today);

  // All-day events for today. Skip timeline math for these — they render as
  // a banner above the Now/Up-next cards.
  const allDayToday = useMemo(
    () => todaysBlocks.filter((b) => b.isAllDay && b.date === todayKey),
    [todaysBlocks, todayKey]
  );
  const timedBlocks = useMemo(
    () => todaysBlocks.filter((b) => !b.isAllDay),
    [todaysBlocks]
  );

  const states: BlockState[] = useMemo(() => {
    // Pick the subtasks that belong to today, regardless of which block they came from.
    // Cross-midnight subtasks may live on a block dated yesterday but have date=today.
    const enriched = timedBlocks.map<BlockState>((block) => {
      const todaySubTasks = block.subTasks.filter(
        (s) => !s.date || s.date === todayKey || (block.date === todayKey && !s.date)
      );
      // The block's "today timeline footprint": min start, max end (relative to today).
      const subTimes = todaySubTasks.map((s) => timeToMinutes(s.time));
      const startMin = block.date === todayKey ? timeToMinutes(block.mainTime) : Math.min(...subTimes, 24 * 60);
      const endMin = subTimes.length ? Math.max(...subTimes) + 15 : startMin + 60;
      const doneCount = todaySubTasks.filter(effectiveCompleted).length;
      return { block, startMin, endMin, status: 'upcoming', todaySubTasks, doneCount };
    });
    enriched.sort((a, b) => a.startMin - b.startMin);

    // current = latest block whose start <= now AND end > now (or, if no end, just start <= now)
    let currentIdx = -1;
    for (let i = 0; i < enriched.length; i++) {
      const e = enriched[i];
      const next = enriched[i + 1];
      const blockEnd = next ? Math.min(e.endMin, next.startMin) : e.endMin;
      if (e.startMin <= now && now < blockEnd) {
        currentIdx = i;
      }
    }

    for (let i = 0; i < enriched.length; i++) {
      if (i === currentIdx) enriched[i].status = 'current';
      else if (enriched[i].endMin <= now || (currentIdx >= 0 && i < currentIdx)) enriched[i].status = 'past';
      else enriched[i].status = 'upcoming';
    }
    return enriched;
  }, [timedBlocks, todayKey, now]);

  const current = states.find((s) => s.status === 'current') || null;
  const upcoming = states.filter((s) => s.status === 'upcoming');
  const past = states.filter((s) => s.status === 'past');
  const nextUp = upcoming[0] || null;
  // When there's no current block, nextUp is promoted into the prominent
  // slot — so it must not also appear in the list below it.
  const restUpcoming = current ? upcoming : upcoming.slice(1);

  const totalSubTasks = states.reduce((sum, s) => sum + s.todaySubTasks.length, 0);
  const doneSubTasks = states.reduce((sum, s) => sum + s.doneCount, 0);

  // Every Today widget, keyed. Both render paths (with and without calendar
  // blocks) draw from this one map in the user's saved order, which is also
  // what stopped the two paths drifting apart.
  const hasBlocks = states.length > 0;
  const sections: Record<TodaySectionKey, React.ReactNode> = {
    activate: (
      <>
      <ActivateNowStrip
                mantra={underwayMantra}
                onStuck={onGoStuck}
                onStart={onGoStart}
                onKnockOne={onGoKnockOne}
                onTriage={onGoTriage}
                onPredict={onGoPredict}
                onReflect={onGoReflect}
                onMaps={onGoMaps}
                onSort={onGoSort}
                onBreathe={onGoBreathe}
                activeDumpCount={activeDumpCount}
                order={activateOrder}
                isTucked={isActivateTucked}
                onArrange={onArrangeActivate}
              />
      </>
    ),
    garden: (
      <GardenStrip
        todaysEntries={gardenTodaysEntries}
        streak={gardenStreak}
        yearTotal={gardenYearTotal}
        topCategories={gardenTopCategories}
        onAdd={onAddGardenEntry}
        onOpenGarden={onOpenGarden}
        nudge={gardenNudge}
        onNudgeDone={onCompleteGardenNudge}
      />
    ),
    planDay: dueLectureCount > 0 || weeklyStudyMinutes > 0 ? (
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">Plan the day</h3>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug mt-0.5">
            {dueLectureCount > 0
              ? `${dueLectureCount} lecture${dueLectureCount === 1 ? '' : 's'} due`
              : 'Nothing due'}
            {weeklyStudyMinutes > 0 &&
              `, ${Math.round(weeklyStudyMinutes / 60)}h of weekly study left`}
            . Lay it into the day as blocks that name what to do.
          </p>
        </div>
        <button
          onClick={onPlanDay}
          className="shrink-0 px-3 py-1.5 text-[12px] font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
        >
          Plan
        </button>
      </section>
    ) : null,
    commit:
      reviewQueue.length > 0 || lockableTomorrow.length > 0 ? (
        <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl px-4 py-3">
          <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">
            {reviewQueue.length > 0 ? 'Answer for yesterday' : 'Decide on tomorrow'}
          </h3>

          {/* The review half. Asked about locked and unlocked blocks alike,
              because a kept-rate for decisions means nothing without the
              rate for the things that were only ever hopes. */}
          {reviewQueue.length > 0 && onReviewBlock && (
            <ul className="mt-2 space-y-1.5">
              {reviewQueue.slice(0, 6).map((b) => (
                <li key={b.id} className="flex items-center gap-2">
                  <span className="flex-1 min-w-0 text-[12px] text-gray-700 dark:text-gray-200 truncate">
                    {b.commitment?.locked && (
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">● </span>
                    )}
                    {b.mainTask}
                  </span>
                  <div className="flex gap-1 shrink-0">
                    {(['kept', 'partly', 'missed'] as const).map((o) => (
                      <button
                        key={o}
                        onClick={() => onReviewBlock(b.id, o)}
                        className="px-1.5 py-0.5 text-[11px] font-semibold rounded-md border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                        title={o === 'kept' ? 'Did it' : o === 'partly' ? 'Partly' : 'Did not'}
                      >
                        {o === 'kept' ? '✓' : o === 'partly' ? '~' : '✕'}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* The deciding half. */}
          {lockableTomorrow.length > 0 && onLockBlock && (
            <div className={reviewQueue.length > 0 ? 'mt-3 pt-3 border-t border-gray-100 dark:border-gray-800' : 'mt-2'}>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                {lockedTomorrowCount > 0
                  ? `${lockedTomorrowCount} locked for tomorrow.`
                  : 'Nothing locked for tomorrow yet.'}{' '}
                Lock one to three — locking everything makes it mean nothing.
              </p>
              <ul className="mt-1.5 space-y-1">
                {lockableTomorrow.slice(0, 5).map((b) => (
                  <li key={b.id} className="flex items-center gap-2">
                    <span className="flex-1 min-w-0 text-[12px] text-gray-700 dark:text-gray-200 truncate">
                      {b.mainTask}
                    </span>
                    <button
                      onClick={() => onLockBlock(b)}
                      className="shrink-0 px-2 py-0.5 text-[11px] font-semibold rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      Lock
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Only shown once it is built on enough answers to mean something. */}
          {trustLine && (
            <p className="mt-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
              {trustLine}
            </p>
          )}
        </section>
      ) : null,
    brainDump: brainDumpCard,
    projectsDue: (
      <>
      <ProjectsDueStrip projects={projects} onOpenProjects={onOpenProjects} />
      </>
    ),
    block: hasBlocks ? (
<>
      {/* All-day banner — reserved-day events surface here as compact chips */}
              {allDayToday.length > 0 && (
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl px-4 py-3">
                  <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-2">
                    All-day today
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {allDayToday.map((b) => (
                      <span
                        key={b.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold text-gray-900 dark:text-gray-100"
                        style={{ backgroundColor: b.color }}
                      >
                        {b.mainTask}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* The working checklist. A full BlockCard either way: when a block
                  is running it's the "now" card, and when none is it's the next
                  one up — still with real checkboxes, because a card that only
                  says "3 subtasks planned" is not something you can tick. */}
              {current ? (
                <BlockCard
                  state={current}
                  variant="now"
                  now={now}
                  onToggleSubTask={onToggleSubTask}
                  onToggleSubStep={onToggleSubStep}
                />
              ) : nextUp ? (
                <BlockCard
                  state={nextUp}
                  variant="upcoming"
                  now={now}
                  onToggleSubTask={onToggleSubTask}
                  onToggleSubStep={onToggleSubStep}
                  relativeLabel={relativeStartLabel(nextUp, now)}
                  emphasize
                />
              ) : (
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 text-center">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">You're done for the day ✓</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">No upcoming blocks left.</p>
                </div>
              )}
      </>
    ) : null,
    plan: (
      <>
      <TodaysPlanStrip
                plan={todaysPlan}
                counts={planCounts}
                dumpTasks={activeDumpTasks}
                onAddToPlan={onAddToPlan}
                onComplete={onCompletePlanTask}
                onRemove={onRemovePlanTask}
                onUpdate={onUpdatePlanTask}
                onStart={onStartPlanTask}
                projects={projects}
                onSetProject={onSetPlanTaskProject}
                todaysPhoto={todaysPhoto}
                tomorrowsPhoto={tomorrowsPhoto}
                todayKey={planTodayKey}
                tomorrowKey={planTomorrowKey}
                onSetPhoto={onSetPlanPhoto}
                onRemovePhoto={onRemovePlanPhoto}
                photoError={planPhotoError}
                onClearPhotoError={onClearPlanPhotoError}
              />
      </>
    ),
    weekBoard: (
      <>
      <WeekBoardStrip
                items={weekBoardItems}
                dropsThisWeek={weekBoardDropsThisWeek}
                planCounts={planCounts}
                dumpTasks={activeDumpTasks}
                onAdd={onAddWeekBoardItem}
                onDrop={onDropWeekBoardItem}
                onPromote={onPromoteWeekBoardItem}
                onSetDay={onSetWeekBoardItemDay}
                projects={projects}
                onSetProject={onSetWeekBoardItemProject}
              />
      </>
    ),
    northStars: (
      <>
      <NorthStarsStrip
                    stars={northStars}
                    onOpenStar={onOpenStar}
                    onOpenAll={onOpenAllStars}
                  />
      </>
    ),
    stateLog: (
      <>
      <StateLogStrip
                    todaysEntries={stateLogTodaysEntries}
                    recentReasons={stateLogRecentReasons}
                    resetsFor={resetsFor}
                    onAdd={onAddStateLogEntry}
                    onDelete={onDeleteStateLogEntry}
                    onUseReset={onUseReset}
                    onOpenRegulate={onOpenRegulate}
                  />
      </>
    ),
    basics: (
      <>
      <BasicsDashboard
                    indicators={dashboardIndicators}
                    views={dashboardViews}
                    onLog={(id) => {
                      onLogIndicator(id);
                      const ind = dashboardIndicators.find((i) => i.id === id);
                      if (ind) setUndoToast({ id: `t-${Date.now()}`, spiralId: id, label: ind.name });
                    }}
                    onUndoLast={onUndoLastIndicatorLog}
                    onToggle={onToggleIndicatorEnabled}
                    onAddCustom={onAddCustomIndicator}
                    onRemove={onRemoveIndicator}
                    onPushToDump={onPushIndicatorToDump}
                    onSetCadence={onSetCadence}
                    onSetSchedule={onSetSchedule}
                    onSetPause={onSetPause}
                    northStars={northStars}
                    onToggleIndicatorStar={onToggleIndicatorStar}
                  />
      </>
    ),
    predictions: (
      <>
      <OverduePredictionsStrip
                    overdue={overduePredictions}
                    onReflect={onReflectPrediction}
                  />
      </>
    ),
    agedDump: (
      <>
      <AgedDumpStrip
                    tasks={agedDumpTasks}
                    onSchedule={onScheduleDumpTask}
                    onDrop={onDropDumpTask}
                  />
      </>
    ),
    pins: (
      <>
      <PinsStrip
                    pins={pins}
                    onAddPin={onAddPin}
                    onTogglePin={onTogglePin}
                    onEditPin={onEditPin}
                    onRemovePin={onRemovePin}
                  />
      </>
    ),
    upNext: hasBlocks ? (
<>
      {/* Upcoming — excluding whatever is already filling the slot above */}
              {restUpcoming.length > 0 && (
                <Section title="Up next">
                  {restUpcoming.map((s) => (
                    <BlockCard
                      key={s.block.id}
                      state={s}
                      variant="upcoming"
                      now={now}
                      onToggleSubTask={onToggleSubTask}
                      onToggleSubStep={onToggleSubStep}
                    />
                  ))}
                </Section>
              )}
      </>
    ) : null,
  };

  // Walk the order once. The "show more" toggle is emitted at the position
  // of the first tucked section rather than at a fixed place, so it always
  // sits immediately before the things it hides, whatever order you choose.
  const renderOrdered = () => {
    const out: React.ReactNode[] = [];
    let toggleEmitted = false;
    for (const key of todayOrder) {
      const hidden = isTucked(key);
      if (hidden && !toggleEmitted) {
        toggleEmitted = true;
        out.push(
          <button
            key="__more"
            onClick={() => setShowMoreToday((v) => !v)}
            className="w-full text-[11px] font-semibold text-gray-500 dark:text-gray-400 hover:text-indigo-700 dark:hover:text-indigo-300 py-1.5 border-t border-dashed border-gray-200 dark:border-gray-800"
          >
            {showMoreToday
              ? '− hide more on today'
              : `▶ show more on today (${tuckedCount})`}
          </button>
        );
      }
      if (hidden && !showMoreToday) continue;
      out.push(<div key={key}>{sections[key]}</div>);
    }
    return out;
  };

  if (states.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-950">
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
          <Header today={today} doneSubTasks={0} totalSubTasks={0} onArrange={onOpenCustomise} />
          {renderOrdered()}

          <div className="mt-8 text-center py-16 px-4 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl bg-white dark:bg-gray-900">
            <p className="text-base font-semibold text-gray-700 dark:text-gray-300">Nothing scheduled for today</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-4">Add a block in the calendar to start tracking your progress here.</p>
            <button
              onClick={onSwitchToCalendar}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Open Calendar
            </button>
          </div>
        </div>
        <UndoLogToast toast={undoToast} onUndo={(spiralId) => { onUndoLastIndicatorLog(spiralId); setUndoToast(null); }} onDismiss={() => setUndoToast(null)} />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-950">
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
        <Header today={today} doneSubTasks={doneSubTasks} totalSubTasks={totalSubTasks} onArrange={onOpenCustomise} />

        {renderOrdered()}

        {/* Past */}
        {past.length > 0 && (
          <Section title="Earlier today">
            {past.map((s) => (
              <BlockCard
                key={s.block.id}
                state={s}
                variant="past"
                now={now}
                onToggleSubTask={onToggleSubTask}
                onToggleSubStep={onToggleSubStep}
              />
            ))}
          </Section>
        )}
      </div>
      <UndoLogToast toast={undoToast} onUndo={(spiralId) => { onUndoLastIndicatorLog(spiralId); setUndoToast(null); }} onDismiss={() => setUndoToast(null)} />
    </div>
  );
}

// ---------- Top header ----------

function Header({ today, doneSubTasks, totalSubTasks, onArrange }: { today: Date; doneSubTasks: number; totalSubTasks: number; onArrange: () => void }) {
  const pct = totalSubTasks > 0 ? Math.round((doneSubTasks / totalSubTasks) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">Today</h1>
        <div className="flex items-baseline gap-3">
          {totalSubTasks > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {doneSubTasks}/{totalSubTasks} done · {pct}%
            </span>
          )}
          <button
            onClick={onArrange}
            title="Reorder and pin what's on Today"
            className="text-[11px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0"
          >
            Arrange
          </button>
        </div>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{formatFullDate(today)}</p>
      {totalSubTasks > 0 && (
        <div className="mt-3 h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

// ---------- Section wrapper ----------

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h2 className="text-[11px] uppercase tracking-wider font-semibold text-gray-400 dark:text-gray-500 px-1">{title}</h2>
      {children}
    </div>
  );
}

// ---------- Block card (now / upcoming / past) ----------

function BlockCard({
  state,
  variant,
  now,
  onToggleSubTask,
  onToggleSubStep,
  relativeLabel,
  emphasize = false,
}: {
  state: BlockState;
  variant: 'now' | 'upcoming' | 'past';
  now: number;
  onToggleSubTask: (blockId: string, subTaskId: string) => void;
  onToggleSubStep: (blockId: string, subTaskId: string, stepId: string) => void;
  // "in 23 min" — shown beside the clock time when this card is filling
  // the up-next slot, so promoting it doesn't lose the countdown.
  relativeLabel?: string;
  // Give the card the same visual weight as the "now" card when it's
  // sitting in the prominent slot without a block actually running.
  emphasize?: boolean;
}) {
  const { block, todaySubTasks, doneCount } = state;
  const total = todaySubTasks.length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const containerClass =
    variant === 'now'
      ? 'bg-white dark:bg-gray-900 border-2 border-indigo-500 ring-4 ring-indigo-100 dark:ring-indigo-950/60 shadow-lg'
      : emphasize
      ? 'bg-white dark:bg-gray-900 border-2 border-dashed border-indigo-300 dark:border-indigo-700 shadow-sm'
      : variant === 'past'
      ? 'bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 opacity-70'
      : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm';

  const nextSub = variant === 'now' ? nextUncheckedFrom(todaySubTasks, now) : null;

  return (
    <div className={`rounded-2xl overflow-hidden transition-all ${containerClass}`}>
      {/* Header row */}
      <div className={`px-4 pt-4 pb-3 ${variant === 'now' || emphasize ? 'bg-indigo-50/40 dark:bg-indigo-950/30' : ''}`}>
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          {variant === 'now' && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold text-white bg-indigo-600 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-white dark:bg-gray-900 rounded-full animate-pulse" /> Now
            </span>
          )}
          {variant === 'past' && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-gray-800 rounded-full">
              Earlier
            </span>
          )}
          {emphasize && (
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-900/40 rounded-full">
              Up next
            </span>
          )}
          <span className={`text-xs font-mono ${variant === 'now' || emphasize ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-500 dark:text-gray-400'}`}>
            {formatTime24to12(block.mainTime)}
            {relativeLabel ? ` · ${relativeLabel}` : ''}
          </span>
          {total > 0 && (
            <span className="ml-auto text-xs text-gray-500 dark:text-gray-400 font-mono tabular-nums">
              {doneCount}/{total}
            </span>
          )}
        </div>
        <h3 className={`text-lg font-semibold leading-tight ${variant === 'past' && pct === 100 ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'}`}>
          {block.mainTask}
        </h3>
        {total > 0 && (
          <div className={`mt-3 h-1.5 rounded-full overflow-hidden ${variant === 'now' ? 'bg-indigo-100 dark:bg-indigo-900/40' : 'bg-gray-100 dark:bg-gray-800'}`}>
            <div
              className={`h-full transition-all duration-300 ${variant === 'now' ? 'bg-indigo-600' : variant === 'past' ? 'bg-gray-400' : 'bg-indigo-400'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      {/* Subtasks */}
      {total > 0 && (
        <div className="px-2 pb-2">
          {todaySubTasks
            .slice()
            .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time))
            .map((sub) => (
              <SubTaskCheckRow
                key={sub.id}
                subTask={sub}
                isNext={nextSub?.id === sub.id}
                onToggle={() => onToggleSubTask(block.id, sub.id)}
                onToggleStep={(stepId) => onToggleSubStep(block.id, sub.id, stepId)}
              />
            ))}
        </div>
      )}
      {total === 0 && (
        <div className="px-4 pb-4 -mt-1 text-xs text-gray-400 dark:text-gray-500 italic">No subtasks for today.</div>
      )}
    </div>
  );
}

function nextUncheckedFrom(subs: SubTask[], now: number): SubTask | null {
  const sorted = [...subs].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  // Prefer the next not-yet-effectively-done subtask whose time >= now-5 (close-to-now or ahead).
  return sorted.find((s) => !effectiveCompleted(s) && timeToMinutes(s.time) >= now - 5) || null;
}

// ---------- Subtask row with big tap target ----------

function SubTaskCheckRow({
  subTask,
  isNext,
  onToggle,
  onToggleStep,
}: {
  subTask: SubTask;
  isNext: boolean;
  onToggle: () => void;
  onToggleStep: (stepId: string) => void;
}) {
  const done = effectiveCompleted(subTask);
  const hasSteps = !!subTask.steps && subTask.steps.length > 0;
  const stepsDone = hasSteps ? subTask.steps!.filter((s) => s.done).length : 0;
  const stepsTotal = hasSteps ? subTask.steps!.length : 0;
  return (
    <div>
      <button
        onClick={onToggle}
        className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-colors ${
          isNext ? 'bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-800 dark:bg-amber-900/40' : 'hover:bg-gray-50 dark:hover:bg-gray-800 dark:bg-gray-950'
        }`}
      >
        <span
          className={`flex-shrink-0 w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-colors ${
            done
              ? 'bg-indigo-600 border-indigo-600'
              : isNext
              ? 'border-amber-500 bg-white dark:bg-gray-900'
              : 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900'
          }`}
        >
          {done && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </span>
        <span className={`text-xs font-medium px-2 py-0.5 rounded font-mono min-w-[60px] text-center tabular-nums ${
          isNext ? 'bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200' : done ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500' : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
        }`}>
          {formatTime24to12(subTask.time)}
        </span>
        <span className={`flex-1 text-base leading-snug ${
          done ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-gray-100'
        }`}>
          {subTask.label}
        </span>
        {hasSteps && (
          <span className="text-[10px] font-mono tabular-nums text-gray-500 dark:text-gray-400 px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">
            {stepsDone}/{stepsTotal}
          </span>
        )}
        {isNext && !done && (
          <span className="text-[10px] uppercase tracking-wider font-bold text-amber-700 dark:text-amber-300">Next</span>
        )}
      </button>
      {hasSteps && (
        <div className="ml-8 pl-3 my-1 border-l-2 border-gray-200 dark:border-gray-800 space-y-0.5">
          {subTask.steps!.map((step) => (
            <StepRow key={step.id} step={step} parentDone={done} onToggle={() => onToggleStep(step.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function StepRow({
  step,
  parentDone,
  onToggle,
}: {
  step: SubStep;
  parentDone: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center gap-2 px-2 py-2 rounded-md text-left hover:bg-gray-50 dark:hover:bg-gray-800 dark:bg-gray-950 transition-colors"
    >
      <span
        className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
          step.done ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900'
        }`}
      >
        {step.done && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
      <span className={`flex-1 text-sm leading-snug ${
        step.done || parentDone ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-800 dark:text-gray-200'
      }`}>
        {step.label}
      </span>
    </button>
  );
}

// ---------- Up next card (when nothing is currently active) ----------

// "in 23 min" / "in 2h 10m" / "Starting now" for the block filling the
// prominent slot when nothing is currently running.
function relativeStartLabel(state: BlockState, now: number): string {
  const minsAway = state.startMin - now;
  if (minsAway <= 0) return 'Starting now';
  if (minsAway < 60) return `in ${minsAway} min`;
  return `in ${Math.floor(minsAway / 60)}h ${minsAway % 60}m`;
}

// "Don't forget" pinned strip. Friction-free todos with daily reset — a sticky
// note on the fridge. Checked state is derived from `lastCheckedAt`'s local
// date matching today's, so unchecked items resurface every morning without
// the user touching anything.
function PinsStrip({
  pins,
  onAddPin,
  onTogglePin,
  onEditPin,
  onRemovePin,
}: {
  pins: Pin[];
  onAddPin: (label: string) => void;
  onTogglePin: (id: string) => void;
  onEditPin: (id: string, label: string) => void;
  onRemovePin: (id: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    onAddPin(t);
    setDraft('');
  };

  const startEdit = (p: Pin) => {
    setEditingId(p.id);
    setEditDraft(p.label);
  };

  const commitEdit = () => {
    if (editingId) {
      const t = editDraft.trim();
      if (t) onEditPin(editingId, t);
    }
    setEditingId(null);
    setEditDraft('');
  };

  const total = pins.length;
  const doneCount = pins.filter((p) => isCheckedToday(p)).length;

  return (
    <section className="bg-white dark:bg-gray-900 border-2 border-amber-300 dark:border-amber-700 rounded-2xl shadow-sm overflow-hidden">
      <header className="px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base">📌</span>
          <h3 className="text-[13px] font-semibold text-amber-900 dark:text-amber-100">Don't forget</h3>
        </div>
        <span className="text-[10px] uppercase tracking-wider font-bold text-amber-700 dark:text-amber-300">
          {total === 0 ? 'Pin friction-free todos' : `${doneCount}/${total} today`}
        </span>
      </header>
      {pins.length > 0 && (
        <ul className="divide-y divide-amber-100">
          {pins.map((p) => {
            const checked = isCheckedToday(p);
            return (
              <li key={p.id} className="flex items-center gap-2 px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onTogglePin(p.id)}
                  className="w-4 h-4 accent-amber-500 flex-shrink-0"
                  title={checked ? 'Done for today — uncheck to undo' : 'Mark done for today'}
                />
                {editingId === p.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={editDraft}
                    onChange={(e) => setEditDraft(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit();
                      if (e.key === 'Escape') { setEditingId(null); setEditDraft(''); }
                    }}
                    className="flex-1 min-w-0 px-2 py-0.5 text-sm border border-amber-300 dark:border-amber-700 rounded-md focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                ) : (
                  <button
                    onClick={() => startEdit(p)}
                    className={`flex-1 min-w-0 text-left text-sm truncate ${
                      checked ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-gray-100'
                    }`}
                    title="Click to edit"
                  >
                    {p.label}
                  </button>
                )}
                <button
                  onClick={() => onRemovePin(p.id)}
                  className="flex-shrink-0 text-gray-300 dark:text-gray-600 hover:text-red-500 dark:text-red-400 text-base leading-none px-1"
                  title="Remove pin"
                >
                  &times;
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="px-3 py-2 border-t border-amber-100 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/30 flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder='e.g. "take vitamins", "reply to mom"'
          className="flex-1 min-w-0 px-2 py-1 text-sm border border-amber-200 dark:border-amber-800 rounded-md focus:outline-none focus:ring-1 focus:ring-amber-500 placeholder:text-amber-400"
        />
        <button
          onClick={submit}
          disabled={!draft.trim()}
          className="px-3 py-1 text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 dark:bg-amber-800 disabled:cursor-not-allowed rounded-md transition-colors"
        >
          Pin
        </button>
      </div>
      {pins.length === 0 && (
        <div className="px-4 pb-3 text-[11px] text-amber-700 dark:text-amber-300 leading-snug">
          Friction-free todos that just need to be in sight: vitamins, refills, the email you keep forgetting. Resets every morning so you see them again.
        </div>
      )}
    </section>
  );
}

// Overdue Prediction-Lab reflections surfaced on Today. Closes the calibration
// loop visibly so unreflected predictions don't quietly die. Tapping a row
// jumps to the Lab's reflection wizard for that specific entry.
function OverduePredictionsStrip({
  overdue,
  onReflect,
}: {
  overdue: PredictionEntry[];
  onReflect: (id: string) => void;
}) {
  if (overdue.length === 0) return null;
  return (
    <section className="bg-white dark:bg-gray-900 border-2 border-indigo-300 dark:border-indigo-700 rounded-2xl shadow-sm overflow-hidden">
      <header className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/40 border-b border-indigo-200 dark:border-indigo-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base">🔍</span>
          <h3 className="text-[13px] font-semibold text-indigo-900 dark:text-indigo-100">Close the loop</h3>
        </div>
        <span className="text-[10px] uppercase tracking-wider font-bold text-indigo-700 dark:text-indigo-300">
          {overdue.length} prediction{overdue.length === 1 ? '' : 's'} ready to reflect on
        </span>
      </header>
      <ul className="divide-y divide-indigo-50">
        {overdue.slice(0, 5).map((e) => (
          <li key={e.id}>
            <button
              onClick={() => onReflect(e.id)}
              className="w-full text-left px-3 py-2 hover:bg-indigo-50/60 transition-colors flex items-center gap-3"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-sm text-gray-900 dark:text-gray-100 truncate">{e.prediction}</span>
                <span className="block text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                  Predicted {formatRelativeDays(e.createdAt)} · {e.confidence}% confidence
                </span>
              </span>
              <span className="flex-shrink-0 text-[10px] uppercase tracking-wider font-bold text-indigo-700 dark:text-indigo-300">
                Reflect ›
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function formatRelativeDays(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

// ---------- Spiral editor (cadence + schedule + pause) ----------

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function cadenceLabel(ind: BasicIndicator): string {
  const cad = ind.cadence ?? 'daily';
  if (cad === 'daily') return 'Every day';
  if (cad === 'weekdays') return 'Weekdays';
  if (cad === 'specific') {
    const days = ind.daysOfWeek ?? [];
    if (days.length === 0) return 'No days selected';
    return days
      .slice()
      .sort()
      .map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d])
      .join('·');
  }
  return 'Every day';
}

function SpiralEditor({
  ind,
  paused,
  onSetCadence,
  onSetSchedule,
  onSetPause,
  northStars,
  onToggleIndicatorStar,
}: {
  ind: BasicIndicator;
  paused: boolean;
  onSetCadence: TodayViewProps['onSetCadence'];
  onSetSchedule: TodayViewProps['onSetSchedule'];
  onSetPause: TodayViewProps['onSetPause'];
  northStars: NorthStar[];
  onToggleIndicatorStar: (indicatorId: string, starId: string) => void;
}) {
  const activeStars = northStars.filter((s) => !s.archivedAt);
  const tagged = new Set(ind.northStarIds ?? []);
  const cad: SpiralCadence = ind.cadence ?? 'daily';
  const daysOfWeek = ind.daysOfWeek ?? [];
  const scheduleOn = !!ind.schedule;
  return (
    <div className="mt-2 ml-10 pl-3 border-l-2 border-indigo-100 dark:border-indigo-900 space-y-3">
      {/* Cadence */}
      <div>
        <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1">
          Cadence
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(['daily', 'weekdays', 'specific'] as SpiralCadence[]).map((c) => (
            <button
              key={c}
              onClick={() => onSetCadence(ind.id, c, c === 'specific' ? daysOfWeek : undefined)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg border ${
                cad === c
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                  : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-indigo-200 dark:border-indigo-800'
              }`}
            >
              {c === 'daily' ? 'Every day' : c === 'weekdays' ? 'Weekdays' : 'Pick days'}
            </button>
          ))}
        </div>
        {cad === 'specific' && (
          <div className="mt-2 flex gap-1">
            {DAY_LABELS.map((label, i) => {
              const active = daysOfWeek.includes(i);
              return (
                <button
                  key={i}
                  onClick={() => {
                    const next = active
                      ? daysOfWeek.filter((d) => d !== i)
                      : [...daysOfWeek, i];
                    onSetCadence(ind.id, 'specific', next);
                  }}
                  className={`w-7 h-7 text-xs font-bold rounded-full transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-800 hover:border-indigo-300 dark:hover:border-indigo-700 dark:border-indigo-700'
                  }`}
                  title={['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Schedule */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400">
            Schedule on the calendar
          </div>
          <button
            onClick={() =>
              scheduleOn
                ? onSetSchedule(ind.id, null)
                : onSetSchedule(ind.id, { time: '09:00', durationMinutes: 30 })
            }
            className={`w-10 h-5 rounded-full border-2 transition-colors flex items-center ${
              scheduleOn
                ? 'bg-indigo-600 border-indigo-600 justify-end'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 justify-start'
            }`}
            title={scheduleOn ? 'Disable schedule' : 'Schedule on calendar'}
          >
            <span className="w-3 h-3 bg-white dark:bg-gray-900 rounded-full shadow-sm mx-0.5" />
          </button>
        </div>
        {scheduleOn && ind.schedule && (
          <div className="flex items-center gap-2">
            <label className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              At
              <input
                type="time"
                value={ind.schedule.time}
                onChange={(e) =>
                  onSetSchedule(ind.id, {
                    time: e.target.value,
                    durationMinutes: ind.schedule!.durationMinutes ?? 30,
                  })
                }
                className="px-2 py-1 text-sm border border-gray-200 dark:border-gray-800 rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </label>
            <label className="text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              For
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                value={ind.schedule.durationMinutes ?? 30}
                onChange={(e) =>
                  onSetSchedule(ind.id, {
                    time: ind.schedule!.time,
                    durationMinutes: Math.max(5, Number(e.target.value) || 30),
                  })
                }
                className="w-16 px-2 py-1 text-sm border border-gray-200 dark:border-gray-800 rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              min
            </label>
          </div>
        )}
        {scheduleOn && (
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1.5">
            Auto-renders as a virtual block on every active day. Tap the block in the
            calendar to log, skip, or open these settings.
          </p>
        )}
      </div>

      {/* Pause */}
      <div>
        <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1">
          Pause
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {paused ? (
            <button
              onClick={() => onSetPause(ind.id, null)}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg border bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-800 dark:bg-amber-900/40"
            >
              Resume
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 7);
                  onSetPause(ind.id, d.toISOString());
                }}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-amber-300 dark:hover:border-amber-700 dark:border-amber-700"
              >
                For a week
              </button>
              <button
                onClick={() => {
                  const d = new Date();
                  d.setMonth(d.getMonth() + 1);
                  onSetPause(ind.id, d.toISOString());
                }}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-amber-300 dark:hover:border-amber-700 dark:border-amber-700"
              >
                For a month
              </button>
              <button
                onClick={() => onSetPause(ind.id, undefined)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-amber-300 dark:hover:border-amber-700 dark:border-amber-700"
              >
                Indefinitely
              </button>
            </>
          )}
        </div>
      </div>

      {/* North Star tags */}
      {activeStars.length > 0 && (
        <div>
          <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1">
            Feeds North Star
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeStars.map((star) => {
              const on = tagged.has(star.id);
              const c = colorFor(star.color);
              return (
                <button
                  key={star.id}
                  onClick={() => onToggleIndicatorStar(ind.id, star.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                    on
                      ? `${c.bg} ${c.text} border-transparent`
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 dark:border-gray-700'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: c.hex, opacity: on ? 1 : 0.5 }}
                  />
                  {star.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Undo-last-log toast ----------
//
// Mounted once at the root of TodayView. Fades into the bottom for ~5s after
// the user taps a spiral tile so accidental logs are one-tap reversible.

function UndoLogToast({
  toast,
  onUndo,
  onDismiss,
}: {
  toast: { id: string; spiralId: string; label: string } | null;
  onUndo: (spiralId: string) => void;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  return (
    <div
      key={toast.id}
      className="fixed left-1/2 -translate-x-1/2 bottom-6 z-50 flex items-center gap-3 px-4 py-2 bg-gray-900 text-white rounded-full shadow-xl text-sm animate-[fadeIn_120ms_ease-out]"
      style={{ paddingBottom: `calc(0.5rem + env(safe-area-inset-bottom, 0px))` }}
    >
      <span className="text-emerald-300">✓</span>
      <span className="font-medium">
        Logged <span className="text-gray-300 dark:text-gray-600">·</span> {toast.label}
      </span>
      <button
        onClick={() => onUndo(toast.spiralId)}
        className="ml-2 text-amber-300 hover:text-amber-200 font-semibold uppercase tracking-wider text-xs"
      >
        Undo
      </button>
      <button
        onClick={onDismiss}
        className="text-gray-400 dark:text-gray-500 hover:text-gray-200 text-base leading-none"
        title="Dismiss"
      >
        ×
      </button>
    </div>
  );
}

// ---------- Upward Spirals (car-dashboard tiles) ----------
//
// Iconified recurring commitments (formerly "Daily basics"). Tap to log.
// Tiles flow green → amber → red+pulse the longer they go unlogged; in
// amber/red an ↗ shortcut appears to push the indicator into the BrainDump
// as an urgent task. When a spiral has a schedule, the calendar renders a
// virtual block on its cadence.
function BasicsDashboard({
  indicators,
  views,
  onLog,
  onUndoLast,
  onToggle,
  onAddCustom,
  onRemove,
  onPushToDump,
  onSetCadence,
  onSetSchedule,
  onSetPause,
  northStars,
  onToggleIndicatorStar,
}: {
  indicators: BasicIndicator[];
  views: IndicatorView[];
  onLog: (id: string) => void;
  onUndoLast: (id: string) => void;
  onToggle: (id: string) => void;
  onAddCustom: TodayViewProps['onAddCustomIndicator'];
  onRemove: (id: string) => void;
  onPushToDump: (label: string) => void;
  onSetCadence: TodayViewProps['onSetCadence'];
  onSetSchedule: TodayViewProps['onSetSchedule'];
  onSetPause: TodayViewProps['onSetPause'];
  northStars: NorthStar[];
  onToggleIndicatorStar: (indicatorId: string, starId: string) => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Disabled indicators don't appear in `views` — render only the live tiles.
  if (views.length === 0 && !settingsOpen) {
    return (
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl px-4 py-3">
        <header className="flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">Upward spirals</h3>
          <button
            onClick={() => setSettingsOpen(true)}
            className="text-[11px] uppercase tracking-wider text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 dark:text-gray-300"
          >
            ⚙ Configure
          </button>
        </header>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2">
          No active indicators. Open settings to turn on hydration, meals, exercise, sleep, etc.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <header className="px-4 py-2 bg-gray-50 dark:bg-gray-950 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">Daily basics</h3>
        <button
          onClick={() => setSettingsOpen(true)}
          className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 dark:text-gray-300"
          title="Manage indicators"
        >
          ⚙
        </button>
      </header>
      <div className="grid grid-cols-3 gap-2 p-3">
        {views.map((v) => (
          <IndicatorTile
            key={v.indicator.id}
            view={v}
            stars={northStars}
            onLog={() => onLog(v.indicator.id)}
            onUndoLast={() => onUndoLast(v.indicator.id)}
            onPushToDump={() => onPushToDump(`Log ${v.indicator.name.toLowerCase()}`)}
          />
        ))}
      </div>
      {settingsOpen && (
        <IndicatorSettingsModal
          indicators={indicators}
          onToggle={onToggle}
          onAddCustom={onAddCustom}
          onRemove={onRemove}
          onClose={() => setSettingsOpen(false)}
          onSetCadence={onSetCadence}
          onSetSchedule={onSetSchedule}
          onSetPause={onSetPause}
          northStars={northStars}
          onToggleIndicatorStar={onToggleIndicatorStar}
        />
      )}
    </section>
  );
}

// Background gradient + ring per state. Simulates a warning-light "lamp"
// rather than a flat block: soft inner gradient, ring acts as bezel, the
// glyph picks up the state color via currentColor.
const TILE_STYLES: Record<IndicatorView['state'], string> = {
  cold: 'bg-gradient-to-br from-gray-50 to-gray-100 ring-1 ring-gray-200 text-gray-400 dark:text-gray-500',
  green:
    'bg-gradient-to-br from-emerald-50 to-emerald-100 ring-1 ring-emerald-200 text-emerald-700 dark:text-emerald-300',
  amber:
    'bg-gradient-to-br from-amber-50 to-amber-100 ring-1 ring-amber-300 text-amber-700 dark:text-amber-300 shadow-[inset_0_0_0_1px_rgba(217,119,6,0.15)]',
  red:
    'bg-gradient-to-br from-red-50 to-red-100 ring-2 ring-red-300 text-red-700 dark:text-red-300 shadow-[inset_0_0_18px_rgba(239,68,68,0.25)] animate-pulse',
};

function IndicatorTile({
  view,
  stars,
  onLog,
  onUndoLast,
  onPushToDump,
}: {
  view: IndicatorView;
  stars: NorthStar[];
  onLog: () => void;
  onUndoLast: () => void;
  onPushToDump: () => void;
}) {
  const { indicator: ind, state, todayCount, minutesSinceLast } = view;
  const taggedStars = (ind.northStarIds ?? [])
    .map((id) => stars.find((s) => s.id === id))
    .filter((s): s is NorthStar => !!s && !s.archivedAt);
  const sub = (() => {
    if (ind.mode === 'counter') {
      const target = ind.dailyTarget ? `/${ind.dailyTarget}` : '';
      return `${todayCount}${target}`;
    }
    return todayCount > 0 ? 'Done today' : 'Not yet';
  })();
  const microLine = (() => {
    if (ind.mode === 'counter' && minutesSinceLast != null) {
      if (minutesSinceLast < 60) return `${minutesSinceLast}m ago`;
      const h = Math.floor(minutesSinceLast / 60);
      const m = minutesSinceLast % 60;
      return m === 0 ? `${h}h ago` : `${h}h${m}m ago`;
    }
    if (ind.mode === 'counter' && minutesSinceLast == null) return 'Not yet today';
    return null;
  })();

  const showEscalation = state === 'amber' || state === 'red';

  return (
    <div className="relative">
      <button
        onClick={onLog}
        className={`w-full aspect-square rounded-[22px] flex flex-col items-center justify-center gap-1 px-1.5 pt-2 pb-1 transition-all ${TILE_STYLES[state]}`}
        title={ind.hint || ind.name}
      >
        <IndicatorIcon indicator={ind} size={30} />
        <div className="text-[11px] font-semibold tracking-tight leading-tight">{ind.name}</div>
        <div className="text-[10px] font-mono leading-tight opacity-90">{sub}</div>
        {microLine && <div className="text-[9px] opacity-60 leading-tight">{microLine}</div>}
        {taggedStars.length > 0 && (
          <div className="absolute bottom-1 left-1 flex items-center gap-0.5">
            {taggedStars.slice(0, 3).map((s) => (
              <span
                key={s.id}
                title={s.name}
                className="w-1.5 h-1.5 rounded-full ring-1 ring-white/70"
                style={{ backgroundColor: colorFor(s.color).hex }}
              />
            ))}
          </div>
        )}
      </button>
      {todayCount > 0 && (
        <button
          onClick={onUndoLast}
          className="absolute top-1 left-1 text-[10px] leading-none w-5 h-5 rounded-full bg-white/80 dark:bg-gray-800/80 backdrop-blur ring-1 ring-gray-200 dark:ring-gray-700 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:text-red-400 transition-colors"
          title="Undo last log"
        >
          ↩
        </button>
      )}
      {showEscalation && (
        <button
          onClick={onPushToDump}
          className="absolute top-1 right-1 text-[10px] uppercase tracking-wider font-bold leading-none px-1.5 py-1 rounded-md bg-white dark:bg-gray-900 ring-1 ring-current shadow-sm hover:bg-red-500 hover:text-white hover:ring-red-500 transition-colors"
          title="Push as an urgent task to the Hold"
        >
          ↗
        </button>
      )}
    </div>
  );
}

function IndicatorSettingsModal({
  indicators,
  onToggle,
  onAddCustom,
  onRemove,
  onClose,
  onSetCadence,
  onSetSchedule,
  onSetPause,
  northStars,
  onToggleIndicatorStar,
}: {
  indicators: BasicIndicator[];
  onToggle: (id: string) => void;
  onAddCustom: TodayViewProps['onAddCustomIndicator'];
  onRemove: (id: string) => void;
  onClose: () => void;
  onSetCadence: TodayViewProps['onSetCadence'];
  onSetSchedule: TodayViewProps['onSetSchedule'];
  onSetPause: TodayViewProps['onSetPause'];
  northStars: NorthStar[];
  onToggleIndicatorStar: (indicatorId: string, starId: string) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('⚪');
  const [mode, setMode] = useState<IndicatorMode>('daily');
  const [warnH, setWarnH] = useState(20);
  const [urgentH, setUrgentH] = useState(23);
  const [warnM, setWarnM] = useState(180);
  const [urgentM, setUrgentM] = useState(300);
  const [target, setTarget] = useState(8);

  const submit = () => {
    if (!name.trim()) return;
    onAddCustom({
      name: name.trim(),
      icon: icon.trim() || '⚪',
      mode,
      ...(mode === 'daily'
        ? { warnAfterHourOfDay: warnH, urgentAfterHourOfDay: urgentH }
        : {
            warnAfterMinutes: warnM,
            urgentAfterMinutes: urgentM,
            dailyTarget: target,
          }),
    });
    setName('');
    setIcon('⚪');
    setShowAdd(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Daily basics</h3>
          <button
            onClick={onClose}
            className="text-xl leading-none text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 dark:text-gray-300"
          >
            &times;
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          <ul className="divide-y divide-gray-100">
            {indicators.map((ind) => {
              const isExpanded = expandedId === ind.id;
              const paused = !!ind.pausedUntil && new Date(ind.pausedUntil).getTime() > Date.now();
              return (
                <li key={ind.id} className="py-2">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 flex items-center justify-center text-gray-600 dark:text-gray-400">
                      <IndicatorIcon indicator={ind} size={22} />
                    </span>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : ind.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                        {ind.name}
                        {paused && (
                          <span className="text-[9px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 rounded px-1.5 py-0.5">
                            Paused
                          </span>
                        )}
                        {ind.schedule && (
                          <span className="text-[9px] uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 rounded px-1.5 py-0.5">
                            {ind.schedule.time}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                        {cadenceLabel(ind)}
                        {ind.hint ? ` · ${ind.hint}` : ''}
                      </div>
                    </button>
                    <button
                      onClick={() => onToggle(ind.id)}
                      className={`w-10 h-6 rounded-full border-2 transition-colors flex items-center ${
                        ind.enabled
                          ? 'bg-indigo-600 border-indigo-600 justify-end'
                          : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 justify-start'
                      }`}
                      title={ind.enabled ? 'Disable' : 'Enable'}
                    >
                      <span className="w-4 h-4 bg-white dark:bg-gray-900 rounded-full shadow-sm mx-0.5" />
                    </button>
                    {!ind.preset && (
                      <button
                        onClick={() => {
                          if (confirm(`Remove ${ind.name}? Its history will be cleared.`)) {
                            onRemove(ind.id);
                          }
                        }}
                        className="text-[16px] leading-none text-gray-300 dark:text-gray-600 hover:text-red-500 dark:text-red-400"
                        title="Remove custom indicator"
                      >
                        &times;
                      </button>
                    )}
                  </div>
                  {isExpanded && (
                    <SpiralEditor
                      ind={ind}
                      paused={paused}
                      onSetCadence={onSetCadence}
                      onSetSchedule={onSetSchedule}
                      onSetPause={onSetPause}
                      northStars={northStars}
                      onToggleIndicatorStar={onToggleIndicatorStar}
                    />
                  )}
                </li>
              );
            })}
          </ul>

          {showAdd ? (
            <div className="border-t border-gray-100 dark:border-gray-800 pt-3 space-y-2">
              <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400">
                Add custom indicator
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value.slice(0, 4))}
                  placeholder="🔆"
                  className="w-14 px-2 py-2 text-center text-xl border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name (e.g. Sunlight)"
                  className="flex-1 px-3 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setMode('daily')}
                  className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    mode === 'daily'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Once a day
                </button>
                <button
                  onClick={() => setMode('counter')}
                  className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    mode === 'counter'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Multi-tap with target
                </button>
              </div>
              {mode === 'daily' ? (
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Amber after (hour)
                    <input
                      type="number"
                      min={0}
                      max={24}
                      value={warnH}
                      onChange={(e) => setWarnH(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </label>
                  <label className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Red after (hour)
                    <input
                      type="number"
                      min={0}
                      max={26}
                      value={urgentH}
                      onChange={(e) => setUrgentH(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <label className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Target/day
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={target}
                      onChange={(e) => setTarget(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </label>
                  <label className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Amber (min)
                    <input
                      type="number"
                      min={1}
                      max={1440}
                      value={warnM}
                      onChange={(e) => setWarnM(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </label>
                  <label className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Red (min)
                    <input
                      type="number"
                      min={1}
                      max={1440}
                      value={urgentM}
                      onChange={(e) => setUrgentM(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </label>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={submit}
                  disabled={!name.trim()}
                  className="flex-1 px-3 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 dark:bg-gray-800 disabled:cursor-not-allowed rounded-lg transition-colors"
                >
                  Add indicator
                </button>
                <button
                  onClick={() => setShowAdd(false)}
                  className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 dark:text-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowAdd(true)}
              className="w-full px-3 py-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 dark:text-indigo-300 border-2 border-dashed border-indigo-200 dark:border-indigo-800 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-lg transition-colors"
            >
              + Add custom indicator
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Activate now strip ----------
//
// The rescue menu. Overwhelm displaces the working memory that holds your
// activation strategies, so the fix isn't remembering harder — it's making
// the app the external memory. This surface renders every strategy the
// app offers as a big, tap-and-go button, right at the top of Today.
//
// The mantra shown above the buttons is the same one the user edits from
// the Stuck screen — pulled through so it's visible every time they
// open the app, not just when they specifically go looking.

const ACTIVATE_OPTIONS: {
  key: ActivateKey;
  emoji: string;
  label: string;
  sub: string;
  tone: string;  // classes for the tile
}[] = [
  {
    key: 'stuck', emoji: '🌱', label: 'Stuck?',
    sub: 'start ridiculously small · uses your BA reminder',
    tone: 'bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-800 dark:bg-emerald-900/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100',
  },
  {
    key: 'start', emoji: '🚀', label: 'Start a session',
    sub: 'Underway · 15 min · one thing',
    tone: 'bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-800 dark:bg-indigo-900/40 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-100',
  },
  {
    key: 'knockOne', emoji: '🎯', label: 'Knock one out',
    sub: '2 min · picks a small one from your hold',
    tone: 'bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-800 dark:bg-teal-900/40 border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-100',
  },
  {
    key: 'triage', emoji: '🎴', label: 'Triage the dump',
    sub: 'one card at a time · Do now / Pin / Someday / Drop',
    tone: 'bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-800 dark:bg-amber-900/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100',
  },
  {
    key: 'reflect', emoji: '🩺', label: 'Weekly reflection',
    sub: 'SOAP chart note · Subjective / Objective / Assessment / Plan',
    tone: 'bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-800 dark:bg-rose-900/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100',
  },
  {
    key: 'predict', emoji: '🔮', label: 'Make a prediction',
    sub: 'small bet · prove yourself right · Lab',
    tone: 'bg-violet-50 dark:bg-violet-950/40 hover:bg-violet-100 dark:hover:bg-violet-800 dark:bg-violet-900/40 border-violet-200 dark:border-violet-800 text-violet-900 dark:text-violet-100',
  },
  {
    key: 'maps', emoji: '🌳', label: 'Map a lecture',
    sub: 'build the tree · fill in today\'s details · Maps',
    tone: 'bg-lime-50 dark:bg-lime-950/40 hover:bg-lime-100 dark:hover:bg-lime-800 dark:bg-lime-900/40 border-lime-200 dark:border-lime-800 text-lime-900 dark:text-lime-100',
  },
  {
    key: 'sort', emoji: '🧭', label: 'Sort what\'s on my mind',
    sub: 'Circle of Control · Compass',
    tone: 'bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-800 dark:bg-sky-900/40 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-100',
  },
  {
    key: 'breathe', emoji: '🌊', label: 'Breathe',
    sub: '4-4-4-4 box breathing · Grounding',
    tone: 'bg-slate-100 dark:bg-slate-900/40 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100',
  },
];

function ActivateNowStrip({
  mantra,
  onStuck,
  onStart,
  onKnockOne,
  onTriage,
  onPredict,
  onReflect,
  onMaps,
  onSort,
  onBreathe,
  activeDumpCount,
  order,
  isTucked,
  onArrange,
}: {
  mantra: string;
  onStuck: () => void;
  onStart: () => void;
  onKnockOne: () => void;
  onTriage: () => void;
  onPredict: () => void;
  onReflect: () => void;
  onMaps: () => void;
  onSort: () => void;
  onBreathe: () => void;
  activeDumpCount: number;
  order: ActivateKey[];
  isTucked: (key: ActivateKey) => boolean;
  onArrange: () => void;
}) {
  const handlers: Record<ActivateKey, () => void> = {
    stuck: onStuck, start: onStart, knockOne: onKnockOne, triage: onTriage,
    predict: onPredict, reflect: onReflect, maps: onMaps, sort: onSort,
    breathe: onBreathe,
  };

  // Order and the shown/tucked split are both user-owned — the menu is
  // reached for on a bad day, and one ordered for someone else is one you
  // scan past. Defaults are frequency-of-use as it shipped; Arrange changes
  // them for good, across devices.
  const byKey = new Map(ACTIVATE_OPTIONS.map((o) => [o.key, o]));
  const orderedOptions = order
    .map((k) => byKey.get(k))
    .filter((o): o is (typeof ACTIVATE_OPTIONS)[number] => !!o);
  const [showMoreStrategies, setShowMoreStrategies] = useState(false);
  const tuckedCount = orderedOptions.filter((o) => isTucked(o.key)).length;
  const visibleOptions = showMoreStrategies
    ? orderedOptions
    : orderedOptions.filter((o) => !isTucked(o.key));

  // "Surprise me" — random pick from the five when the user can't decide.
  // Direct anti-decision-paralysis affordance; the exact choice matters
  // less than moving at all. Draws from ALL options (including tucked)
  // so hidden strategies still get a fair shot.
  const surpriseMe = () => {
    if (orderedOptions.length === 0) return;
    const pick = orderedOptions[Math.floor(Math.random() * orderedOptions.length)];
    handlers[pick.key]();
  };

  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <header className="px-4 py-2 border-b border-gray-100 dark:border-gray-800 flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">Activate now</h3>
        <div className="flex items-baseline gap-3">
          <button
            onClick={surpriseMe}
            className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 dark:text-indigo-200"
            title="Random pick — when you can't choose"
          >
            🎲 surprise me
          </button>
          <button
            onClick={onArrange}
            className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400"
            title="Reorder these strategies, or tuck ones you don't use"
          >
            ⇅ arrange
          </button>
        </div>
      </header>

      {/* Mantra — always visible, so the principle you forget shows up
          every time you open the app. Tap to jump into Stuck (where it's
          editable). */}
      <button
        onClick={onStuck}
        className="w-full text-left px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-emerald-50/50 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 dark:bg-emerald-950/40 transition-colors"
        title="Edit on the Stuck screen"
      >
        <div className="flex items-start gap-2">
          <span className="text-sm leading-tight pt-0.5">🌱</span>
          <p className="flex-1 text-[13px] leading-relaxed text-emerald-900 dark:text-emerald-100 font-medium">
            {mantra}
          </p>
        </div>
      </button>

      {/* Stacked action buttons — one strategy per row, large touch targets,
          scan-in-one-glance labels. */}
      <ul className="p-3 space-y-2">
        {visibleOptions.map((opt) => {
          // Show a count badge on the Triage tile so the size of the pile
          // is visible. Same for Knock one out — if the dump is empty,
          // the button still works (falls back to freeform) but the
          // badge tells you there's nothing aged to auto-pick.
          const showDumpBadge = opt.key === 'triage' || opt.key === 'knockOne';
          return (
            <li key={opt.key}>
              <button
                onClick={handlers[opt.key]}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors text-left ${opt.tone}`}
              >
                <span className="text-2xl leading-none">{opt.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold tracking-tight">{opt.label}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">{opt.sub}</div>
                </div>
                {showDumpBadge && activeDumpCount > 0 && (
                  <span
                    className="text-[10px] font-semibold text-gray-700 dark:text-gray-300 bg-white/70 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 rounded-full px-1.5 py-0.5 tabular-nums"
                    title={`${activeDumpCount} in your hold`}
                  >
                    {activeDumpCount}
                  </span>
                )}
                <span className="text-gray-400 dark:text-gray-500 text-lg">→</span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* More strategies toggle. Small, quiet; the whole point is the default
          surface stays calm. Hidden when nothing is tucked, so a menu you have
          fully unpacked doesn't keep offering to show you nothing. */}
      <div className={`px-3 pb-3 ${tuckedCount === 0 ? 'hidden' : ''}`}>
        <button
          onClick={() => setShowMoreStrategies((v) => !v)}
          className="w-full text-[11px] font-semibold text-gray-500 dark:text-gray-400 hover:text-indigo-700 dark:hover:text-indigo-300 dark:text-indigo-300 py-1"
        >
          {showMoreStrategies
            ? '− fewer strategies'
            : `+ more strategies (${tuckedCount})`}
        </button>
      </div>
    </section>
  );
}

// ---------- Handwritten plan photo ----------
//
// You plan tomorrow's 1/3/5 by hand on the iPad, screenshot it, and attach
// it here; it shows above the typed list and is swept once its day ends
// (see prunePhotos in usePlan). Nothing reads the handwriting — this is a
// picture of your own notes, not a data source.

function PlanPhotoStrip({
  todaysPhoto,
  tomorrowsPhoto,
  todayKey,
  tomorrowKey,
  onSetPhoto,
  onRemovePhoto,
  photoError,
  onClearPhotoError,
}: {
  todaysPhoto?: PlanPhoto;
  tomorrowsPhoto?: PlanPhoto;
  todayKey: string;
  tomorrowKey: string;
  onSetPhoto: (when: string, dataUrl: string) => void;
  onRemovePhoto: (when: string) => void;
  photoError?: string | null;
  onClearPhotoError: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  // Which day the next pick attaches to. Defaults to tomorrow: attaching is
  // an evening move, and tonight's handwriting is tomorrow's plan.
  const [target, setTarget] = useState<string>(tomorrowKey);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<PlanPhoto | null>(null);

  const error = localError || photoError || null;

  const pick = (when: string) => {
    setTarget(when);
    setLocalError(null);
    onClearPhotoError();
    fileRef.current?.click();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // let the same file be re-picked after an error
    if (!file) return;
    setBusy(true);
    setLocalError(null);
    onClearPhotoError();
    try {
      const { dataUrl } = await downscaleForStorage(file);
      onSetPhoto(target, dataUrl);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'That image could not be used.');
    } finally {
      setBusy(false);
    }
  };

  const hasAny = !!todaysPhoto || !!tomorrowsPhoto;

  return (
    <div className="px-3 pt-1">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={onFile}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {todaysPhoto && (
        <figure className="mb-2">
          <button
            onClick={() => setLightbox(todaysPhoto)}
            className="block w-full rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-white"
            title="Tap to view full size"
          >
            <img
              src={todaysPhoto.dataUrl}
              alt="Today's handwritten plan"
              className="w-full max-h-56 object-contain"
            />
          </button>
          <figcaption className="flex items-center justify-between mt-1">
            <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500">
              Today, in your handwriting
            </span>
            <button
              onClick={() => onRemovePhoto(todayKey)}
              className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 hover:text-rose-600 dark:hover:text-rose-400"
            >
              remove
            </button>
          </figcaption>
        </figure>
      )}

      {tomorrowsPhoto && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-dashed border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/30 px-2 py-1.5">
          <button
            onClick={() => setLightbox(tomorrowsPhoto)}
            className="flex-shrink-0 w-10 h-10 rounded-lg overflow-hidden border border-indigo-200 dark:border-indigo-800 bg-white"
            title="Tap to view tomorrow's plan"
          >
            <img src={tomorrowsPhoto.dataUrl} alt="Tomorrow's handwritten plan" className="w-full h-full object-cover" />
          </button>
          <span className="flex-1 text-[11px] text-indigo-900 dark:text-indigo-200">
            Tomorrow's plan is attached — it appears here in the morning.
          </span>
          <button
            onClick={() => onRemovePhoto(tomorrowKey)}
            className="text-[10px] font-semibold text-indigo-400 hover:text-rose-600 dark:hover:text-rose-400"
          >
            remove
          </button>
        </div>
      )}

      {error && (
        <p className="mb-2 text-[11px] text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg px-2 py-1.5">
          {error}
        </p>
      )}

      <div className="flex items-center gap-1.5">
        {!tomorrowsPhoto && (
          <button
            onClick={() => pick(tomorrowKey)}
            disabled={busy}
            className="flex-1 py-1.5 text-[11px] font-semibold rounded-lg border border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-indigo-400 dark:hover:border-indigo-600 hover:text-indigo-700 dark:hover:text-indigo-300 disabled:opacity-50"
          >
            {busy ? 'shrinking…' : '📝 attach tomorrow\u2019s handwritten plan'}
          </button>
        )}
        {!todaysPhoto && (
          <button
            onClick={() => pick(todayKey)}
            disabled={busy}
            className={`py-1.5 text-[11px] font-semibold rounded-lg border border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-indigo-400 dark:hover:border-indigo-600 hover:text-indigo-700 dark:hover:text-indigo-300 disabled:opacity-50 ${
              tomorrowsPhoto ? 'flex-1' : 'px-2'
            }`}
          >
            {tomorrowsPhoto ? '📝 attach today\u2019s' : 'for today'}
          </button>
        )}
      </div>

      {hasAny && (
        <p className="mt-1 text-[10px] text-gray-400 dark:text-gray-500 text-center">
          Photos clear themselves once the day is over.
        </p>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Handwritten plan"
        >
          <img
            src={lightbox.dataUrl}
            alt="Handwritten plan"
            className="max-w-full max-h-full object-contain rounded-lg"
          />
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-gray-900 text-lg font-bold flex items-center justify-center"
            aria-label="Close"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- Today's plan (1/3/5) strip ----------
//
// Daily state-based commitment surface. Cap: 1 big + 3 medium + 5 small
// tasks (see DAILY_PLAN_CAPS). The card sits between Activate now and North
// Stars so it's visible on every open.
//
// Interaction model:
//   * Empty slot → "+ add" opens an inline picker (dump items + freeform)
//   * Filled slot → checkbox on left completes/uncompletes; task label
//     is a tap target that launches an Underway session
//   * Wrap-Done from Underway auto-checks the plan slot (App handles this)
//   * Section header shows N/CAP so caps are visible without shaming
//
// Deliberately no size-change action — you commit to a size when you
// add. If you got it wrong, remove + re-add.

const PLAN_SIZE_META: Record<DailyPlanSize, {
  label: string;
  glyph: string;
  tone: string;
  headerTone: string;
}> = {
  big: {
    label: 'Big',
    glyph: '★',
    tone: 'bg-amber-50/40 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900',
    headerTone: 'text-amber-800 dark:text-amber-200',
  },
  medium: {
    label: 'Medium',
    glyph: '●',
    tone: 'bg-indigo-50/40 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900',
    headerTone: 'text-indigo-800 dark:text-indigo-200',
  },
  small: {
    label: 'Small',
    glyph: '●',
    tone: 'bg-teal-50/40 dark:bg-teal-950/30 border-teal-100 dark:border-teal-900',
    headerTone: 'text-teal-800 dark:text-teal-200',
  },
};

function TodaysPlanStrip({
  plan,
  counts,
  dumpTasks,
  onAddToPlan,
  onComplete,
  onRemove,
  onUpdate,
  onStart,
  projects,
  onSetProject,
  todaysPhoto,
  tomorrowsPhoto,
  todayKey,
  tomorrowKey,
  onSetPhoto,
  onRemovePhoto,
  photoError,
  onClearPhotoError,
}: {
  plan: DailyPlanTask[];
  counts: { total: Record<DailyPlanSize, number>; done: Record<DailyPlanSize, number> };
  dumpTasks: BrainDumpTask[];
  onAddToPlan: (size: DailyPlanSize, label: string, sourceDumpId?: string) => DailyPlanTask | null;
  onComplete: (id: string) => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Pick<DailyPlanTask, 'helpByTime' | 'resources'>>) => void;
  onStart: (task: DailyPlanTask) => void;
  projects: Project[];
  onSetProject: (id: string, projectId: string | undefined) => void;
  todaysPhoto?: PlanPhoto;
  tomorrowsPhoto?: PlanPhoto;
  todayKey: string;
  tomorrowKey: string;
  onSetPhoto: (when: string, dataUrl: string) => void;
  onRemovePhoto: (when: string) => void;
  photoError?: string | null;
  onClearPhotoError: () => void;
}) {
  // Which slot is currently in "add" mode. Only one add form open at
  // a time so the card doesn't sprawl.
  const [adding, setAdding] = useState<DailyPlanSize | null>(null);

  const bigTasks    = plan.filter((t) => t.size === 'big');
  const mediumTasks = plan.filter((t) => t.size === 'medium');
  const smallTasks  = plan.filter((t) => t.size === 'small');

  const totalCap  = DAILY_PLAN_CAPS.big + DAILY_PLAN_CAPS.medium + DAILY_PLAN_CAPS.small; // 9
  const totalDone = counts.done.big + counts.done.medium + counts.done.small;
  const totalHave = counts.total.big + counts.total.medium + counts.total.small;

  const cap = (size: DailyPlanSize) => DAILY_PLAN_CAPS[size];
  const atCap = (size: DailyPlanSize) => counts.total[size] >= cap(size);

  const isEmpty = totalHave === 0;

  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <header className="px-4 py-2 border-b border-gray-100 dark:border-gray-800 flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">Today's plan</h3>
        <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 tabular-nums">
          {isEmpty
            ? `1 · 3 · 5`
            : `${totalDone} / ${totalHave} done · ${totalHave}/${totalCap}`}
        </span>
      </header>

      {isEmpty ? (
        <div className="px-4 py-4 text-center text-[12px] text-gray-500 dark:text-gray-400 space-y-2">
          <p>
            Pick <strong>1 big</strong>, <strong>3 medium</strong>, and <strong>5 small</strong> things
            you'll actually do today.
          </p>
          <p className="text-[11px] text-gray-400 dark:text-gray-500">
            No scheduling. State-based. Completing anything counts.
          </p>
        </div>
      ) : null}

      <PlanPhotoStrip
        todaysPhoto={todaysPhoto}
        tomorrowsPhoto={tomorrowsPhoto}
        todayKey={todayKey}
        tomorrowKey={tomorrowKey}
        onSetPhoto={onSetPhoto}
        onRemovePhoto={onRemovePhoto}
        photoError={photoError}
        onClearPhotoError={onClearPhotoError}
      />

      <div className="p-3 space-y-3">
        <PlanSection
          size="big"
          tasks={bigTasks}
          cap={cap('big')}
          count={counts.total.big}
          isAdding={adding === 'big'}
          onOpenAdd={() => setAdding('big')}
          onCloseAdd={() => setAdding(null)}
          onComplete={onComplete}
          onRemove={onRemove}
          onUpdate={onUpdate}
          onStart={onStart}
          onAdd={(label, dumpId) => {
            const r = onAddToPlan('big', label, dumpId);
            if (r) setAdding(null);
          }}
          dumpTasks={dumpTasks}
          atCap={atCap('big')}
          projects={projects}
          onSetProject={onSetProject}
        />
        <PlanSection
          size="medium"
          tasks={mediumTasks}
          cap={cap('medium')}
          count={counts.total.medium}
          isAdding={adding === 'medium'}
          onOpenAdd={() => setAdding('medium')}
          onCloseAdd={() => setAdding(null)}
          onComplete={onComplete}
          onRemove={onRemove}
          onUpdate={onUpdate}
          onStart={onStart}
          onAdd={(label, dumpId) => {
            const r = onAddToPlan('medium', label, dumpId);
            if (r) setAdding(null);
          }}
          dumpTasks={dumpTasks}
          atCap={atCap('medium')}
          projects={projects}
          onSetProject={onSetProject}
        />
        <PlanSection
          size="small"
          tasks={smallTasks}
          cap={cap('small')}
          count={counts.total.small}
          isAdding={adding === 'small'}
          onOpenAdd={() => setAdding('small')}
          onCloseAdd={() => setAdding(null)}
          onComplete={onComplete}
          onRemove={onRemove}
          onUpdate={onUpdate}
          onStart={onStart}
          onAdd={(label, dumpId) => {
            const r = onAddToPlan('small', label, dumpId);
            if (r) setAdding(null);
          }}
          dumpTasks={dumpTasks}
          atCap={atCap('small')}
          projects={projects}
          onSetProject={onSetProject}
        />
      </div>
    </section>
  );
}

function PlanSection({
  size, tasks, cap, count, isAdding,
  onOpenAdd, onCloseAdd, onAdd,
  onComplete, onRemove, onUpdate, onStart,
  dumpTasks, atCap, projects, onSetProject,
}: {
  size: DailyPlanSize;
  tasks: DailyPlanTask[];
  cap: number;
  count: number;
  isAdding: boolean;
  onOpenAdd: () => void;
  onCloseAdd: () => void;
  onAdd: (label: string, dumpId?: string) => void;
  onComplete: (id: string) => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Pick<DailyPlanTask, 'helpByTime' | 'resources'>>) => void;
  onStart: (task: DailyPlanTask) => void;
  dumpTasks: BrainDumpTask[];
  atCap: boolean;
  projects: Project[];
  onSetProject: (id: string, projectId: string | undefined) => void;
}) {
  const meta = PLAN_SIZE_META[size];
  return (
    <div className={`rounded-xl border ${meta.tone} px-3 py-2`}>
      <div className="flex items-center justify-between mb-1.5">
        <div className={`text-[11px] uppercase tracking-wider font-bold ${meta.headerTone} flex items-center gap-1`}>
          <span>{meta.glyph}</span>
          <span>{meta.label}</span>
          <span className="opacity-60 tabular-nums font-mono">
            {count}/{cap}
          </span>
        </div>
      </div>
      <ul className="space-y-1">
        {tasks.map((t) => (
          <PlanRow
            key={t.id}
            task={t}
            onComplete={onComplete}
            onRemove={onRemove}
            onUpdate={onUpdate}
            onStart={onStart}
            projects={projects}
            onSetProject={onSetProject}
          />
        ))}
      </ul>
      {isAdding ? (
        <PlanAddForm
          dumpTasks={dumpTasks}
          onCancel={onCloseAdd}
          onSubmit={onAdd}
        />
      ) : (
        !atCap && (
          <button
            onClick={onOpenAdd}
            className="mt-1 w-full py-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg hover:border-indigo-400 dark:hover:border-indigo-600 hover:text-indigo-700 dark:hover:text-indigo-300 dark:text-indigo-300"
          >
            + add {meta.label.toLowerCase()}
          </button>
        )
      )}
      {atCap && !isAdding && (
        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 text-center">
          {cap}/{cap} · full · remove one to add
        </p>
      )}
    </div>
  );
}

// Format "HH:MM" 24h → "3:00 PM" 12h for display. Cheaper than pulling
// a full date library — the input is always a valid HH:MM string.
function fmtHelpBy(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return hhmm;
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
}

// True when the help-by time has already passed (based on local wall
// clock). Used to shift the chip amber so you notice.
function helpByPassed(hhmm: string): boolean {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return false;
  const now = new Date();
  return now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
}

// Auto-linkify simple http(s) URLs in a free-form resource line. Kept
// intentionally narrow — no bare-domain autolink.
function LinkifiedResource({ text }: { text: string }) {
  const URL_RE = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (URL_RE.test(part)) {
          return (
            <a
              key={i}
              href={part}
              target="_blank"
              rel="noreferrer noopener"
              className="text-indigo-700 dark:text-indigo-300 underline underline-offset-2 hover:text-indigo-900 dark:hover:text-indigo-100 dark:text-indigo-100 break-all"
            >
              {part}
            </a>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function PlanRow({
  task,
  onComplete,
  onRemove,
  onUpdate,
  onStart,
  projects,
  onSetProject,
}: {
  task: DailyPlanTask;
  onComplete: (id: string) => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Pick<DailyPlanTask, 'helpByTime' | 'resources'>>) => void;
  onStart: (task: DailyPlanTask) => void;
  projects: Project[];
  onSetProject: (id: string, projectId: string | undefined) => void;
}) {
  const done = !!task.completedAt;
  const [expanded, setExpanded] = useState(false);
  const [helpDraft, setHelpDraft] = useState(task.helpByTime || '');
  const [resDraft, setResDraft] = useState((task.resources || []).join('\n'));

  const hasHelp = !!task.helpByTime;
  const hasRes  = !!(task.resources && task.resources.length > 0);
  const helpLate = hasHelp && !done && helpByPassed(task.helpByTime!);

  // Reset drafts when the task's persisted values change externally
  // (e.g. cloud sync, or when this row's expand toggles).
  useEffect(() => {
    setHelpDraft(task.helpByTime || '');
    setResDraft((task.resources || []).join('\n'));
  }, [task.helpByTime, task.resources]);

  const saveDetails = () => {
    onUpdate(task.id, {
      helpByTime: helpDraft || undefined,
      resources: resDraft
        .split('\n')
        .map((r) => r.trim())
        .filter((r) => r.length > 0),
    });
    setExpanded(false);
  };
  const clearHelp = () => {
    setHelpDraft('');
    onUpdate(task.id, { helpByTime: undefined });
  };

  return (
    <li className="bg-white/80 dark:bg-gray-800/60 rounded-lg border border-gray-100 dark:border-gray-800">
      <div className="group flex items-center gap-2 px-2 py-1.5">
        <button
          onClick={() => onComplete(task.id)}
          className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
            done
              ? 'bg-emerald-500 border-emerald-500 text-white'
              : 'border-gray-300 dark:border-gray-700 hover:border-emerald-400 dark:hover:border-emerald-600'
          }`}
          aria-label={done ? 'Uncomplete' : 'Complete'}
        >
          {done && (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </button>
        <span
          className={`flex-1 min-w-[6rem] truncate text-[13px] ${
            done ? 'text-gray-400 dark:text-gray-500 line-through' : 'text-gray-900 dark:text-gray-100'
          }`}
          title={task.label}
        >
          {task.label}
        </span>

        {/* Chips: help-by + resources count. Always visible when set. */}
        {hasHelp && (
          <span
            className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border tabular-nums whitespace-nowrap ${
              helpLate
                ? 'bg-amber-100 dark:bg-amber-900/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
            title={helpLate ? 'Help-by time passed' : 'Get help by this time if stuck'}
          >
            🆘 {fmtHelpBy(task.helpByTime!)}
          </span>
        )}
        {hasRes && (
          <span
            className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 tabular-nums whitespace-nowrap"
            title={`${task.resources!.length} resource${task.resources!.length === 1 ? '' : 's'}`}
          >
            🔗 {task.resources!.length}
          </span>
        )}

        <span className={task.projectId ? '' : 'opacity-0 group-hover:opacity-100 transition-opacity'}>
          <ProjectPicker
            projects={projects}
            value={task.projectId}
            onChange={(projectId) => onSetProject(task.id, projectId)}
          />
        </span>

        {!done && (
          <button
            onClick={() => onStart(task)}
            className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 dark:text-indigo-200 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Start a session for this"
          >
            → Do
          </button>
        )}
        <button
          onClick={() => setExpanded((v) => !v)}
          className={`text-[10px] font-semibold transition-opacity ${
            expanded || hasHelp || hasRes
              ? 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              : 'text-gray-400 dark:text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 opacity-0 group-hover:opacity-100'
          }`}
          title="Details: help-by + resources"
          aria-expanded={expanded}
        >
          {expanded ? '▴' : '▾'}
        </button>
        <button
          onClick={() => onRemove(task.id)}
          className="text-gray-300 dark:text-gray-600 hover:text-red-500 dark:text-red-400 text-sm leading-none opacity-0 group-hover:opacity-100 transition-opacity"
          title="Remove"
        >
          ×
        </button>
      </div>

      {/* Details panel — collapsed by default; shows what's set (read-only)
          plus the edit form. */}
      {expanded && (
        <div className="border-t border-gray-100 dark:border-gray-800 px-3 py-2 space-y-2">
          {/* Read-only quick view of what's already set */}
          {(hasRes) && (
            <ul className="space-y-0.5 text-[12px] text-gray-700 dark:text-gray-300 pl-3">
              {task.resources!.map((r, i) => (
                <li key={i} className="leading-relaxed">
                  · <LinkifiedResource text={r} />
                </li>
              ))}
            </ul>
          )}

          {/* Edit form */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-2">
              <label className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 flex-shrink-0">
                🆘 Get help by
              </label>
              <input
                type="time"
                value={helpDraft}
                onChange={(e) => setHelpDraft(e.target.value)}
                className="px-2 py-1 text-[12px] border border-gray-200 dark:border-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-indigo-400 tabular-nums"
              />
              {helpDraft && (
                <button
                  onClick={clearHelp}
                  className="text-[10px] text-gray-500 dark:text-gray-400 hover:text-red-500 dark:text-red-400"
                  title="Clear"
                >
                  clear
                </button>
              )}
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1">
                🔗 Resources
              </label>
              <textarea
                value={resDraft}
                onChange={(e) => setResDraft(e.target.value)}
                placeholder="One per line — links, docs, phone numbers, anything you'll need."
                rows={3}
                className="w-full px-2 py-1.5 text-[12px] border border-gray-200 dark:border-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setHelpDraft(task.helpByTime || '');
                  setResDraft((task.resources || []).join('\n'));
                  setExpanded(false);
                }}
                className="text-[11px] text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 dark:text-gray-200"
              >
                cancel
              </button>
              <button
                onClick={saveDetails}
                className="px-2 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded"
              >
                save
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

function PlanAddForm({
  dumpTasks,
  onCancel,
  onSubmit,
}: {
  dumpTasks: BrainDumpTask[];
  onCancel: () => void;
  onSubmit: (label: string, dumpId?: string) => void;
}) {
  const [label, setLabel] = useState('');
  // Show dump items only when the user is typing/browsing (small list
  // to avoid recreating the overwhelm the plan is meant to escape).
  const suggestions = useMemo(() => {
    const l = label.trim().toLowerCase();
    const source = [...dumpTasks].sort((a, b) => a.label.length - b.label.length);
    if (!l) return source.slice(0, 5);
    return source.filter((t) => t.label.toLowerCase().includes(l)).slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, dumpTasks]);

  const commit = () => {
    if (!label.trim()) return;
    onSubmit(label.trim());
  };

  return (
    <div className="mt-2 space-y-1.5 bg-white/80 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 rounded-lg p-2">
      <div className="flex gap-1.5">
        <input
          autoFocus
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && label.trim()) {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onCancel();
            }
          }}
          placeholder="What is it?"
          className="flex-1 min-w-0 px-2 py-1.5 text-[13px] border border-gray-200 dark:border-gray-800 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
        <button
          onClick={commit}
          disabled={!label.trim()}
          className="px-2 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md disabled:opacity-40"
        >
          Add
        </button>
        <button
          onClick={onCancel}
          className="px-1.5 py-1 text-[11px] text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 dark:text-gray-200"
        >
          ×
        </button>
      </div>
      {suggestions.length > 0 && (
        <div>
          <div className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-0.5">
            {label.trim() ? 'From your hold' : 'Recent in hold'}
          </div>
          <div className="flex flex-wrap gap-1">
            {suggestions.map((t) => (
              <button
                key={t.id}
                onClick={() => onSubmit(t.label, t.id)}
                className="px-2 py-0.5 text-[11px] rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/40 max-w-[15rem] truncate"
                title={t.label}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Projects due strip ----------
//
// Sits above Today's plan because deadlines should inform what you
// commit to, not be discovered after you've already picked. Renders
// only when something is actually pressing — a quiet strip that never
// appears is better than a permanent one you learn to ignore.
//
// Two kinds of pressing: a deadline within a week, and a stalled
// project (active, no next action, no deadline in reach). The second
// is the one people miss, because nothing about a stalled project
// generates a reminder on its own.

function ProjectsDueStrip({
  projects,
  onOpenProjects,
}: {
  projects: Project[];
  onOpenProjects: () => void;
}) {
  const rows = useMemo(() => {
    const out: { project: Project; label: string; days: number | null }[] = [];
    for (const p of projects) {
      if (p.status !== 'active') continue;
      const dl = nextDeadline(p);
      if (dl && dl.days <= 7) {
        out.push({ project: p, label: dl.label, days: dl.days });
      } else if (isStalled(p)) {
        out.push({ project: p, label: 'no next step', days: null });
      }
    }
    // Soonest first; stalled projects (no date) sink to the bottom.
    return out.sort((a, b) => {
      if (a.days === null && b.days === null) return 0;
      if (a.days === null) return 1;
      if (b.days === null) return -1;
      return a.days - b.days;
    });
  }, [projects]);

  if (rows.length === 0) return null;

  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <header className="px-4 py-2 border-b border-gray-100 dark:border-gray-800 flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">Coming due</h3>
        <button
          onClick={onOpenProjects}
          className="text-[10px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          All projects →
        </button>
      </header>
      <ul className="divide-y divide-gray-50 dark:divide-gray-800">
        {rows.map(({ project, label, days }) => (
          <li key={project.id} className="px-3 py-1.5 flex items-center gap-2">
            <ProjectChip project={project} />
            <span className="flex-1 min-w-0 truncate text-[12px] text-gray-600 dark:text-gray-400" title={label}>
              {label}
            </span>
            {days === null ? (
              <button
                onClick={onOpenProjects}
                className="flex-shrink-0 text-[10px] font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                title="Give it a next step, or move it to the backburner"
              >
                stalled
              </button>
            ) : (
              <span
                className={`flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums ${
                  days < 0
                    ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                    : days <= 3
                      ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                }`}
              >
                {formatDaysUntil(days)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- Week board strip ----------
//
// A loose weekly pool sitting just below Today's plan. Populated by
// dumping what's on your mind for the coming week — no dates, no sizes.
// Each item's two first-class actions are:
//
//   ★ / ● / ●  — promote into today's 1/3/5 with a size
//   ✕          — drop (intentional, celebrated)
//
// The "dropped this week" counter in the header quietly rewards the
// "not doing" muscle — the user named that as the harder half of
// prioritization, so the app makes the drop feel like a win rather
// than a deletion.

// Local YYYY-MM-DD from a Date, honoring the browser's local zone.
function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function WeekBoardStrip({
  items,
  dropsThisWeek,
  planCounts,
  dumpTasks,
  onAdd,
  onDrop,
  onPromote,
  onSetDay,
  projects,
  onSetProject,
}: {
  items: WeekBoardItem[];
  dropsThisWeek: number;
  planCounts: { total: Record<DailyPlanSize, number>; done: Record<DailyPlanSize, number> };
  dumpTasks: BrainDumpTask[];
  onAdd: (label: string, day?: string) => WeekBoardItem | null;
  onDrop: (id: string) => void;
  onPromote: (id: string, size: DailyPlanSize) => void;
  onSetDay: (id: string, day: string | undefined) => void;
  projects: Project[];
  onSetProject: (id: string, projectId: string | undefined) => void;
}) {
  // Which section is currently in add-mode. Only one open at a time so
  // the card doesn't sprawl. `null` = closed; `''` = adding to Unsorted;
  // a YYYY-MM-DD string = adding to that day.
  const [addingSection, setAddingSection] = useState<string | null>(null);
  const [flashDrop, setFlashDrop] = useState<number>(0);

  const capBig = planCounts.total.big     >= DAILY_PLAN_CAPS.big;
  const capMed = planCounts.total.medium  >= DAILY_PLAN_CAPS.medium;
  const capSm  = planCounts.total.small   >= DAILY_PLAN_CAPS.small;

  const doDrop = (id: string) => {
    onDrop(id);
    setFlashDrop(Date.now());
    setTimeout(() => setFlashDrop((prev) => (Date.now() - prev >= 1200 ? 0 : prev)), 1300);
  };

  // Build the 7-day day-key window (today + next 6). This is also the
  // set of valid values for the per-item day picker.
  const daySections = useMemo(() => {
    const out: { key: string; label: string; sub?: string; date: Date }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const key = ymd(d);
      let label: string;
      let sub: string | undefined;
      if (i === 0) {
        label = 'Today';
        sub = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      } else if (i === 1) {
        label = 'Tomorrow';
        sub = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      } else {
        label = d.toLocaleDateString([], { weekday: 'short' });
        sub = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      }
      out.push({ key, label, sub, date: d });
    }
    return out;
  }, []);

  // Bucket items by section:
  //   - undefined day → Unsorted
  //   - day matching a window key → that section
  //   - day BEFORE today (missed) → folded into Today so nothing
  //     silently disappears
  //   - day AFTER window (day+7 or later) → folded into last section
  //     (rare — user usually won't file that far out)
  const buckets = useMemo(() => {
    const map = new Map<string, WeekBoardItem[]>();
    map.set('', []); // Unsorted
    for (const s of daySections) map.set(s.key, []);

    const todayKey = daySections[0].key;
    const lastKey  = daySections[daySections.length - 1].key;

    for (const item of items) {
      if (!item.day) {
        map.get('')!.push(item);
      } else if (map.has(item.day)) {
        map.get(item.day)!.push(item);
      } else if (item.day < todayKey) {
        // past → fold into today
        map.get(todayKey)!.push(item);
      } else {
        // future beyond window → fold into last visible day
        map.get(lastKey)!.push(item);
      }
    }
    // Sort each bucket by addedAt (oldest first — feels chronological).
    for (const list of map.values()) {
      list.sort((a, b) => a.addedAt.localeCompare(b.addedAt));
    }
    return map;
  }, [items, daySections]);

  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <header className="px-4 py-2 border-b border-gray-100 dark:border-gray-800 flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">This week</h3>
        <div className="flex items-center gap-2">
          {flashDrop > 0 && (
            <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 animate-pulse">
              ✓ dropped
            </span>
          )}
          {dropsThisWeek > 0 && (
            <span
              className="text-[10px] uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-full px-2 py-0.5 tabular-nums"
              title="Intentional drops in the last 7 days — protecting your capacity"
            >
              {dropsThisWeek} dropped
            </span>
          )}
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 tabular-nums">
            {items.length} in pool
          </span>
        </div>
      </header>

      <div className="p-2 space-y-2">
        {/* Unsorted — always visible at the top, becomes the "landing
            pad" for items that need to be filed. */}
        <WeekBoardSection
          sectionKey=""
          label="Unsorted"
          sub="no day set"
          items={buckets.get('') || []}
          daySections={daySections}
          isAdding={addingSection === ''}
          onOpenAdd={() => setAddingSection('')}
          onCloseAdd={() => setAddingSection(null)}
          onAdd={(label) => {
            const r = onAdd(label);
            if (r) setAddingSection(null);
          }}
          onPromote={onPromote}
          onDrop={doDrop}
          onSetDay={onSetDay}
          dumpTasks={dumpTasks}
          capBig={capBig}
          capMed={capMed}
          capSm={capSm}
          projects={projects}
          onSetProject={onSetProject}
        />

        {daySections.map((s) => (
          <WeekBoardSection
            key={s.key}
            sectionKey={s.key}
            label={s.label}
            sub={s.sub}
            items={buckets.get(s.key) || []}
            daySections={daySections}
            isAdding={addingSection === s.key}
            onOpenAdd={() => setAddingSection(s.key)}
            onCloseAdd={() => setAddingSection(null)}
            onAdd={(label) => {
              const r = onAdd(label, s.key);
              if (r) setAddingSection(null);
            }}
            onPromote={onPromote}
            onDrop={doDrop}
            onSetDay={onSetDay}
            dumpTasks={dumpTasks}
            capBig={capBig}
            capMed={capMed}
            capSm={capSm}
            projects={projects}
            onSetProject={onSetProject}
          />
        ))}
      </div>
    </section>
  );
}

function WeekBoardSection({
  sectionKey,
  label,
  sub,
  items,
  daySections,
  isAdding,
  onOpenAdd,
  onCloseAdd,
  onAdd,
  onPromote,
  onDrop,
  onSetDay,
  dumpTasks,
  capBig,
  capMed,
  capSm,
  projects,
  onSetProject,
}: {
  sectionKey: string;
  label: string;
  sub?: string;
  items: WeekBoardItem[];
  daySections: { key: string; label: string; sub?: string }[];
  isAdding: boolean;
  onOpenAdd: () => void;
  onCloseAdd: () => void;
  onAdd: (label: string) => void;
  onPromote: (id: string, size: DailyPlanSize) => void;
  onDrop: (id: string) => void;
  onSetDay: (id: string, day: string | undefined) => void;
  dumpTasks: BrainDumpTask[];
  capBig: boolean;
  capMed: boolean;
  capSm: boolean;
  projects: Project[];
  onSetProject: (id: string, projectId: string | undefined) => void;
}) {
  const isUnsorted = sectionKey === '';
  const isToday = !isUnsorted && sectionKey === daySections[0]?.key;
  const headerTone = isUnsorted
    ? 'text-gray-600 dark:text-gray-400'
    : isToday
    ? 'text-indigo-800 dark:text-indigo-200'
    : 'text-gray-700 dark:text-gray-300';

  return (
    <div className={`rounded-xl border ${isToday ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/30 dark:bg-indigo-950/30' : 'border-gray-100 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-800/40'} px-2 py-1.5`}>
      <div className="flex items-baseline justify-between mb-1">
        <div className={`text-[11px] uppercase tracking-wider font-bold ${headerTone} flex items-baseline gap-1.5`}>
          <span>{label}</span>
          {sub && <span className="text-[10px] font-normal opacity-70 normal-case tracking-normal">{sub}</span>}
          {items.length > 0 && (
            <span className="text-[10px] font-normal opacity-60 tabular-nums font-mono">
              {items.length}
            </span>
          )}
        </div>
      </div>
      <ul className="space-y-1">
        {items.map((item) => (
          <WeekBoardRow
            key={item.id}
            item={item}
            daySections={daySections}
            capBig={capBig}
            capMed={capMed}
            capSm={capSm}
            onPromote={onPromote}
            onDrop={onDrop}
            onSetDay={onSetDay}
            projects={projects}
            onSetProject={onSetProject}
          />
        ))}
      </ul>
      {isAdding ? (
        <WeekBoardAddInput
          onCancel={onCloseAdd}
          onSubmit={onAdd}
          dumpTasks={dumpTasks}
          placeholder={isUnsorted ? 'e.g. "finalize loan"' : `Add to ${label.toLowerCase()}`}
        />
      ) : (
        <button
          onClick={onOpenAdd}
          className="mt-1 w-full py-1 text-[10px] font-semibold text-gray-400 dark:text-gray-500 hover:text-indigo-700 dark:hover:text-indigo-300 dark:text-indigo-300 border border-dashed border-transparent hover:border-indigo-300 dark:hover:border-indigo-700 dark:border-indigo-700 rounded"
        >
          + add {isUnsorted ? 'to unsorted' : label.toLowerCase()}
        </button>
      )}
    </div>
  );
}

function WeekBoardAddInput({
  onCancel,
  onSubmit,
  dumpTasks,
  placeholder,
}: {
  onCancel: () => void;
  onSubmit: (label: string) => void;
  dumpTasks: BrainDumpTask[];
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');
  const holdChips = useMemo(() => {
    return [...dumpTasks].sort((a, b) => a.label.length - b.label.length).slice(0, 5);
  }, [dumpTasks]);
  const commit = () => {
    if (!draft.trim()) return;
    onSubmit(draft.trim());
    setDraft('');
  };
  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex gap-1.5">
        <input
          autoFocus
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && draft.trim()) {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onCancel();
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 px-2 py-1 text-[12px] border border-gray-200 dark:border-gray-800 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white dark:bg-gray-900"
        />
        <button
          onClick={commit}
          disabled={!draft.trim()}
          className="px-2 py-0.5 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md disabled:opacity-40"
        >
          Add
        </button>
        <button
          onClick={onCancel}
          className="px-1 py-0.5 text-[11px] text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 dark:text-gray-200"
        >
          ×
        </button>
      </div>
      {holdChips.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {holdChips.map((t) => (
            <button
              key={t.id}
              onClick={() => onSubmit(t.label)}
              className="px-2 py-0.5 text-[10px] rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/40 max-w-[15rem] truncate"
              title={t.label}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function WeekBoardRow({
  item,
  daySections,
  capBig,
  capMed,
  capSm,
  onPromote,
  onDrop,
  onSetDay,
  projects,
  onSetProject,
}: {
  item: WeekBoardItem;
  daySections: { key: string; label: string; sub?: string }[];
  capBig: boolean;
  capMed: boolean;
  capSm: boolean;
  onPromote: (id: string, size: DailyPlanSize) => void;
  onDrop: (id: string) => void;
  onSetDay: (id: string, day: string | undefined) => void;
  projects: Project[];
  onSetProject: (id: string, projectId: string | undefined) => void;
}) {
  return (
    <li className="group flex items-center gap-1 bg-white dark:bg-gray-900 hover:shadow-sm rounded-lg px-2 py-1.5 border border-gray-100 dark:border-gray-800">
      <span className="flex-1 min-w-[6rem] truncate text-[13px] text-gray-900 dark:text-gray-100" title={item.label}>
        {item.label}
      </span>
      <span className={item.projectId ? '' : 'opacity-0 group-hover:opacity-100 transition-opacity'}>
        <ProjectPicker
          projects={projects}
          value={item.projectId}
          onChange={(projectId) => onSetProject(item.id, projectId)}
          variant="dot"
        />
      </span>
      <select
        value={item.day || ''}
        onChange={(e) => onSetDay(item.id, e.target.value || undefined)}
        title="Change day"
        aria-label="Change day"
        className="text-[10px] text-gray-500 dark:text-gray-400 bg-transparent border border-transparent rounded px-1 py-0.5 hover:bg-gray-50 dark:hover:bg-gray-800 dark:bg-gray-950 hover:border-gray-200 dark:border-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 max-w-[5.5rem]"
      >
        <option value="">Unsorted</option>
        {daySections.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      <SizePromoteButton
        glyph="★"
        label="Big"
        tone="text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/40 dark:bg-amber-950/40"
        disabled={capBig}
        title={capBig ? 'Big slot full for today' : 'Promote to today · Big'}
        onClick={() => onPromote(item.id, 'big')}
      />
      <SizePromoteButton
        glyph="●"
        label="Medium"
        tone="text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 dark:bg-indigo-950/40"
        disabled={capMed}
        title={capMed ? 'Medium slots full for today' : 'Promote to today · Medium'}
        onClick={() => onPromote(item.id, 'medium')}
      />
      <SizePromoteButton
        glyph="●"
        label="Small"
        tone="text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-900/40 dark:bg-teal-950/40"
        disabled={capSm}
        title={capSm ? 'Small slots full for today' : 'Promote to today · Small'}
        onClick={() => onPromote(item.id, 'small')}
      />
      <button
        onClick={() => onDrop(item.id)}
        className="w-6 h-6 flex items-center justify-center rounded text-gray-400 dark:text-gray-500 hover:text-emerald-700 dark:hover:text-emerald-300 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 dark:bg-emerald-950/40 transition-colors"
        title="Drop — protect capacity"
        aria-label="Drop"
      >
        ✕
      </button>
    </li>
  );
}

function SizePromoteButton({
  glyph,
  label,
  tone,
  disabled,
  title,
  onClick,
}: {
  glyph: string;
  label: string;
  tone: string;
  disabled: boolean;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={`Promote to ${label}`}
      className={`w-6 h-6 flex items-center justify-center rounded text-[11px] font-bold transition-colors ${
        disabled ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed' : tone
      }`}
    >
      {glyph}
    </button>
  );
}

// ---------- North Stars strip ----------
//
// Persistent macro-layer visibility: the 1-3 anchors surface at the top of
// TodayView every launch. Same visibility pattern as pinned todos, one level
// up. Tap a star to jump to its detail page; tap "+ Add" or the empty state
// to open the Stars tab.
function NorthStarsStrip({
  stars,
  onOpenStar,
  onOpenAll,
}: {
  stars: NorthStar[];
  onOpenStar: (id: string) => void;
  onOpenAll: () => void;
}) {
  const active = stars.filter((s) => !s.archivedAt);
  if (active.length === 0) {
    return (
      <button
        onClick={onOpenAll}
        className="w-full text-left bg-white dark:bg-gray-900 border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-indigo-300 dark:hover:border-indigo-700 dark:border-indigo-700 rounded-2xl px-4 py-3 transition-colors"
      >
        <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400">
          North Stars · 0 anchors
        </div>
        <div className="text-sm text-gray-700 dark:text-gray-300 mt-1 leading-snug">
          Pick 1–3 long-term anchors. Everything you do here can attribute to them.
        </div>
      </button>
    );
  }
  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <header className="px-4 py-2 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
        <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400">
          North Stars · steering toward
        </div>
        <button
          onClick={onOpenAll}
          className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 dark:text-indigo-300"
        >
          Manage ›
        </button>
      </header>
      <ul className="divide-y divide-gray-50">
        {active.map((star) => {
          const c = colorFor(star.color);
          return (
            <li key={star.id}>
              <button
                onClick={() => onOpenStar(star.id)}
                className="w-full text-left px-4 py-2 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800 dark:bg-gray-950 transition-colors"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: c.hex }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{star.name}</div>
                  {star.direction && (
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 italic truncate">
                      {star.direction}
                    </div>
                  )}
                </div>
                <span className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500 flex-shrink-0">
                  Open ›
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- Aged-dump strip ----------
//
// BrainDump tasks that have been sitting for 5+ days surface here so long-lived
// intent doesn't quietly rot in the dump. Schedule now (jumps to the calendar
// with the task pre-filled) or drop.
function AgedDumpStrip({
  tasks,
  onSchedule,
  onDrop,
}: {
  tasks: BrainDumpTask[];
  onSchedule: (task: BrainDumpTask) => void;
  onDrop: (id: string) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <section className="bg-white dark:bg-gray-900 border-2 border-sky-300 dark:border-sky-700 rounded-2xl shadow-sm overflow-hidden">
      <header className="px-4 py-2 bg-sky-50 dark:bg-sky-950/40 border-b border-sky-200 dark:border-sky-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base">📥</span>
          <h3 className="text-[13px] font-semibold text-sky-900 dark:text-sky-100">Aging in the Hold</h3>
        </div>
        <span className="text-[10px] uppercase tracking-wider font-bold text-sky-700 dark:text-sky-300">
          {tasks.length} task{tasks.length === 1 ? '' : 's'} · schedule or drop
        </span>
      </header>
      <ul className="divide-y divide-sky-50">
        {tasks.slice(0, 5).map((t) => {
          const ageDays = Math.floor(
            (Date.now() - new Date(t.extractedAt).getTime()) / (24 * 60 * 60 * 1000)
          );
          return (
            <li key={t.id} className="px-3 py-2 flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-900 dark:text-gray-100 truncate">{t.label}</div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                  {ageDays}d ago
                </div>
              </div>
              <button
                onClick={() => onSchedule(t)}
                className="flex-shrink-0 px-2.5 py-1 text-[11px] font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors"
                title="Schedule this task on the calendar"
              >
                ↳ Schedule
              </button>
              <button
                onClick={() => {
                  if (confirm(`Drop "${t.label}"? It'll be removed from the Hold.`)) {
                    onDrop(t.id);
                  }
                }}
                className="flex-shrink-0 text-[14px] leading-none text-gray-300 dark:text-gray-600 hover:text-red-500 dark:text-red-400 px-1.5 py-1"
                title="Drop this task"
              >
                &times;
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- State-log strip ----------
//
// Periodic "Feeling ___ because ___" logger. Three feeling chips (Off /
// Neutral / Good), a reason input with autocomplete of previously-used
// reason tags, and a save. Today's entries display as a compact chip strip
// underneath — an at-a-glance view of the day's state trajectory.
//
// No rule mining in v2a; the log itself is half the intervention (making
// state and attribution explicit is calibrating in its own right). v2b
// will mine correlations and feed suggestions into TaskModal.

// Window-of-tolerance picker. The three cards carry body-level cues rather
// than just labels, because the hard part is not choosing between three
// buttons — it is recognising which one you are in. Activation and shutdown
// both feel like "bad", and they need opposite responses, so naming the cues
// is the actual intervention here.
const ZONE_OPTIONS: {
  value: RegulationZone;
  label: string;
  emoji: string;
  tagline: string;
  cues: string[];
  bg: string;
  ring: string;
  text: string;
  chipBg: string;
}[] = [
  {
    value: 'hyper',
    label: 'Hyper',
    emoji: '🔥',
    tagline: 'Too much',
    cues: ['Racing thoughts', 'Jaw or chest tight', 'Can’t settle', 'Snappy, on edge', 'Scrolling without reading'],
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    ring: 'ring-rose-400',
    text: 'text-rose-800 dark:text-rose-200',
    chipBg: 'bg-rose-100 dark:bg-rose-900/50',
  },
  {
    value: 'window',
    label: 'In the window',
    emoji: '🎯',
    tagline: 'Workable',
    cues: ['Can think and feel at once', 'Hard things feel hard, not impossible', 'Can start something', 'Present in the room'],
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    ring: 'ring-emerald-400',
    text: 'text-emerald-800 dark:text-emerald-200',
    chipBg: 'bg-emerald-100 dark:bg-emerald-900/50',
  },
  {
    value: 'hypo',
    label: 'Hypo',
    emoji: '🧊',
    tagline: 'Too little',
    cues: ['Foggy, heavy', 'Flat or numb', 'Staring, re-reading', 'Everything feels far away', 'Can’t get going'],
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    ring: 'ring-sky-400',
    text: 'text-sky-800 dark:text-sky-200',
    chipBg: 'bg-sky-100 dark:bg-sky-900/50',
  },
];

function zoneStyle(zone: RegulationZone) {
  return ZONE_OPTIONS.find((o) => o.value === zone) ?? ZONE_OPTIONS[1];
}

function formatClockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function StateLogStrip({
  todaysEntries,
  recentReasons,
  resetsFor,
  onAdd,
  onDelete,
  onUseReset,
  onOpenRegulate,
}: {
  todaysEntries: StateLogEntry[];
  recentReasons: string[];
  resetsFor: (zone: RegulationZone) => ResetActivity[];
  onAdd: (input: { zone: RegulationZone; reasons: string[]; note?: string }) => StateLogEntry;
  onDelete: (id: string) => void;
  onUseReset: (entryId: string, label: string) => void;
  onOpenRegulate: () => void;
}) {
  // Picking a zone opens the reason editor. Nothing selected → the strip
  // stays compact with just the three cards.
  const [pendingZone, setPendingZone] = useState<RegulationZone | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState('');
  // After logging outside the window, the entry that was just written — so
  // its resets can be offered immediately, and taps recorded against it.
  const [justLogged, setJustLogged] = useState<StateLogEntry | null>(null);
  const [usedLabels, setUsedLabels] = useState<string[]>([]);

  const cancel = () => {
    setPendingZone(null);
    setReasonDraft('');
    setReasons([]);
    setNote('');
  };

  const commitReasonDraft = () => {
    const trimmed = reasonDraft.trim().toLowerCase();
    if (!trimmed) return;
    if (reasons.includes(trimmed)) {
      setReasonDraft('');
      return;
    }
    setReasons((prev) => [...prev, trimmed]);
    setReasonDraft('');
  };

  const toggleReason = (r: string) => {
    setReasons((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));
  };

  const submit = () => {
    if (!pendingZone) return;
    // Commit any half-typed draft so a Tab-and-Save flow doesn't lose it.
    const trimmed = reasonDraft.trim().toLowerCase();
    const finalReasons =
      trimmed && !reasons.includes(trimmed) ? [...reasons, trimmed] : reasons;
    const entry = onAdd({ zone: pendingZone, reasons: finalReasons, note });
    // Outside the window, hand back the way in rather than just filing the
    // observation. Logging that you are activated and being shown nothing is
    // the gap this whole surface exists to close.
    if (pendingZone !== 'window') {
      setJustLogged(entry);
      setUsedLabels([]);
    }
    cancel();
  };

  const suggestedReasons = recentReasons.slice(0, 10);

  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
      <header className="px-4 py-2 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-gray-800 dark:text-gray-200">Log a moment</h3>
        <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500">
          {todaysEntries.length === 0
            ? 'Where are you right now?'
            : `${todaysEntries.length} today`}
        </span>
      </header>

      <div className="px-4 py-3 space-y-3">
        {/* Three zone cards. Cues are visible at pick time, not after — the
            hard part is recognising the state, not tapping the button. */}
        <div className="space-y-1.5">
          {ZONE_OPTIONS.map((opt) => {
            const active = pendingZone === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => {
                  setPendingZone(active ? null : opt.value);
                  setJustLogged(null);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl border-2 transition-all ${
                  active
                    ? `${opt.bg} ${opt.text} border-transparent ring-2 ${opt.ring}`
                    : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                }`}
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-base leading-none">{opt.emoji}</span>
                  <span
                    className={`text-sm font-semibold ${
                      active ? '' : 'text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span
                    className={`text-[10px] uppercase tracking-wider font-bold ${
                      active ? 'opacity-70' : 'text-gray-400 dark:text-gray-500'
                    }`}
                  >
                    {opt.tagline}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {opt.cues.map((c) => (
                    <span
                      key={c}
                      className={`px-1.5 py-0.5 rounded text-[10px] leading-tight ${
                        active
                          ? `${opt.chipBg} ${opt.text}`
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Reason editor — appears once a zone is picked */}
        {pendingZone && (
          <div className="space-y-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1">
                Because…
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus
                  type="text"
                  value={reasonDraft}
                  onChange={(e) => setReasonDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitReasonDraft();
                    }
                  }}
                  placeholder='e.g. "morning run", "8h sleep", "coffee"'
                  className="flex-1 min-w-0 px-3 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <button
                  onClick={commitReasonDraft}
                  disabled={!reasonDraft.trim()}
                  className="px-2.5 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 dark:text-indigo-300 disabled:text-gray-300 dark:text-gray-600"
                >
                  Add
                </button>
              </div>
              {reasons.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {reasons.map((r) => (
                    <button
                      key={r}
                      onClick={() => toggleReason(r)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono text-indigo-800 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-full hover:bg-indigo-100 dark:hover:bg-indigo-800 dark:bg-indigo-900/40"
                    >
                      {r}
                      <span className="text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 dark:text-indigo-300">×</span>
                    </button>
                  ))}
                </div>
              )}
              {suggestedReasons.length > 0 && (
                <div className="mt-2">
                  <div className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">
                    Recent
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {suggestedReasons.map((r) => {
                      const active = reasons.includes(r);
                      return (
                        <button
                          key={r}
                          onClick={() => toggleReason(r)}
                          className={`px-2 py-0.5 text-[11px] font-mono rounded-full border transition-colors ${
                            active
                              ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200'
                              : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-indigo-300 dark:hover:border-indigo-700 dark:border-indigo-700'
                          }`}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1">
                Note (optional)
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder='One-line context if you want to remember why later'
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={cancel}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 dark:text-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={submit}
                className="px-3 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
              >
                Log
              </button>
            </div>
          </div>
        )}

        {/* Outside the window → offer the way back, right here. Tapping one
            records it against the entry, so the library slowly learns which
            of your own moves you actually reach for. */}
        {justLogged && (() => {
          const zone = justLogged.zone ?? 'window';
          const style = zoneStyle(zone);
          const options = resetsFor(zone);
          return (
            <div className={`rounded-xl border px-3 py-2.5 ${style.bg} border-transparent`}>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span className={`text-[11px] font-semibold ${style.text}`}>
                  {zone === 'hyper' ? 'Bring it down' : 'Bring it up'}
                </span>
                <button
                  onClick={() => setJustLogged(null)}
                  className="text-[10px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  Dismiss
                </button>
              </div>
              {options.length === 0 ? (
                <button
                  onClick={onOpenRegulate}
                  className="text-[12px] underline text-gray-700 dark:text-gray-300"
                >
                  No resets saved for this yet — add some
                </button>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {options.map((a) => {
                      const used = usedLabels.includes(a.label);
                      return (
                        <button
                          key={a.id}
                          onClick={() => {
                            onUseReset(justLogged.id, a.label);
                            setUsedLabels((prev) =>
                              prev.includes(a.label) ? prev : [...prev, a.label]
                            );
                          }}
                          title={a.how}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[12px] transition-colors ${
                            used
                              ? 'bg-white/80 dark:bg-gray-900/70 border-transparent text-gray-400 dark:text-gray-500 line-through'
                              : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:border-gray-400 dark:hover:border-gray-500'
                          }`}
                        >
                          <span>{a.emoji}</span>
                          <span className="font-medium">{a.label}</span>
                          {a.minutes !== undefined && (
                            <span className="text-[10px] text-gray-400 dark:text-gray-500 tabular-nums">
                              {a.minutes}m
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={onOpenRegulate}
                    className="mt-2 text-[10px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  >
                    Edit resets →
                  </button>
                </>
              )}
            </div>
          );
        })()}

        {/* Today's compact chip strip. Pre-zone entries carry only the legacy
            energy or feeling value; effectiveZone() maps them onto the same
            axis so the day reads consistently. */}
        {todaysEntries.length > 0 && (
          <div className="pt-1">
            <div className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">
              Today
            </div>
            <ul className="space-y-1">
              {todaysEntries.map((e) => {
                const s = zoneStyle(effectiveZone(e));
                return (
                  <li key={e.id} className="flex items-center gap-2 group">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] ${s.bg} ${s.text}`}
                      title={s.label}
                    >
                      <span>{s.emoji}</span>
                      <span className="font-semibold">{formatClockTime(e.loggedAt)}</span>
                      {(e.resetsUsed?.length ?? 0) > 0 && (
                        <span className="leading-none" title={e.resetsUsed?.join(', ')}>✓</span>
                      )}
                    </span>
                    <span className="flex-1 min-w-0 truncate text-[12px] text-gray-700 dark:text-gray-300">
                      {e.reasons.length > 0 ? e.reasons.join(' · ') : (e.note || '—')}
                    </span>
                    <button
                      onClick={() => {
                        if (confirm('Delete this state entry?')) onDelete(e.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-[14px] leading-none text-gray-300 dark:text-gray-600 hover:text-red-500 dark:text-red-400 transition-opacity"
                      title="Delete"
                    >
                      &times;
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
