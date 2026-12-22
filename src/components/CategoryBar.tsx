import { SlidersHorizontal } from 'lucide-react';
import { COLOR_STYLES, type Category } from '../lib/types';

export type CategoryFilterValue = 'all' | 'uncategorized' | string;

interface CategoryBarProps {
  categories: Category[];
  selected: CategoryFilterValue;
  onSelect: (value: CategoryFilterValue) => void;
  activeCounts: Record<string, number>;
  totalActive: number;
  uncategorizedActive: number;
  onOpenManage: () => void;
}

export function CategoryBar({
  categories,
  selected,
  onSelect,
  activeCounts,
  totalActive,
  uncategorizedActive,
  onOpenManage,
}: CategoryBarProps) {
  return (
    <div className="flex items-center gap-2">
      <div
        role="tablist"
        aria-label="Filter by category"
        className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selected === 'all'}
          onClick={() => onSelect('all')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
            selected === 'all'
              ? 'border-slate-900 bg-slate-900 text-white shadow-xs dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <span>All</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[11px] ${
              selected === 'all'
                ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {totalActive}
          </span>
        </button>

        {categories.map((cat) => {
          const style = COLOR_STYLES[cat.color] ?? COLOR_STYLES.slate;
          const isSelected = selected === cat.id;
          const count = activeCounts[cat.id] ?? 0;

          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelect(cat.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                isSelected
                  ? `${style.pillActive} shadow-xs`
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${isSelected ? 'bg-white' : style.dot}`}
              />
              <span>{cat.name}</span>
              {count > 0 && (
                <span
                  className={`rounded-full px-1.5 text-[11px] ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}

        {(uncategorizedActive > 0 || selected === 'uncategorized') && (
          <button
            type="button"
            role="tab"
            aria-selected={selected === 'uncategorized'}
            onClick={() => onSelect('uncategorized')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              selected === 'uncategorized'
                ? 'border-slate-700 bg-slate-700 text-white shadow-xs dark:border-slate-300 dark:bg-slate-300 dark:text-slate-900'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            <span>Inbox</span>
            {uncategorizedActive > 0 && (
              <span
                className={`rounded-full px-1.5 text-[11px] ${
                  selected === 'uncategorized'
                    ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {uncategorizedActive}
              </span>
            )}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenManage}
        title="Manage categories"
        aria-label="Manage categories"
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Categories</span>
      </button>
    </div>
  );
}
