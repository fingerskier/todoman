import Dexie, { type EntityTable } from 'dexie';
import dexieCloud from 'dexie-cloud-addon';
import type { Category, CategoryColor, TodoItem } from './types';

const CLOUD_URL_STORAGE_KEY = 'todoman:cloudUrl';
const SEEDED_STORAGE_KEY = 'todoman:seeded';

export function getEnvCloudUrl(): string {
  return (import.meta.env.VITE_DEXIE_CLOUD_URL as string | undefined)?.trim() || '';
}

export function getSavedCloudUrl(): string {
  try {
    return localStorage.getItem(CLOUD_URL_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function getConfiguredCloudUrl(): string {
  return getEnvCloudUrl() || getSavedCloudUrl();
}

export function setSavedCloudUrl(url: string): void {
  const trimmed = url.trim();
  try {
    if (trimmed) {
      localStorage.setItem(CLOUD_URL_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(CLOUD_URL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export class TodomanDB extends Dexie {
  todos!: EntityTable<TodoItem, 'id'>;
  categories!: EntityTable<Category, 'id'>;

  constructor(name = 'todoman', enableCloud = true) {
    super(name, enableCloud ? { addons: [dexieCloud] } : undefined);

    this.version(1).stores({
      todos: '@id, categoryId, dueDate, createdAt, updatedAt',
      categories: '@id, name, order, createdAt',
    });
  }
}

export const db = new TodomanDB();

const configuredUrl = getConfiguredCloudUrl();
export const isCloudConfigured = Boolean(configuredUrl);

if (configuredUrl) {
  db.cloud.configure({
    databaseUrl: configuredUrl,
    requireAuth: false,
  });
}

export async function seedStarterCategoriesIfEmpty(
  database: TodomanDB = db
): Promise<void> {
  try {
    if (localStorage.getItem(SEEDED_STORAGE_KEY)) return;
  } catch {
    // Continue if localStorage is unavailable
  }

  const count = await database.categories.count();
  if (count === 0) {
    const now = Date.now();
    await database.categories.bulkAdd([
      { name: 'Personal', color: 'indigo', order: 0, createdAt: now } as Category,
      { name: 'Work', color: 'emerald', order: 1, createdAt: now + 1 } as Category,
      { name: 'Errands', color: 'amber', order: 2, createdAt: now + 2 } as Category,
    ]);
  }

  try {
    localStorage.setItem(SEEDED_STORAGE_KEY, '1');
  } catch {
    // Ignore
  }
}

export async function addTodo(
  input: {
    title: string;
    categoryId?: string | null;
    dueDate?: string | null;
  },
  database: TodomanDB = db
): Promise<string> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Todo title cannot be empty');
  }
  const now = Date.now();
  const id = await database.todos.add({
    title,
    categoryId: input.categoryId ?? null,
    completed: false,
    dueDate: input.dueDate || null,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  } as TodoItem);
  return String(id);
}

export async function updateTodo(
  id: string,
  patch: Partial<Pick<TodoItem, 'title' | 'categoryId' | 'dueDate' | 'completed'>>,
  database: TodomanDB = db
): Promise<void> {
  const now = Date.now();
  const updates: Partial<TodoItem> = {
    ...patch,
    updatedAt: now,
  };
  if (typeof patch.title === 'string') {
    const trimmed = patch.title.trim();
    if (!trimmed) throw new Error('Todo title cannot be empty');
    updates.title = trimmed;
  }
  if (typeof patch.completed === 'boolean') {
    updates.completedAt = patch.completed ? now : null;
  }
  await database.todos.update(id, updates);
}

export async function toggleTodo(
  id: string,
  database: TodomanDB = db
): Promise<void> {
  const existing = await database.todos.get(id);
  if (!existing) return;
  const completed = !existing.completed;
  const now = Date.now();
  await database.todos.update(id, {
    completed,
    completedAt: completed ? now : null,
    updatedAt: now,
  });
}

export async function deleteTodo(
  id: string,
  database: TodomanDB = db
): Promise<void> {
  await database.todos.delete(id);
}

export async function clearCompletedTodos(
  categoryId?: string | null,
  database: TodomanDB = db
): Promise<number> {
  const all = await database.todos.toArray();
  const idsToDelete = all
    .filter((t) => t.completed && (categoryId === undefined || t.categoryId === categoryId))
    .map((t) => t.id);
  if (idsToDelete.length > 0) {
    await database.todos.bulkDelete(idsToDelete);
  }
  return idsToDelete.length;
}

export async function addCategory(
  name: string,
  color: CategoryColor,
  database: TodomanDB = db
): Promise<string> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Category name cannot be empty');
  }
  const existing = await database.categories.toArray();
  const maxOrder = existing.reduce((max, c) => Math.max(max, c.order), -1);
  const id = await database.categories.add({
    name: trimmed,
    color,
    order: maxOrder + 1,
    createdAt: Date.now(),
  } as Category);
  return String(id);
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<Category, 'name' | 'color' | 'order'>>,
  database: TodomanDB = db
): Promise<void> {
  const updates: Partial<Category> = { ...patch };
  if (typeof patch.name === 'string') {
    const trimmed = patch.name.trim();
    if (!trimmed) throw new Error('Category name cannot be empty');
    updates.name = trimmed;
  }
  await database.categories.update(id, updates);
}

export async function deleteCategory(
  id: string,
  database: TodomanDB = db
): Promise<void> {
  await database.transaction('rw', database.categories, database.todos, async () => {
    await database.todos
      .where('categoryId')
      .equals(id)
      .modify({ categoryId: null, updatedAt: Date.now() });
    await database.categories.delete(id);
  });
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  categories: Category[];
  todos: TodoItem[];
}

export async function exportBackup(database: TodomanDB = db): Promise<BackupPayload> {
  const [categories, todos] = await Promise.all([
    database.categories.orderBy('order').toArray(),
    database.todos.orderBy('createdAt').toArray(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    categories,
    todos,
  };
}

export async function importBackup(
  payload: BackupPayload,
  database: TodomanDB = db
): Promise<{ categories: number; todos: number }> {
  if (!payload || payload.version !== 1 || !Array.isArray(payload.todos) || !Array.isArray(payload.categories)) {
    throw new Error('Invalid backup file format');
  }

  await database.transaction('rw', database.categories, database.todos, async () => {
    for (const cat of payload.categories) {
      if (cat && typeof cat.id === 'string' && typeof cat.name === 'string') {
        await database.categories.put(cat);
      }
    }
    for (const todo of payload.todos) {
      if (todo && typeof todo.id === 'string' && typeof todo.title === 'string') {
        await database.todos.put(todo);
      }
    }
  });

  return {
    categories: payload.categories.length,
    todos: payload.todos.length,
  };
}
