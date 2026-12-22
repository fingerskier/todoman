import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery, useObservable } from 'dexie-react-hooks';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  Monitor,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  addCategory,
  addTodo,
  clearCompletedTodos,
  db,
  deleteCategory,
  deleteTodo,
  isCloudConfigured,
  seedStarterCategoriesIfEmpty,
  toggleTodo,
  updateCategory,
  updateTodo,
} from './lib/db';
import { searchTodos, sortTodos } from './lib/search';
import type { Category, SortMode, StatusFilter, TodoItem } from './lib/types';
import { useTheme } from './hooks/useTheme';
import { CategoryBar, type CategoryFilterValue } from './components/CategoryBar';
import { CategoryModal } from './components/CategoryModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import { QuickAdd } from './components/QuickAdd';
import { TodoEditModal } from './components/TodoEditModal';
import { TodoRow } from './components/TodoRow';

export function App() {
  const { theme, cycleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterValue>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [sortMode, setSortMode] = useState<SortMode>('smart');
  const [showCompletedDrawer, setShowCompletedDrawer] = useState(false);

  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [quickAddSignal, setQuickAddSignal] = useState(0);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentUser = useObservable(db.cloud.currentUser);
  const syncState = useObservable(db.cloud.syncState);

  const categories = useLiveQuery(
    () => db.categories.orderBy('order').toArray(),
    [],
    [] as Category[]
  );

  const allTodos = useLiveQuery(
    () => db.todos.toArray(),
    [],
    [] as TodoItem[]
  );

  useEffect(() => {
    void seedStarterCategoriesIfEmpty();
  }, []);

  // Global keyboard shortcuts: '/' or Cmd/Ctrl+K for search, 'n' for quick add
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (isTyping || editingTodo || categoryModalOpen || syncModalOpen) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setQuickAddSignal((s) => s + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingTodo, categoryModalOpen, syncModalOpen]);

  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  // Reset selected category if it was deleted
  useEffect(() => {
    if (
      selectedCategory !== 'all' &&
      selectedCategory !== 'uncategorized' &&
      categories.length > 0 &&
      !categoriesById.has(selectedCategory)
    ) {
      setSelectedCategory('all');
    }
  }, [selectedCategory, categories, categoriesById]);

  // Active counts per category for CategoryBar badges
  const { activeCounts, totalActive, uncategorizedActive } = useMemo(() => {
    const counts: Record<string, number> = {};
    let total = 0;
    let uncategorized = 0;
    for (const todo of allTodos) {
      if (todo.completed) continue;
      total += 1;
      if (todo.categoryId && categoriesById.has(todo.categoryId)) {
        counts[todo.categoryId] = (counts[todo.categoryId] ?? 0) + 1;
      } else {
        uncategorized += 1;
      }
    }
    return { activeCounts: counts, totalActive: total, uncategorizedActive: uncategorized };
  }, [allTodos, categoriesById]);

  // Filter by category first
  const categoryFilteredTodos = useMemo(() => {
    if (selectedCategory === 'all') return allTodos;
    if (selectedCategory === 'uncategorized') {
      return allTodos.filter((t) => !t.categoryId || !categoriesById.has(t.categoryId));
    }
    return allTodos.filter((t) => t.categoryId === selectedCategory);
  }, [allTodos, selectedCategory, categoriesById]);

  // Apply fuzzy search OR sorting
  const isSearching = searchQuery.trim().length > 0;

  const { activeResults, completedResults } = useMemo(() => {
    if (isSearching) {
      // Search across category-filtered todos
      const results = searchTodos(categoryFilteredTodos, categoriesById, searchQuery);
      return {
        activeResults: results.filter((r) => !r.todo.completed),
        completedResults: results.filter((r) => r.todo.completed),
      };
    }

    const sorted = sortTodos(categoryFilteredTodos, sortMode);
    const wrapped = sorted.map((todo) => ({
      todo,
      titleMatches: [] as readonly [number, number][],
      categoryMatches: [] as readonly [number, number][],
      score: 0,
    }));

    return {
      activeResults: wrapped.filter((r) => !r.todo.completed),
      completedResults: wrapped.filter((r) => r.todo.completed),
    };
  }, [categoryFilteredTodos, categoriesById, isSearching, searchQuery, sortMode]);

  const defaultNewCategoryId =
    selectedCategory !== 'all' && selectedCategory !== 'uncategorized'
      ? selectedCategory
      : null;

  const cloudLoggedIn = Boolean(currentUser?.isLoggedIn);
  const cloudSyncing = syncState?.phase === 'pulling' || syncState?.phase === 'pushing';

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  const handleClearCompleted = async () => {
    const scope =
      selectedCategory === 'all'
        ? undefined
        : selectedCategory === 'uncategorized'
          ? null
          : selectedCategory;
    await clearCompletedTodos(scope);
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5 px-4 py-3">
          <div className="flex items-center gap-2">
            <img
              src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
              alt="Todoman"
              className="h-8 w-8 rounded-xl shadow-2xs"
            />
            <span className="hidden text-base font-bold tracking-tight text-slate-900 sm:inline dark:text-white">
              Todoman
            </span>
          </div>

          {/* Fuzzy Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchQuery('');
                  searchInputRef.current?.blur();
                }
              }}
              placeholder="Fuzzy search todos..."
              aria-label="Fuzzy search todos"
              className="w-full rounded-xl border border-slate-200 bg-slate-100/80 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-400 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
                /
              </kbd>
            )}
          </div>

          {/* Cloud Sync Status Button */}
          <button
            type="button"
            onClick={() => setSyncModalOpen(true)}
            aria-label="Sync and data settings"
            title={
              isCloudConfigured
                ? cloudLoggedIn
                  ? `Synced (${currentUser?.email || 'signed in'})`
                  : 'Dexie Cloud configured — click to sign in'
                : 'Local-only mode — click to configure Dexie Cloud'
            }
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
              isCloudConfigured && cloudLoggedIn
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {isCloudConfigured ? (
              <Cloud className={`h-4 w-4 ${cloudSyncing ? 'animate-pulse text-indigo-500' : ''}`} />
            ) : (
              <CloudOff className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {isCloudConfigured ? (cloudLoggedIn ? 'Synced' : 'Sign in') : 'Local'}
            </span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Theme: ${theme} (click to switch)`}
            title={`Theme: ${theme}`}
            className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4 pb-24">
        {/* Two-Click Quick Add */}
        <QuickAdd
          categories={categories}
          defaultCategoryId={defaultNewCategoryId}
          externalOpenSignal={quickAddSignal}
          onAdd={async (input) => {
            await addTodo(input);
          }}
        />

        {/* Category Filter Bar */}
        <CategoryBar
          categories={categories}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
          activeCounts={activeCounts}
          totalActive={totalActive}
          uncategorizedActive={uncategorizedActive}
          onOpenManage={() => setCategoryModalOpen(true)}
        />

        {/* Status & Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            {(
              [
                { value: 'active', label: `Active (${activeResults.length})` },
                { value: 'completed', label: `Done (${completedResults.length})` },
                { value: 'all', label: 'All' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  statusFilter === tab.value
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isSearching && (
              <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <span>Sort:</span>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label="Sort todos"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="smart">Due date first</option>
                  <option value="newest">Newest first</option>
                </select>
              </label>
            )}

            {completedResults.length > 0 && statusFilter !== 'active' && (
              <button
                type="button"
                onClick={() => void handleClearCompleted()}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear done
              </button>
            )}
          </div>
        </div>

        {/* Todo Lists */}
        <div className="space-y-2">
          {statusFilter !== 'completed' && (
            <>
              {activeResults.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/40">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-700" />
                  <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {isSearching ? 'No matching todos' : 'All clear!'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {isSearching
                      ? 'Try a different fuzzy search term or clear filters.'
                      : 'Click "Add a todo..." above to capture a new task in two clicks.'}
                  </p>
                </div>
              ) : (
                activeResults.map((res) => (
                  <TodoRow
                    key={res.todo.id}
                    todo={res.todo}
                    category={res.todo.categoryId ? categoriesById.get(res.todo.categoryId) : undefined}
                    titleMatches={res.titleMatches}
                    categoryMatches={res.categoryMatches}
                    onToggle={(id) => void toggleTodo(id)}
                    onEdit={setEditingTodo}
                    onDelete={(id) => void deleteTodo(id)}
                  />
                ))
              )}
            </>
          )}

          {/* Completed section: shown directly in 'completed'/'all', or collapsible drawer in 'active' */}
          {completedResults.length > 0 && statusFilter === 'active' && (
            <div className="pt-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowCompletedDrawer((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  {showCompletedDrawer ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                  Completed ({completedResults.length})
                </button>
                {showCompletedDrawer && (
                  <button
                    type="button"
                    onClick={() => void handleClearCompleted()}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
              </div>

              {showCompletedDrawer && (
                <div className="mt-2 space-y-2">
                  {completedResults.map((res) => (
                    <TodoRow
                      key={res.todo.id}
                      todo={res.todo}
                      category={res.todo.categoryId ? categoriesById.get(res.todo.categoryId) : undefined}
                      titleMatches={res.titleMatches}
                      categoryMatches={res.categoryMatches}
                      onToggle={(id) => void toggleTodo(id)}
                      onEdit={setEditingTodo}
                      onDelete={(id) => void deleteTodo(id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {statusFilter === 'completed' && (
            <>
              {completedResults.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/40">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                    No completed todos yet.
                  </p>
                </div>
              ) : (
                completedResults.map((res) => (
                  <TodoRow
                    key={res.todo.id}
                    todo={res.todo}
                    category={res.todo.categoryId ? categoriesById.get(res.todo.categoryId) : undefined}
                    titleMatches={res.titleMatches}
                    categoryMatches={res.categoryMatches}
                    onToggle={(id) => void toggleTodo(id)}
                    onEdit={setEditingTodo}
                    onDelete={(id) => void deleteTodo(id)}
                  />
                ))
              )}
            </>
          )}

          {statusFilter === 'all' && completedResults.length > 0 && (
            <div className="space-y-2 pt-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Completed ({completedResults.length})
              </div>
              {completedResults.map((res) => (
                <TodoRow
                  key={res.todo.id}
                  todo={res.todo}
                  category={res.todo.categoryId ? categoriesById.get(res.todo.categoryId) : undefined}
                  titleMatches={res.titleMatches}
                  categoryMatches={res.categoryMatches}
                  onToggle={(id) => void toggleTodo(id)}
                  onEdit={setEditingTodo}
                  onDelete={(id) => void deleteTodo(id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Mobile Floating Action Button (1st click opens QuickAdd, 2nd click submits) */}
      <button
        type="button"
        onClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setQuickAddSignal((s) => s + 1);
        }}
        aria-label="Quick add todo"
        className="fixed right-5 bottom-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-95 sm:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Modals */}
      <TodoEditModal
        todo={editingTodo}
        categories={categories}
        onClose={() => setEditingTodo(null)}
        onSave={async (id, patch) => {
          await updateTodo(id, patch);
        }}
        onDelete={async (id) => {
          await deleteTodo(id);
        }}
      />

      <CategoryModal
        open={categoryModalOpen}
        categories={categories}
        onClose={() => setCategoryModalOpen(false)}
        onAdd={async (name, color) => {
          await addCategory(name, color);
        }}
        onUpdate={async (id, patch) => {
          await updateCategory(id, patch);
        }}
        onDelete={async (id) => {
          await deleteCategory(id);
        }}
      />

      <CloudSyncModal open={syncModalOpen} onClose={() => setSyncModalOpen(false)} />
      <PwaUpdateBanner />
    </div>
  );
}

export default App;
