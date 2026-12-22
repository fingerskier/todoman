import { useEffect, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  CATEGORY_COLORS,
  COLOR_STYLES,
  type Category,
  type CategoryColor,
} from '../lib/types';

interface CategoryModalProps {
  open: boolean;
  categories: Category[];
  onClose: () => void;
  onAdd: (name: string, color: CategoryColor) => Promise<void>;
  onUpdate: (id: string, patch: { name?: string; color?: CategoryColor }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function CategoryModal({
  open,
  categories,
  onClose,
  onAdd,
  onUpdate,
  onDelete,
}: CategoryModalProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<CategoryColor>('indigo');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    await onAdd(trimmed, newColor);
    setNewName('');
    const nextIdx = (CATEGORY_COLORS.indexOf(newColor) + 1) % CATEGORY_COLORS.length;
    setNewColor(CATEGORY_COLORS[nextIdx]);
  };

  const commitRename = async (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      await onUpdate(id, { name: trimmed });
    }
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-categories-title"
        className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="manage-categories-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Categories
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleAdd} className="mb-4 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New category name..."
              aria-label="New category name"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          <div className="flex items-center gap-2">
            {CATEGORY_COLORS.map((color) => {
              const style = COLOR_STYLES[color];
              const selected = newColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewColor(color)}
                  aria-label={`Select ${style.label} color`}
                  className={`flex h-6 w-6 items-center justify-center rounded-full ${style.dot} transition ${
                    selected ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </form>

        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {categories.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No categories yet. Add one above!
            </p>
          ) : (
            categories.map((cat) => {
              const style = COLOR_STYLES[cat.color] ?? COLOR_STYLES.slate;
              const isEditing = editingId === cat.id;

              return (
                <div
                  key={cat.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800"
                >
                  <button
                    type="button"
                    title="Cycle color"
                    aria-label={`Change color for ${cat.name}`}
                    onClick={() => {
                      const nextIdx = (CATEGORY_COLORS.indexOf(cat.color) + 1) % CATEGORY_COLORS.length;
                      void onUpdate(cat.id, { color: CATEGORY_COLORS[nextIdx] });
                    }}
                    className={`h-4 w-4 shrink-0 rounded-full ${style.dot} transition hover:scale-110`}
                  />

                  {isEditing ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={() => void commitRename(cat.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void commitRename(cat.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="min-w-0 flex-1 rounded-lg border border-indigo-400 bg-white px-2 py-0.5 text-sm text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat.id);
                        setEditingName(cat.name);
                      }}
                      className="min-w-0 flex-1 truncate text-left text-sm font-medium text-slate-800 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400"
                    >
                      {cat.name}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void onDelete(cat.id)}
                    aria-label={`Delete category ${cat.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
          Tip: Click a category name to rename it, or click its color dot to cycle colors. Deleting a category keeps its todos in Inbox.
        </p>
      </div>
    </div>
  );
}
