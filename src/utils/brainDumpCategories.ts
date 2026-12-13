// Where a brain-dump task gets filed.
//
// Kept in step with DUMP_CATEGORIES in lambda/ai-breakdown/index.mjs, which
// constrains the model to exactly these values. The Lambda cannot import
// from here, so a test compares the two lists.

export const DUMP_CATEGORIES = [
  'school',
  'clinical',
  'research',
  'work',
  'admin',
  'health',
  'personal',
  'other',
] as const;

export type DumpCategory = (typeof DUMP_CATEGORIES)[number];

export interface DumpCandidate {
  label: string;
  category: DumpCategory;
}

export const CATEGORY_LABEL: Record<DumpCategory, string> = {
  school: 'School',
  clinical: 'Clinical',
  research: 'Research',
  work: 'Work',
  admin: 'Admin & errands',
  health: 'Health',
  personal: 'Personal',
  other: 'Other',
};

/** Chip colours, each with its dark counterpart written out — a light
 *  surface with no dark variant is the bug that has bitten this app twice. */
export const CATEGORY_CHIP: Record<DumpCategory, string> = {
  school: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  clinical: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  research: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  work: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  admin: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  health: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  personal: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  other: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
};

export function isDumpCategory(v: unknown): v is DumpCategory {
  return typeof v === 'string' && (DUMP_CATEGORIES as readonly string[]).includes(v);
}
