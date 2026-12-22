export type CategoryColor =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet'
  | 'teal'
  | 'slate';

export interface Category {
  id: string;
  name: string;
  color: CategoryColor;
  order: number;
  createdAt: number;
}

export interface TodoItem {
  id: string;
  title: string;
  categoryId: string | null;
  completed: boolean;
  dueDate: string | null; // YYYY-MM-DD local date
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}

export type StatusFilter = 'active' | 'completed' | 'all';
export type SortMode = 'smart' | 'dueDate' | 'newest';

export const CATEGORY_COLORS: readonly CategoryColor[] = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
  'teal',
  'slate',
] as const;

export const COLOR_STYLES: Record<
  CategoryColor,
  {
    dot: string;
    badge: string;
    pillActive: string;
    ring: string;
    label: string;
  }
> = {
  indigo: {
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/60',
    pillActive: 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500',
    ring: 'ring-indigo-500',
    label: 'Indigo',
  },
  emerald: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60',
    pillActive: 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:border-emerald-500',
    ring: 'ring-emerald-500',
    label: 'Emerald',
  },
  amber: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60',
    pillActive: 'bg-amber-500 text-white border-amber-500 dark:bg-amber-500 dark:border-amber-500',
    ring: 'ring-amber-500',
    label: 'Amber',
  },
  rose: {
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/60',
    pillActive: 'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500',
    ring: 'ring-rose-500',
    label: 'Rose',
  },
  sky: {
    dot: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/60',
    pillActive: 'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:border-sky-500',
    ring: 'ring-sky-500',
    label: 'Sky',
  },
  violet: {
    dot: 'bg-violet-500',
    badge: 'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800/60',
    pillActive: 'bg-violet-600 text-white border-violet-600 dark:bg-violet-500 dark:border-violet-500',
    ring: 'ring-violet-500',
    label: 'Violet',
  },
  teal: {
    dot: 'bg-teal-500',
    badge: 'bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/60',
    pillActive: 'bg-teal-600 text-white border-teal-600 dark:bg-teal-500 dark:border-teal-500',
    ring: 'ring-teal-500',
    label: 'Teal',
  },
  slate: {
    dot: 'bg-slate-500',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    pillActive: 'bg-slate-700 text-white border-slate-700 dark:bg-slate-600 dark:border-slate-600',
    ring: 'ring-slate-500',
    label: 'Slate',
  },
};
