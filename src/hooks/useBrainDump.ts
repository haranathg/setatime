import { useState, useEffect, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { BrainDumpTask } from '../types';
import { getSecretKey, getAuthHashAsync, syncLoad, syncSave } from '../services/syncService';
import { loadState, saveState } from '../utils/storage';
import { isDumpCategory } from '../utils/brainDumpCategories';
import type { DumpCandidate } from '../utils/brainDumpCategories';

const AI_API_URL = import.meta.env.VITE_AI_API_URL || '/api/ai-breakdown';

/**
 * Ask the AI to split a dump into tasks, without keeping any of them.
 *
 * Throws with the server's own reason. The old caller threw a bare "AI
 * service unavailable" that nothing caught, so when the model behind it was
 * retired the button spun and then did nothing, for months, with no clue
 * as to why.
 */
export async function requestDumpSplit(text: string): Promise<DumpCandidate[]> {
  const authHash = await getAuthHashAsync();
  let response: Response;
  try {
    response = await fetch(AI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'brain-dump-extract', text, authHash }),
    });
  } catch {
    throw new Error('Could not reach the AI service. Check your connection; your text is kept.');
  }

  let data: { tasks?: unknown; error?: unknown } = {};
  try {
    data = await response.json();
  } catch {
    // a non-JSON error page; fall through to the status
  }
  if (!response.ok) {
    const reason = typeof data.error === 'string' && data.error ? data.error : `AI service error (${response.status})`;
    throw new Error(reason);
  }

  const raw = Array.isArray(data.tasks) ? data.tasks : [];
  return raw
    .map((t) => {
      const item = t as { label?: unknown; category?: unknown };
      return {
        label: typeof item.label === 'string' ? item.label.trim() : '',
        category: isDumpCategory(item.category) ? item.category : 'other',
      } as DumpCandidate;
    })
    .filter((t) => t.label);
}

export function useBrainDump() {
  const [unscheduledTasks, setUnscheduledTasks] = useState<BrainDumpTask[]>([]);
  const [schedulingTask, setSchedulingTask] = useState<BrainDumpTask | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load on mount
  useEffect(() => {
    const init = async () => {
      const local = loadState();
      setUnscheduledTasks(local.brainDump?.unscheduledTasks || []);
      setLoaded(true);

      // Merge from cloud if connected
      const key = getSecretKey();
      if (key) {
        try {
          const cloud = await syncLoad(key);
          if (cloud.brainDump?.unscheduledTasks) {
            const cloudMap = new Map(cloud.brainDump.unscheduledTasks.map((t) => [t.id, t]));
            const localTasks = local.brainDump?.unscheduledTasks || [];
            for (const t of localTasks) {
              if (!cloudMap.has(t.id)) cloudMap.set(t.id, t);
            }
            setUnscheduledTasks(Array.from(cloudMap.values()));
          }
        } catch {
          // Sync error handled elsewhere
        }
      }
    };
    init();
  }, []);

  // Save on change
  useEffect(() => {
    if (!loaded) return;
    const state = loadState();
    const updated = { ...state, brainDump: { unscheduledTasks } };
    saveState(updated);

    const key = getSecretKey();
    if (key) {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        try {
          await syncSave(key, updated);
        } catch {
          // handled elsewhere
        }
      }, 1500);
    }
  }, [unscheduledTasks, loaded]);

  // Split a dump and keep everything at once — the Calendar drawer's flow.
  // Errors propagate with the server's reason so the caller can show it.
  const extractTasks = useCallback(async (text: string): Promise<BrainDumpTask[]> => {
    setExtracting(true);
    try {
      const candidates = await requestDumpSplit(text);
      const stamp = new Date().toISOString();
      const tasks: BrainDumpTask[] = candidates.map((c) => ({
        id: uuidv4(),
        label: c.label,
        extractedAt: stamp,
        tags: [c.category],
      }));
      setUnscheduledTasks((prev) => [...prev, ...tasks]);
      return tasks;
    } finally {
      setExtracting(false);
    }
  }, []);

  // Keep tasks the person has already reviewed. The category becomes a tag,
  // which the Hold and Triage already know how to filter by.
  const addDumpTasks = useCallback((items: DumpCandidate[]): BrainDumpTask[] => {
    const stamp = new Date().toISOString();
    const tasks: BrainDumpTask[] = items
      .map((c) => ({ ...c, label: c.label.trim() }))
      .filter((c) => c.label)
      .map((c) => ({ id: uuidv4(), label: c.label, extractedAt: stamp, tags: [c.category] }));
    if (tasks.length) setUnscheduledTasks((prev) => [...prev, ...tasks]);
    return tasks;
  }, []);

  const addManualTask = useCallback((label: string, projectId?: string): string => {
    const task: BrainDumpTask = {
      id: uuidv4(),
      label: label.trim(),
      extractedAt: new Date().toISOString(),
      projectId,
    };
    setUnscheduledTasks((prev) => [...prev, task]);
    return task.id;
  }, []);

  // Assign / clear the project on a held task. Separate from updateTask
  // so the project chip can't accidentally clobber other fields.
  const setTaskProject = useCallback((taskId: string, projectId: string | undefined) => {
    setUnscheduledTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, projectId } : t))
    );
  }, []);

  const removeScheduledTask = useCallback((taskId: string) => {
    setUnscheduledTasks((prev) => prev.filter((t) => t.id !== taskId));
    setSchedulingTask(null);
  }, []);

  const startScheduling = useCallback((task: BrainDumpTask) => {
    setSchedulingTask(task);
  }, []);

  const cancelScheduling = useCallback(() => {
    setSchedulingTask(null);
  }, []);

  const updateTask = useCallback((taskId: string, updates: Partial<Pick<BrainDumpTask, 'priority' | 'tags'>>) => {
    setUnscheduledTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, ...updates } : t))
    );
  }, []);

  // Set (or clear) the triage state of a dump task. Passing null clears
  // it and returns the task to the active list — a "keep" from a
  // triage session, essentially.
  const setTaskTriage = useCallback((taskId: string, triage: 'someday' | null) => {
    setUnscheduledTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, triage: triage ?? undefined } : t))
    );
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setUnscheduledTasks((prev) => prev.filter((t) => t.id !== taskId));
    setSchedulingTask((prev) => (prev?.id === taskId ? null : prev));
  }, []);

  return {
    unscheduledTasks,
    schedulingTask,
    extracting,
    extractTasks,
    addDumpTasks,
    addManualTask,
    removeScheduledTask,
    startScheduling,
    cancelScheduling,
    updateTask,
    setTaskTriage,
    setTaskProject,
    deleteTask,
  };
}
