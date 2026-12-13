import { useCallback, useEffect, useMemo, useState } from 'react';
import { useVoiceDictation } from '../hooks/useVoiceDictation';
import {
  DUMP_CATEGORIES,
  CATEGORY_LABEL,
  CATEGORY_CHIP,
} from '../utils/brainDumpCategories';
import type { DumpCandidate, DumpCategory } from '../utils/brainDumpCategories';

// Say everything on your mind; get back a list of separate tasks, filed.
//
// The text box is the centre of it rather than the microphone. Firefox has
// no built-in speech recognition, while system dictation — Wispr Flow, the
// iOS keyboard mic — types into any focused field in any browser. So the box
// always works, and the in-browser mic is an extra where the browser has one.
//
// Nothing is kept until it has been looked at. The AI's split is shown first,
// editable, and only what survives goes to the Hold. And the words you said
// are never thrown away on a failure: a three-minute ramble lost to a network
// blip is the fastest way to stop anyone doing this twice.

const DRAFT_KEY = 'setatime_braindump_draft';

function readDraft(): string {
  try {
    return localStorage.getItem(DRAFT_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeDraft(text: string) {
  try {
    if (text) localStorage.setItem(DRAFT_KEY, text);
    else localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Private windows and blocked storage: the draft just doesn't survive a
    // reload, which is the behaviour there was before.
  }
}

type Phase = 'compose' | 'sorting' | 'review' | 'done';

export default function BrainDumpCard({
  onSplit,
  onKeep,
  onOpenHold,
}: {
  onSplit: (text: string) => Promise<DumpCandidate[]>;
  onKeep: (items: DumpCandidate[]) => number;
  onOpenHold?: () => void;
}) {
  const [text, setText] = useState(readDraft);
  const [interim, setInterim] = useState('');
  const [phase, setPhase] = useState<Phase>('compose');
  const [items, setItems] = useState<DumpCandidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [kept, setKept] = useState(0);

  useEffect(() => writeDraft(text), [text]);

  const append = useCallback((spoken: string) => {
    const piece = spoken.trim();
    if (!piece) return;
    setText((prev) => (prev && !/\s$/.test(prev) ? `${prev} ${piece}` : `${prev}${piece}`));
  }, []);

  const { isSupported, isListening, error: micError, toggle, stop } = useVoiceDictation(append, {
    onInterim: setInterim,
  });

  const sort = async () => {
    const body = text.trim();
    if (!body) return;
    stop();
    setError(null);
    setPhase('sorting');
    try {
      const result = await onSplit(body);
      setItems(result);
      setPhase('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sort that. Your text is kept.');
      setPhase('compose');
    }
  };

  const keep = () => {
    const count = onKeep(items);
    setKept(count);
    setItems([]);
    setText('');
    setPhase('done');
  };

  const grouped = useMemo(
    () =>
      DUMP_CATEGORIES.map((cat) => ({
        cat,
        rows: items.map((item, index) => ({ item, index })).filter((r) => r.item.category === cat),
      })).filter((g) => g.rows.length > 0),
    [items]
  );

  const edit = (index: number, patch: Partial<DumpCandidate>) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  const drop = (index: number) => setItems((prev) => prev.filter((_, i) => i !== index));
  const keepable = items.filter((i) => i.label.trim()).length;

  return (
    <section className="bg-white dark:bg-gray-900 ring-1 ring-gray-950/5 dark:ring-white/10 shadow-sm rounded-2xl px-5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">Brain dump</h3>
        {phase === 'compose' && text && (
          <span className="text-xs text-gray-400 dark:text-gray-500">draft kept</span>
        )}
      </div>

      {(phase === 'compose' || phase === 'sorting') && (
        <>
          <p className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug mt-0.5">
            Say or type everything on your mind, in any order. It gets split
            into separate tasks and filed — you check them before they're kept.
          </p>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            disabled={phase === 'sorting'}
            aria-label="Brain dump"
            placeholder="I need to email Dr Patel about shadowing by Friday, review the cardio lecture before the quiz, call the pharmacy…"
            className="mt-2 w-full resize-y px-3 py-2 text-[13px] leading-relaxed rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500 dark:focus:ring-accent-400 disabled:opacity-60"
          />

          {interim && (
            <p className="mt-1 text-[12px] italic text-gray-400 dark:text-gray-500 leading-snug" aria-live="polite">
              {interim}…
            </p>
          )}

          {(error || micError) && (
            <p role="alert" className="mt-1.5 text-[13px] text-rose-600 dark:text-rose-400 leading-snug">
              {error || micError}
            </p>
          )}

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            {isSupported ? (
              <button
                type="button"
                onClick={toggle}
                disabled={phase === 'sorting'}
                aria-pressed={isListening}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold rounded-lg border transition-colors disabled:opacity-40 ${
                  isListening
                    ? 'border-rose-400 text-rose-700 bg-rose-50 dark:border-rose-600 dark:text-rose-300 dark:bg-rose-950/50'
                    : 'border-gray-200 text-gray-700 bg-white hover:border-accent-400 dark:border-gray-700 dark:text-gray-200 dark:bg-gray-900 dark:hover:border-accent-500'
                }`}
              >
                <span
                  aria-hidden
                  className={`w-2 h-2 rounded-full ${isListening ? 'bg-rose-500 animate-pulse' : 'bg-gray-400 dark:bg-gray-500'}`}
                />
                {isListening ? 'Stop' : 'Talk'}
              </button>
            ) : (
              <span className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug">
                No built-in mic in this browser — hold your Wispr Flow key, or
                tap your keyboard's mic, with the box selected.
              </span>
            )}

            <button
              type="button"
              onClick={sort}
              disabled={!text.trim() || phase === 'sorting'}
              className="ml-auto px-3 py-1.5 text-[12px] font-semibold rounded-lg bg-accent-600 text-white hover:bg-accent-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {phase === 'sorting' ? 'Sorting…' : 'Sort into tasks'}
            </button>
          </div>
        </>
      )}

      {phase === 'review' && (
        <div className="mt-2">
          {items.length === 0 ? (
            <p className="text-[12px] text-gray-500 dark:text-gray-400 leading-relaxed">
              Nothing in that read as a task — which is a fine outcome for a
              brain dump. Your words are still there if you want to add more.
            </p>
          ) : (
            <p className="text-[13px] text-gray-500 dark:text-gray-400 leading-snug">
              {items.length} task{items.length === 1 ? '' : 's'}. Fix anything
              that's off — the wording, the category — or remove it.
            </p>
          )}

          <div className="mt-2 space-y-3">
            {grouped.map(({ cat, rows }) => (
              <div key={cat}>
                <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider ${CATEGORY_CHIP[cat]}`}>
                  {CATEGORY_LABEL[cat]}
                </span>
                <ul className="mt-1 space-y-1">
                  {rows.map(({ item, index }) => (
                    <li key={index} className="flex items-center gap-1.5">
                      <input
                        value={item.label}
                        onChange={(e) => edit(index, { label: e.target.value })}
                        aria-label="Task"
                        className="flex-1 min-w-0 px-2 py-1 text-[13px] rounded-lg border border-transparent bg-transparent text-gray-900 dark:text-gray-100 hover:border-gray-200 dark:hover:border-gray-700 focus:border-gray-300 dark:focus:border-gray-600 focus:bg-white dark:focus:bg-gray-800 focus:outline-none"
                      />
                      <select
                        value={item.category}
                        onChange={(e) => edit(index, { category: e.target.value as DumpCategory })}
                        aria-label="Category"
                        className="shrink-0 px-1.5 py-1 text-[13px] rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
                      >
                        {DUMP_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {CATEGORY_LABEL[c]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => drop(index)}
                        aria-label={`Remove ${item.label}`}
                        className="shrink-0 w-6 h-6 rounded-md text-gray-400 dark:text-gray-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setPhase('compose')}
              className="px-2.5 py-1.5 text-[12px] font-semibold rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-accent-400 dark:hover:border-accent-500"
            >
              Back to the text
            </button>
            <button
              type="button"
              onClick={keep}
              disabled={keepable === 0}
              className="ml-auto px-3 py-1.5 text-[12px] font-semibold rounded-lg bg-accent-600 text-white hover:bg-accent-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {`Keep ${keepable} task${keepable === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="mt-2 flex items-center gap-3 flex-wrap">
          <p className="text-[12px] text-emerald-700 dark:text-emerald-300">
            {kept} task{kept === 1 ? '' : 's'} added to the Hold.
          </p>
          {onOpenHold && (
            <button
              type="button"
              onClick={onOpenHold}
              className="text-[13px] uppercase tracking-wider font-bold text-accent-600 dark:text-accent-400 hover:underline"
            >
              Open the Hold
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('compose')}
            className="ml-auto text-[13px] uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400 hover:text-accent-600 dark:hover:text-accent-400"
          >
            Dump more
          </button>
        </div>
      )}
    </section>
  );
}
