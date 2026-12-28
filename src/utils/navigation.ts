// Every screen in the app, in one flat list. The header shows Today, the
// screens the user pinned, and a single menu built from this list — there is
// no second level to learn. To add a screen, add it here.

export type ActiveView =
  | 'calendar'
  | 'habits'
  | 'books'
  | 'stats'
  | 'braindump'
  | 'chart'
  | 'inbox'
  | 'today'
  | 'predictions'
  | 'stars'
  | 'horizon'
  | 'grounding'
  | 'underway'
  | 'compass'
  | 'regulate'
  | 'triage'
  | 'notes'
  | 'principles'
  | 'maps'
  | 'projects'
  | 'lectures'
  | 'garden';

export type ScreenGroup = 'Plan' | 'Focus & calm' | 'Reflect' | 'Track & learn';

export interface Screen {
  view: ActiveView;
  label: string;
  desc: string;       // plain words for what you do there
  group: ScreenGroup;
  keywords?: string;  // extra search terms, including names the screen used to go by
}

export const GROUP_ORDER: ScreenGroup[] = ['Plan', 'Focus & calm', 'Reflect', 'Track & learn'];

export const SCREENS: Screen[] = [
  { view: 'calendar',    label: 'Calendar',     desc: 'Your week, in time blocks',                      group: 'Plan', keywords: 'schedule week sail blocks' },
  { view: 'projects',    label: 'Projects',     desc: 'Every outcome you are working toward',           group: 'Plan', keywords: 'board goals deadlines' },
  { view: 'lectures',    label: 'Lectures',     desc: 'School lectures and review passes',              group: 'Plan', keywords: 'school study exams' },
  { view: 'inbox',       label: 'Hold',         desc: 'Captured tasks waiting for a time',              group: 'Plan', keywords: 'log inbox brain dump tasks backlog' },
  { view: 'triage',      label: 'Triage',       desc: 'Sort the Hold, one task at a time',              group: 'Plan', keywords: 'sort clear backlog' },

  { view: 'underway',    label: 'Underway',     desc: 'One task, one focus session',                    group: 'Focus & calm', keywords: 'focus timer start stuck body double sail' },
  { view: 'regulate',    label: 'Regulate',     desc: 'What works for you: score history, ranked actions, resets', group: 'Focus & calm', keywords: 'window of tolerance reset hyper hypo evidence score insights patterns' },
  { view: 'grounding',   label: 'Breathe',      desc: 'A box-breathing timer',                          group: 'Focus & calm', keywords: 'grounding calm breathing' },
  { view: 'compass',     label: 'Compass',      desc: 'Sort worries into what you can and can\'t control', group: 'Focus & calm', keywords: 'circle of control worry anxiety sort' },
  { view: 'predictions', label: 'Prediction Lab', desc: 'Test what you expect against what happens',    group: 'Focus & calm', keywords: 'lab predict leap fear' },

  { view: 'garden',      label: 'Garden',       desc: 'Log positive actions and watch the tree grow',   group: 'Reflect', keywords: 'gratitude tree wins charts' },
  { view: 'notes',       label: 'Journal',      desc: 'Free-form thoughts and reflections',             group: 'Reflect', keywords: 'notes diary write' },
  { view: 'chart',       label: 'Check-in notes', desc: 'Structured self check-ins (SOAP notes)',       group: 'Reflect', keywords: 'chart soap notes' },
  { view: 'stars',       label: 'North Stars',  desc: 'Your one to three long-term anchors',            group: 'Reflect', keywords: 'stars goals values' },
  { view: 'principles',  label: 'Principles',   desc: 'Rules you live by, drawn from regrets',          group: 'Reflect', keywords: 'creed values regret' },
  { view: 'horizon',     label: 'Horizon',      desc: 'Zoom out to the whole arc of your life',         group: 'Reflect', keywords: 'life weeks eras' },

  { view: 'maps',        label: 'Mind maps',    desc: 'Map a lecture into its shape',                   group: 'Track & learn', keywords: 'maps study' },
  { view: 'books',       label: 'Books',        desc: 'What you are reading',                           group: 'Track & learn', keywords: 'reading' },
  { view: 'habits',      label: 'Habits',       desc: 'Small votes for who you are becoming',           group: 'Track & learn', keywords: 'routine' },
  { view: 'stats',       label: 'Stats',        desc: 'Your numbers over time',                         group: 'Track & learn', keywords: 'numbers history' },
];

const BY_VIEW = new Map(SCREENS.map((s) => [s.view, s]));

/** The screen a view belongs to. The old Brain dump view is the Hold. */
export function screenFor(view: ActiveView): Screen | undefined {
  return BY_VIEW.get(view === 'braindump' ? 'inbox' : view);
}

export function searchScreens(query: string): Screen[] {
  const q = query.trim().toLowerCase();
  if (!q) return SCREENS;
  const words = q.split(/\s+/);
  const scored: { s: Screen; rank: number }[] = [];
  for (const s of SCREENS) {
    const label = s.label.toLowerCase();
    const hay = `${label} ${s.desc.toLowerCase()} ${s.keywords ?? ''} ${s.group.toLowerCase()}`;
    if (!words.every((w) => hay.includes(w))) continue;
    scored.push({ s, rank: label.startsWith(q) ? 0 : label.includes(q) ? 1 : 2 });
  }
  return scored.sort((a, b) => a.rank - b.rank).map((x) => x.s);
}

// ---------- Pins and recents (per device) ----------

export const MAX_PINS = 3;
export const DEFAULT_PINS: ActiveView[] = ['garden', 'calendar'];
const PINS_KEY = 'setatime.nav.pins';
const RECENT_KEY = 'setatime.nav.recent';
const MAX_RECENT = 4;

function readViews(key: string): ActiveView[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return list.filter((v): v is ActiveView => typeof v === 'string' && BY_VIEW.has(v as ActiveView));
  } catch {
    return null;
  }
}

function writeViews(key: string, views: ActiveView[]) {
  try {
    localStorage.setItem(key, JSON.stringify(views));
  } catch {
    // storage unavailable — pins and recents just don't persist
  }
}

export const loadPins = (): ActiveView[] => (readViews(PINS_KEY) ?? DEFAULT_PINS).slice(0, MAX_PINS);
export const savePins = (pins: ActiveView[]) => writeViews(PINS_KEY, pins.slice(0, MAX_PINS));
export const loadRecent = (): ActiveView[] => readViews(RECENT_KEY) ?? [];

/** Newest first, no duplicates. Today is home, so it is never "recent". */
export function pushRecent(recent: ActiveView[], view: ActiveView): ActiveView[] {
  const v = view === 'braindump' ? 'inbox' : view;
  if (v === 'today' || !BY_VIEW.has(v)) return recent;
  const next = [v, ...recent.filter((r) => r !== v)].slice(0, MAX_RECENT);
  writeViews(RECENT_KEY, next);
  return next;
}
