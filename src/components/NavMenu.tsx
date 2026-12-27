import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GROUP_ORDER,
  MAX_PINS,
  SCREENS,
  screenFor,
  searchScreens,
  type ActiveView,
  type Screen,
} from '../utils/navigation';

interface Props {
  activeView: ActiveView;
  pins: ActiveView[];
  recent: ActiveView[];
  badges: Partial<Record<ActiveView, number>>;
  onGo: (view: ActiveView) => void;
  onTogglePin: (view: ActiveView) => void;
  onClose: () => void;
}

// The one place every screen lives. Search at the top, recently opened
// screens under it, then everything in four plain groups. Pinning a screen
// puts it in the bar next to Today.
export default function NavMenu({ activeView, pins, recent, badges, onGo, onTogglePin, onClose }: Props) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Focus the search box where there is a keyboard. On a touch screen that
    // would raise the on-screen keyboard over the list people came to read.
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = useMemo(() => searchScreens(query), [query]);
  const searching = query.trim().length > 0;
  const current = screenFor(activeView)?.view;
  const recentScreens = recent
    .filter((v) => v !== current && !pins.includes(v))
    .map((v) => screenFor(v))
    .filter((s): s is Screen => !!s);
  const pinsFull = pins.length >= MAX_PINS;

  const go = (view: ActiveView) => {
    onGo(view);
    onClose();
  };

  const row = (s: Screen) => {
    const pinned = pins.includes(s.view);
    const active = s.view === current;
    const badge = badges[s.view] ?? 0;
    return (
      <li key={s.view} className="flex items-stretch">
        <button
          onClick={() => go(s.view)}
          aria-current={active ? 'page' : undefined}
          className={`flex-1 min-w-0 text-left rounded-xl px-3 py-2 transition-colors ${
            active ? 'bg-accent-50 dark:bg-accent-950/40' : 'hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <span className={`text-[15px] font-semibold ${active ? 'text-accent-800 dark:text-accent-200' : 'text-gray-900 dark:text-gray-100'}`}>
              {s.label}
            </span>
            {badge > 0 && (
              <span className="min-w-5 h-5 px-1.5 text-xs font-bold bg-amber-500 text-white rounded-full flex items-center justify-center tabular-nums">
                {badge}
              </span>
            )}
          </span>
          <span className="block text-[13px] leading-snug text-gray-500 dark:text-gray-400">{s.desc}</span>
        </button>
        <button
          onClick={() => onTogglePin(s.view)}
          disabled={!pinned && pinsFull}
          aria-pressed={pinned}
          aria-label={pinned ? `Unpin ${s.label} from the bar` : `Pin ${s.label} to the bar`}
          title={pinned ? 'Unpin from the bar' : pinsFull ? `${MAX_PINS} pinned already. Unpin one first.` : 'Pin to the bar'}
          className={`flex-shrink-0 w-10 flex items-center justify-center rounded-xl transition-colors disabled:opacity-25 ${
            pinned
              ? 'text-accent-600 dark:text-accent-400'
              : 'text-gray-300 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 3.5 h 6 l -1 6 l 3.5 3.5 v 1.5 h -11 v -1.5 l 3.5 -3.5 z" />
            <path d="M12 14.5 v 6" />
          </svg>
        </button>
      </li>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-start justify-center bg-black/40 sm:pt-16 sm:px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="All screens"
        className="w-full sm:max-w-2xl max-h-[88vh] sm:max-h-[80vh] flex flex-col bg-white dark:bg-gray-900 rounded-t-2xl sm:rounded-2xl shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searching && results[0]) go(results[0].view);
            }}
            placeholder="Go to…"
            aria-label="Search screens"
            className="flex-1 min-w-0 px-3 py-2 text-base bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
          <button
            onClick={onClose}
            className="px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {searching ? (
            results.length > 0 ? (
              <ul className="space-y-0.5">{results.map(row)}</ul>
            ) : (
              <p className="px-3 py-6 text-sm text-gray-500 dark:text-gray-400">Nothing matches "{query.trim()}".</p>
            )
          ) : (
            <>
              <button
                onClick={() => go('today')}
                aria-current={activeView === 'today' ? 'page' : undefined}
                className={`w-full text-left rounded-xl px-3 py-2 mb-2 ${
                  activeView === 'today' ? 'bg-accent-50 dark:bg-accent-950/40' : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <span className="block text-[15px] font-semibold text-gray-900 dark:text-gray-100">Today</span>
                <span className="block text-[13px] text-gray-500 dark:text-gray-400">Home: your plan, your day, how you feel</span>
              </button>

              {recentScreens.length > 0 && (
                <div className="mb-3 px-3">
                  <div className="text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1.5">Recent</div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentScreens.map((s) => (
                      <button
                        key={s.view}
                        onClick={() => go(s.view)}
                        className="px-3 py-1.5 text-sm font-medium rounded-full border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                {GROUP_ORDER.map((group) => (
                  <section key={group}>
                    <h3 className="px-3 text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 mb-1">{group}</h3>
                    <ul className="space-y-0.5">{SCREENS.filter((s) => s.group === group).map(row)}</ul>
                  </section>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
          Pin up to {MAX_PINS} screens to keep them in the bar next to Today.
          <span className="hidden sm:inline"> Press ⌘K or Ctrl+K to open this from anywhere.</span>
        </div>
      </div>
    </div>
  );
}
