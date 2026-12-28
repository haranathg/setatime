import {
  REGULATED_AT,
  type BasicIndicator,
  type BasicLog,
  type RegulationAction,
  type RegulationZone,
  type ResetActivity,
  type StateLogEntry,
} from '../types';

// Everything the regulation journal derives from its two logs: check-ins
// (a 1–100 score with a time) and actions (something done to feel better,
// with the score before and after). All of it is computed at read time, so
// thresholds can change without touching stored data.

export const FOLLOW_UP_WINDOW_MIN = 180; // how long an action waits for its "after" rating
export const MIN_MEASURED = 3;           // measured uses before an action is ranked
export const HELPED_LIFT = 5;            // points of lift that count as "it helped"
const MIN_BUCKET = 3;                    // check-ins needed before a pattern is reported
const MIN_PATTERN_DIFF = 5;              // points apart before two averages count as different

export function scoreWord(score: number): string {
  if (score >= 80) return 'Peaceful and centered';
  if (score >= REGULATED_AT) return 'Steady';
  if (score >= 40) return 'Off balance';
  if (score >= 20) return 'Dysregulated';
  return 'Overwhelmed';
}

export type ScoreTone = 'good' | 'ok' | 'low';
export const scoreTone = (score: number): ScoreTone => (score >= REGULATED_AT ? 'good' : score >= 40 ? 'ok' : 'low');

/** The zone a check-in is filed under. Below the window the user says which way. */
export function zoneForScore(score: number, direction: 'hyper' | 'hypo' | null): RegulationZone | null {
  if (score >= REGULATED_AT) return 'window';
  return direction;
}

const minutesBetween = (a: string, b: number) => (b - new Date(a).getTime()) / 60000;

/** The action still waiting for its "after" rating, if any. */
export function pendingAction(actions: RegulationAction[], now: number): RegulationAction | null {
  let latest: RegulationAction | null = null;
  for (const a of actions) {
    if (a.afterScore !== undefined || a.skipped) continue;
    // The caller's clock ticks once a minute, so an action started since the
    // last tick is slightly in its future. That still counts as just started.
    const age = minutesBetween(a.startedAt, now);
    if (age > FOLLOW_UP_WINDOW_MIN) continue;
    if (!latest || a.startedAt > latest.startedAt) latest = a;
  }
  return latest;
}

export const scored = (entries: StateLogEntry[]) =>
  entries.filter((e): e is StateLogEntry & { score: number } => typeof e.score === 'number');

export function latestScored(entries: StateLogEntry[]): (StateLogEntry & { score: number }) | null {
  let latest: (StateLogEntry & { score: number }) | null = null;
  for (const e of scored(entries)) if (!latest || e.loggedAt > latest.loggedAt) latest = e;
  return latest;
}

// ---------- What works ----------

export interface DirectionStat {
  n: number;        // measured uses from this state
  avgLift: number;
}

export interface ActionStat {
  label: string;
  uses: number;       // every time it was started
  measured: number;   // times it has a before and an after
  avgLift: number;    // mean change in score across measured uses
  helpedRate: number; // share of measured uses that lifted the score by HELPED_LIFT or more
  rank: number;       // lift pulled toward zero when there are few uses, for ordering
  testing: boolean;   // fewer than MIN_MEASURED measured uses
  hyper: DirectionStat;
  hypo: DirectionStat;
  lastUsed: string;
}

const key = (label: string) => label.trim().toLowerCase();
// Two imaginary uses with no effect, so one lucky result can't top the list.
const shrink = (sum: number, n: number) => sum / (n + 2);
const round1 = (n: number) => Math.round(n * 10) / 10;

export function actionStats(actions: RegulationAction[]): ActionStat[] {
  const groups = new Map<string, RegulationAction[]>();
  for (const a of actions) {
    const k = key(a.label);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  const stats: ActionStat[] = [];
  for (const list of groups.values()) {
    const newest = list.reduce((x, y) => (y.startedAt > x.startedAt ? y : x));
    const done = list.filter((a) => a.afterScore !== undefined);
    const lifts = done.map((a) => (a.afterScore as number) - a.beforeScore);
    const sum = lifts.reduce((x, y) => x + y, 0);
    const dir = (zone: RegulationZone): DirectionStat => {
      const ls = done.filter((a) => a.zone === zone).map((a) => (a.afterScore as number) - a.beforeScore);
      return { n: ls.length, avgLift: ls.length ? round1(ls.reduce((x, y) => x + y, 0) / ls.length) : 0 };
    };
    stats.push({
      label: newest.label,
      uses: list.length,
      measured: done.length,
      avgLift: done.length ? round1(sum / done.length) : 0,
      helpedRate: done.length ? lifts.filter((l) => l >= HELPED_LIFT).length / done.length : 0,
      rank: shrink(sum, done.length),
      testing: done.length < MIN_MEASURED,
      hyper: dir('hyper'),
      hypo: dir('hypo'),
      lastUsed: newest.startedAt,
    });
  }
  // Ranked actions first, best first; then the ones still being tested.
  return stats.sort((a, b) => Number(a.testing) - Number(b.testing) || b.rank - a.rank || b.uses - a.uses);
}

export interface ActionOption {
  label: string;
  emoji?: string;
  how?: string;
  minutes?: number;
  evidence: string | null; // "+18 avg · 4 uses", or null when untested
}

/**
 * What to offer right now, best first: actions with evidence from this
 * state, then the user's own resets for this state that are untested, then
 * anything else they've logged before. Actions that have reliably made
 * things worse from this state are left out.
 */
export function optionsFor(
  zone: 'hyper' | 'hypo',
  resets: ResetActivity[],
  actions: RegulationAction[],
): ActionOption[] {
  const stats = actionStats(actions);
  const byKey = new Map(stats.map((s) => [key(s.label), s]));
  const wanted = zone === 'hyper' ? 'down' : 'up';
  const resetByKey = new Map(resets.map((r) => [key(r.label), r]));
  const seen = new Set<string>();
  const out: (ActionOption & { order: number })[] = [];

  const add = (label: string, order: number) => {
    const k = key(label);
    if (seen.has(k)) return;
    seen.add(k);
    const s = byKey.get(k);
    const d = s ? s[zone] : null;
    if (d && d.n >= MIN_MEASURED && d.avgLift < 0) return;
    const r = resetByKey.get(k);
    const evidence = d && d.n > 0
      ? `${d.avgLift >= 0 ? '+' : ''}${Math.round(d.avgLift)} avg · ${d.n} ${d.n === 1 ? 'use' : 'uses'}`
      : null;
    out.push({ label: r?.label ?? label, emoji: r?.emoji, how: r?.how, minutes: r?.minutes, evidence, order });
  };

  const proven = stats
    .filter((s) => s[zone].n > 0)
    .sort((a, b) => shrink(b[zone].avgLift * b[zone].n, b[zone].n) - shrink(a[zone].avgLift * a[zone].n, a[zone].n));
  // An action whose record so far is no lift, or a drop, goes below the
  // untested ones: an unknown is a better bet than a known miss.
  proven.forEach((s, i) => add(s.label, s[zone].avgLift > 0 ? i : 150 + i));
  resets.filter((r) => r.direction === wanted).forEach((r, i) => add(r.label, 100 + i));
  stats.filter((s) => s[zone].n === 0 && !resetByKey.has(key(s.label))).forEach((s, i) => add(s.label, 200 + i));

  return out
    .sort((a, b) => a.order - b.order)
    .map((o) => ({ label: o.label, emoji: o.emoji, how: o.how, minutes: o.minutes, evidence: o.evidence }));
}

// ---------- Patterns ----------

export interface Pattern {
  kind: 'basic' | 'time' | 'weekday';
  title: string;     // "Days you moved"
  withAvg: number;
  withoutAvg: number;
  withLabel: string; // "moved"
  withoutLabel: string;
  diff: number;      // withAvg - withoutAvg
  n: number;         // check-ins behind the smaller side
}

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const BASIC_WORDS: Record<string, [string, string]> = {
  meals: ['ate', 'no meal logged'],
  hydration: ['drank water', 'no water logged'],
  sleep: ['logged sleep the night before', 'no sleep logged'],
  shower: ['showered', 'no shower'],
  exercise: ['moved', 'no movement'],
  destress: ['took a breather', 'no breather'],
  social: ['connected with someone', 'no social time'],
  fun: ['had fun', 'no fun logged'],
};

/**
 * Compares average scores between two kinds of day or time. These are
 * patterns in the logs, not proof of cause: a good day makes exercise more
 * likely as much as exercise makes a good day.
 */
export function patterns(entries: StateLogEntry[], indicators: BasicIndicator[], logs: BasicLog[]): Pattern[] {
  const checkins = scored(entries);
  const out: Pattern[] = [];
  if (checkins.length < MIN_BUCKET * 2) return out;

  const byDay = new Map<string, number[]>();
  for (const e of checkins) {
    const k = dayKey(new Date(e.loggedAt));
    byDay.set(k, [...(byDay.get(k) ?? []), e.score]);
  }

  for (const ind of indicators) {
    const days = new Set<string>();
    for (const l of logs) {
      if (l.indicatorId !== ind.id) continue;
      const d = new Date(l.loggedAt);
      // Sleep is logged at bedtime, so it belongs to the day that follows.
      if (ind.preset === 'sleep' && d.getHours() >= 12) d.setDate(d.getDate() + 1);
      days.add(dayKey(d));
    }
    const withScores: number[] = [];
    const withoutScores: number[] = [];
    for (const [day, scores] of byDay) (days.has(day) ? withScores : withoutScores).push(...scores);
    if (withScores.length < MIN_BUCKET || withoutScores.length < MIN_BUCKET) continue;
    const diff = avg(withScores) - avg(withoutScores);
    if (Math.abs(diff) < MIN_PATTERN_DIFF) continue;
    const words = (ind.preset && BASIC_WORDS[ind.preset]) || [`logged ${ind.name.toLowerCase()}`, `no ${ind.name.toLowerCase()}`];
    out.push({
      kind: 'basic',
      title: `Days you ${words[0]}`,
      withAvg: Math.round(avg(withScores)),
      withoutAvg: Math.round(avg(withoutScores)),
      withLabel: words[0],
      withoutLabel: words[1],
      diff: Math.round(diff),
      n: Math.min(withScores.length, withoutScores.length),
    });
  }

  const PARTS: [string, (h: number) => boolean][] = [
    ['Mornings', (h) => h >= 5 && h < 12],
    ['Afternoons', (h) => h >= 12 && h < 17],
    ['Evenings', (h) => h >= 17 && h < 22],
    ['Late nights', (h) => h >= 22 || h < 5],
  ];
  for (const [name, test] of PARTS) {
    const inside = checkins.filter((e) => test(new Date(e.loggedAt).getHours())).map((e) => e.score);
    const outside = checkins.filter((e) => !test(new Date(e.loggedAt).getHours())).map((e) => e.score);
    if (inside.length < MIN_BUCKET || outside.length < MIN_BUCKET) continue;
    const diff = avg(inside) - avg(outside);
    if (Math.abs(diff) < MIN_PATTERN_DIFF) continue;
    out.push({
      kind: 'time',
      title: name,
      withAvg: Math.round(avg(inside)),
      withoutAvg: Math.round(avg(outside)),
      withLabel: name.toLowerCase(),
      withoutLabel: 'the rest of the day',
      diff: Math.round(diff),
      n: Math.min(inside.length, outside.length),
    });
  }

  return out.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}

// ---------- Overview and timeline ----------

export interface Overview {
  count: number;            // scored check-ins, all time
  avg7: number | null;      // last 7 days
  avgPrev7: number | null;  // the 7 days before that
  regulatedShare7: number | null; // share of last-7-day check-ins at or above REGULATED_AT
}

export function overview(entries: StateLogEntry[], now: number): Overview {
  const all = scored(entries);
  const DAY = 86400000;
  const within = (from: number, to: number) =>
    all.filter((e) => {
      const t = new Date(e.loggedAt).getTime();
      return t > now - from * DAY && t <= now - to * DAY;
    });
  const last = within(7, 0);
  const prev = within(14, 7);
  return {
    count: all.length,
    avg7: last.length ? Math.round(avg(last.map((e) => e.score))) : null,
    avgPrev7: prev.length ? Math.round(avg(prev.map((e) => e.score))) : null,
    regulatedShare7: last.length ? last.filter((e) => e.score >= REGULATED_AT).length / last.length : null,
  };
}

export interface DayPoint {
  day: string;      // YYYY-MM-DD
  label: string;    // "Mon"
  avg: number | null;
  min: number | null;
  max: number | null;
  n: number;
}

/** One point per day for the last `days` days, oldest first. */
export function dailySeries(entries: StateLogEntry[], now: number, days = 14): DayPoint[] {
  const byDay = new Map<string, number[]>();
  for (const e of scored(entries)) {
    const k = dayKey(new Date(e.loggedAt));
    byDay.set(k, [...(byDay.get(k) ?? []), e.score]);
  }
  const out: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const scores = byDay.get(dayKey(d)) ?? [];
    out.push({
      day: dayKey(d),
      label: d.toLocaleDateString([], { weekday: 'short' }),
      avg: scores.length ? Math.round(avg(scores)) : null,
      min: scores.length ? Math.min(...scores) : null,
      max: scores.length ? Math.max(...scores) : null,
      n: scores.length,
    });
  }
  return out;
}

/** The compact, already-computed evidence that is sent to the AI. */
export function evidenceForAI(
  entries: StateLogEntry[],
  actions: RegulationAction[],
  indicators: BasicIndicator[],
  logs: BasicLog[],
  now: number,
) {
  const o = overview(entries, now);
  const tagScores = new Map<string, number[]>();
  for (const e of scored(entries)) {
    for (const r of e.reasons) tagScores.set(r, [...(tagScores.get(r) ?? []), e.score]);
  }
  return {
    checkins: o.count,
    avgLast7Days: o.avg7,
    avgPrevious7Days: o.avgPrev7,
    shareRegulatedLast7Days: o.regulatedShare7 === null ? null : Math.round(o.regulatedShare7 * 100),
    actions: actionStats(actions).slice(0, 20).map((s) => ({
      action: s.label,
      timesUsed: s.uses,
      timesMeasured: s.measured,
      avgLift: s.avgLift,
      helpedPercent: Math.round(s.helpedRate * 100),
      whenRevvedUp: s.hyper,
      whenShutDown: s.hypo,
    })),
    patterns: patterns(entries, indicators, logs).slice(0, 12).map((p) => ({
      comparison: `${p.withLabel} vs ${p.withoutLabel}`,
      avgWith: p.withAvg,
      avgWithout: p.withoutAvg,
      checkinsBehindSmallerSide: p.n,
    })),
    tags: Array.from(tagScores.entries())
      .filter(([, xs]) => xs.length >= 2)
      .map(([tag, xs]) => ({ tag, timesTagged: xs.length, avgScore: Math.round(avg(xs)) }))
      .sort((a, b) => b.timesTagged - a.timesTagged)
      .slice(0, 15),
  };
}
