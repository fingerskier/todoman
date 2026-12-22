import { useEffect, useRef, useState } from 'react';
import { Calendar, Plus, Tag, X } from 'lucide-react';
import { addDaysISO, formatDueDate, getTodayISO } from '../lib/dates';
import { COLOR_STYLES, type Category } from '../lib/types';

interface QuickAddProps {
  categories: Category[];
  defaultCategoryId: string | null;
  onAdd: (input: {
    title: string;
    categoryId: string | null;
    dueDate: string | null;
  }) => Promise<void>;
  externalOpenSignal?: number;
}

export function QuickAdd({
  categories,
  defaultCategoryId,
  onAdd,
  externalOpenSignal = 0,
}: QuickAddProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(defaultCategoryId);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync default category when composer is closed
  useEffect(() => {
    if (!isOpen) {
      setCategoryId(defaultCategoryId);
    }
  }, [defaultCategoryId, isOpen]);

  // Allow parent (e.g. FAB or 'n' shortcut) to open and focus in 1 action
  useEffect(() => {
    if (externalOpenSignal > 0) {
      setIsOpen(true);
      setCategoryId(defaultCategoryId);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [externalOpenSignal, defaultCategoryId]);

  const handleOpen = () => {
    setCategoryId(defaultCategoryId);
    setIsOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleClose = () => {
    setIsOpen(false);
    setTitle('');
    setDueDate(null);
    setShowDatePicker(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      await onAdd({
        title: trimmed,
        categoryId,
        dueDate,
      });
      setTitle('');
      setDueDate(null);
      setShowDatePicker(false);
      setIsOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const todayISO = getTodayISO();
  const tomorrowISO = addDaysISO(1);
  const nextWeekISO = addDaysISO(7);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Add a todo"
        className="group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-left shadow-xs transition hover:border-indigo-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white transition group-hover:scale-105 group-hover:bg-indigo-500">
          <Plus className="h-4 w-4" />
        </span>
        <span className="flex-1 text-sm font-medium text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200">
          Add a todo...
        </span>
        <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-400 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
          N
        </kbd>
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-indigo-300 bg-white p-3.5 shadow-md ring-2 ring-indigo-500/15 dark:border-indigo-500/60 dark:bg-slate-900 dark:ring-indigo-500/20"
    >
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              handleClose();
            }
          }}
          placeholder="What needs to be done?"
          aria-label="Todo title"
          autoFocus
          className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={!title.trim() || submitting}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Cancel"
          className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Optional compact metadata row: category + due date */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
        {/* Category quick pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Tag className="h-3.5 w-3.5 text-slate-400" />
          <button
            type="button"
            onClick={() => setCategoryId(null)}
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
              categoryId === null
                ? 'border-slate-700 bg-slate-800 text-white dark:border-slate-300 dark:bg-slate-200 dark:text-slate-900'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            None
          </button>
          {categories.map((cat) => {
            const style = COLOR_STYLES[cat.color] ?? COLOR_STYLES.slate;
            const active = categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(active ? null : cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
                  active
                    ? style.pillActive
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${active ? 'bg-white' : style.dot}`}
                />
                {cat.name}
              </button>
            );
          })}
        </div>

        <span className="hidden h-4 w-px bg-slate-200 sm:inline-block dark:bg-slate-700" />

        {/* Due date quick chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          {[
            { label: 'Today', value: todayISO },
            { label: 'Tomorrow', value: tomorrowISO },
            { label: '+7d', value: nextWeekISO },
          ].map((preset) => {
            const active = dueDate === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setDueDate(active ? null : preset.value)}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          {showDatePicker || (dueDate && dueDate !== todayISO && dueDate !== tomorrowISO && dueDate !== nextWeekISO) ? (
            <input
              type="date"
              value={dueDate ?? ''}
              onChange={(e) => setDueDate(e.target.value || null)}
              aria-label="Custom due date"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowDatePicker(true)}
              className="rounded-full border border-dashed border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-500 transition hover:border-slate-400 hover:text-slate-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-500"
            >
              Pick date
            </button>
          )}

          {dueDate && (
            <button
              type="button"
              onClick={() => {
                setDueDate(null);
                setShowDatePicker(false);
              }}
              aria-label="Clear due date"
              className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
            >
              {formatDueDate(dueDate)}
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
