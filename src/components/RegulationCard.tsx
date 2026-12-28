import { useEffect, useMemo, useState } from 'react';
import {
  REGULATED_AT,
  type RegulationAction,
  type RegulationZone,
  type ResetActivity,
  type StateLogEntry,
} from '../types';
import { latestScored, optionsFor, pendingAction, scoreTone, scoreWord, zoneForScore, type ScoreTone } from '../utils/regulation';
import { formatAgo } from '../utils/wellbeing';

interface Props {
  todaysEntries: StateLogEntry[];
  actions: RegulationAction[];
  resets: ResetActivity[];
  recentReasons: string[];
  onCheckIn: (input: { zone: RegulationZone; score: number; reasons: string[] }) => StateLogEntry;
  onStartAction: (label: string, from: StateLogEntry) => void;
  onRateAction: (id: string, score: number, zone: RegulationZone) => void;
  onSkipAction: (id: string) => void;
  onDeleteEntry: (id: string) => void;
  onOpenEvidence: () => void;
}

const TONE_TEXT: Record<ScoreTone, string> = {
  good: 'text-green-600 dark:text-green-400',
  ok: 'text-amber-600 dark:text-amber-400',
  low: 'text-red-600 dark:text-red-400',
};
const TONE_FILL: Record<ScoreTone, string> = {
  good: 'fill-green-500',
  ok: 'fill-amber-400',
  low: 'fill-red-400',
};

const ZONE_WORD: Record<RegulationZone, string> = { hyper: 'revved up', hypo: 'shut down', window: 'in your window' };

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// The slider and, below the window, which way you're off. Shared by the
// check-in and by the "how are you now?" rating after an action.
function ScoreInput({
  start,
  saveLabel,
  withTags,
  recentReasons,
  onSave,
  secondary,
}: {
  start: number;
  saveLabel: string;
  withTags: boolean;
  recentReasons: string[];
  onSave: (score: number, zone: RegulationZone, reasons: string[]) => void;
  secondary?: { label: string; onClick: () => void };
}) {
  const [score, setScore] = useState(start);
  const [direction, setDirection] = useState<'hyper' | 'hypo' | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [tagsOpen, setTagsOpen] = useState(false);

  const low = score < REGULATED_AT;
  const zone = zoneForScore(score, direction);
  const tone = scoreTone(score);

  const addTag = (raw: string) => {
    const t = raw.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags((prev) => [...prev, t]);
    setTagDraft('');
  };

  const chip = (active: boolean) =>
    `px-3 py-1.5 text-[13px] font-semibold rounded-full border transition-colors ${
      active
        ? 'bg-gray-900 text-white border-gray-900 dark:bg-gray-100 dark:text-gray-900 dark:border-gray-100'
        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
    }`;

  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className={`text-4xl font-bold tabular-nums leading-none ${TONE_TEXT[tone]}`}>{score}</span>
        <span className="text-[15px] font-semibold text-gray-700 dark:text-gray-200">{scoreWord(score)}</span>
      </div>
      <input
        type="range"
        min={1}
        max={100}
        value={score}
        onChange={(e) => setScore(Number(e.target.value))}
        aria-label="How regulated you feel, from 1 to 100"
        className="mt-3 w-full h-2 accent-accent-600 cursor-pointer"
      />
      <div className="mt-1 flex justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>1 · overwhelmed</span>
        <span>100 · peaceful, centered, present</span>
      </div>

      {low && (
        <div className="mt-3">
          <div className="text-[13px] text-gray-600 dark:text-gray-300 mb-1.5">Which way are you off?</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(direction === 'hyper')} aria-pressed={direction === 'hyper'} onClick={() => setDirection('hyper')}>
              Revved up <span className="font-normal opacity-70">· anxious, racing, on edge</span>
            </button>
            <button type="button" className={chip(direction === 'hypo')} aria-pressed={direction === 'hypo'} onClick={() => setDirection('hypo')}>
              Shut down <span className="font-normal opacity-70">· flat, foggy, numb</span>
            </button>
          </div>
        </div>
      )}

      {withTags && (
        <div className="mt-3">
          {!tagsOpen && tags.length === 0 ? (
            <button type="button" onClick={() => setTagsOpen(true)} className="text-[13px] font-medium text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
              + Add what's going on
            </button>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                {tags.map((t) => (
                  <button key={t} type="button" onClick={() => setTags((prev) => prev.filter((x) => x !== t))} className="px-2.5 py-1 text-[13px] rounded-full bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100" aria-label={`Remove ${t}`}>
                    {t} ×
                  </button>
                ))}
                <input
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTag(tagDraft);
                    }
                  }}
                  onBlur={() => addTag(tagDraft)}
                  placeholder="exam, bad sleep, good talk…"
                  aria-label="What's going on"
                  className="flex-1 min-w-[9rem] px-2.5 py-1 text-[13px] bg-transparent border border-gray-200 dark:border-gray-700 rounded-full text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-accent-500"
                />
              </div>
              {recentReasons.filter((r) => !tags.includes(r)).length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {recentReasons.filter((r) => !tags.includes(r)).slice(0, 6).map((r) => (
                    <button key={r} type="button" onClick={() => addTag(r)} className="px-2.5 py-1 text-xs rounded-full border border-dashed border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                      + {r}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          disabled={!zone}
          onClick={() => zone && onSave(score, zone, tagDraft.trim() ? [...tags, tagDraft.trim().toLowerCase()] : tags)}
          className="px-4 py-2 text-sm font-semibold text-white bg-accent-600 hover:bg-accent-700 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {saveLabel}
        </button>
        {secondary && (
          <button type="button" onClick={secondary.onClick} className="px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl">
            {secondary.label}
          </button>
        )}
        {low && !zone && <span className="text-[13px] text-gray-500 dark:text-gray-400">Pick which way first.</span>}
      </div>
    </div>
  );
}

// Today's scores as dots along the day, so the shape of the day is visible
// without opening anything.
function DayStrip({ entries }: { entries: (StateLogEntry & { score: number })[] }) {
  if (entries.length < 2) return null;
  const W = 120;
  const H = 36;
  const pts = entries
    .map((e) => {
      const d = new Date(e.loggedAt);
      return { x: ((d.getHours() * 60 + d.getMinutes()) / 1440) * W, y: H - 3 - (e.score / 100) * (H - 6), score: e.score };
    })
    .sort((a, b) => a.x - b.x);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="flex-shrink-0" role="img" aria-label={`Today's ${entries.length} check-ins`}>
      <line x1={0} x2={W} y1={H - 3 - (REGULATED_AT / 100) * (H - 6)} y2={H - 3 - (REGULATED_AT / 100) * (H - 6)} strokeDasharray="2 3" className="stroke-gray-300 dark:stroke-gray-600" />
      <polyline points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="none" strokeWidth={1.5} className="stroke-gray-400 dark:stroke-gray-500" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} className={TONE_FILL[scoreTone(p.score)]} />
      ))}
    </svg>
  );
}

// The top of Today. One number for how regulated you feel, a slider to set
// it, and — when the number is low — the actions most likely to help, with a
// second rating afterwards so each action's effect is measured.
export default function RegulationCard({
  todaysEntries,
  actions,
  resets,
  recentReasons,
  onCheckIn,
  onStartAction,
  onRateAction,
  onSkipAction,
  onDeleteEntry,
  onOpenEvidence,
}: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  // The form is open until the first check-in of the day; after that it
  // sits behind a button so the score is what you see.
  const [formOpen, setFormOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const [showAllOptions, setShowAllOptions] = useState(false);

  const todayScored = useMemo(
    () => todaysEntries.filter((e): e is StateLogEntry & { score: number } => typeof e.score === 'number'),
    [todaysEntries],
  );
  const latest = useMemo(() => latestScored(todaysEntries), [todaysEntries]);
  const pending = useMemo(() => pendingAction(actions, now), [actions, now]);
  const latestAge = latest ? Math.max(0, (now - new Date(latest.loggedAt).getTime()) / 60000) : null;

  // The most recent action that has both ratings, if it finished today.
  const lastResult = useMemo(() => {
    let best: RegulationAction | null = null;
    for (const a of actions) {
      if (a.afterScore === undefined || !a.afterAt) continue;
      if (!best || a.afterAt > (best.afterAt ?? '')) best = a;
    }
    return best && latest && best.afterAt === latest.loggedAt ? best : null;
  }, [actions, latest]);

  const offerActions =
    !pending && latest && latest.score < REGULATED_AT && (latest.zone === 'hyper' || latest.zone === 'hypo') && (latestAge ?? 0) <= 120;
  const options = useMemo(
    () => (offerActions && latest && (latest.zone === 'hyper' || latest.zone === 'hypo') ? optionsFor(latest.zone, resets, actions) : []),
    [offerActions, latest, resets, actions],
  );
  const shownOptions = showAllOptions ? options : options.slice(0, 4);

  const showForm = !pending && (formOpen || !latest);

  return (
    <section className="bg-white dark:bg-gray-900 ring-1 ring-gray-950/5 dark:ring-white/10 shadow-sm rounded-2xl overflow-hidden">
      <header className="px-5 pt-4 flex items-baseline justify-between gap-3">
        <h3 className="text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400">How regulated you feel</h3>
        <button onClick={onOpenEvidence} className="text-[13px] font-semibold text-accent-700 dark:text-accent-400 hover:underline">
          What works for you ›
        </button>
      </header>

      <div className="px-5 pt-3 pb-5 space-y-4">
        {latest && !showForm && !pending && (
          <div className="flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2">
                <span className={`text-5xl font-bold tabular-nums leading-none ${TONE_TEXT[scoreTone(latest.score)]}`}>{latest.score}</span>
                <span className="text-[15px] font-semibold text-gray-800 dark:text-gray-100">
                  {latest.score >= REGULATED_AT ? scoreWord(latest.score) : `${scoreWord(latest.score)}, ${ZONE_WORD[latest.zone ?? 'window']}`}
                </span>
              </div>
              <div className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">
                Checked in {formatAgo(latestAge ?? 0)}
                {latest.reasons.length > 0 && ` · ${latest.reasons.slice(0, 3).join(', ')}`}
              </div>
              {lastResult && (
                <div className="mt-1 text-[13px] font-medium text-gray-700 dark:text-gray-200">
                  {lastResult.label}: {lastResult.beforeScore} → {lastResult.afterScore}{' '}
                  <span className={(lastResult.afterScore ?? 0) >= lastResult.beforeScore ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                    ({(lastResult.afterScore ?? 0) - lastResult.beforeScore >= 0 ? '+' : ''}{(lastResult.afterScore ?? 0) - lastResult.beforeScore})
                  </span>
                </div>
              )}
            </div>
            <DayStrip entries={todayScored} />
          </div>
        )}

        {pending && (
          <div className="rounded-2xl bg-accent-50 dark:bg-accent-950/30 p-4">
            <div className="text-[15px] font-semibold text-gray-900 dark:text-gray-100">
              You started "{pending.label}" {formatAgo(Math.max(0, (now - new Date(pending.startedAt).getTime()) / 60000))}. How are you now?
            </div>
            <div className="text-[13px] text-gray-600 dark:text-gray-300 mb-3">
              You were at {pending.beforeScore}. Rating again is how the app learns what works for you.
            </div>
            <ScoreInput
              key={pending.id}
              start={pending.beforeScore}
              saveLabel="Save how I feel now"
              withTags={false}
              recentReasons={[]}
              onSave={(score, zone) => onRateAction(pending.id, score, zone)}
              secondary={{ label: 'Skip', onClick: () => onSkipAction(pending.id) }}
            />
          </div>
        )}

        {showForm && (
          <ScoreInput
            key={latest?.id ?? 'first'}
            start={latest?.score ?? 60}
            saveLabel="Check in"
            withTags
            recentReasons={recentReasons}
            onSave={(score, zone, reasons) => {
              onCheckIn({ zone, score, reasons });
              setFormOpen(false);
              setShowAllOptions(false);
            }}
            secondary={latest ? { label: 'Cancel', onClick: () => setFormOpen(false) } : undefined}
          />
        )}

        {offerActions && !showForm && latest && (
          <div>
            <div className="text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-2">
              Try one · best for you first
            </div>
            <ul className="space-y-2">
              {shownOptions.map((o) => (
                <li key={o.label}>
                  <button
                    onClick={() => onStartAction(o.label, latest)}
                    className="w-full flex items-center gap-3 text-left rounded-2xl px-3 py-2.5 bg-gray-50 dark:bg-gray-800/60 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-[0.99] transition"
                  >
                    {o.emoji && <span className="text-xl flex-shrink-0" aria-hidden>{o.emoji}</span>}
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-semibold text-gray-900 dark:text-gray-100">{o.label}</span>
                      {(o.how || o.minutes) && (
                        <span className="block text-[13px] text-gray-500 dark:text-gray-400 truncate">
                          {o.how}{o.how && o.minutes ? ' · ' : ''}{o.minutes ? `${o.minutes} min` : ''}
                        </span>
                      )}
                    </span>
                    <span className={`flex-shrink-0 text-[13px] font-semibold tabular-nums ${o.evidence ? 'text-green-700 dark:text-green-400' : 'text-gray-400 dark:text-gray-500'}`}>
                      {o.evidence ?? 'untested'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {options.length > 4 && (
                <button onClick={() => setShowAllOptions((v) => !v)} className="px-3 py-1.5 text-[13px] font-semibold rounded-full bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800">
                  {showAllOptions ? 'Show fewer' : `+${options.length - 4} more`}
                </button>
              )}
              <form
                className="flex-1 min-w-[12rem] flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (custom.trim()) {
                    onStartAction(custom, latest);
                    setCustom('');
                  }
                }}
              >
                <input
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  maxLength={60}
                  placeholder="Something else I'm doing…"
                  aria-label="Something else I'm doing"
                  className="flex-1 min-w-0 px-3 py-1.5 text-[13px] bg-transparent border border-gray-200 dark:border-gray-700 rounded-full text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-accent-500"
                />
                <button type="submit" disabled={!custom.trim()} className="px-3 py-1.5 text-[13px] font-semibold rounded-full bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 disabled:opacity-30">
                  Start
                </button>
              </form>
            </div>
          </div>
        )}

        {latest && !showForm && !pending && (
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setFormOpen(true)} className="px-4 py-2 text-sm font-semibold text-white bg-accent-600 hover:bg-accent-700 rounded-xl">
              Check in again
            </button>
            {todayScored.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Today's check-ins">
                {todayScored.slice(0, 6).map((e) => (
                  <li key={e.id} className="group flex items-center gap-1 pl-2.5 pr-1 py-1 text-xs rounded-full bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 tabular-nums">
                    {clock(e.loggedAt)} · <span className={`font-semibold ${TONE_TEXT[scoreTone(e.score)]}`}>{e.score}</span>
                    <button onClick={() => onDeleteEntry(e.id)} aria-label={`Delete the ${clock(e.loggedAt)} check-in`} className="w-5 h-5 rounded-full text-gray-400 hover:text-red-600 hover:bg-white dark:hover:bg-gray-900">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
