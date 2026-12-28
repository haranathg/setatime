import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import Header from './components/Header';
import type { ActiveView } from './components/Header';
import NowNextBar from './components/NowNextBar';
import QuickCaptureBar from './components/QuickCaptureBar';
import WeeklyCalendar from './components/WeeklyCalendar';
import StatsView from './components/StatsView';
import BrainDumpSidebar from './components/BrainDumpSidebar';
import ChartView from './components/ChartView';
import HabitsView from './components/HabitsView';
import BooksView from './components/BooksView';
import GroundingView from './components/GroundingView';
import RegulateView from './components/RegulateView';
import RegulationEvidence from './components/RegulationEvidence';
import TodayLayoutEditor from './components/TodayLayoutEditor';
import DayPlannerSheet from './components/DayPlannerSheet';
import StudySourcesSheet from './components/StudySourcesSheet';
import CalendarImportSheet from './components/CalendarImportSheet';
import CommitSheet from './components/CommitSheet';
import ActivateLayoutEditor from './components/ActivateLayoutEditor';
import MindMapsView from './components/MindMapsView';
import UnderwayView from './components/UnderwayView';
import CompassView from './components/CompassView';
import TriageView from './components/TriageView';
import NotesView from './components/NotesView';
import PrinciplesView from './components/PrinciplesView';
import HorizonView from './components/HorizonView';
import LogView from './components/LogView';
import NorthStarsView from './components/NorthStarsView';
import PredictionLabView from './components/PredictionLabView';
import GardenView from './components/GardenView';
import GardenMilestoneToast from './components/GardenMilestoneToast';
import TodayView from './components/TodayView';
import ProjectsView from './components/ProjectsView';
import LecturesView from './components/LecturesView';
import { useAppState } from './hooks/useAppState';
import { useBooks } from './hooks/useBooks';
import { useActivities } from './hooks/useActivities';
import { useBlockTemplates } from './hooks/useBlockTemplates';
import { useDashboard } from './hooks/useDashboard';
import { useBrainDump, requestDumpSplit } from './hooks/useBrainDump';
import BrainDumpCard from './components/BrainDumpCard';
import { useChartNotes } from './hooks/useChartNotes';
import { useHabits } from './hooks/useHabits';
import { useInbox } from './hooks/useInbox';
import { useNorthStars } from './hooks/useNorthStars';
import { usePins } from './hooks/usePins';
import { usePredictions } from './hooks/usePredictions';
import { useHorizon } from './hooks/useHorizon';
import { useStateLog } from './hooks/useStateLog';
import { useRegulate } from './hooks/useRegulate';
import { useTodayLayout } from './hooks/useTodayLayout';
import { useActivateLayout } from './hooks/useActivateLayout';
import { useMindMaps } from './hooks/useMindMaps';
import { useUnderway } from './hooks/useUnderway';
import { useCompass } from './hooks/useCompass';
import { usePlan } from './hooks/usePlan';
import { useWeekBoard } from './hooks/useWeekBoard';
import { useNotes } from './hooks/useNotes';
import { usePrinciples } from './hooks/usePrinciples';
import { useProjects, isStalled } from './hooks/useProjects';
import { useLectures } from './hooks/useLectures';
import { useStudySources } from './hooks/useStudySources';
import { useCalendarSources } from './hooks/useCalendarSources';
import { useCalendarFeeds } from './hooks/useCalendarFeeds';
import { pendingReview, lockCandidates, followThrough, trustReading, isLocked, shiftKey, shouldPromptLocks } from './utils/commitment';
import { fetchCalendarFeeds } from './services/syncService';
import { useEchoBridge } from './hooks/useEchoBridge';
import { useGarden } from './hooks/useGarden';
import { useStats } from './hooks/useStats';
import { getSecretKey, setSecretKey } from './services/syncService';
import { downloadICS } from './utils/icalExport';
import { formatDateKey } from './utils/dateHelpers';
import type { TaskBlock } from './types';

function LoginGate({ onUnlock }: { onUnlock: () => void }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (key.trim().length < 4) {
      setError('Key must be at least 4 characters');
      return;
    }
    setSecretKey(key.trim());
    onUnlock();
  };

  return (
    <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-950 font-sans px-4">
      <div className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 text-center mb-1">
          Set<span className="text-indigo-600 dark:text-indigo-400">A</span>Time
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">
          Enter your secret key to continue
        </p>
        <input
          type="password"
          value={key}
          onChange={(e) => { setKey(e.target.value); setError(''); }}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Secret key"
          className="w-full px-4 py-3 text-base border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent mb-3"
          autoFocus
        />
        {error && <p className="text-xs text-red-500 dark:text-red-400 mb-2">{error}</p>}
        <button
          onClick={handleSubmit}
          disabled={key.trim().length < 4}
          className="w-full px-4 py-3 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Unlock
        </button>
        <p className="text-[11px] text-gray-400 dark:text-gray-500 text-center mt-3">
          This key syncs your data and authorizes AI features
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(() => !!getSecretKey());
  // Today is the landing screen: the regulation check-in sits at its top, so
  // opening the app puts the score slider in front of you.
  const [activeView, setActiveView] = useState<ActiveView>('today');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Show login gate if no secret key
  if (!authed) {
    return <LoginGate onUnlock={() => setAuthed(true)} />;
  }

  return <AppMain activeView={activeView} setActiveView={setActiveView} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function AppMain({
  activeView,
  setActiveView,
  sidebarOpen,
  setSidebarOpen,
}: {
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
}) {
  const {
    blocks,
    currentWeekStart,
    addBlock,
    importCalendarBlocks,
    removeCalendarBlocks,
    updateBlock,
    deleteBlock,
    toggleSubTask,
    toggleSubStep,
    navigateWeek,
    goToToday,
    getBlocksForDate,
    syncing,
    syncError,
    refreshFromCloud,
  } = useAppState();

  const {
    unscheduledTasks,
    schedulingTask,
    extracting,
    extractTasks,
    addDumpTasks,
    addManualTask,
    removeScheduledTask,
    startScheduling,
    cancelScheduling,
    setTaskTriage,
    setTaskProject,
    deleteTask,
  } = useBrainDump();

  const stats = useStats(blocks);
  const { templates: blockTemplates, saveTemplate: saveBlockTemplate, deleteTemplate: deleteBlockTemplate } = useBlockTemplates();
  const { notes: chartNotes, createNote: createChartNote, updateNote: updateChartNote, deleteNote: deleteChartNote, copyForwardFromLatest: copyForwardChartNote } = useChartNotes();
  const { log: activityLog, syncNote: syncNoteActivities, dropForNote: dropNoteActivities } = useActivities();
  const { pins, addPin, togglePin, editPin, removePin } = usePins();
  const {
    indicators: dashboardIndicators,
    views: dashboardViews,
    logIndicator,
    undoLastLog: undoLastIndicatorLog,
    toggleEnabled: toggleIndicatorEnabled,
    addCustomIndicator,
    removeIndicator,
    setCadence: setIndicatorCadence,
    setSchedule: setIndicatorSchedule,
    setPause: setIndicatorPause,
    skipOccurrence: skipSpiralOccurrence,
    toggleIndicatorStar,
    logs: indicatorLogs,
    materializeForDate: materializeSpiralsForDate,
  } = useDashboard();

  const {
    active: activeStars,
    stars: allStars,
    addStar,
    updateStar,
    archiveStar,
    unarchiveStar,
    deleteStar,
    addTarget: addStarTarget,
    updateTarget: updateStarTarget,
    setTargetStatus: setStarTargetStatus,
    deleteTarget: deleteStarTarget,
    setNextStep: setStarTargetNextStep,
  } = useNorthStars();
  const [focusStarId, setFocusStarId] = useState<string | null>(null);

  const {
    todaysEntries: stateLogTodaysEntries,
    recentReasons: stateLogRecentReasons,
    addEntry: addStateLogEntry,
    addEntryLegacy: addStateLogEntryLegacy,
    deleteEntry: deleteStateLogEntry,
    resetUsage: stateLogResetUsage,
    entries: stateLogEntries,
    actions: regulationActions,
    insights: regulationInsights,
    setInsights: setRegulationInsights,
    startAction: startRegulationAction,
    rateAction: rateRegulationAction,
    skipAction: skipRegulationAction,
    deleteAction: deleteRegulationAction,
  } = useStateLog();

  const {
    order: todayOrder,
    isTucked: isTodaySectionTucked,
    tuckedCount: todayTuckedCount,
    move: moveTodaySection,
    pinToTop: pinTodaySection,
    toggleTucked: toggleTodaySectionTucked,
    resetLayout: resetTodayLayout,
  } = useTodayLayout();
  const [customisingToday, setCustomisingToday] = useState(false);

  const {
    order: activateOrder,
    isTucked: isActivateTucked,
    move: moveActivateOption,
    pinToTop: pinActivateOption,
    toggleTucked: toggleActivateTucked,
    resetLayout: resetActivateLayout,
  } = useActivateLayout();
  const [customisingActivate, setCustomisingActivate] = useState(false);
  const [planningDay, setPlanningDay] = useState(false);
  const [editingSources, setEditingSources] = useState(false);

  const {
    sources: studySources,
    addSource, updateSource, removeSource, seedDefaults,
    remainingThisWeek,
  } = useStudySources();

  const {

    sources: calendarSources,

    upsert: upsertCalendarSource,

    remove: removeCalendarSource,

    patchById: patchCalendarSource,

  } = useCalendarSources();

  const [importingCalendars, setImportingCalendars] = useState(false);
  const [committingBlock, setCommittingBlock] = useState<TaskBlock | null>(null);
  const { refresh: refreshCalendars } = useCalendarFeeds({
    sources: calendarSources,
    onImport: importCalendarBlocks,
    onSourceResult: patchCalendarSource,
  });

  const todayKeyForCommit = formatDateKey(new Date());
  const tomorrowKeyForCommit = shiftKey(todayKeyForCommit, 1);
  const reviewQueue = useMemo(
    () => pendingReview(blocks, todayKeyForCommit),
    [blocks, todayKeyForCommit]
  );
  const lockableTomorrow = useMemo(
    () =>
      shouldPromptLocks(blocks, tomorrowKeyForCommit)
        ? lockCandidates(blocks, tomorrowKeyForCommit)
        : [],
    [blocks, tomorrowKeyForCommit]
  );
  const lockedTomorrowCount = useMemo(
    () => blocks.filter((b) => b.date === tomorrowKeyForCommit && isLocked(b)).length,
    [blocks, tomorrowKeyForCommit]
  );
  const trustLine = useMemo(() => trustReading(followThrough(blocks)), [blocks]);

  // Catch up subscribed calendars when the app is opened. Throttled inside
  // the hook, and a no-op when nothing is subscribed, so this costs nothing
  // for someone who only ever imported files.
  const triedInitialRefresh = useRef(false);
  useEffect(() => {
    if (triedInitialRefresh.current) return;
    if (calendarSources.length === 0) return;
    triedInitialRefresh.current = true;
    void refreshCalendars();
  }, [calendarSources, refreshCalendars]);

  // Echo Lecture Finder pushes its data in through its own content script.
  const echo = useEchoBridge();


  const {
    maps: mindMaps,
    createMap,
    deleteMap,
    addNode: addMapNode,
    updateNode: updateMapNode,
    deleteNode: deleteMapNode,
    reparent: reparentMapNode,
    moveNode: moveMapNode,
    moveNodeTo: moveMapNodeTo,
    tagSubtree: tagMapSubtree,
    setWorkingLabel: setMapWorkingLabel,
    setColorBy: setMapColorBy,
    collapseToDepth: collapseMapToDepth,
    insertTemplate: insertMapTemplate,
    ensureLectureBranch,
    graftMap,
    undo: undoMap,
    redo: redoMap,
    undoDepth: mapUndoDepth,
    redoDepth: mapRedoDepth,
    restoreSnapshot: restoreMapSnapshot,
    discardHistory: discardMapHistory,
  } = useMindMaps();
  // Set when a lecture row starts a map, so Maps opens straight into it —
  // and which node inside it to focus on arrival.
  const [openMapId, setOpenMapId] = useState<string | null>(null);
  const [openMapFocusId, setOpenMapFocusId] = useState<string | null>(null);

  const {
    activities: resetActivities,
    addActivity: addResetActivity,
    updateActivity: updateResetActivity,
    deleteActivity: deleteResetActivity,
    resetToDefaults: resetResetsToDefaults,
  } = useRegulate();

  const {
    sessions: underwayAllSessions,
    todaysSessions: underwayTodaysSessions,
    weekCount: underwayWeekCount,
    recentTaskLabels: underwayRecentLabels,
    mantra: underwayMantra,
    pinnedResources: underwayPinnedResources,
    addSession: addUnderwaySession,
    deleteSession: deleteUnderwaySession,
    setMantra: setUnderwayMantra,
    addPinnedResource: addUnderwayPinnedResource,
    deletePinnedResource: deleteUnderwayPinnedResource,
    stuckPresets: underwayStuckPresets,
    addStuckPreset: addUnderwayStuckPreset,
    updateStuckPreset: updateUnderwayStuckPreset,
    deleteStuckPreset: deleteUnderwayStuckPreset,
    resetStuckPresets: resetUnderwayStuckPresets,
    preflightItems: underwayPreflightItems,
    addPreflightItem: addUnderwayPreflightItem,
    updatePreflightItem: updateUnderwayPreflightItem,
    deletePreflightItem: deleteUnderwayPreflightItem,
    resetPreflightItems: resetUnderwayPreflightItems,
    recentPlaces: underwayRecentPlaces,
  } = useUnderway();

  const {
    entries: compassEntries,
    weekCount: compassWeekCount,
    addEntry: addCompassEntry,
  } = useCompass();

  const {
    todaysPlan,
    counts: planCounts,
    addToPlan,
    completeTask: completePlanTask,
    removeTask: removePlanTask,
    markPlanTaskDone,
    updatePlanTask,
    todaysPhoto: planTodaysPhoto,
    tomorrowsPhoto: planTomorrowsPhoto,
    todayKey: planTodayKey,
    tomorrowKey: planTomorrowKey,
    setPhoto: setPlanPhoto,
    removePhoto: removePlanPhoto,
    photoError: planPhotoError,
    clearPhotoError: clearPlanPhotoError,
  } = usePlan();

  const {
    items: weekBoardItems,
    dropsThisWeek: weekBoardDropsThisWeek,
    addItem: addWeekBoardItem,
    removeItem: removeWeekBoardItem,
    dropItem: dropWeekBoardItem,
    setItemDay: setWeekBoardItemDay,
    setItemProject: setWeekBoardItemProject,
  } = useWeekBoard();

  const {
    entries: notes,
    addNote,
    deleteNote,
    updateNote,
  } = useNotes();

  const {
    entries: principles,
    addPrinciple,
    updatePrinciple,
    deletePrinciple,
  } = usePrinciples();

  const {
    projects,
    active: activeProjects,
    addProject,
    addProjects,
    updateProject,
    setStatus: setProjectStatus,
    deleteProject,
    addMilestone: addProjectMilestone,
    toggleMilestone: toggleProjectMilestone,
    deleteMilestone: deleteProjectMilestone,
  } = useProjects();

  const {
    visible: lectureVisible,
    hiddenItems: lectureHidden,
    buckets: lectureBuckets,
    exams: lectureExams,
    playRate: lecturePlayRate,
    importFromEcho,
    weeks: lectureWeeks,
    now: lectureNow,
    stats: lectureStats,
    lastImportedAt: lectureLastImportedAt,
    importICS: importLectureICS,
    importSchedule: importLectureSchedule,
    toggleDone: toggleLectureDone,
    courses: lectureCourses,
    nextAssessment: lectureNextAssessment,
    togglePass: toggleLecturePass,
    setHidden: setLectureHidden,
    removeAll: removeAllLectures,
  } = useLectures();
  /** Which exam each lecture is on, for the planner's ordering. */
  const examDateOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const ex of lectureExams) {
      if (!ex.examDate) continue;
      for (const id of ex.lectureIds) {
        const cur = m.get(id);
        if (!cur || ex.examDate < cur) m.set(id, ex.examDate);
      }
    }
    return m;
  }, [lectureExams]);

  const plannerSources = useMemo(
    () => remainingThisWeek().map(({ source, remaining }) => ({
      id: source.id, name: source.name, remaining, sessionMinutes: source.sessionMinutes,
    })),
    [remainingThisWeek]
  );

  // The slice Maps needs to offer a working-lecture picker. Hidden rows are
  // included deliberately: a non-curricular session you hid from the study
  // queue can still be something you took notes on.
  const mapLectureRefs = useMemo(
    () =>
      [...lectureVisible, ...lectureHidden].map((l) => ({
        id: l.id,
        title: l.title,
        course: l.course,
      })),
    [lectureVisible, lectureHidden]
  );

  // Stalled = active, no next action, no deadline within reach. Badged on
  // the Projects hub so it's visible without opening the tab.
  const stalledProjectCount = projects.filter((p) => isStalled(p)).length;

  const {
    entries: gardenEntries,
    todaysEntries: gardenTodaysEntries,
    yearCategoryCounts: gardenYearCategoryCounts,
    yearTotal: gardenYearTotal,
    yearDayCounts: gardenYearDayCounts,
    streak: gardenStreak,
    loaded: gardenLoaded,
    addEntry: addGardenEntry,
    retryCategorize: retryGardenCategorize,
    deleteEntry: deleteGardenEntry,
    milestone: gardenMilestone,
    dismissMilestone: dismissGardenMilestone,
    nudge: gardenNudge,
    nudgeLoading: gardenNudgeLoading,
    nudgeWeekCount: gardenNudgeWeekCount,
    refreshNudge: refreshGardenNudge,
    completeNudge: completeGardenNudge,
  } = useGarden();

  // Top-3 categories (by count) in a flat shape — passed to TodayView's
  // GardenStrip so the home surface shows the user what's growing.
  const gardenTopCategories = Array.from(gardenYearCategoryCounts.entries())
    .map(([primary, b]) => ({ primary, total: b.total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);

  const {
    state: horizonState,
    setBirthDate: setHorizonBirthDate,
    setLifespan: setHorizonLifespan,
    addEra: addHorizonEra,
    updateEra: updateHorizonEra,
    deleteEra: deleteHorizonEra,
  } = useHorizon();
  // "Schedule this" flow: any surface can prefill a calendar block and jump.
  const [calendarPrefill, setCalendarPrefill] = useState<{
    taskName?: string;
    time?: string;
    dateKey?: string;
  } | null>(null);
  const scheduleThis = useCallback((prefill: { taskName?: string; time?: string; dateKey?: string }) => {
    setCalendarPrefill(prefill);
    setActiveView('calendar');
  }, [setActiveView]);

  // "Active" dump tasks — anything not shelved as 'someday' via batch
  // triage. The main dump surfaces and the aged filter both operate on
  // this set; 'someday' items stay stored but out of sight.
  const activeDumpTasks = unscheduledTasks.filter((t) => t.triage !== 'someday');

  // A dump task counts as "aged" once it's been sitting for AGED_DAYS or more.
  // Surfaces on TodayView with schedule/drop shortcuts so long-lived intent
  // doesn't quietly rot in the dump.
  const AGED_DAYS = 5;
  const agedDumpTasks = activeDumpTasks.filter((t) => {
    const ageMs = Date.now() - new Date(t.extractedAt).getTime();
    return ageMs >= AGED_DAYS * 24 * 60 * 60 * 1000;
  });

  // Wrap getBlocksForDate so the calendar + Today see real blocks AND virtual
  // spiral blocks together. Virtual blocks carry `virtualSpiral` so consumers
  // can dispatch differently on tap.
  const getBlocksForDateWithSpirals = useCallback(
    (date: Date) => [...getBlocksForDate(date), ...materializeSpiralsForDate(date)],
    [getBlocksForDate, materializeSpiralsForDate]
  );
  const {
    entries: predictionEntries,
    stats: predictionStats,
    overdueReflections: overduePredictions,
    addEntry: addPrediction,
    recordReflection: recordPredictionReflection,
    deleteEntry: deletePrediction,
  } = usePredictions();
  // When TodayView surfaces an overdue reflection, set this to jump Lab
  // straight into the reflection wizard for that entry.
  const [reflectPredictionId, setReflectPredictionId] = useState<string | null>(null);

  // Fast-path from Today's Activate menu into a specific Underway phase.
  // Set to 'stuck' or 'quickstart' just before switching to the underway
  // view; UnderwayView consumes it on mount and clears via callback.
  const [underwayInitialPhase, setUnderwayInitialPhase] = useState<'quickstart' | 'stuck' | null>(null);
  const [underwayInitialLabel, setUnderwayInitialLabel] = useState<string | null>(null);

  // Fast-path to launch Underway with a specific task pre-picked. Used
  // by "Knock one out" (auto-picks smallest aged dump task) and the
  // Triage session's "Do now" action. Bypasses Pick/Preflight/Size —
  // straight into the focus screen.
  const [underwayInitialSession, setUnderwayInitialSession] = useState<
    { label: string; sizeMin: 2 | 15 | 60; dumpId?: string; planId?: string } | null
  >(null);
  const {
    habits,
    createHabit,
    updateHabit,
    recordVote,
    archiveHabit,
    unarchiveHabit,
    deleteHabit,
  } = useHabits();

  const {
    thoughts: inboxThoughts,
    loaded: inboxLoaded,
    triageThought,
    deleteThought: deleteInboxThought,
  } = useInbox();

  const {
    books,
    addBook,
    updateBook,
    updateProgress: updateBookProgress,
    markReading: markBookReading,
    markFinished: markBookFinished,
    deleteBook,
  } = useBooks();

  // Triage tab count: anything still in 'inbox', plus 'future' thoughts whose
  // resurface date has arrived. Drives the badge on the Inbox header tab.
  // NOTE: post-consolidation this should always be 0 after the migration
  // runs; the badge stays wired in case a legacy install has un-migrated
  // items on first load.
  const todayKey = new Date().toISOString().slice(0, 10);
  const inboxTriageCount = inboxThoughts.filter(
    (t) => t.status === 'inbox' || (t.status === 'future' && !!t.futureSurfaceDate && t.futureSurfaceDate <= todayKey)
  ).length;

  // One-time migration: retire the separate Inbox stage. Any non-discarded
  // legacy thoughts get pushed into Hold as tasks so nothing is lost, then
  // marked discarded so this only runs once. Guarded by localStorage so
  // repeat opens are cheap.
  const inboxMigratedRef = useRef(false);
  useEffect(() => {
    if (inboxMigratedRef.current || !inboxLoaded) return;
    try {
      if (localStorage.getItem('setatime.inbox.migrated') === 'true') {
        inboxMigratedRef.current = true;
        return;
      }
    } catch {
      // storage unavailable — will just retry next mount, harmless
    }
    const pending = inboxThoughts.filter((t) => t.status !== 'discarded');
    for (const t of pending) {
      addManualTask(t.text);
      triageThought(t.id, 'discarded');
    }
    try {
      localStorage.setItem('setatime.inbox.migrated', 'true');
    } catch {
      // non-fatal
    }
    inboxMigratedRef.current = true;
  }, [inboxLoaded, inboxThoughts, addManualTask, triageThought]);

  const handleViewChange = (view: ActiveView) => {
    setActiveView(view);
    if (view !== 'calendar' && schedulingTask) {
      cancelScheduling();
    }
  };


  const handleScheduleComplete = () => {
    if (schedulingTask) {
      removeScheduledTask(schedulingTask.id);
    }
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-950 font-sans">
      <Header
        activeView={activeView}
        onViewChange={handleViewChange}
        syncing={syncing}
        syncError={syncError}
        onRefreshFromCloud={refreshFromCloud}
        onExportICal={() => downloadICS(blocks)}
        onImportCalendars={() => setImportingCalendars(true)}
        calendarCount={calendarSources.length}
        unscheduledCount={unscheduledTasks.length}
        inboxTriageCount={inboxTriageCount}
        blockCount={blocks.length}
        stalledProjectCount={stalledProjectCount}
      />

      <NowNextBar blocks={blocks} onJumpToToday={() => setActiveView('today')} />

      {customisingToday && (
        <TodayLayoutEditor
          order={todayOrder}
          isTucked={isTodaySectionTucked}
          onMove={moveTodaySection}
          onPinToTop={pinTodaySection}
          onToggleTucked={toggleTodaySectionTucked}
          onReset={resetTodayLayout}
          onClose={() => setCustomisingToday(false)}
        />
      )}

      {planningDay && (
        <DayPlannerSheet
          queue={lectureBuckets.dueNow}
          blocks={blocks}
          dateKey={formatDateKey(new Date())}
          dateLabel="today"
          playRate={lecturePlayRate}
          examDateOf={examDateOf}
          sources={plannerSources}
          onAdd={(made) => made.forEach(addBlock)}
          onManageSources={() => { setPlanningDay(false); setEditingSources(true); }}
          onClose={() => setPlanningDay(false)}
        />
      )}

      {committingBlock && (
        <CommitSheet
          block={committingBlock}
          onSave={(commitment) => {
            updateBlock({ ...committingBlock, commitment });
            setCommittingBlock(null);
          }}
          onUnlock={() => {
            // Only the decision is withdrawn. What was written stays, so
            // unlocking and locking again does not mean retyping it.
            updateBlock({
              ...committingBlock,
              commitment: committingBlock.commitment
                ? { ...committingBlock.commitment, locked: false }
                : undefined,
            });
            setCommittingBlock(null);
          }}
          onClose={() => setCommittingBlock(null)}
        />
      )}

      {importingCalendars && (
        <CalendarImportSheet
          sources={calendarSources}
          onImport={importCalendarBlocks}
          onUpsertSource={upsertCalendarSource}
          onRemoveSource={(id) => { removeCalendarBlocks(id); removeCalendarSource(id); }}
          onFetchFeeds={(urls) => fetchCalendarFeeds(getSecretKey(), urls)}
          onRefreshAll={() => refreshCalendars({ force: true })}
          onClose={() => setImportingCalendars(false)}
        />
      )}

      {editingSources && (
        <StudySourcesSheet
          sources={studySources}
          remaining={remainingThisWeek()}
          onAdd={addSource}
          onUpdate={updateSource}
          onRemove={removeSource}
          onSeed={seedDefaults}
          onClose={() => setEditingSources(false)}
        />
      )}

      {echo.payload && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,30rem)] rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-gray-900 shadow-xl px-4 py-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold text-gray-900 dark:text-gray-100">
              Echo Lecture Finder
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
              {echo.count} lecture{echo.count === 1 ? '' : 's'}
              {echo.exams > 0 && `, ${echo.exams} exam list${echo.exams === 1 ? '' : 's'}`}
              {' '}ready. Your pass ticks are kept.
            </p>
          </div>
          <button
            onClick={echo.dismiss}
            className="text-[11px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 hover:text-gray-600 shrink-0"
          >
            Not now
          </button>
          <button
            onClick={() => {
              const r = importFromEcho(echo.payload!);
              echo.dismiss();
              alert(
                `Imported ${r.added} new, updated ${r.updated}, unchanged ${r.unchanged}.` +
                (r.withoutDuration ? `\n\n${r.withoutDuration} have no duration, so the planner will skip them.` : '')
              );
            }}
            className="px-3 py-1.5 text-[12px] font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shrink-0"
          >
            Import
          </button>
        </div>
      )}

      {customisingActivate && (
        <ActivateLayoutEditor
          order={activateOrder}
          isTucked={isActivateTucked}
          onMove={moveActivateOption}
          onPinToTop={pinActivateOption}
          onToggleTucked={toggleActivateTucked}
          onReset={resetActivateLayout}
          onClose={() => setCustomisingActivate(false)}
        />
      )}

      {activeView === 'calendar' ? (
        <div className="flex-1 flex overflow-hidden">
          <div className={`flex-1 flex flex-col transition-all ${sidebarOpen ? 'sm:mr-80' : ''}`}>
            <WeeklyCalendar
              currentWeekStart={currentWeekStart}
              getBlocksForDate={getBlocksForDateWithSpirals}
              onSkipSpiralOccurrence={skipSpiralOccurrence}
              onOpenSpiralSettings={() => setActiveView('today')}
              initialPrefill={calendarPrefill}
              onConsumedInitialPrefill={() => setCalendarPrefill(null)}
              onNavigateWeek={navigateWeek}
              onGoToToday={goToToday}
              onAddBlock={addBlock}
              onUpdateBlock={updateBlock}
              onDeleteBlock={deleteBlock}
              onToggleSubTask={toggleSubTask}
              templates={blockTemplates}
              onSaveTemplate={saveBlockTemplate}
              onDeleteTemplate={deleteBlockTemplate}
              schedulingTask={schedulingTask}
              onScheduleComplete={handleScheduleComplete}
            />
          </div>
          <BrainDumpSidebar
            isOpen={sidebarOpen}
            onToggle={() => setSidebarOpen(!sidebarOpen)}
            unscheduledTasks={unscheduledTasks}
            schedulingTask={schedulingTask}
            extracting={extracting}
            onExtractTasks={extractTasks}
            onAddManualTask={addManualTask}
            onStartScheduling={startScheduling}
            onCancelScheduling={cancelScheduling}
            onDeleteTask={deleteTask}
          />
        </div>
      ) : activeView === 'braindump' ? (
        // Legacy 'braindump' activeView redirects to the unified Log surface.
        // Kept as a valid activeView value so any deep-links/tab-bar handlers
        // that still emit it don't 404 — behaviour is identical to Log.
        <LogView
          thoughts={inboxThoughts}
          onTriage={triageThought}
          onDeleteThought={deleteInboxThought}
          onSendThoughtToHold={addManualTask}
          heldTasks={unscheduledTasks}
          onScheduleHeldTask={(task) => {
            startScheduling(task);
            scheduleThis({ taskName: task.label });
          }}
          onDeleteHeldTask={deleteTask}
          onOpenBatchTriage={() => setActiveView('triage')}
          projects={activeProjects}
          onSetHeldTaskProject={setTaskProject}
        />
      ) : activeView === 'chart' ? (
        <ChartView
          notes={chartNotes}
          onCreateNote={createChartNote}
          onUpdateNote={updateChartNote}
          onDeleteNote={deleteChartNote}
          onCopyForward={copyForwardChartNote}
          onSendPlanTaskToDump={addManualTask}
          onScheduleThis={scheduleThis}
          activityLog={activityLog}
          onSyncNoteActivities={syncNoteActivities}
          onDropNoteActivities={dropNoteActivities}
        />
      ) : activeView === 'habits' ? (
        <HabitsView
          habits={habits}
          onCreate={createHabit}
          onUpdate={updateHabit}
          onRecordVote={recordVote}
          onArchive={archiveHabit}
          onUnarchive={unarchiveHabit}
          onDelete={deleteHabit}
        />
      ) : activeView === 'books' ? (
        <BooksView
          books={books}
          onAdd={addBook}
          onUpdate={updateBook}
          onUpdateProgress={updateBookProgress}
          onMarkReading={markBookReading}
          onMarkFinished={markBookFinished}
          onDelete={deleteBook}
        />
      ) : activeView === 'inbox' ? (
        <LogView
          thoughts={inboxThoughts}
          onTriage={triageThought}
          onDeleteThought={deleteInboxThought}
          onSendThoughtToHold={addManualTask}
          heldTasks={unscheduledTasks}
          onScheduleHeldTask={(task) => {
            startScheduling(task);
            scheduleThis({ taskName: task.label });
          }}
          onDeleteHeldTask={deleteTask}
          onOpenBatchTriage={() => setActiveView('triage')}
          projects={activeProjects}
          onSetHeldTaskProject={setTaskProject}
        />
      ) : activeView === 'today' ? (
        <TodayView
          brainDumpCard={
            <BrainDumpCard
              onSplit={requestDumpSplit}
              onKeep={(items) => addDumpTasks(items).length}
              onOpenHold={() => setActiveView('inbox')}
            />
          }
          todaysBlocks={getBlocksForDateWithSpirals(new Date())}
          onToggleSubTask={toggleSubTask}
          onToggleSubStep={toggleSubStep}
          onSwitchToCalendar={() => setActiveView('calendar')}
          pins={pins}
          onAddPin={addPin}
          onTogglePin={togglePin}
          onEditPin={editPin}
          onRemovePin={removePin}
          overduePredictions={overduePredictions}
          onReflectPrediction={(id) => {
            setReflectPredictionId(id);
            setActiveView('predictions');
          }}
          dashboardIndicators={dashboardIndicators}
          dashboardViews={dashboardViews}
          dashboardLogs={indicatorLogs}
          onLogIndicator={logIndicator}
          onUndoLastIndicatorLog={undoLastIndicatorLog}
          onToggleIndicatorEnabled={toggleIndicatorEnabled}
          onAddCustomIndicator={addCustomIndicator}
          onRemoveIndicator={removeIndicator}
          onSetCadence={setIndicatorCadence}
          onSetSchedule={setIndicatorSchedule}
          onSetPause={setIndicatorPause}
          northStars={activeStars}
          onOpenStar={(id) => {
            setFocusStarId(id);
            setActiveView('stars');
          }}
          onOpenAllStars={() => setActiveView('stars')}
          onToggleIndicatorStar={toggleIndicatorStar}
          stateLogTodaysEntries={stateLogTodaysEntries}
          stateLogRecentReasons={stateLogRecentReasons}
          todayOrder={todayOrder}
          isTucked={isTodaySectionTucked}
          tuckedCount={todayTuckedCount}
          onOpenCustomise={() => setCustomisingToday(true)}
          resetActivities={resetActivities}
          regulationActions={regulationActions}
          onStartRegulationAction={startRegulationAction}
          onRateRegulationAction={rateRegulationAction}
          onSkipRegulationAction={skipRegulationAction}
          onOpenRegulate={() => setActiveView('regulate')}
          onAddStateLogEntry={addStateLogEntry}
          onDeleteStateLogEntry={deleteStateLogEntry}
          agedDumpTasks={agedDumpTasks}
          onScheduleDumpTask={(task) => {
            // Route through scheduleThis with the task's label; user picks the
            // time. Remove the task from the dump on save (which happens inside
            // handleScheduleComplete via schedulingTask).
            startScheduling(task);
            scheduleThis({ taskName: task.label });
          }}
          onDropDumpTask={(id) => deleteTask(id)}
          underwayMantra={underwayMantra}
          onGoStuck={() => { setUnderwayInitialPhase('stuck'); setActiveView('underway'); }}
          onGoStart={() => { setUnderwayInitialPhase('quickstart'); setActiveView('underway'); }}
          onGoKnockOne={() => {
            // Pick the shortest aged task; fall back to any aged task,
            // then to any active task. If the dump is empty entirely,
            // drop into Quickstart so the user can freeform a task.
            const byLen = (a: { label: string }, b: { label: string }) => a.label.length - b.label.length;
            const candidates = agedDumpTasks.length > 0
              ? [...agedDumpTasks].sort(byLen)
              : [...activeDumpTasks].sort(byLen);
            const pick = candidates[0];
            if (pick) {
              setUnderwayInitialSession({ label: pick.label, sizeMin: 2, dumpId: pick.id });
            } else {
              setUnderwayInitialPhase('quickstart');
            }
            setActiveView('underway');
          }}
          onGoTriage={() => setActiveView('triage')}
          onGoPredict={() => setActiveView('predictions')}
          onGoReflect={() => setActiveView('chart')}
          onGoMaps={() => setActiveView('maps')}
          dueLectureCount={lectureBuckets.dueNow.length}
          weeklyStudyMinutes={plannerSources.reduce((m, x) => m + x.remaining, 0)}
          onPlanDay={() => setPlanningDay(true)}
          onGoSort={() => setActiveView('compass')}
          onGoBreathe={() => setActiveView('grounding')}
          activateOrder={activateOrder}
          reviewQueue={reviewQueue}
          lockableTomorrow={lockableTomorrow}
          lockedTomorrowCount={lockedTomorrowCount}
          trustLine={trustLine}
          onReviewBlock={(id, outcome) => {
            const target = blocks.find((b) => b.id === id);
            if (!target) return;
            updateBlock({
              ...target,
              commitment: { ...(target.commitment ?? { locked: false }), outcome, reviewedAt: new Date().toISOString() },
            });
          }}
          onLockBlock={(b) => setCommittingBlock(b)}
          isActivateTucked={isActivateTucked}
          onArrangeActivate={() => setCustomisingActivate(true)}
          activeDumpCount={activeDumpTasks.length}
          todaysPlan={todaysPlan}
          planCounts={planCounts}
          activeDumpTasks={activeDumpTasks}
          onAddToPlan={addToPlan}
          onCompletePlanTask={completePlanTask}
          onRemovePlanTask={removePlanTask}
          onUpdatePlanTask={updatePlanTask}
          onStartPlanTask={(task) => {
            // 15-min default for planned work — bigger than the 2-min
            // Knock-one-out default because plan items are usually
            // meatier commitments. User can Bail or extend as needed.
            setUnderwayInitialSession({ label: task.label, sizeMin: 15, planId: task.id });
            setActiveView('underway');
          }}
          gardenTodaysEntries={gardenTodaysEntries}
          gardenStreak={gardenStreak}
          gardenYearTotal={gardenYearTotal}
          gardenTopCategories={gardenTopCategories}
          onAddGardenEntry={(text) => { addGardenEntry(text); }}
          onOpenGarden={() => setActiveView('garden')}
          gardenNudge={gardenNudge}
          onCompleteGardenNudge={completeGardenNudge}
          weekBoardItems={weekBoardItems}
          weekBoardDropsThisWeek={weekBoardDropsThisWeek}
          onAddWeekBoardItem={addWeekBoardItem}
          onDropWeekBoardItem={dropWeekBoardItem}
          onPromoteWeekBoardItem={(id, size) => {
            // Find the week-board item, add it to today's plan at the
            // chosen size, then remove it from the pool (non-drop —
            // promotion isn't a "no", it's a "yes for today").
            const item = weekBoardItems.find((i) => i.id === id);
            if (!item) return;
            const added = addToPlan(size, item.label);
            if (added) removeWeekBoardItem(id);
          }}
          onSetWeekBoardItemDay={setWeekBoardItemDay}
          projects={activeProjects}
          onSetPlanTaskProject={(id, projectId) => updatePlanTask(id, { projectId })}
          todaysPhoto={planTodaysPhoto}
          tomorrowsPhoto={planTomorrowsPhoto}
          planTodayKey={planTodayKey}
          planTomorrowKey={planTomorrowKey}
          onSetPlanPhoto={setPlanPhoto}
          onRemovePlanPhoto={removePlanPhoto}
          planPhotoError={planPhotoError}
          onClearPlanPhotoError={clearPlanPhotoError}
          onSetWeekBoardItemProject={setWeekBoardItemProject}
          onOpenProjects={() => setActiveView('projects')}
        />
      ) : activeView === 'predictions' ? (
        <PredictionLabView
          entries={predictionEntries}
          stats={predictionStats}
          overdueReflections={overduePredictions}
          initialReflectId={reflectPredictionId}
          onConsumedInitialReflectId={() => setReflectPredictionId(null)}
          onAddEntry={addPrediction}
          onRecordReflection={recordPredictionReflection}
          onDeleteEntry={deletePrediction}
          onScheduleThis={scheduleThis}
        />
      ) : activeView === 'stars' ? (
        <NorthStarsView
          stars={allStars}
          indicators={dashboardIndicators}
          logs={indicatorLogs}
          initialFocusId={focusStarId}
          onConsumedInitialFocusId={() => setFocusStarId(null)}
          onAddStar={addStar}
          onUpdateStar={updateStar}
          onArchiveStar={archiveStar}
          onUnarchiveStar={unarchiveStar}
          onDeleteStar={deleteStar}
          onToggleIndicatorStar={toggleIndicatorStar}
          onAddTarget={addStarTarget}
          onUpdateTarget={updateStarTarget}
          onSetTargetStatus={setStarTargetStatus}
          onDeleteTarget={deleteStarTarget}
          onSetNextStep={setStarTargetNextStep}
          onScheduleThis={scheduleThis}
          onSendToDump={addManualTask}
        />
      ) : activeView === 'maps' ? (
        <MindMapsView
          maps={mindMaps}
          onCreate={createMap}
          onDelete={deleteMap}
          onAddNode={addMapNode}
          onUpdateNode={updateMapNode}
          onDeleteNode={deleteMapNode}
          onReparent={reparentMapNode}
          onMoveNode={moveMapNode}
          onMoveNodeTo={moveMapNodeTo}
          onTagSubtree={tagMapSubtree}
          onSetWorkingLabel={setMapWorkingLabel}
          onSetColorBy={setMapColorBy}
          onCollapseToDepth={collapseMapToDepth}
          onInsertTemplate={insertMapTemplate}
          onGraftMap={graftMap}
          onUndo={undoMap}
          onRedo={redoMap}
          undoDepth={mapUndoDepth}
          redoDepth={mapRedoDepth}
          onRestore={restoreMapSnapshot}
          onDiscardHistory={discardMapHistory}
          lectures={mapLectureRefs}
          initialMapId={openMapId}
          initialFocusId={openMapFocusId}
          onConsumedInitialMap={() => {
            setOpenMapId(null);
            setOpenMapFocusId(null);
          }}
        />
      ) : activeView === 'grounding' ? (
        <GroundingView />
      ) : activeView === 'regulate' ? (
        <RegulateView
          activities={resetActivities}
          usage={stateLogResetUsage}
          evidence={
            <RegulationEvidence
              entries={stateLogEntries}
              actions={regulationActions}
              indicators={dashboardIndicators}
              logs={indicatorLogs}
              insights={regulationInsights}
              onSaveInsights={setRegulationInsights}
              onDeleteAction={deleteRegulationAction}
            />
          }
          onAdd={addResetActivity}
          onUpdate={updateResetActivity}
          onDelete={deleteResetActivity}
          onResetDefaults={resetResetsToDefaults}
          onOpenStuck={() => {
            setUnderwayInitialPhase('stuck');
            setActiveView('underway');
          }}
        />
      ) : activeView === 'underway' ? (
        <UnderwayView
          agedDumpTasks={agedDumpTasks}
          unscheduledTasks={activeDumpTasks}
          onDeleteDumpTask={deleteTask}
          onNavigateToGrounding={() => setActiveView('grounding')}
          onNavigateToRegulate={() => setActiveView('regulate')}
          todaysSessions={underwayTodaysSessions}
          allSessions={underwayAllSessions}
          weekCount={underwayWeekCount}
          recentTaskLabels={underwayRecentLabels}
          mantra={underwayMantra}
          pinnedResources={underwayPinnedResources}
          initialPhase={underwayInitialPhase}
          initialQuickLabel={underwayInitialLabel}
          onConsumedInitialPhase={() => setUnderwayInitialPhase(null)}
          initialSession={underwayInitialSession}
          onConsumedInitialSession={() => setUnderwayInitialSession(null)}
          onSessionCompletedFromPlan={markPlanTaskDone}
          onAddSession={addUnderwaySession}
          onDeleteSession={deleteUnderwaySession}
          onSetMantra={setUnderwayMantra}
          onAddPinnedResource={addUnderwayPinnedResource}
          onDeletePinnedResource={deleteUnderwayPinnedResource}
          stuckPresets={underwayStuckPresets}
          onAddStuckPreset={addUnderwayStuckPreset}
          onUpdateStuckPreset={updateUnderwayStuckPreset}
          onDeleteStuckPreset={deleteUnderwayStuckPreset}
          onResetStuckPresets={resetUnderwayStuckPresets}
          preflightItems={underwayPreflightItems}
          onAddPreflightItem={addUnderwayPreflightItem}
          onUpdatePreflightItem={updateUnderwayPreflightItem}
          onDeletePreflightItem={deleteUnderwayPreflightItem}
          onResetPreflightItems={resetUnderwayPreflightItems}
          recentPlaces={underwayRecentPlaces}
        />
      ) : activeView === 'compass' ? (
        <CompassView
          entries={compassEntries}
          weekCount={compassWeekCount}
          onSaveEntry={addCompassEntry}
          onSendToHold={addManualTask}
        />
      ) : activeView === 'triage' ? (
        <TriageView
          tasks={activeDumpTasks}
          onDoNow={(task) => {
            // "Do now" from Triage — send straight into Underway focus
            // screen. Session-done will remove the dump task via the
            // existing dumpId path in UnderwayView.finishAndReset.
            setUnderwayInitialSession({ label: task.label, sizeMin: 2, dumpId: task.id });
            setActiveView('underway');
          }}
          onPinToday={(task) => {
            addPin(task.label);
            // Pinning promotes to Today's pins strip; we leave the dump
            // task in place — pin is a surface signal, not a move.
          }}
          onSendToJournal={(task) => addNote(task.label)}
          onSetSomeday={(id) => setTaskTriage(id, 'someday')}
          onDelete={deleteTask}
          onDone={() => setActiveView('today')}
        />
      ) : activeView === 'projects' ? (
        <ProjectsView
          projects={projects}
          northStars={activeStars}
          dumpTasks={unscheduledTasks}
          planTasks={todaysPlan}
          weekBoardItems={weekBoardItems}
          onAddProject={addProject}
          onAddProjects={addProjects}
          onUpdateProject={updateProject}
          onSetStatus={setProjectStatus}
          onDeleteProject={deleteProject}
          onAddMilestone={addProjectMilestone}
          onToggleMilestone={toggleProjectMilestone}
          onDeleteMilestone={deleteProjectMilestone}
          onSendToHold={(label, projectId) => addManualTask(label, projectId)}
          onScheduleThis={scheduleThis}
          onAddToPlan={(size, label, projectId) => addToPlan(size, label, undefined, projectId)}
          onAddToWeek={(label, projectId) => addWeekBoardItem(label, undefined, projectId)}
        />
      ) : activeView === 'lectures' ? (
        <LecturesView
          visible={lectureVisible}
          hiddenItems={lectureHidden}
          buckets={lectureBuckets}
          weeks={lectureWeeks}
          now={lectureNow}
          stats={lectureStats}
          lastImportedAt={lectureLastImportedAt}
          onImportICS={importLectureICS}
          onImportSchedule={importLectureSchedule}
          onToggleDone={toggleLectureDone}
          courses={lectureCourses}
          nextAssessment={lectureNextAssessment}
          onStartSession={(label) => {
            setUnderwayInitialPhase('quickstart');
            setUnderwayInitialLabel(label);
            setActiveView('underway');
          }}
          onAddToToday={(label) => addToPlan('medium', label)}
          onMapIt={(item) => {
            // One tree per course, not one per lecture. A lecture gets its
            // own section inside that tree and becomes the working lecture,
            // so everything typed next is tagged to it — which is what makes
            // the course tree filterable back down to one session later.
            const course = item.course || 'Lectures';
            const existing = mindMaps.find((m) => m.course === course && !m.lectureId);
            const target = existing ?? createMap(course, { course });
            const nodeId = ensureLectureBranch(target.id, item.id, item.title);
            setOpenMapId(target.id);
            setOpenMapFocusId(nodeId);
            setActiveView('maps');
          }}
          onTogglePass={toggleLecturePass}
          onSetHidden={setLectureHidden}
          onRemoveAll={removeAllLectures}
        />
      ) : activeView === 'notes' ? (
        <NotesView
          entries={notes}
          onAddNote={addNote}
          onDeleteNote={deleteNote}
          onUpdateNote={updateNote}
        />
      ) : activeView === 'principles' ? (
        <PrinciplesView
          entries={principles}
          onAdd={addPrinciple}
          onUpdate={updatePrinciple}
          onDelete={deletePrinciple}
        />
      ) : activeView === 'garden' ? (
        <GardenView
          entries={gardenEntries}
          todaysEntries={gardenTodaysEntries}
          yearCategoryCounts={gardenYearCategoryCounts}
          yearTotal={gardenYearTotal}
          yearDayCounts={gardenYearDayCounts}
          streak={gardenStreak}
          loaded={gardenLoaded}
          onAdd={addGardenEntry}
          onRetry={retryGardenCategorize}
          onDelete={deleteGardenEntry}
          nudge={gardenNudge}
          nudgeLoading={gardenNudgeLoading}
          nudgeWeekCount={gardenNudgeWeekCount}
          onNudgeDone={completeGardenNudge}
          onNudgeAnother={refreshGardenNudge}
        />
      ) : activeView === 'horizon' ? (
        <HorizonView
          state={horizonState}
          onSetBirthDate={setHorizonBirthDate}
          onSetLifespan={setHorizonLifespan}
          onAddEra={addHorizonEra}
          onUpdateEra={updateHorizonEra}
          onDeleteEra={deleteHorizonEra}
          onLogContemplation={(feeling, reasons, note) => {
            addStateLogEntryLegacy(feeling, reasons, note);
          }}
        />
      ) : (
        <StatsView stats={stats} />
      )}

      {/* Bottom-mounted universal capture bar. Log (Enter) is primary;
          ↗ Schedule is the secondary escape hatch. Lives at the bottom of
          the flex column so it lands under the thumb on iPhone with
          safe-area padding for the home indicator. */}
      <GardenMilestoneToast
        milestone={gardenMilestone}
        onDismiss={dismissGardenMilestone}
        onOpen={() => setActiveView('garden')}
      />

      <QuickCaptureBar
        onLog={(text) => { addGardenEntry(text); }}
        onSchedule={(text) => scheduleThis({ taskName: text })}
        onNote={(text) => addNote(text)}
      />
    </div>
  );
}
