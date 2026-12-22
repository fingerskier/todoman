import type { RangeTuple } from 'fuse.js';
import { Calendar, Check, Trash2 } from 'lucide-react';
import { formatDueDate, getDueStatus } from '../lib/dates';
import { COLOR_STYLES, type Category, type TodoItem } from '../lib/types';
import { HighlightText } from './HighlightText';

interface TodoRowProps {
  todo: TodoItem;
  category?: Category;
  titleMatches?: readonly RangeTuple[];
  categoryMatches?: readonly RangeTuple[];
  onToggle: (id: string) => void;
  onEdit: (todo: TodoItem) => void;
  onDelete: (id: string) => void;
}

export function TodoRow({
  todo,
  category,
  titleMatches = [],
  categoryMatches = [],
  onToggle,
  onEdit,
  onDelete,
}: TodoRowProps) {
  const dueStatus = todo.completed ? null : getDueStatus(todo.dueDate);
  const dueLabel = formatDueDate(todo.dueDate);
  const catStyle = category ? COLOR_STYLES[category.color] ?? COLOR_STYLES.slate : null;

  const dueBadgeClasses =
    dueStatus === 'overdue'
      ? 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/60'
      : dueStatus === 'today'
        ? 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60'
        : dueStatus === 'tomorrow'
          ? 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/60'
          : 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700';

  return (
    <div
      className={`group flex items-start gap-3 rounded-2xl border px-3.5 py-3 transition ${
        todo.completed
          ? 'border-slate-200/70 bg-slate-50/70 dark:border-slate-800/60 dark:bg-slate-900/40'
          : 'border-slate-200 bg-white shadow-2xs hover:border-slate-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
      }`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={todo.completed}
        aria-label={todo.completed ? `Mark "${todo.title}" incomplete` : `Complete "${todo.title}"`}
        onClick={() => onToggle(todo.id)}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
          todo.completed
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : 'border-slate-300 bg-transparent text-transparent hover:border-indigo-500 dark:border-slate-600 dark:hover:border-indigo-400'
        }`}
      >
        <Check className="h-3.5 w-3.5 stroke-[3]" />
      </button>

      <button
        type="button"
        onClick={() => onEdit(todo)}
        className="min-w-0 flex-1 text-left focus:outline-none"
      >
        <div
          className={`break-words text-sm font-medium leading-snug sm:text-[15px] ${
            todo.completed
              ? 'text-slate-400 line-through dark:text-slate-500'
              : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          <HighlightText text={todo.title} indices={titleMatches} />
        </div>

        {(category || todo.dueDate) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {category && catStyle && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${catStyle.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`} />
                <HighlightText text={category.name} indices={categoryMatches} />
              </span>
            )}

            {todo.dueDate && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${dueBadgeClasses}`}
              >
                <Calendar className="h-3 w-3" />
                {dueLabel}
              </span>
            )}
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={() => onDelete(todo.id)}
        aria-label={`Delete "${todo.title}"`}
        className="rounded-lg p-1.5 text-slate-400 opacity-100 transition hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
