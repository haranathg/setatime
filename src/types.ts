export interface SubStep {
  id: string;
  label: string;
  done: boolean;
}

export interface SubTask {
  id: string;
  time: string; // "HH:MM" 24hr format
  label: string;
  completed: boolean;
  date?: string; // Optional override "YYYY-MM-DD" for cross-midnight sub-tasks
  steps?: SubStep[]; // optional one-level breakdown; when present, `completed` rolls up from steps
}

export interface TaskBlock {
  id: string;
  date: string; // "YYYY-MM-DD"
  mainTask: string;
  mainTime: string; // "HH:MM" 24hr format. When isAllDay=true this is unused for
                    // rendering but kept as a valid string ("00:00") so existing
                    // code paths stay type-safe.
  subTasks: SubTask[];
  color: string;
  createdAt: string; // ISO timestamp
  // "Reserve the day" mode. Renders as a band above the hour grid instead of
  // at a specific time. Sub-tasks with real times still render normally within
  // the day — you can lock in the day, schedule specifics later.
  isAllDay?: boolean;
  // When present, this block was synthesized from a dashboard spiral with a
  // schedule. It is not stored in the `blocks` slice — it's expanded at read
  // time. Callers must NOT pass virtual blocks back through addBlock/updateBlock.
  virtualSpiral?: { spiralId: string; dateKey: string };
  durationMinutes?: number; // optional; used by virtual spirals + future block editing
  projectId?: string; // optional Project this block belongs to
  // Set when this block came from a subscribed calendar rather than from
  // you. `key` identifies the individual session, so a re-import updates a
  // moved lecture in place instead of leaving the old time behind.
  // Its presence also marks the block as a fixed commitment: the day
  // planner treats it as a wall rather than something it may move.
  calendar?: { sourceId: string; uid: string; key: string };
  // What separates a block you have decided on from one you are hoping for.
  // Absent on most blocks — locking is meant to be scarce, because a week
  // where everything is locked says exactly as much as one where nothing is.
  commitment?: BlockCommitment;
}

export type CommitmentOutcome = 'kept' | 'partly' | 'missed';

/**
 * A block you have crossed the Rubicon on.
 *
 * The fields mirror the Lab's Rubicon mode rather than inventing a second
 * vocabulary for the same act: `instead` and `shield` are what make a
 * decision a decision — naming the alternative you are declining, and what
 * you will do when something pulls at you — and `obstacle` keeps the
 * picture of being finished honest. Imagining a successful outcome on its
 * own tends to reduce follow-through; pairing it with the obstacle in the
 * way is the part that helps.
 */
export interface BlockCommitment {
  locked: boolean;
  lockedAt?: string;
  /** Where you are and what is in front of you, at that hour. */
  scene?: string;
  /** One word for how doing it will feel in your body. */
  feel?: string;
  /** The alternative you are deliberately giving up. */
  instead?: string;
  /** What you do when something pulls you away. */
  shield?: string;
  /** The moment it is over, concretely. */
  doneLooksLike?: string;
  /** What stands between you and that moment. */
  obstacle?: string;
  /** Filed afterwards — the half that turns this into evidence. */
  outcome?: CommitmentOutcome;
  reviewedAt?: string;
  note?: string;
}

/** One calendar you imported — a file dragged in from Calendar.app,
 *  typically one per subscription (school, work, personal). Kept so a
 *  re-import can tell its own blocks apart from everything else, and so a
 *  calendar can be removed again in one go. */
export interface CalendarSource {
  id: string;
  name: string;
  color: string;
  lastImportedAt?: string;
  /** The window the last import covered, as date keys. */
  fromKey?: string;
  toKey?: string;
  eventCount?: number;
  /** A subscription URL for this calendar. When present the calendar
   *  refreshes itself and no file needs exporting again.
   *
   *  Treat it as a credential: a feed URL usually carries its own token and
   *  needs no login, so anyone holding it can read the calendar. */
  feedUrl?: string;
  /** How far either side of today to expand on refresh, so the window rolls
   *  forward instead of staying frozen at the date of the first import. */
  backDays?: number;
  forwardDays?: number;
  lastRefreshError?: string;
}

export interface CalendarSourcesState {
  sources: CalendarSource[];
}

export type EisenhowerPriority = 'do-first' | 'schedule' | 'delegate' | 'drop';

export interface BrainDumpTask {
  id: string;
  label: string;
  extractedAt: string; // ISO timestamp
  priority?: EisenhowerPriority;
  tags?: string[]; // freeform value tags (family, work, health, etc.)
  // Set by the batch Triage session — 'someday' items are hidden from
  // the default dump surfaces so the active list stays short. undefined
  // means active (default behavior; no data migration needed).
  triage?: 'someday';
  projectId?: string; // optional Project this task belongs to
}

export interface BrainDumpState {
  unscheduledTasks: BrainDumpTask[];
}

export interface Problem {
  id: string;
  label: string; // short title, e.g. "Sleep debt", "Q3 launch scope"
  detail?: string; // optional one-liner of context
  resolved?: boolean; // checkbox state; doesn't auto-archive, just marks done
  createdAt: string; // ISO timestamp
}

export interface PlanTask {
  id: string;
  text: string;
  done: boolean;
  dumpTaskId?: string; // id of the BrainDumpTask created when user pushed it to the dump
  createdAt: string; // ISO timestamp
}

export interface ChartNote {
  id: string;
  date: string; // "YYYY-MM-DD" — encounter date
  encounterType: 'daily' | 'weekly' | 'other';
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  problems?: Problem[]; // optional — older notes may not have this
  planTasks?: PlanTask[]; // optional — older notes may not have this
  signedAt?: string; // ISO — set when user signs off the note, undefined while still a draft
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface ChartState {
  notes: ChartNote[];
}

export interface HabitLogEntry {
  date: string; // "YYYY-MM-DD" — local date the vote was cast
  at: string; // ISO timestamp
}

export interface Habit {
  id: string;
  name: string;
  reason: string; // one-line immediate "because", set at planning time only
  activationStep: string; // the smallest physical first action
  microSteps: string[]; // even-smaller fallbacks, tiniest-first
  votes: number; // cumulative evidence — only ever increases, never resets
  log: HabitLogEntry[]; // append-only, at most one entry per local day
  createdAt: string; // ISO timestamp
  archived?: boolean; // honest off-ramp; hidden from the doing surface
}

export interface HabitsState {
  habits: Habit[];
}

export type ThoughtStatus = 'inbox' | 'now' | 'future' | 'discarded';

export interface Thought {
  id: string;
  text: string;
  capturedAt: string; // ISO timestamp
  status: ThoughtStatus;
  triagedAt?: string; // ISO, set when status moves out of 'inbox'
  futureSurfaceDate?: string; // "YYYY-MM-DD", for thoughts in 'future' bucket
  promotedToTaskId?: string; // BrainDumpTask id if user clicked "Send to Dump"
  tags?: string[];
}

export interface InboxState {
  thoughts: Thought[];
}

export type BookStatus = 'want' | 'reading' | 'finished';

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  currentPage: number; // 0..totalPages; the one number that moves while reading
  totalPages: number; // 0 if unknown — progress bar hides when unknown
  notes: string;
  createdAt: string; // ISO timestamp
  startedAt?: string; // ISO, stamped when status first becomes 'reading'
  finishedAt?: string; // ISO, stamped when status becomes 'finished'
}

export interface BooksState {
  books: Book[];
}

export interface SubTaskTemplate {
  id: string;
  label: string;
  offsetMinutes: number; // minutes from the main-task start; can be negative (cross-midnight earlier)
}

export interface BlockTemplate {
  id: string;
  name: string; // user-facing template name, e.g. "Morning routine"
  mainTaskLabel: string; // default main-task label applied with the template
  color?: string; // optional pinned color; falls back to random if absent
  subTasks: SubTaskTemplate[];
  createdAt: string; // ISO timestamp
}

export interface BlockTemplatesState {
  blockTemplates: BlockTemplate[];
}

export type ChartSection = 'subjective' | 'objective' | 'assessment' | 'plan';

// One row per (noteId, section, name). `count` reflects the number of "+name"
// occurrences in that section's current text. Edited live as the note changes.
export interface ActivityLogEntry {
  id: string;
  name: string; // lowercase tag, e.g. "water", "meditate"
  noteId: string;
  section: ChartSection;
  noteDate: string; // "YYYY-MM-DD" copied from the source note's date
  count: number;
  firstLoggedAt: string; // ISO — when this entry first came into being
  updatedAt: string; // ISO — last reconciliation
}

export interface ActivitiesState {
  log: ActivityLogEntry[];
}

// "Don't forget" pin shown at the top of TodayView. Daily-reset: a pin is
// considered "checked for today" when `lastCheckedAt`'s local date matches
// today's date. The next morning it visually unchecks itself without losing
// history.
export interface Pin {
  id: string;
  label: string;
  createdAt: string; // ISO timestamp
  lastCheckedAt?: string; // ISO; presence + date determine today's checked state
}

export interface PinsState {
  pins: Pin[];
}

// ---------- Prediction Lab ----------
//
// A calibration-loop journal: capture a prediction with a confidence number,
// reflect on it later, compare imagination to reality. The goal is to make
// subconscious affective forecasts visible so they can be tested rather than
// silently driving behavior.
//
// Quick mode (3 prompts: prediction+confidence, emotion+intensity, first move)
// is for in-the-moment use. Deep mode adds CBT/ACT-style evidence, behavioral
// pull, values check, and a structured experiment with an implementation
// intention. Reflection is filed later from a Don't-forget-style pin on Today.

// Prediction Lab modes:
// - 'quick' / 'deep': reactive gut-check predictions (existing).
// - 'leap': decision-under-uncertainty framework. Different mental move —
//   you don't have a strong gut, you have a choice with real uncertainty
//   and safety-bias tends to win by default. The 5 steps break stuckness
//   with evidence-based prompts: reversibility (Bezos type-1/type-2 +
//   Duke's Thinking in Bets), upside asymmetry (Kahneman loss-aversion
//   is ~2x gain-weighting so most decisions have well-imagined downside
//   and vague upside — concretizing upside re-balances the ledger), the
//   bridge (cost-of-inaction reframed: if you'll face this eventually,
//   delay just compounds the discomfort), and 5-year regret minimization
//   (Bezos again).
// - 'rubicon': goal-pursuit framework for when motivation, not fear, is the
//   problem — "I know what I should do and I can't make myself start."
//   Walks the four action phases of the Heckhausen/Gollwitzer Rubicon model
//   in order, because they are genuinely different mental moves and running
//   them out of order is what makes goals stall:
//     1. Predecisional — deliberate. Weigh the wish on desirability and
//        feasibility, and check whose goal it actually is. Intrinsic
//        motivation is found here, not manufactured downstream.
//     2. Crossing the Rubicon — commit. Deliberating and committing are
//        different mindsets; the model's central claim is that you have to
//        stop weighing before you can act.
//     3. Preactional — plan. Name the obstacle, then an if-then plan
//        (Gollwitzer's implementation intention).
//     4. Actional — shield. Decide in advance what happens when something
//        pulls you away.
//   The postactional phase is the reflection, filed later like every other
//   Lab entry.
//
//   Why the autonomy step carries the weight: Koestner et al. found
//   autonomous motivation predicted goal progress while controlled
//   motivation did not, and that the effect ran *through* implementation
//   planning — so a goal you cannot honestly call yours is not rescued by
//   better planning further down.
export type PredictionMode = 'quick' | 'deep' | 'leap' | 'rubicon';

export type PredictionEmotion =
  | 'anxiety'
  | 'shame'
  | 'overwhelm'
  | 'uncertainty'
  | 'sadness'
  | 'anger'
  | 'curiosity'
  | 'excitement'
  | 'guilt'
  | 'resistance';

export type PredictionAccuracy = 'yes' | 'partly' | 'no';
export type TrustShift = 'more' | 'less' | 'same';

// Rubicon-specific enums.
//
// The motive ladder is Self-Determination Theory's internalisation continuum
// (Deci & Ryan), ordered least to most autonomous. It is the point of the
// whole path: 'external' and 'introjected' goals are the ones that stall, and
// seeing which rung you are standing on beats any amount of self-exhortation.
export type RubiconMotive = 'external' | 'introjected' | 'identified' | 'intrinsic';
/** How far down the action phases you actually got. */
export type RubiconReached = 'never-started' | 'started' | 'partway' | 'completed';
/** Whether the if-then plan fired when the obstacle actually showed up. */
export type RubiconIfThenFired = 'fired' | 'forgot' | 'no-obstacle';
/** Did the goal feel more or less like yours afterwards? */
export type RubiconMotiveShift = 'more-mine' | 'same' | 'less-mine';

// Leap-specific enums
export type LeapReversibility = 'fully' | 'mostly' | 'partial' | 'not';
export type LeapDecisionOutcome = 'took' | 'did-not-take' | 'partial';
export type LeapOutcomeVsExpectation = 'better' | 'as-expected' | 'worse';
export type LeapFearProportion = 'proportional' | 'over' | 'under';

export interface PredictionEntry {
  id: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  mode: PredictionMode;

  // Capture — always required. For quick/deep: "the situation." For leap:
  // "the choice you're deciding between."
  situation: string;

  // First physical move — the smallest body action that breaks inertia.
  // Always required.
  firstMove: string;

  // Prediction fields — required for quick/deep, optional for leap
  prediction?: string;
  confidence?: number; // 0–100; user's stated belief that the prediction will hold

  // Emotion — required for quick/deep, optional for leap
  emotions?: PredictionEmotion[];
  emotionIntensity?: number; // 0–100

  // Deep-mode optional fields
  evidenceFor?: string;
  evidenceAgainst?: string;
  behavioralPull?: string;     // what the emotion is encouraging you to do
  oneYearProjection?: string;  // where that pull leads in a year
  valuesAction?: string;       // what the version of you you're becoming would do
  experiment?: string;         // small, low-risk probe of the prediction
  experimentWhenWhere?: string; // implementation intention: when + where

  // Leap-mode fields
  leapReversibility?: LeapReversibility;
  leapUpside?: string;         // realistic best case — what opens up if it works
  leapBridgeCost?: string;     // cost of delay itself, not consequences of a decision
  leapRegret?: string;         // 5-year-self answer that becomes decision rationale
  leapDecision?: string;       // what they committed to (fills the "prediction" role in the timeline)

  // Rubicon-mode fields. `situation` holds the wish and `firstMove` the first
  // physical move, same as every other mode.
  // Phase 1 — predecisional
  rubiconMotive?: RubiconMotive;
  rubiconWhyMine?: string;       // the autonomous reason, in their own words
  rubiconDesirability?: number;  // 0-100
  rubiconFeasibility?: number;   // 0-100
  // Phase 2 — crossing the Rubicon
  rubiconCommitment?: string;    // the goal intention, stated as a commitment
  // Phase 3 — preactional
  rubiconObstacle?: string;      // the inner obstacle (mental contrasting)
  rubiconIfThen?: string;        // "if X, then I will Y"
  rubiconWhenWhere?: string;     // the concrete when + where
  // Phase 4 — actional
  rubiconShield?: string;        // what happens when something pulls you away

  // Reflection — filed later from a TodayView pin
  reflectionDueAt: string;     // ISO; defaults to createdAt + 24h
  reflectedAt?: string;        // ISO; presence marks the loop as closed
  outcome?: string;            // what actually happened
  // Prediction-mode reflection
  predictionAccurate?: PredictionAccuracy;
  shouldHaveBeenConfidence?: number; // 0–100; user's retro-rating of "right confidence"
  surprise?: number;           // 0–100; how surprising was the outcome
  // Leap-mode reflection
  leapTookIt?: LeapDecisionOutcome;
  leapOutcomeVsExpectation?: LeapOutcomeVsExpectation;
  leapFearProportion?: LeapFearProportion;
  // Rubicon-mode reflection — the postactional phase
  rubiconReached?: RubiconReached;
  rubiconIfThenFired?: RubiconIfThenFired;
  rubiconMotiveShift?: RubiconMotiveShift;
  // Shared
  insight?: string;            // one-line takeaway
  trustFuturePredictionsMore?: TrustShift;
}

export interface PredictionLabState {
  entries: PredictionEntry[];
}

// ---------- Today dashboard ("car dashboard" of daily basics) ----------
//
// Iconified indicators on TodayView — hydration, shower, meals, etc. State is
// derived from a time-series of `BasicLog` events plus the indicator's own
// thresholds. Defaults are anchored to the South Asian Heart Center's MEDS
// framework (Meals, Exercise, Destress, Sleep) — an evidence-based metabolic
// and cardiovascular health protocol (Sinha, El Camino) — alongside hydration
// and shower from the user's original ask. All defaults are toggleable, and
// users can add custom indicators with their own thresholds.

// `daily` = a single tap-per-day indicator (e.g., shower, sleep). State is
//   "green" once logged; "amber"/"red" after warn/urgent hour-of-day if not.
// `counter` = multi-tap with a daily target (e.g., hydration, meals). State
//   is "amber"/"red" by time-since-last-log (or 7am start if no logs yet).
export type IndicatorMode = 'daily' | 'counter';

// When does this spiral apply? Daily = every day. Weekdays = Mon-Fri only.
// Specific = pick days via `daysOfWeek`. Backward-compat: missing cadence
// behaves as 'daily' so pre-cadence data renders unchanged.
export type SpiralCadence = 'daily' | 'weekdays' | 'specific';

// When set on an indicator, the dashboard tile materializes a virtual block
// on the calendar at this time on every active day. The block is non-editable
// in v1 — tapping opens a small popover with Log / Skip-today / open Settings.
export interface SpiralSchedule {
  time: string;              // "HH:MM" 24-hour
  durationMinutes?: number;  // optional; defaults to 30 for visual size
}

// A per-occurrence override on a scheduled spiral. v1 only supports
// 'skipped' (the virtual block disappears from that single day). Future
// override kinds (rescheduled, edited) can be added without migration.
export interface SpiralOccurrenceException {
  id: string;
  spiralId: string;
  dateKey: string; // "YYYY-MM-DD" of the skipped occurrence
  kind: 'skipped';
}

export interface BasicIndicator {
  id: string;
  name: string;
  icon: string;     // emoji — used as fallback when no iconKey is set
  iconKey?: string; // SVG glyph key (looked up in the IndicatorIcons registry)
  hint?: string;    // tiny line of guidance (e.g., "8 cups a day", "plant-forward")
  mode: IndicatorMode;
  enabled: boolean;
  preset?: string;  // preset key when seeded from defaults
  dailyTarget?: number;          // counter: ideal count per day (used in display)
  warnAfterMinutes?: number;     // counter: stale-time → amber
  urgentAfterMinutes?: number;   // counter: stale-time → red+pulse
  warnAfterHourOfDay?: number;   // daily: amber after this local hour if no log
  urgentAfterHourOfDay?: number; // daily: red+pulse after this local hour
  // Recurrence + scheduling (all optional for back-compat)
  cadence?: SpiralCadence;       // when this spiral applies (default 'daily')
  daysOfWeek?: number[];         // 0=Sun..6=Sat; required when cadence='specific'
  schedule?: SpiralSchedule;     // optional time-of-day → virtual calendar block
  pausedUntil?: string;          // ISO timestamp; while in the future tile & block both hide
  northStarIds?: string[];       // which North Stars this spiral is contributing to
}

export interface BasicLog {
  id: string;
  indicatorId: string;
  loggedAt: string; // ISO
}

export interface DashboardState {
  indicators: BasicIndicator[];
  logs: BasicLog[];
  occurrenceExceptions?: SpiralOccurrenceException[];
}

// ---------- Lectures (imported school calendar) ----------
//
// Rows come from an .ics export of the school calendar. Each one is a
// thing to study, tracked through three passes — the spaced-repetition
// rhythm of first exposure, consolidation, then recall practice.
//
// The `id` is the calendar event's UID, which is what makes re-import
// safe: the feed is the source of truth for *when* and *what*, and the
// pass checkmarks are yours. Re-importing updates the former and never
// touches the latter.
/**
 * What a scheduled activity means for how you study it.
 *
 * The split is taken from the data, not invented: in the Vitals export 83
 * lectures carry no due date at all, while 106 of 110 Guided Learning items
 * do — often the next morning. Lectures are re-reviewed, so they get the
 * three-pass model. Guided Learning is homework against a deadline and gets
 * a single done flag; running passes on it would be answering a question
 * nobody asked.
 */
export type LectureKind = 'lecture' | 'guided' | 'assessment' | 'non-curricular';

export interface LectureItem {
  id: string;          // ICS UID, or a derived stable id for .xls rows
  title: string;
  start: string;       // ISO
  end?: string;        // ISO
  location?: string;

  // ---- From the .xls schedule export; absent on .ics-imported rows.
  course?: string;         // the workbook sheet name
  activityType?: string;   // raw Type cell, e.g. "Team-Based Learning"
  kind?: LectureKind;      // how activityType maps onto study workflow
  durationHours?: number;
  dueAt?: string;          // ISO — a real deadline, for guided work
  flex?: boolean;          // whether the schedule lets it move
  instructors?: string;
  resourceUrl?: string;    // the deck/handout. One per row is all the file carries.
  resourceNames?: string[]; // every listed resource, including unlinked ones
  /** Guided work is done once, by its due date, rather than reviewed. */
  doneAt?: string;
  allDay?: boolean;
  recurring?: boolean; // had an RRULE; only the first occurrence was imported
  pass1At?: string;    // ISO when each pass was ticked
  pass2At?: string;
  pass3At?: string;
  /** The duration is the scheduled class length rather than the media's own,
   *  so it is a stand-in and may be well out. Surfaced because a plan built
   *  on it deserves to say so. */
  durationRough?: boolean;
  // Not study content (an exam, a break, an admin block). Kept rather
  // than deleted so a re-import doesn't resurrect it.
  hidden?: boolean;
  importedAt: string;  // ISO, first time this row appeared
}

/** An exam, and the lectures it covers.
 *
 *  Imported from Echo Lecture Finder, which groups lectures by the exam they
 *  are for. SetATime had no equivalent: it could say a lecture was nine days
 *  overdue but not that it is on Thursday's paper, which is the better reason
 *  to do it first. */
export interface ExamList {
  id: string;
  name: string;
  /** "YYYY-MM-DD", or absent for a list with no date set. */
  examDate?: string;
  lectureIds: string[];
}

export interface LecturesState {
  items: LectureItem[];
  lastImportedAt?: string;
  exams?: ExamList[];
  /** The speed lectures are actually watched at, so a first pass is estimated
   *  in real minutes rather than media minutes. */
  playRate?: number;
}

/** Study that is not a lecture — Qbanks, Anki, a textbook.
 *
 *  These have no due date and never finish, so they cannot sit in the review
 *  queue. They are a weekly commitment instead: the planner fills a day from
 *  the queue first and tops it up from here. */
export interface StudySource {
  id: string;
  name: string;
  /** Target for a whole week. Weekly rather than daily so one bad day is
   *  absorbed by the rest instead of reading as a failure. */
  minutesPerWeek: number;
  /** How long one sitting of this should be when the planner places it. */
  sessionMinutes?: number;
  active: boolean;
}

export interface StudySourcesState {
  sources: StudySource[];
  /** Minutes done per source per ISO week, written when a planned block is
   *  ticked off, so the planner can see what is left this week. */
  done?: Record<string, Record<string, number>>;
}

export interface AppState {
  blocks: TaskBlock[];
  brainDump?: BrainDumpState;
  chart?: ChartState;
  habits?: HabitsState;
  inbox?: InboxState;
  books?: BooksState;
  templates?: BlockTemplatesState;
  activities?: ActivitiesState;
  pins?: PinsState;
  predictions?: PredictionLabState;
  dashboard?: DashboardState;
  northStars?: NorthStarsState;
  stateLog?: StateLogState;
  regulate?: RegulateState;
  todayLayout?: TodayLayoutState;
  activateLayout?: ActivateLayoutState;
  mindMaps?: MindMapsState;
  studySources?: StudySourcesState;
  calendarSources?: CalendarSourcesState;
  horizon?: HorizonState;
  underway?: UnderwayState;
  compass?: CompassState;
  plan?: DailyPlanState;
  weekBoard?: WeekBoardState;
  notes?: NotesState;
  principles?: PrinciplesState;
  projects?: ProjectsState;
  lectures?: LecturesState;
  garden?: GardenState;
}

// ---------- Horizon (life-scale perspective) ----------
//
// Zoom-out view. Life Weeks grid + user-defined Eras (Med school, Residency,
// Family life…) that give the arc structure. Opt-in surface — never persistent
// on Today. The whole point is to visit it *when you want* perspective, not to
// have it looming over you. Research on Terror Management Theory is clear:
// scheduled contemplative reflection is generative; sudden reminders are
// anxiety-inducing. This surface is designed for the former.

export interface HorizonEra {
  id: string;
  name: string;             // "Med school", "Residency", "Family life"
  color: string;             // palette id — 'indigo' | 'sky' | 'emerald' | ...
  startDate: string;         // "YYYY-MM-DD"; year-only inputs stored as YYYY-01-01
  endDate?: string;          // undefined = ongoing OR future-estimated (see isEstimated)
  isEstimated?: boolean;     // true = future-projected. Grid renders these lighter/dashed.
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HorizonState {
  birthDate?: string;        // "YYYY-MM-DD"
  lifespanYears: number;     // default 90; user-editable
  eras: HorizonEra[];
}

// ---------- State log ----------
//
// Periodic "How's your energy · because ___" entries. The 1-5 dial is nautical
// (Doldrums · Fog · Cruising · Tailwind · Following seas) so you can see
// direction of drift at a glance instead of choosing from a 3-bucket feeling.
// Each entry can optionally tag whether the reasons *recharged* or *drained*
// you — the signal that later powers pattern mining ("what puts wind in my
// sails").
//
// Legacy 3-bucket `feeling` field kept as optional for pre-scale-upgrade
// entries; read paths use `effectiveEnergy(entry)` which prefers `energy` and
// falls back to a mapping of the legacy value.

// Window of Tolerance (Siegel). The axis is AROUSAL — too much / just right /
// too little — not how good the day is going. That distinction is the whole
// reason this replaced the 1-5 energy dial: the old scale ran bad→good, so
// "wired, racing, can't settle" had nowhere to sit. It is not a mood rating.
//
//   hyper  — sympathetic activation. Wired, racing, braced.
//   window — regulated. Can think and feel at the same time.
//   hypo   — dorsal shutdown. Foggy, heavy, flat, far away.
export type RegulationZone = 'hyper' | 'window' | 'hypo';

/** Which way a reset moves you back toward the window. */
export type ResetDirection = 'down' | 'up';

export type EnergyLevel = 1 | 2 | 3 | 4 | 5;           // legacy; see effectiveZone
export type EnergyDirection = 'recharged' | 'drained' | 'neutral';
export type StateFeeling = 'off' | 'neutral' | 'good'; // deprecated; kept for back-compat reads

export interface StateLogEntry {
  id: string;
  loggedAt: string;             // ISO
  zone?: RegulationZone;        // required for new entries
  /** How regulated, 1–100, where 100 is peaceful, centered and present.
   *  Absent on entries made before the score existed; those are left out of
   *  score statistics rather than given an invented number. */
  score?: number;
  energy?: EnergyLevel;         // legacy 1-5 dial; pre-zone entries only
  direction?: EnergyDirection;  // legacy; only meaningful alongside `energy`
  feeling?: StateFeeling;       // legacy 3-bucket; only on pre-energy entries
  reasons: string[];            // free-text tags user believes contributed to this state
  note?: string;                // optional free-form context
  /** Reset activities tapped from this entry, stored by label rather than id
   *  so the record survives renaming or deleting the activity itself. */
  resetsUsed?: string[];
}

/** At or above this score a check-in counts as inside the window. */
export const REGULATED_AT = 60;

// One thing done to feel better, with the score before it and, once the user
// rates again, the score after. The difference is the evidence for whether
// that action works for this person.
export interface RegulationAction {
  id: string;
  label: string;                 // stored by label so it survives edits to the reset list
  startedAt: string;             // ISO
  beforeScore: number;
  zone: RegulationZone;          // the state it was started from
  afterScore?: number;
  afterAt?: string;              // ISO
  skipped?: boolean;             // the user declined to rate again
}

// The AI's reading of the evidence. Kept with the data so it shows on every
// device and isn't re-requested on each visit.
export interface RegulationInsights {
  generatedAt: string;           // ISO
  basedOn: number;               // scored check-ins it was computed from
  summary: string;
  patterns: { title: string; evidence: string }[];
  routines: { when: string; action: string; why: string }[];
  experiments: { action: string; why: string }[];
}

export interface StateLogState {
  entries: StateLogEntry[];
  actions?: RegulationAction[];
  insights?: RegulationInsights;
}

// ---------- Mind maps ----------
//
// A lecture arrives as a linear hour of speech; what you need afterwards is
// its shape. These maps exist to capture that shape fast, during or straight
// after the session, which is the only time it is still in your head.
//
// Nodes carry no coordinates on purpose. Positions are computed from the
// tree every render, so the only thing you ever do is type — no dragging,
// no tidying, no deciding where anything goes. That constraint is what
// makes a map takeable in the ten minutes after a lecture rather than an
// afternoon project.

/** Where a dragged node lands relative to whatever it was dropped on.
 *  'child' reparents; 'before' and 'after' reorder among siblings. */
export type DropPosition = 'child' | 'before' | 'after';

/** Mirrors the union in utils/mindMapLayout, which owns the colour rules.
 *  Declared here rather than imported because that module already imports
 *  this one. */
export type MapColorMode = 'branch' | 'section' | 'label';

export interface MindMapNode {
  id: string;
  text: string;
  /** null for the single root. Every other node has exactly one parent. */
  parentId: string | null;
  collapsed?: boolean;
  /** Longer detail that would clutter the map — shown on the selected node. */
  note?: string;
  /** Marks this node as a category boundary. A section gets its own heading
   *  treatment on the canvas and its own page in the PDF, which is what
   *  makes a course-sized tree readable: the grain of the split is yours to
   *  choose rather than "top-level branches, always". */
  section?: boolean;
  /** High yield. One tap, and the PDF gives it a marker and more room to
   *  write — the only per-node priority worth maintaining while a lecture is
   *  actually happening. */
  star?: boolean;
  /** An explicit palette slot, inherited by everything beneath it until a
   *  deeper node sets its own. Meant for sections — colouring a lecture's
   *  section paints that lecture's whole territory — but allowed anywhere,
   *  because refusing it on an unmarked node is a rule you would have to
   *  discover by being told no. A slot rather than a free hex: the palette is
   *  chosen so its members can be told apart, and a colour picker is how that
   *  guarantee gets thrown away. */
  colorSlot?: number;
  /** A short free-text tag: "Lec 4", "Week 2", "Exam 1". Replaces choosing a
   *  lecture from a list, which was more bookkeeping than it was worth. New
   *  nodes inherit the map's working label, so you set it once and type.
   *  Labels group, filter and split the PDF exactly as lecture tags did. */
  label?: string;
  /** Which lecture contributed this node. Still set when a map is started
   *  from a lecture row, because that costs nothing — but it is no longer
   *  something you maintain by hand. */
  lectureId?: string;
  /** Denormalised on purpose: a map outlives the lecture list it was built
   *  from (re-importing a schedule can change ids), and a tag that renders
   *  as a blank chip is worse than one that is merely stale. */
  lectureTitle?: string;
}

export interface MindMap {
  id: string;
  title: string;
  nodes: MindMapNode[];
  createdAt: string;
  updatedAt: string;
  /** Set on the older one-map-per-lecture documents. Its absence is what
   *  marks a map as a course master map, so the two kinds coexist without a
   *  migration: `course` set and `lectureId` unset means "the tree for this
   *  course". */
  lectureId?: string;
  course?: string;
  /** What colour is keyed to on this map — branch, section or label. Stored
   *  per map because it is a way of reading this particular tree, not a
   *  global preference: a single-lecture map has nothing to gain from label
   *  colouring, and a course map rarely wants anything else. */
  colorBy?: MapColorMode;
  /** The label new nodes inherit while you are working. Stored rather than
   *  held in component state because coming back to a map the next day and
   *  silently tagging everything with the wrong label is a mistake you would
   *  not notice until the filter stopped working. */
  workingLabel?: string;
  /** Kept for maps made before labels existed, and set alongside the label
   *  when a map is opened from a lecture row. */
  workingLectureId?: string;
  workingLectureTitle?: string;
}

export interface MindMapsState {
  maps: MindMap[];
}

// ---------- Today layout ----------
//
// Today accumulated a lot of widgets, and which ones matter is personal and
// changes with the term. Rather than guess an order for everyone, the order
// and what sits behind "show more" are both user-owned.
//
// Stored in synced state rather than localStorage (where the show-more flag
// lives) because curating an order is real work, and redoing it on the phone
// after doing it on the laptop would make it not worth doing once.

export type TodaySectionKey =
  | 'activate'      // Activate now — the strategy menu
  | 'brainDump'     // Say everything on your mind; get filed tasks back
  | 'garden'        // Garden — positive-action log (year-of-health)
  | 'planDay'       // Turn the review queue into today's blocks
  | 'projectsDue'   // Coming due / stalled projects
  | 'block'         // All-day banner + the current or next calendar block
  | 'plan'          // Today's 1/3/5
  | 'weekBoard'     // This week
  | 'northStars'
  | 'stateLog'      // Log a moment — window of tolerance
  | 'basics'        // Daily basics
  | 'predictions'   // Overdue Lab reflections
  | 'agedDump'      // Tasks aging in the Hold
  | 'pins'          // Don't forget
  | 'commit'        // Review yesterday, lock tomorrow
  | 'upNext';       // Later blocks today

/** Render order out of the box — the layout as it shipped. */
export const DEFAULT_TODAY_ORDER: TodaySectionKey[] = [
  'stateLog', 'basics', 'garden',
  'activate', 'brainDump', 'planDay', 'projectsDue', 'block', 'plan', 'commit', 'weekBoard',
  'northStars', 'predictions', 'agedDump', 'pins',
  'upNext',
];

// Bumped when the default arrangement changes enough that saved layouts
// should start over from it. Version 2 put the regulation check-in and the
// "How you feel" meters at the top of Today.
export const TODAY_LAYOUT_VERSION = 2;

/** Tucked behind "show more on today" out of the box. */
export const DEFAULT_TODAY_TUCKED: TodaySectionKey[] = [
  'northStars', 'predictions', 'agedDump', 'pins',
];

export interface TodayLayoutState {
  order?: TodaySectionKey[];
  tucked?: TodaySectionKey[];
  version?: number;           // TODAY_LAYOUT_VERSION when saved; older layouts are discarded
}

/**
 * Resolve a stored layout against the defaults.
 *
 * Keys the stored order has never seen are appended in their default
 * position rather than dropped, so adding a new Today widget in a later
 * release shows up for someone who customised their layout months ago
 * instead of silently never appearing. Unknown keys are filtered out for
 * the mirror-image reason: a removed widget shouldn't wedge the list.
 */
export function resolveTodayOrder(stored?: TodaySectionKey[]): TodaySectionKey[] {
  if (!stored || stored.length === 0) return [...DEFAULT_TODAY_ORDER];
  const known = stored.filter((k) => DEFAULT_TODAY_ORDER.includes(k));
  const seen = new Set(known);
  const out = [...known];
  DEFAULT_TODAY_ORDER.forEach((k, defaultIndex) => {
    if (seen.has(k)) return;
    // Insert near where it would have sat by default.
    const before = DEFAULT_TODAY_ORDER.slice(0, defaultIndex).filter((x) => seen.has(x));
    const anchorKey = before[before.length - 1];
    const at = anchorKey ? out.indexOf(anchorKey) + 1 : 0;
    out.splice(at, 0, k);
    seen.add(k);
  });
  return out;
}

// ---------- Activate now (the strategy menu) ----------
//
// Which strategies show, and in what order, is personal in exactly the way
// the Today layout is: the menu exists to be reached for on a bad day, and a
// list ordered for someone else is a list you scan past. Same shape as the
// Today layout for that reason — an order, a tucked set, and a resolver that
// keeps a stored list working as strategies are added.

export type ActivateKey =
  | 'stuck'
  | 'start'
  | 'knockOne'
  | 'triage'
  | 'predict'
  | 'reflect'
  | 'maps'
  | 'sort'
  | 'breathe';

/** Menu order out of the box. */
export const DEFAULT_ACTIVATE_ORDER: ActivateKey[] = [
  'stuck', 'start', 'predict', 'triage', 'reflect',
  'maps', 'knockOne', 'sort', 'breathe',
];

/** Behind "+ more strategies" out of the box. */
export const DEFAULT_ACTIVATE_TUCKED: ActivateKey[] = [
  'knockOne', 'sort', 'breathe',
];

export interface ActivateLayoutState {
  order?: ActivateKey[];
  tucked?: ActivateKey[];
}

/** Resolve a stored menu order against the defaults — see
 *  `resolveTodayOrder`, which this deliberately matches. A strategy added in
 *  a later release lands near its default position rather than never showing
 *  up, and a strategy that no longer exists is dropped rather than wedging
 *  the list. */
export function resolveActivateOrder(stored?: ActivateKey[]): ActivateKey[] {
  if (!stored || stored.length === 0) return [...DEFAULT_ACTIVATE_ORDER];
  const known = stored.filter((k) => DEFAULT_ACTIVATE_ORDER.includes(k));
  const seen = new Set(known);
  const out = [...known];
  DEFAULT_ACTIVATE_ORDER.forEach((k, defaultIndex) => {
    if (seen.has(k)) return;
    const before = DEFAULT_ACTIVATE_ORDER.slice(0, defaultIndex).filter((x) => seen.has(x));
    const anchorKey = before[before.length - 1];
    const at = anchorKey ? out.indexOf(anchorKey) + 1 : 0;
    out.splice(at, 0, k);
    seen.add(k);
  });
  return out;
}

/** A stored tucked set, minus anything that no longer exists. A brand-new
 *  strategy is shown rather than tucked: it is better to meet it once and
 *  tuck it than never to discover it. */
export function resolveActivateTucked(stored?: ActivateKey[]): ActivateKey[] {
  if (!stored) return [...DEFAULT_ACTIVATE_TUCKED];
  return stored.filter((k) => DEFAULT_ACTIVATE_ORDER.includes(k));
}

// ---------- Regulate (ways back into the window) ----------
//
// A user-owned library of small moves that bring them back toward the window
// of tolerance, each tagged with the direction it moves them. Separate from
// Underway's stuck presets on purpose: those answer "I'm regulated but can't
// begin", these answer "my nervous system is not in a state where beginning
// is the problem yet". The two screens cross-link rather than merge, so
// neither list grows long enough to be useless in the moment it's needed.

export interface ResetActivity {
  id: string;
  emoji: string;
  label: string;              // chip text — kept short
  direction: ResetDirection;  // 'down' from hyper, 'up' from hypo
  /** Optional how-to, shown under the label. Where the actual technique
   *  lives when the label alone isn't enough ("out longer than in"). */
  how?: string;
  minutes?: number;           // optional suggested duration
}

export interface RegulateState {
  activities: ResetActivity[];
}

// ---------- Underway (focus sessions) ----------
//
// Each completed session is one entry here. Persistence matters for the
// EF/ADHD case specifically — being able to *see* your own history is
// what makes the experience non-evaporating. Powers the streak indicator
// on the Underway home + future "same as last time" chips.

export type UnderwayOutcome = 'done' | 'partial' | 'bailed' | 'time-up';

// One line in the interstitial journal — timestamped observation, next
// step, mood, or link. Emotion is optional; when set, it's a short glyph
// like "🔥" or "🌀" that renders as a badge alongside the text.
export interface UnderwayJournalEntry {
  id: string;
  atMs: number;         // ms since session start
  text: string;
  emotion?: string;     // optional mood glyph
}

// One row in the pre-flight ritual. Editable for the same reason the
// Stuck chips are: the steps that actually get someone moving are
// personal ("laptop in one-tab mode" beats any generic advice).
//
// Note on evidence: the *ritual* is the weak half. A randomised trial of
// pre-performance routines found no performance benefit (Wergin et al.,
// PLoS ONE 2020, doi:10.1371/journal.pone.0228012). What carries the
// effect is specificity — naming exactly what/where/when, and an if-then
// for the likely derailer (Gollwitzer & Sheeran, Annu Rev Psychol 2025,
// doi:10.1146/annurev-psych-021524-110536; Achtziger et al., Pers Soc
// Psychol Bull 2008, doi:10.1177/0146167207311201). Hence SessionPlan's
// fields sit above the checklist in the UI, and nothing here blocks Start.
export interface PreflightItem {
  id: string;
  emoji: string;
  label: string;
  hint?: string;
}

export interface UnderwaySession {
  id: string;
  taskLabel: string;
  sizeMin: number;                    // committed size in minutes; any value
  outcome: UnderwayOutcome;
  startedAt: string;                  // ISO
  durationSec: number;                // actual time spent underway
  note?: string;                      // one-line reflection from Wrap
  nextMicrostep?: string;             // hand-off to future you
  source: 'dump' | 'freeform' | 'plan';
  entries?: UnderwayJournalEntry[];   // interstitial journal stream
  // ---- Pre-flight plan, captured before the session starts ----
  place?: string;        // where the work happened ("Library 3rd floor")
  leaveBy?: string;      // "HH:MM" — the commute commitment
  ifThen?: string;       // "If I open Instagram, then I put the phone in my bag"
  preflightDone?: string[]; // labels of ritual steps actually ticked
}

// A resource the user has pinned to the Stuck surface — a pep-talk
// YouTube video, a favorite article PDF, a doc of North Stars, etc.
// Curated ahead of time so the overwhelmed user doesn't have to hunt.
export interface UnderwayPinnedResource {
  id: string;
  label: string;   // display name
  url: string;     // http(s) URL (opens in a new tab)
  emoji?: string;  // auto-detected from URL when created
}

// One chip in the "Or pick one" grid on the Stuck screen. Seeded with a
// default set, then fully editable — the whole point of the surface is
// that it offers *your* smallest steps, and a generic list can't know
// that "turn on my lecture video" is the move that unsticks you.
export interface StuckPreset {
  id: string;
  emoji: string;
  label: string;   // chip text
  // What actually becomes the session label. Optional: the seeded
  // defaults phrase this as a sentence ("take a 2-minute walk") while
  // their chip stays short ("Walk 2 min"). User-made presets just use
  // the label, so the editor stays a two-field form.
  task?: string;
}

export interface UnderwayState {
  sessions: UnderwaySession[];
  // A one-line behavioral-activation reminder the user writes for
  // themselves. Shown at the top of the "Stuck?" surface so the app
  // externalizes the principle they forget when overwhelmed.
  mantra?: string;
  // Curated resources shown on the Stuck surface. Small in count on
  // purpose — the point is quick access, not a bookmarks manager.
  pinnedResources?: UnderwayPinnedResource[];
  // The Stuck screen's one-tap chips. Undefined means "never touched" —
  // the hook seeds the defaults on first load so editing is plain CRUD
  // from then on.
  stuckPresets?: StuckPreset[];
  // The pre-flight ritual checklist. Same seeding story as stuckPresets.
  preflightItems?: PreflightItem[];
}

// ---------- Compass (Circle of Control worksheet) ----------
//
// A CBT/ACT-flavored exercise for anxiety reduction: name what's on your
// mind, sort each piece into Control / Influence / Concern, then either
// act on it, plan influence, or explicitly set it down.
//
// The therapeutic move is "clean pain vs dirty pain" — actionable problems
// are worth energy, rumination on the uncontrollable is not. Making that
// distinction explicit is calibrating in its own right, even before you
// take a single action.
//
// "Getting help" is deliberately surfaced as a first-class Control action
// — many people forget that asking IS in their control.

export type ControlCategory = 'control' | 'influence' | 'concern';

export interface CompassItem {
  id: string;
  text: string;
  category?: ControlCategory;   // undefined = not yet sorted
  nextStep?: string;            // for control/influence
  released?: boolean;           // for concern — user has "set it down"
}

export interface CompassEntry {
  id: string;
  createdAt: string;            // ISO
  items: CompassItem[];
}

export interface CompassState {
  entries: CompassEntry[];
}

// ---------- Today's plan (1/3/5 rule) ----------
//
// A daily state-based commitment surface: cap the day at 1 big + 3
// medium + 5 small tasks so the list stays scannable, decisions get
// made once at the start (not throughout the day), and small wins
// scaffold momentum into the bigger ones. Same shape as GTD's "MITs"
// but with an explicit cap instead of guidance.
//
// Storage is date-keyed so "today's plan" derives naturally without a
// reset flow — every date gets its own list. Older keys serve as
// history if we ever want to surface it.

export type DailyPlanSize = 'big' | 'medium' | 'small';

export interface DailyPlanTask {
  id: string;
  label: string;
  size: DailyPlanSize;
  addedAt: string;               // ISO
  completedAt?: string;          // ISO if done
  sourceDumpId?: string;         // present when added from the dump picker
  // Optional prep for the task — set once when the plan is being made,
  // then visible on the row from then on.
  helpByTime?: string;           // "HH:MM" 24h local; the "get help by" commitment
  resources?: string[];          // free-form lines; URLs auto-linkify
  projectId?: string;            // optional Project this task advances
}

// A photo of the day's plan as you actually wrote it — handwritten on an
// iPad, screenshotted, uploaded. Deliberately ephemeral: it is pruned once
// its day has passed, so at most a couple ever exist at a time.
//
// That expiry is what makes it safe to keep in the synced state blob at
// all. The whole AppState goes to the sync Lambda as one JSON document
// with a 6MB ceiling, so images are downscaled to a strict budget on the
// way in (see utils/imageDownscale.ts) and swept on the way out.
export interface PlanPhoto {
  dataUrl: string;   // JPEG data URL, already downscaled
  addedAt: string;   // ISO
}

export interface DailyPlanState {
  // Key: local YYYY-MM-DD. Value: the tasks committed to that day.
  days: Record<string, DailyPlanTask[]>;
  // Key: local YYYY-MM-DD. Value: that day's handwritten plan photo.
  photos?: Record<string, PlanPhoto>;
}

// Fixed caps per size. Named so the UI can display them without
// hardcoding numbers in multiple places.
export const DAILY_PLAN_CAPS: Record<DailyPlanSize, number> = {
  big: 1,
  medium: 3,
  small: 5,
};

// ---------- Week board (loose weekly capture → prioritize into 1/3/5) ----------
//
// A small, permissive pool of things you're considering for the coming
// week. Items sit here without a day or a size until you promote one
// into today's plan (with a size) or drop it. The Week board is the
// wellspring the daily 1/3/5 gets drawn from.
//
// Two first-class actions: promote and drop. Drop is celebrated (a
// rolling "dropped this week" counter) because the "not doing" muscle
// is the harder half of prioritization — the app should reward it
// rather than treat deletion as failure.

export interface WeekBoardItem {
  id: string;
  label: string;
  addedAt: string;   // ISO
  // Optional day assignment as YYYY-MM-DD. Undefined = unsorted
  // (waiting for a day). Past days fold into today automatically
  // in the UI so nothing silently disappears.
  day?: string;
  projectId?: string; // optional Project this item belongs to
}

export interface WeekBoardState {
  items: WeekBoardItem[];
  // Timestamps of intentional drops. The trailing 7 days is what the
  // header counter displays; older entries are pruned on write so this
  // list stays small.
  drops?: string[];
}

// ---------- Notes (free-form reflections) ----------
//
// A first-class surface for thoughts that aren't tasks — observations,
// insights, one-line reflections, quotes, ideas. Distinct from Hold
// (which treats items as tasks-to-triage) and from Chart notes (which
// are SOAP-structured self check-ins). Deliberately unstructured:
// timestamp + text, that's the whole schema. Tags emerge organically
// from #hashtags in the text.

export interface NoteEntry {
  id: string;
  text: string;
  createdAt: string; // ISO
}

export interface NotesState {
  entries: NoteEntry[];
}

// ---------- Principles (regret → value → action) ----------
//
// ACT-flavored exercise: convert past regrets into forward-facing action
// policies. The output is a personal creed — a small set of behavioral
// commitments derived from your own history rather than generic advice.
//
// Only `action` is required. Some entries will start from a regret you're
// working through; others will just declare a principle from scratch.

export interface PrincipleEntry {
  id: string;
  regret?: string;   // what you carry
  value?: string;    // what the regret / principle is about
  action: string;    // the forward-facing policy (the durable artifact)
  createdAt: string; // ISO
}

export interface PrinciplesState {
  entries: PrincipleEntry[];
}

/**
 * Read an entry's zone, mapping legacy entries onto the new axis.
 *
 * The mapping is deliberately lossy in one direction: **nothing ever maps to
 * `hyper`**. The old dial ran low-energy→high-energy, so an activated,
 * can't-settle state had no representation on it — inferring one would be
 * inventing data. Doldrums and Fog become `hypo`; everything else `window`.
 */
export function effectiveZone(entry: StateLogEntry): RegulationZone {
  if (entry.zone) return entry.zone;
  return effectiveEnergy(entry) <= 2 ? 'hypo' : 'window';
}

// ---------- Garden (positive-action log) ----------
//
// A "turbocharged gratitude journal": you log small positive actions as
// they happen, AI slots each into one of seven life domains, and the
// growing sub-categories inside each domain are visualized as a tree
// that grows more complex the more you log — with sparse branches
// flagging the domains you're neglecting.
//
// Flipping the script from goal-setting: instead of planning what you'll
// do and measuring against failure, you log what you did and let the
// accumulated record make the behavior self-reinforcing.
//
// Top-level domains are FIXED (the seven below plus Other) so the tree
// has a stable shape and imbalance is legible. Sub-categories keep
// emerging organically — the AI invents one the first time ("Fixing
// TMJ" under Health) and reuses it on later matching entries.

export const GARDEN_DOMAINS = [
  'Health',
  'Career Exploration',
  'School',
  'Relationships',
  'Emotional Maturity',
  'Environment & Lifestyle',
  'Purpose & Meaning',
  'Other',
] as const;

export type GardenDomain = (typeof GARDEN_DOMAINS)[number];

export function isGardenDomain(s: string): s is GardenDomain {
  return (GARDEN_DOMAINS as readonly string[]).includes(s);
}

export interface GardenCategory {
  primary: string;        // one of GARDEN_DOMAINS once categorized; legacy entries may carry a free-form value until re-migrated
  sub?: string;           // free-form sub-category (e.g. "Fixing TMJ"), invented per entry and reused across matching ones
}

export interface GardenEntry {
  id: string;
  text: string;           // what the user did
  createdAt: string;      // ISO
  category?: GardenCategory;  // set by AI; undefined = pending
  categorizationFailed?: boolean; // AI failed; user can retry
  categorizationError?: string;   // server/network error message for diagnosis
}

export interface GardenState {
  entries: GardenEntry[];
}

// Prefer new energy field; map legacy feeling to a coarse point on the scale.
// Off → 2 (Fog), Neutral → 3 (Cruising), Good → 4 (Tailwind).
export function effectiveEnergy(entry: StateLogEntry): EnergyLevel {
  if (entry.energy !== undefined) return entry.energy;
  if (entry.feeling === 'off') return 2;
  if (entry.feeling === 'good') return 4;
  return 3;
}

// ---------- North Stars ----------
//
// The macro layer of the app: 1-3 long-term anchors ("Metabolic efficiency",
// "Creative practice") that everything else attributes to. Hard-capped at 3
// active stars because behavior-change research (Locke, Baumeister) shows
// pursuit dilutes past that. Micro-actions on the dashboard, calendar, and
// chart can each tag one or more stars via optional id arrays; the star's
// detail page rolls up its attributed activity.
//
// "Why" is a short paragraph — the user's own words about why this matters.
// "Direction" is an optional short phrase in ACT-style values framing ("live
// in a way that respects my body"). Both optional; name is enough for v1.
// A concrete, measurable rung between the values-direction of a Star and the
// daily actions of a spiral. Each target carries its own "next step" prompt
// so opening the Stars tab always answers "what's the immediate next move?"
export type TargetStatus = 'active' | 'achieved' | 'abandoned';

export interface Target {
  id: string;
  title: string;              // "6:55 mile time"
  targetDate?: string;        // "YYYY-MM-DD"; optional
  status: TargetStatus;
  nextStep?: string;          // single-line prompt; cleared when converted to a task
  createdAt: string;
  updatedAt: string;
  achievedAt?: string;        // ISO; presence marks the rung as reached
}

export interface NorthStar {
  id: string;
  name: string;
  why?: string;
  direction?: string;
  color: string;          // one of a small palette; used for the strip accent + spiral tag dots
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;    // soft delete; archived stars stop counting toward the 3-cap
  targets?: Target[];     // up to 3 active at a time; achieved/abandoned don't count
}

export interface NorthStarsState {
  stars: NorthStar[];
}

export interface RenderedBlock {
  block: TaskBlock;
  startMinute: number;
  endMinute: number;
  topPx: number;
  heightPx: number;
  left: string;
  width: string;
  isCrossDay?: boolean;
}

// ---------- Projects ----------
//
// The container layer the app was missing. Everything else is either a
// single action (dump task, plan task, week-board item, calendar block)
// or a values-level anchor (North Star). A Project is the rung between:
// a named outcome that takes more than one action and more than one day.
//
// Med school is the motivating case — a course block, board prep, a
// scholarly project, a student-org role, and a pile of compliance
// modules are five completely different *shapes* of work that all
// compete for the same evenings. Making them first-class means the
// question "what am I dropping this week?" has an answer you can see
// instead of one you feel.
//
// Every project links *down* to actions (via optional `projectId` on
// dump tasks, plan tasks, week-board items, and calendar blocks) and
// *up* to North Stars (via `northStarIds`). Both links are optional in
// both directions — nothing about existing data changes, and an
// untagged task behaves exactly as it did before.

// The five shapes of work, each with a different failure mode:
//   course     — fixed external calendar; failure = falling behind
//   exam       — long-running, always-on; failure = never starting
//   research   — long gaps between steps; failure = stalling silently
//   clinical   — scattered obligations; failure = double-booking
//   compliance — hard deadlines, small effort; failure = forgetting
//   personal   — everything else
export type ProjectKind =
  | 'course'
  | 'exam'
  | 'research'
  | 'clinical'
  | 'compliance'
  | 'personal';

// 'active'  — in play this term; counts toward the active load
// 'backburner' — real, but deliberately not now. Stays visible, doesn't
//               nag. The honest alternative to a fake-active project.
// 'done'    — finished; kept for the record
// 'archived' — hidden from every surface
export type ProjectStatus = 'active' | 'backburner' | 'done' | 'archived';

// A dated checkpoint inside a project. Exam dates, IRB submission,
// abstract deadline, module due date. Distinct from a task: a milestone
// is a date you're accountable to, not an action you perform.
export interface ProjectMilestone {
  id: string;
  label: string;
  dueDate?: string;      // "YYYY-MM-DD"
  done?: boolean;
  completedAt?: string;  // ISO
}

export interface Project {
  id: string;
  name: string;
  kind: ProjectKind;
  status: ProjectStatus;
  color: string;              // STAR_COLORS palette id
  // The single next physical action. This is the field that makes a
  // project list usable rather than decorative — a project with no
  // next action is stalled by definition, and the view says so.
  nextAction?: string;
  outcome?: string;           // one line: what "done" actually looks like
  dueDate?: string;           // "YYYY-MM-DD" overall deadline, if any
  milestones?: ProjectMilestone[];
  northStarIds?: string[];    // which North Stars this serves
  createdAt: string;          // ISO
  updatedAt: string;          // ISO
  archivedAt?: string;        // ISO
}

export interface ProjectsState {
  projects: Project[];
}
