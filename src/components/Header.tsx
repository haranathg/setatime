import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSecretKey,
  setSecretKey,
  clearSecretKey,
  getSyncStatus,
  subscribeSyncStatus,
  forcePushLocal,
  retryCloudLoad,
  type SyncStatus,
} from '../services/syncService';
import NavMenu from './NavMenu';
import {
  loadPins,
  loadRecent,
  pushRecent,
  savePins,
  screenFor,
  MAX_PINS,
  type ActiveView,
} from '../utils/navigation';

export type { ActiveView };

interface HeaderProps {
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  syncing?: boolean;
  syncError?: string | null;
  onRefreshFromCloud?: () => void;
  onExportICal?: () => void;
  onImportCalendars?: () => void;
  /** How many calendars have been imported, for the button's subtitle. */
  calendarCount?: number;
  unscheduledCount?: number;
  inboxTriageCount?: number;
  blockCount?: number;
  // Active projects with no next action and no deadline in reach. Shown
  // as a badge so a stalled project is visible without opening the tab.
  stalledProjectCount?: number;
}

export default function Header({ activeView, onViewChange, syncing, syncError, onRefreshFromCloud, onExportICal, onImportCalendars, calendarCount = 0, inboxTriageCount = 0, blockCount = 0, stalledProjectCount = 0 }: HeaderProps) {
  const [showSync, setShowSync] = useState(false);
  const [key, setKey] = useState(getSecretKey());
  const [saved, setSaved] = useState(false);
  const isConnected = !!getSecretKey();

  // The write gate's own state. Worth its own line in the panel because
  // "Syncing automatically" was previously shown whenever no request had
  // failed — including while nothing was being sent up at all.
  const [gate, setGate] = useState<SyncStatus>(() => getSyncStatus());
  useEffect(() => subscribeSyncStatus(setGate), []);
  const [forcing, setForcing] = useState(false);
  const [forceError, setForceError] = useState<string | null>(null);

  const handleForcePush = async () => {
    const k = getSecretKey();
    if (!k || forcing) return;
    setForcing(true);
    setForceError(null);
    try {
      await forcePushLocal(k);
    } catch {
      setForceError('Still could not reach the cloud.');
    } finally {
      setForcing(false);
    }
  };

  const handleRetryLoad = async () => {
    const k = getSecretKey();
    if (!k || forcing) return;
    setForcing(true);
    setForceError(null);
    try {
      await retryCloudLoad(k);
    } catch {
      setForceError('Still could not reach the cloud.');
    } finally {
      setForcing(false);
    }
  };

  // Navigation: Today, the screens pinned to the bar, and one menu holding
  // everything. Pins and recents are per device.
  const [pins, setPins] = useState<ActiveView[]>(loadPins);
  const [menuOpen, setMenuOpen] = useState(false);
  const [recent, setRecent] = useState<ActiveView[]>(loadRecent);
  const recentRef = useRef(recent);
  useEffect(() => {
    // Recorded on every screen change, wherever it came from; read back into
    // state when the menu opens.
    recentRef.current = pushRecent(recentRef.current, activeView);
  }, [activeView]);
  const openMenu = useCallback(() => {
    setRecent(recentRef.current);
    setMenuOpen(true);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openMenu();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openMenu]);
  const togglePin = (view: ActiveView) => {
    setPins((prev) => {
      const next = prev.includes(view) ? prev.filter((v) => v !== view) : prev.length < MAX_PINS ? [...prev, view] : prev;
      savePins(next);
      return next;
    });
  };

  const current = screenFor(activeView);
  const badges: Partial<Record<ActiveView, number>> = { inbox: inboxTriageCount, projects: stalledProjectCount };
  const barViews: ActiveView[] = ['today', ...pins];
  const onBar = activeView === 'today' || (!!current && pins.includes(current.view));
  // Counts for screens that aren't on the bar surface on the menu button, so
  // a stalled project or untriaged task is never hidden behind it.
  const menuBadge = (['inbox', 'projects'] as const)
    .filter((v) => !pins.includes(v))
    .reduce((sum, v) => sum + (badges[v] ?? 0), 0);

  // Baked in at build time by the deploy workflow. Format: "<major>.<minor>.<build>"
  // where <major>.<minor> comes from package.json and <build> is the commit
  // count on main (auto-increments on every deploy). Falls back to "dev" for
  // local runs that don't set these.
  const appVersion = import.meta.env.VITE_APP_VERSION || 'dev';
  const buildSha = import.meta.env.VITE_BUILD_SHA || '';
  const buildTime = import.meta.env.VITE_BUILD_TIME || '';
  const versionTitle = buildTime
    ? `v${appVersion}${buildSha ? ` · ${buildSha}` : ''} · built ${buildTime}`
    : `Version ${appVersion}`;

  const handleSave = () => {
    if (key.trim().length < 4) return;
    setSecretKey(key.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    onRefreshFromCloud?.();
  };

  const handleDisconnect = () => {
    clearSecretKey();
    setKey('');
    setSaved(false);
  };

  return (
    <header className="flex flex-col border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 z-30">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-baseline gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            Set<span className="text-indigo-600 dark:text-indigo-400">A</span>Time
          </h1>
          <span
            className="text-[10px] font-mono text-gray-400 dark:text-gray-500 select-all"
            title={versionTitle}
          >
            v{appVersion}
          </span>
        </div>

        {/* Sync button */}
        <div className="relative flex-shrink-0">
          <button
            onClick={() => setShowSync(!showSync)}
            className={`p-2 rounded-lg transition-colors ${
              isConnected
                ? 'text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/40 dark:bg-green-950/40'
                : 'text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 dark:bg-gray-800'
            }`}
            title={isConnected ? 'Sync connected' : 'Set up sync'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a10 10 0 1 0 10 10" />
              <path d="M12 2v10l4.5 4.5" />
              {isConnected && <circle cx="20" cy="4" r="3" fill="currentColor" stroke="none" />}
            </svg>
            {syncing && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse" />
            )}
          </button>

          {showSync && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-lg p-4 z-50">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Cloud Sync</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Enter a secret key to sync your data across devices. Same key = same data.
              </p>
              <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Enter secret key (min 4 chars)"
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-2"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={key.trim().length < 4}
                  className="flex-1 px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {saved ? 'Connected!' : 'Connect'}
                </button>
                {isConnected && (
                  <button
                    onClick={handleDisconnect}
                    className="px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/40 dark:bg-red-950/40 transition-colors"
                  >
                    Disconnect
                  </button>
                )}
              </div>
              {syncError && (
                <p className="text-xs text-red-500 dark:text-red-400 mt-2">{syncError}</p>
              )}

              {/* The gate, in its own words. Until the cloud copy has been read
                  once, nothing is sent up — saying so is the difference between
                  a deliberate hold and a silent one. */}
              {isConnected && gate.state === 'blocked' && (
                <div className="mt-2 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900">
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    Couldn't read the cloud copy, so nothing is being sent up. Your
                    edits are safe on this device.
                  </p>
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={handleRetryLoad}
                      disabled={forcing}
                      className="flex-1 px-2 py-1 text-xs font-medium text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/60 disabled:opacity-50 transition-colors"
                    >
                      Try again
                    </button>
                    <button
                      onClick={handleForcePush}
                      disabled={forcing}
                      className="flex-1 px-2 py-1 text-xs font-medium text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/60 disabled:opacity-50 transition-colors"
                      title="Overwrites the cloud copy with what is on this device"
                    >
                      Push this device
                    </button>
                  </div>
                  {forceError && (
                    <p className="text-xs text-red-500 dark:text-red-400 mt-1.5">{forceError}</p>
                  )}
                </div>
              )}
              {isConnected && gate.state !== 'blocked' && gate.state !== 'ready' && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Reading the cloud copy before sending anything up…
                </p>
              )}
              {isConnected && gate.state === 'ready' && !syncError && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                  {gate.deferred ? 'Sending up your latest edit…' : 'Syncing automatically'}
                </p>
              )}

              {/* Calendar import — deliberately not gated on having blocks
                  already, since an empty week is when this matters most. */}
              {onImportCalendars && (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={() => { onImportCalendars(); setShowSync(false); }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                      <line x1="16" x2="16" y1="2" y2="6" />
                      <line x1="8" x2="8" y1="2" y2="6" />
                      <line x1="3" x2="21" y1="10" y2="10" />
                      <path d="M12 18v-6" />
                      <path d="m9 15 3 3 3-3" />
                    </svg>
                    Import calendars
                    {calendarCount > 0 && ` (${calendarCount})`}
                  </button>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 text-center">
                    Bring in your school, work and personal calendars from .ics files.
                  </p>
                </div>
              )}

              {/* iCal export */}
              {blockCount > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={() => { onExportICal?.(); setShowSync(false); }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-800 dark:bg-indigo-900/40 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                      <line x1="16" x2="16" y1="2" y2="6" />
                      <line x1="8" x2="8" y1="2" y2="6" />
                      <line x1="3" x2="21" y1="10" y2="10" />
                    </svg>
                    Export to iCal ({blockCount} events)
                  </button>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 text-center">
                    Downloads a .ics file — opens in Apple Calendar, Google Calendar, etc.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* One bar: Today, the pinned screens, and the menu of everything.
          When the current screen isn't on the bar, the menu button carries
          its name, so the bar always says where you are. */}
      <nav aria-label="Main" className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 mx-4 mb-2">
        {barViews.map((view) => {
          const label = view === 'today' ? 'Today' : screenFor(view)?.label ?? view;
          const active = view === 'today' ? activeView === 'today' : current?.view === view;
          const badge = badges[view] ?? 0;
          return (
            <button
              key={view}
              onClick={() => onViewChange(view)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex-1 min-w-0 truncate px-2 py-1.5 text-sm font-medium rounded-md transition-colors ${
                active
                  ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              {label}
              {badge > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 text-[10px] font-bold bg-amber-500 text-white rounded-full flex items-center justify-center tabular-nums">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          onClick={openMenu}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-label={onBar ? 'All screens' : `${current?.label ?? 'Menu'} — open all screens`}
          title="All screens (⌘K)"
          className={`relative flex-1 min-w-0 flex items-center justify-center gap-1.5 px-2 py-1.5 text-sm font-medium rounded-md transition-colors ${
            !onBar
              ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
              : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
          }`}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="flex-shrink-0" aria-hidden>
            <path d="M4 7 h 16 M4 12 h 16 M4 17 h 16" />
          </svg>
          <span className="truncate">{onBar ? 'All' : current?.label ?? 'All'}</span>
          {menuBadge > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 text-[10px] font-bold bg-amber-500 text-white rounded-full flex items-center justify-center tabular-nums">
              {menuBadge}
            </span>
          )}
        </button>
      </nav>

      {menuOpen && (
        <NavMenu
          activeView={activeView}
          pins={pins}
          recent={recent}
          badges={badges}
          onGo={onViewChange}
          onTogglePin={togglePin}
          onClose={closeMenu}
        />
      )}
    </header>
  );
}
