import { useEffect, useMemo, useState } from 'react';
import type { BasicIndicator, BasicLog, StateLogEntry } from '../types';
import { IndicatorIcon } from './IndicatorIcons';
import { computeWellbeing, formatLeft, type Need, type Status, type Suggestion, type Tone } from '../utils/wellbeing';

interface Props {
  indicators: BasicIndicator[]; // the ones active today
  logs: BasicLog[];
  stateEntries: StateLogEntry[];
  onLog: (indicatorId: string) => void;
  onOpenSettings: () => void;
  onBreathe: () => void;
  onRegulate: () => void;
}

// Soft tint behind each need's icon, so the grid can be read by color as
// well as by label. Custom indicators get the neutral one.
const TINTS: Record<string, string> = {
  meals:     'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
  hydration: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  sleep:     'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
  shower:    'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300',
  exercise:  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  destress:  'bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300',
  social:    'bg-pink-100 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300',
  fun:       'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
};
const NEUTRAL_TINT = 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300';
const tintFor = (ind?: BasicIndicator) => (ind?.preset && TINTS[ind.preset]) || NEUTRAL_TINT;

const BAR: Record<Tone, string> = {
  good: 'bg-green-500 dark:bg-green-400',
  ok: 'bg-amber-400',
  low: 'bg-red-400',
};

const FACE: Record<Tone | 'none', string> = {
  good: 'fill-green-400',
  ok: 'fill-amber-300',
  low: 'fill-red-300',
  none: 'fill-gray-200 dark:fill-gray-700',
};

function Face({ tone }: { tone: Tone | null }) {
  const mouth =
    tone === 'good' ? 'M15 27 Q 22 34 29 27' : tone === 'low' ? 'M15 30 Q 22 24 29 30' : 'M16 28.5 H 28';
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" className="flex-shrink-0" aria-hidden>
      <circle cx="22" cy="22" r="22" className={FACE[tone ?? 'none']} />
      <g className="stroke-gray-900/80" strokeWidth={3} strokeLinecap="round" fill="none">
        <path d="M16 15.5 v 4" />
        <path d="M28 15.5 v 4" />
        <path d={mouth} />
      </g>
    </svg>
  );
}

const joinWords = (words: string[]) => words.join(' and ');
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Headline({ good, low, anyLogged }: { good: string[]; low: string[]; anyLogged: boolean }) {
  const lowClass = 'text-red-600 dark:text-red-400';
  if (!anyLogged) return <>Tap a need below when you've met it</>;
  if (good.length > 0 && low.length > 0) {
    return (
      <>
        {capitalize(joinWords(good))}, but <span className={lowClass}>{joinWords(low)}</span>
      </>
    );
  }
  if (low.length > 0) return <span className={lowClass}>{capitalize(joinWords(low))}</span>;
  if (good.length > 0) return <>{capitalize(joinWords(good))}</>;
  return <>Doing okay</>;
}

function StatusRow({ status }: { status: Status }) {
  const good = status.tone === 'good';
  return (
    <li className="flex items-center gap-3">
      <span
        className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center border-[2.5px] ${
          good
            ? 'border-green-500 text-green-700 dark:border-green-400 dark:text-green-300'
            : 'border-red-400 text-red-600 dark:text-red-400'
        }`}
      >
        {status.indicator ? (
          <IndicatorIcon indicator={status.indicator} size={20} />
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 12 h 4 l 2.5 -6 l 4 12 l 2.5 -6 h 5" />
          </svg>
        )}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-semibold leading-tight text-gray-900 dark:text-gray-100">{status.title}</div>
        <div className="text-[13px] text-gray-500 dark:text-gray-400 truncate">{status.detail}</div>
      </div>
      {status.minutesLeft !== null && (
        <span className="flex-shrink-0 text-[13px] font-medium tabular-nums text-gray-500 dark:text-gray-400">
          {formatLeft(status.minutesLeft)}
        </span>
      )}
    </li>
  );
}

function Meter({ need, onLog }: { need: Need; onLog: () => void }) {
  const unknown = need.score === null;
  return (
    <button
      onClick={onLog}
      title={`${need.indicator.hint || need.indicator.name} — tap to log`}
      aria-label={`${need.label}: ${unknown ? 'not logged yet' : need.score}. Tap to log.`}
      className="group flex items-center gap-3 text-left rounded-xl p-1.5 -m-1.5 hover:bg-gray-50 dark:hover:bg-gray-800/60 active:scale-[0.98] transition"
    >
      <span className={`w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center ${tintFor(need.indicator)}`}>
        <IndicatorIcon indicator={need.indicator} size={20} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[15px] font-semibold text-gray-900 dark:text-gray-100 truncate">{need.label}</span>
          <span
            className={`text-[15px] font-semibold tabular-nums ${
              unknown
                ? 'text-gray-400 dark:text-gray-500'
                : need.tone === 'low'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {unknown ? '–' : need.score}
          </span>
        </span>
        <span className="mt-1.5 block h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
          {!unknown && (
            <span
              className={`block h-full rounded-full transition-all duration-500 ${BAR[need.tone ?? 'ok']}`}
              style={{ width: `${Math.max(4, need.score ?? 0)}%` }}
            />
          )}
        </span>
      </span>
    </button>
  );
}

function HelpRow({
  suggestion,
  primary,
  onLog,
  onGo,
}: {
  suggestion: Suggestion;
  primary: boolean;
  onLog: () => void;
  onGo: () => void;
}) {
  const canLog = suggestion.gain !== undefined;
  const icon = (
    <span className={`w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center ${tintFor(suggestion.indicator)}`}>
      {suggestion.indicator ? (
        <IndicatorIcon indicator={suggestion.indicator} size={20} />
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 12 h 4 l 2.5 -6 l 4 12 l 2.5 -6 h 5" />
        </svg>
      )}
    </span>
  );
  const text = (
    <span className="flex-1 min-w-0 text-left">
      <span className="block text-[15px] font-semibold leading-tight text-gray-900 dark:text-gray-100">{suggestion.title}</span>
      <span className="block text-[13px] text-gray-500 dark:text-gray-400 truncate">{suggestion.reason}</span>
    </span>
  );
  const shell = `flex items-center gap-3 rounded-2xl px-3 py-2.5 ${
    primary ? 'bg-red-50 dark:bg-red-950/30' : 'bg-gray-50 dark:bg-gray-800/60'
  }`;

  // A row that only links somewhere is one big button. A row that logs keeps
  // the log on its own button, with the link (if any) beside it.
  if (!canLog) {
    return (
      <li>
        <button onClick={onGo} className={`${shell} w-full hover:brightness-[0.98] active:scale-[0.99] transition`}>
          {icon}
          {text}
          <span className="text-gray-400 dark:text-gray-500 text-lg" aria-hidden>›</span>
        </button>
      </li>
    );
  }
  return (
    <li className={shell}>
      {icon}
      {text}
      {suggestion.goTo && (
        <button
          onClick={onGo}
          className="flex-shrink-0 px-2.5 py-1.5 text-[13px] font-semibold rounded-full text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-900"
        >
          Guide me
        </button>
      )}
      <button
        onClick={onLog}
        aria-label={`${suggestion.title}: log it, plus ${suggestion.gain}`}
        className="flex-shrink-0 px-3 py-1.5 text-[15px] font-bold tabular-nums rounded-full bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-950/60 dark:text-green-300 dark:hover:bg-green-900/60 active:scale-95 transition"
      >
        <span className="hidden min-[400px]:inline">Done </span>+{suggestion.gain}
      </button>
    </li>
  );
}

const VISIBLE_STATUSES = 3;

// The "how you feel" readout: one headline, the statuses behind it, a meter
// per need, and the few things that would help most. Tapping a meter logs
// that need, the same as tapping "Done" on a suggestion.
export default function HowYouFeel({ indicators, logs, stateEntries, onLog, onOpenSettings, onBreathe, onRegulate }: Props) {
  // Meters drain with time, so re-read the clock every minute.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const [showAll, setShowAll] = useState(false);

  const w = useMemo(() => computeWellbeing(indicators, logs, stateEntries, now), [indicators, logs, stateEntries, now]);
  const anyLogged = w.needs.some((n) => n.score !== null);
  const statuses = showAll ? w.statuses : w.statuses.slice(0, VISIBLE_STATUSES);
  const hidden = w.statuses.length - VISIBLE_STATUSES;

  return (
    <section className="bg-white dark:bg-gray-900 ring-1 ring-gray-950/5 dark:ring-white/10 shadow-sm rounded-2xl overflow-hidden">
      <header className="px-5 pt-4 flex items-center gap-3">
        <Face tone={w.overall} />
        <div className="flex-1 min-w-0">
          <div className="text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400">How you feel</div>
          <h3 className="text-[17px] font-semibold tracking-tight leading-snug text-gray-900 dark:text-gray-100">
            <Headline good={w.headline.good} low={w.headline.low} anyLogged={anyLogged} />
          </h3>
        </div>
        <button
          onClick={onOpenSettings}
          aria-label="Choose which needs to track"
          title="Choose which needs to track"
          className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden>
            <path d="M4 7 h 10 M18 7 h 2 M4 17 h 2 M10 17 h 10" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="8" cy="17" r="2" />
          </svg>
        </button>
      </header>

      {w.statuses.length > 0 && (
        <div className="px-5 pt-4">
          <ul className="space-y-3">
            {statuses.map((s) => (
              <StatusRow key={`${s.kind}:${s.key}`} status={s} />
            ))}
          </ul>
          {hidden > 0 && (
            <button
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              className="mt-3 w-full py-2 rounded-full bg-gray-50 dark:bg-gray-800/60 text-[13px] font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {showAll ? 'Show less' : `+${hidden} more`}
              <span className="ml-1.5 text-gray-400" aria-hidden>{showAll ? '⌃' : '⌄'}</span>
            </button>
          )}
        </div>
      )}

      <div className="px-5 pt-5 grid grid-cols-1 min-[400px]:grid-cols-2 gap-x-6 gap-y-4">
        {w.needs.map((n) => (
          <Meter key={n.id} need={n} onLog={() => onLog(n.id)} />
        ))}
      </div>

      {w.suggestions.length > 0 && (
        <div className="px-5 pt-6">
          <div className="text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-2">What helps</div>
          <ul className="space-y-2">
            {w.suggestions.map((s, i) => (
              <HelpRow
                key={s.key}
                suggestion={s}
                primary={i === 0 && w.overall === 'low'}
                onLog={() => s.indicator && onLog(s.indicator.id)}
                onGo={s.goTo === 'regulate' ? onRegulate : onBreathe}
              />
            ))}
          </ul>
        </div>
      )}
      <div className="h-5" />
    </section>
  );
}
