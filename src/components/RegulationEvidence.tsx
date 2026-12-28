import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  REGULATED_AT,
  type BasicIndicator,
  type BasicLog,
  type RegulationAction,
  type RegulationInsights,
  type StateLogEntry,
} from '../types';
import {
  HELPED_LIFT,
  MIN_MEASURED,
  actionStats,
  dailySeries,
  evidenceForAI,
  overview,
  patterns as findPatterns,
  scoreTone,
  type ActionStat,
} from '../utils/regulation';
import { getAuthHashAsync } from '../services/syncService';

const AI_API_URL = import.meta.env.VITE_AI_API_URL || '/api/ai-breakdown';
const MIN_FOR_AI = 5;         // check-ins before the AI has anything to read
const AUTO_REFRESH_AT = 10;   // check-ins before it refreshes on its own
const WEEK_MS = 7 * 86400000;

interface Props {
  entries: StateLogEntry[];
  actions: RegulationAction[];
  indicators: BasicIndicator[];
  logs: BasicLog[];
  insights?: RegulationInsights;
  onSaveInsights: (insights: RegulationInsights) => void;
  onDeleteAction: (id: string) => void;
}

const card = 'bg-white dark:bg-gray-900 ring-1 ring-gray-950/5 dark:ring-white/10 shadow-sm rounded-2xl p-5';
const eyebrow = 'text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400';
const signed = (n: number) => `${n >= 0 ? '+' : ''}${Math.round(n)}`;
const DOT = { good: 'fill-green-500', ok: 'fill-amber-400', low: 'fill-red-400' } as const;

function Timeline({ entries, now }: { entries: StateLogEntry[]; now: number }) {
  const days = useMemo(() => dailySeries(entries, now, 14), [entries, now]);
  const W = 560;
  const H = 150;
  const PAD = { l: 26, r: 6, t: 8, b: 22 };
  const x = (i: number) => PAD.l + ((W - PAD.l - PAD.r) * (i + 0.5)) / days.length;
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / 100);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Average score for each of the last 14 days">
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-gray-100 dark:stroke-gray-800" />
          <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" fontSize={11} className="fill-gray-400 dark:fill-gray-500">{v}</text>
        </g>
      ))}
      <line x1={PAD.l} x2={W - PAD.r} y1={y(REGULATED_AT)} y2={y(REGULATED_AT)} strokeDasharray="3 4" className="stroke-green-500/60" />
      {days.map((d, i) => (
        <g key={d.day}>
          {d.avg !== null && d.min !== null && d.max !== null && (
            <>
              {d.max > d.min && (
                <line x1={x(i)} x2={x(i)} y1={y(d.max)} y2={y(d.min)} strokeWidth={6} strokeLinecap="round" className="stroke-gray-200 dark:stroke-gray-700" />
              )}
              <circle cx={x(i)} cy={y(d.avg)} r={5} className={DOT[scoreTone(d.avg)]}>
                <title>{`${d.label} ${d.day}: average ${d.avg} across ${d.n} ${d.n === 1 ? 'check-in' : 'check-ins'}`}</title>
              </circle>
            </>
          )}
          {(i % 2 === 1 || i === days.length - 1) && (
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize={11} className="fill-gray-500 dark:fill-gray-400">
              {i === days.length - 1 ? 'Today' : d.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function ActionRow({ s }: { s: ActionStat }) {
  const split = [
    s.hyper.n > 0 ? `revved up ${signed(s.hyper.avgLift)} (${s.hyper.n})` : null,
    s.hypo.n > 0 ? `shut down ${signed(s.hypo.avgLift)} (${s.hypo.n})` : null,
  ].filter(Boolean);
  const helped = Math.round(s.helpedRate * s.measured);
  return (
    <li className="flex items-start gap-3 py-2.5">
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-semibold text-gray-900 dark:text-gray-100">{s.label}</div>
        <div className="text-[13px] text-gray-500 dark:text-gray-400">
          {s.measured > 0
            ? `Helped ${helped} of ${s.measured} ${s.measured === 1 ? 'time' : 'times'}${split.length ? ` · ${split.join(' · ')}` : ''}`
            : `Used ${s.uses} ${s.uses === 1 ? 'time' : 'times'}, not rated afterwards yet`}
        </div>
      </div>
      {s.measured > 0 && (
        <div className="flex-shrink-0 text-right">
          <div className={`text-lg font-bold tabular-nums leading-tight ${s.avgLift >= HELPED_LIFT ? 'text-green-700 dark:text-green-400' : s.avgLift < 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-300'}`}>
            {signed(s.avgLift)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">avg lift</div>
        </div>
      )}
    </li>
  );
}

// The evidence side of the regulation journal: how the score has moved, which
// actions lift it and by how much, what tends to go with better days, and an
// AI reading of all of that into routines worth keeping.
export default function RegulationEvidence({ entries, actions, indicators, logs, insights, onSaveInsights, onDeleteAction }: Props) {
  const [now] = useState(() => Date.now());
  const o = useMemo(() => overview(entries, now), [entries, now]);
  const stats = useMemo(() => actionStats(actions), [actions]);
  const pats = useMemo(() => findPatterns(entries, indicators, logs), [entries, indicators, logs]);
  const ranked = stats.filter((s) => !s.testing);
  const testing = stats.filter((s) => s.testing);
  const recent = useMemo(() => [...actions].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 12), [actions]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);
  const generate = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    setLoading(true);
    setError(null);
    try {
      const authHash = await getAuthHashAsync();
      const response = await fetch(AI_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'regulation-insights',
          evidence: evidenceForAI(entries, actions, indicators, logs, Date.now()),
          authHash,
        }),
      });
      if (!response.ok) throw new Error(`The AI couldn't be reached (HTTP ${response.status}).`);
      const data = await response.json();
      if (typeof data.summary !== 'string') throw new Error('The AI sent back something unreadable.');
      onSaveInsights({
        generatedAt: new Date().toISOString(),
        basedOn: o.count,
        summary: data.summary,
        patterns: Array.isArray(data.patterns) ? data.patterns : [],
        routines: Array.isArray(data.routines) ? data.routines : [],
        experiments: Array.isArray(data.experiments) ? data.experiments : [],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  }, [entries, actions, indicators, logs, o.count, onSaveInsights]);

  // Refresh on its own about once a week, once there is enough to read.
  const autoTried = useRef(false);
  useEffect(() => {
    if (autoTried.current || o.count < AUTO_REFRESH_AT) return;
    const age = insights ? now - new Date(insights.generatedAt).getTime() : Infinity;
    if (age < WEEK_MS) return;
    autoTried.current = true;
    const t = setTimeout(() => void generate(), 800);
    return () => clearTimeout(t);
  }, [o.count, insights, now, generate]);

  if (o.count === 0 && actions.length === 0) {
    return (
      <section className={card}>
        <h2 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">What works for you</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 leading-snug">
          Nothing to show yet. Check in on Today with the 1–100 slider. When you're low, pick an action and rate again afterwards; this page then ranks your actions by how much they actually lift your score.
        </p>
      </section>
    );
  }

  const trend = o.avg7 !== null && o.avgPrev7 !== null ? o.avg7 - o.avgPrev7 : null;

  return (
    <div className="space-y-5">
      <section className={card}>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <div className="text-3xl font-bold tabular-nums text-gray-900 dark:text-gray-100">{o.avg7 ?? '–'}</div>
            <div className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug">
              average, last 7 days{trend !== null && trend !== 0 ? ` (${signed(trend)} on the week before)` : ''}
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
              {o.regulatedShare7 === null ? '–' : `${Math.round(o.regulatedShare7 * 100)}%`}
            </div>
            <div className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug">of check-ins at {REGULATED_AT} or above</div>
          </div>
          <div>
            <div className="text-3xl font-bold tabular-nums text-gray-900 dark:text-gray-100">{o.count}</div>
            <div className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug">{o.count === 1 ? 'check-in' : 'check-ins'} so far</div>
          </div>
        </div>
        <div className="mt-4">
          <div className={`${eyebrow} mb-1`}>Last 14 days</div>
          <Timeline entries={entries} now={now} />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Each dot is a day's average; the bar behind it runs from that day's lowest to highest. The dashed line is {REGULATED_AT}.
          </p>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">What works for you</h2>
        <p className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug">
          Ranked by the average change in your score from before an action to after it. An action needs {MIN_MEASURED} rated uses to be ranked.
        </p>
        {ranked.length > 0 ? (
          <ol className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
            {ranked.map((s) => <ActionRow key={s.label} s={s} />)}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">No action has {MIN_MEASURED} rated uses yet.</p>
        )}
        {testing.length > 0 && (
          <>
            <div className={`${eyebrow} mt-4`}>Still testing</div>
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {testing.map((s) => <ActionRow key={s.label} s={s} />)}
            </ul>
          </>
        )}
      </section>

      <section className={card}>
        <h2 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">What goes with better days</h2>
        {pats.length > 0 ? (
          <ul className="mt-2 space-y-2.5">
            {pats.slice(0, 8).map((p) => (
              <li key={`${p.kind}:${p.title}`} className="flex items-baseline gap-3">
                <span className="flex-1 min-w-0 text-[15px] text-gray-800 dark:text-gray-100">
                  <span className="font-semibold">{p.title}:</span> you average {p.withAvg}, against {p.withoutAvg} for {p.withoutLabel}
                </span>
                <span className={`flex-shrink-0 text-[15px] font-bold tabular-nums ${p.diff > 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {signed(p.diff)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            No clear differences yet. These appear once there are a few check-ins on both kinds of day.
          </p>
        )}
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          These show what tends to go together in your logs. They don't prove one causes the other.
        </p>
      </section>

      <section className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">What your data says</h2>
            <p className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug">
              An AI reading of the numbers on this page, with routines to try. It is sent the totals, averages and your tags, and nothing else.
            </p>
          </div>
          <button
            onClick={() => void generate()}
            disabled={loading || o.count < MIN_FOR_AI}
            className="flex-shrink-0 px-3 py-1.5 text-sm font-semibold text-white bg-accent-600 hover:bg-accent-700 rounded-xl disabled:opacity-40"
          >
            {loading ? 'Reading…' : insights ? 'Refresh' : 'Read my data'}
          </button>
        </div>
        {o.count < MIN_FOR_AI && (
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            This needs at least {MIN_FOR_AI} check-ins. You have {o.count}.
          </p>
        )}
        {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
        {insights && (
          <div className="mt-4 space-y-4">
            <p className="text-[15px] leading-relaxed text-gray-800 dark:text-gray-100">{insights.summary}</p>
            {insights.routines.length > 0 && (
              <div>
                <div className={`${eyebrow} mb-1.5`}>Routines to build in</div>
                <ul className="space-y-2">
                  {insights.routines.map((r, i) => (
                    <li key={i} className="rounded-xl bg-accent-50 dark:bg-accent-950/30 px-3 py-2.5">
                      <div className="text-[15px] font-semibold text-gray-900 dark:text-gray-100">{r.when}: {r.action}</div>
                      {r.why && <div className="text-[13px] text-gray-600 dark:text-gray-300">{r.why}</div>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {insights.patterns.length > 0 && (
              <div>
                <div className={`${eyebrow} mb-1.5`}>Patterns</div>
                <ul className="space-y-1.5">
                  {insights.patterns.map((p, i) => (
                    <li key={i} className="text-[15px] text-gray-800 dark:text-gray-100">
                      <span className="font-semibold">{p.title}.</span> <span className="text-gray-600 dark:text-gray-300">{p.evidence}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {insights.experiments.length > 0 && (
              <div>
                <div className={`${eyebrow} mb-1.5`}>Worth testing next</div>
                <ul className="space-y-1.5">
                  {insights.experiments.map((x, i) => (
                    <li key={i} className="text-[15px] text-gray-800 dark:text-gray-100">
                      <span className="font-semibold">{x.action}.</span> <span className="text-gray-600 dark:text-gray-300">{x.why}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Written by AI from {insights.basedOn} check-ins on {new Date(insights.generatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}. It can be wrong; the numbers above are the source.
            </p>
          </div>
        )}
      </section>

      {recent.length > 0 && (
        <section className={card}>
          <h2 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">Action log</h2>
          <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
            {recent.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2">
                <span className="w-16 flex-shrink-0 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                  {new Date(a.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                </span>
                <span className="flex-1 min-w-0 truncate text-[15px] text-gray-800 dark:text-gray-100">{a.label}</span>
                <span className="flex-shrink-0 text-[13px] tabular-nums text-gray-600 dark:text-gray-300">
                  {a.afterScore !== undefined
                    ? `${a.beforeScore} → ${a.afterScore} (${signed(a.afterScore - a.beforeScore)})`
                    : `${a.beforeScore} → not rated`}
                </span>
                <button onClick={() => onDeleteAction(a.id)} aria-label={`Delete ${a.label} from the log`} className="w-7 h-7 flex-shrink-0 rounded-full text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-800">
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
