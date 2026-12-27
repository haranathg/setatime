import type { BasicIndicator, BasicLog, StateLogEntry } from '../types';

// Turns the daily-basics logs into the "how you feel" readout on Today: a
// 0–100 meter per need that drains with time since it was last met, short
// status lines for the needs that stand out, a one-line headline, and the
// few actions that would help most right now.
//
// Everything is derived from logs at read time. Nothing here is stored, so
// the curves can be retuned without migrating anyone's data.

export type Tone = 'good' | 'ok' | 'low';

export const GOOD_AT = 70; // at or above: met
export const LOW_BELOW = 40; // below: needs attention

type Curve = [number, number][]; // [minutes since last met, score], ascending

interface NeedCopy {
  label: string;        // meter name
  goodWord: string;     // headline, lower case: "fed"
  lowWord: string;      // headline, lower case: "hungry"
  goodTitle: string;    // status title: "Fed"
  lowTitle: string;     // status title: "Hungry"
  did: string;          // "Ate", completes "<did> 20m ago"
  action: string;       // what helps
}

const COPY: Record<string, NeedCopy> = {
  meals:     { label: 'Hunger',    goodWord: 'fed',       lowWord: 'hungry',          goodTitle: 'Fed',          lowTitle: 'Hungry',           did: 'Ate',            action: 'Eat something' },
  hydration: { label: 'Hydration', goodWord: 'hydrated',  lowWord: 'thirsty',         goodTitle: 'Hydrated',     lowTitle: 'Thirsty',          did: 'Had water',      action: 'Drink a glass of water' },
  sleep:     { label: 'Energy',    goodWord: 'rested',    lowWord: 'tired',           goodTitle: 'Well rested',  lowTitle: 'Running low',      did: 'Turned in',      action: 'Turn in for the night' },
  shower:    { label: 'Hygiene',   goodWord: 'fresh',     lowWord: 'due a shower',    goodTitle: 'Fresh',        lowTitle: 'Due a shower',     did: 'Showered',       action: 'Take a shower' },
  exercise:  { label: 'Movement',  goodWord: 'active',    lowWord: 'stiff',           goodTitle: 'Moved today',  lowTitle: 'Needs to move',    did: 'Moved',          action: 'Move for 10 minutes' },
  destress:  { label: 'Calm',      goodWord: 'calm',      lowWord: 'wound up',        goodTitle: 'Calm',         lowTitle: 'Wound up',         did: 'Took a breather', action: 'Take a 2-minute breather' },
  social:    { label: 'Social',    goodWord: 'connected', lowWord: 'low on company',  goodTitle: 'Good company', lowTitle: 'Low on company',   did: 'Connected',      action: 'Call or text someone' },
  fun:       { label: 'Fun',       goodWord: 'had fun',   lowWord: 'low on fun',      goodTitle: 'Had some fun', lowTitle: 'Low on fun',       did: 'Had fun',        action: 'Do one thing just for fun' },
};

function copyFor(ind: BasicIndicator): NeedCopy {
  const preset = ind.preset ? COPY[ind.preset] : undefined;
  if (preset) return preset;
  const lower = ind.name.toLowerCase();
  return {
    label: ind.name,
    goodWord: `on top of ${lower}`,
    lowWord: `behind on ${lower}`,
    goodTitle: `${ind.name} done`,
    lowTitle: `${ind.name} overdue`,
    did: 'Logged',
    action: `Log ${lower}`,
  };
}

const H = 60;

// Things done several times a day (water, meals): full right after, amber by
// the indicator's own "warn" gap, red by its "urgent" gap.
function counterCurve(ind: BasicIndicator): Curve {
  const warn = ind.warnAfterMinutes ?? 180;
  const urgent = Math.max(warn + 30, ind.urgentAfterMinutes ?? 300);
  return [[0, 100], [warn, 50], [urgent, 25], [urgent * 1.6, 0]];
}

// Things done about once a day: good for the rest of the day, amber the
// next day, red the day after.
const DAILY_CURVE: Curve = [[0, 100], [14 * H, 75], [24 * H, 50], [36 * H, 25], [48 * H, 8], [60 * H, 0]];

// Sleep is logged when turning in, so energy climbs through the night, is
// full on waking, and drains across the day that follows.
const SLEEP_CURVE: Curve = [[0, 85], [8 * H, 100], [16 * H, 70], [20 * H, 45], [26 * H, 20], [32 * H, 0]];

function curveFor(ind: BasicIndicator): Curve {
  if (ind.preset === 'sleep') return SLEEP_CURVE;
  return ind.mode === 'counter' ? counterCurve(ind) : DAILY_CURVE;
}

function scoreAt(curve: Curve, minutes: number): number {
  if (minutes <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x0, y0] = curve[i - 1];
    const [x1, y1] = curve[i];
    if (minutes <= x1) return y0 + ((y1 - y0) * (minutes - x0)) / (x1 - x0);
  }
  return curve[curve.length - 1][1];
}

/** Minutes from `minutes` until the curve falls below `threshold` for good. */
function minutesUntilBelow(curve: Curve, minutes: number, threshold: number): number | null {
  for (let i = curve.length - 1; i >= 1; i--) {
    const [x0, y0] = curve[i - 1];
    const [x1, y1] = curve[i];
    if (y0 >= threshold && y1 < threshold) {
      const cross = x0 + ((y0 - threshold) * (x1 - x0)) / (y0 - y1);
      return cross > minutes ? cross - minutes : null;
    }
  }
  return null;
}

export const toneOf = (score: number): Tone => (score >= GOOD_AT ? 'good' : score < LOW_BELOW ? 'low' : 'ok');

export function formatAgo(minutes: number): string {
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${Math.round(minutes)}m ago`;
  const h = Math.floor(minutes / 60);
  if (h < 24) {
    const m = Math.round(minutes % 60);
    return m === 0 || h >= 6 ? `${h}h ago` : `${h}h ${m}m ago`;
  }
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

export function formatLeft(minutes: number): string {
  const total = Math.max(1, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m left`;
  return m === 0 ? `${h}h left` : `${h}h ${m}m left`;
}

export interface Need {
  id: string;                 // indicator id
  indicator: BasicIndicator;
  label: string;
  score: number | null;       // null until the first log: there is nothing to go on
  tone: Tone | null;
  minutesSince: number | null;
  minutesLeft: number | null; // while good: how long until it stops being good
  gain: number;               // points a log right now would add
  copy: NeedCopy;
}

export function computeNeed(ind: BasicIndicator, logs: BasicLog[], now: Date): Need {
  const copy = copyFor(ind);
  const curve = curveFor(ind);
  let last = 0;
  for (const l of logs) {
    if (l.indicatorId !== ind.id) continue;
    const t = new Date(l.loggedAt).getTime();
    if (t > last) last = t;
  }
  const fresh = curve[0][1];
  if (!last) {
    return { id: ind.id, indicator: ind, label: copy.label, score: null, tone: null, minutesSince: null, minutesLeft: null, gain: fresh, copy };
  }
  // The caller's clock ticks once a minute, so a log made since the last
  // tick is slightly in its future. Treat that as "just now".
  const minutesSince = Math.max(0, (now.getTime() - last) / 60000);
  let score = scoreAt(curve, minutesSince);

  // Water and meals aren't logged overnight, so yesterday's last log would
  // read as empty first thing. Start each day from a middling level that
  // drains from 7am until the first log of the day.
  if (ind.mode === 'counter' && ind.preset !== 'sleep') {
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (last < startOfDay) {
      const sevenAm = startOfDay + 7 * 60 * 60000;
      const sinceSeven = Math.max(0, (now.getTime() - sevenAm) / 60000);
      score = Math.max(score, Math.min(60, scoreAt(curve, sinceSeven)));
    }
  }

  score = Math.round(score);
  const tone = toneOf(score);
  return {
    id: ind.id,
    indicator: ind,
    label: copy.label,
    score,
    tone,
    minutesSince,
    minutesLeft: tone === 'good' ? minutesUntilBelow(curve, minutesSince, GOOD_AT) : null,
    gain: Math.max(0, Math.round(fresh - score)),
    copy,
  };
}

export interface Status {
  key: string;
  tone: 'good' | 'low';
  title: string;
  detail: string;
  minutesLeft: number | null;
  indicator?: BasicIndicator;   // absent for the check-in status
  kind: 'need' | 'checkin';
}

export interface Suggestion {
  key: string;
  title: string;
  reason: string;
  indicator?: BasicIndicator;
  gain?: number;                // set when the row can log the need: points it would add
  goTo?: 'breathe' | 'regulate'; // set when the row links to a screen that helps
}

export interface Wellbeing {
  needs: Need[];
  statuses: Status[];           // lows first (worst first), then goods (freshest first)
  overall: Tone | null;         // null when nothing has been logged yet
  headline: { good: string[]; low: string[] };
  suggestions: Suggestion[];
}

const CHECKIN_WINDOW_MIN = 180; // a check-in speaks for the next three hours

export function computeWellbeing(
  indicators: BasicIndicator[],
  logs: BasicLog[],
  stateEntries: StateLogEntry[],
  now: Date = new Date(),
): Wellbeing {
  const needs = indicators.map((ind) => computeNeed(ind, logs, now));
  const scored = needs.filter((n): n is Need & { score: number; tone: Tone } => n.score !== null);

  const lows = scored.filter((n) => n.tone === 'low').sort((a, b) => a.score - b.score);
  const goods = scored
    .filter((n) => n.tone === 'good')
    .sort((a, b) => (a.minutesSince ?? 0) - (b.minutesSince ?? 0));

  const statuses: Status[] = [];
  const headlineGood: string[] = [];
  const headlineLow: string[] = [];

  // The most recent window-of-tolerance check-in, while it is still recent.
  let checkin: StateLogEntry | null = null;
  for (const e of stateEntries) {
    if (!e.zone) continue;
    const t = new Date(e.loggedAt).getTime();
    if (!checkin || t > new Date(checkin.loggedAt).getTime()) checkin = e;
  }
  const checkinAge = checkin ? Math.max(0, (now.getTime() - new Date(checkin.loggedAt).getTime()) / 60000) : Infinity;
  const activeCheckin = checkin && checkinAge <= CHECKIN_WINDOW_MIN ? checkin : null;
  const because = activeCheckin?.reasons.length ? ` · ${activeCheckin.reasons.slice(0, 2).join(', ')}` : '';

  if (activeCheckin && activeCheckin.zone !== 'window') {
    const hyper = activeCheckin.zone === 'hyper';
    statuses.push({
      key: 'checkin',
      tone: 'low',
      title: hyper ? 'Revved up' : 'Shut down',
      detail: `Checked in ${formatAgo(checkinAge)}${because}`,
      minutesLeft: null,
      kind: 'checkin',
    });
    headlineLow.push(hyper ? 'revved up' : 'shut down');
  }
  for (const n of lows) {
    statuses.push({
      key: n.id,
      tone: 'low',
      title: n.copy.lowTitle,
      detail: `${n.copy.did} ${formatAgo(n.minutesSince ?? 0)}`,
      minutesLeft: null,
      indicator: n.indicator,
      kind: 'need',
    });
    headlineLow.push(n.copy.lowWord);
  }
  if (activeCheckin && activeCheckin.zone === 'window') {
    statuses.push({
      key: 'checkin',
      tone: 'good',
      title: 'In your window',
      detail: `Checked in ${formatAgo(checkinAge)}${because}`,
      minutesLeft: CHECKIN_WINDOW_MIN - checkinAge,
      kind: 'checkin',
    });
    headlineGood.push('steady');
  }
  for (const n of goods) {
    statuses.push({
      key: n.id,
      tone: 'good',
      title: n.copy.goodTitle,
      detail: `${n.copy.did} ${formatAgo(n.minutesSince ?? 0)}`,
      minutesLeft: n.minutesLeft,
      indicator: n.indicator,
      kind: 'need',
    });
    headlineGood.push(n.copy.goodWord);
  }

  let overall: Tone | null = null;
  if (scored.length > 0) {
    const avg = scored.reduce((sum, n) => sum + n.score, 0) / scored.length;
    const lowCount = headlineLow.length;
    overall = lowCount >= 3 || avg < 45 ? 'low' : lowCount > 0 || avg < GOOD_AT ? 'ok' : 'good';
  }

  // What helps: the check-in first if it says dysregulated, then the lowest
  // needs. Sleep can only be fixed at night, so it is offered late only.
  const suggestions: Suggestion[] = [];
  if (activeCheckin && activeCheckin.zone !== 'window') {
    suggestions.push({
      key: 'regulate',
      title: 'Pick a reset',
      reason: activeCheckin.zone === 'hyper' ? 'Revved up' : 'Shut down',
      goTo: 'regulate',
    });
  }
  const hour = now.getHours();
  const night = hour >= 21 || hour < 4;
  const candidates = [
    ...scored.filter((n) => n.tone !== 'good').sort((a, b) => a.score - b.score),
    ...needs.filter((n) => n.score === null),
  ];
  for (const n of candidates) {
    if (suggestions.length >= 3) break;
    const preset = n.indicator.preset;
    if (preset === 'sleep' && !night) continue;
    const reason = n.score === null ? 'Not logged yet' : n.tone === 'low' ? n.copy.lowTitle : `${n.label} is dipping`;
    suggestions.push({
      key: n.id,
      title: n.copy.action,
      reason,
      indicator: n.indicator,
      gain: n.gain,
      ...(preset === 'destress' ? { goTo: 'breathe' as const } : {}),
    });
  }

  return {
    needs,
    statuses,
    overall,
    headline: { good: headlineGood.slice(0, 2), low: headlineLow.slice(0, 2) },
    suggestions,
  };
}
