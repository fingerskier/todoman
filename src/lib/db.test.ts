import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  TodomanDB,
  addCategory,
  addTodo,
  clearCompletedTodos,
  deleteCategory,
  exportBackup,
  importBackup,
  toggleTodo,
  updateTodo,
} from './db';

describe('TodomanDB CRUD', () => {
  let testDb: TodomanDB;

  beforeEach(async () => {
    testDb = new TodomanDB(`todoman-test-${Math.random().toString(36).slice(2)}`, true);
    await testDb.open();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates, updates, toggles, and clears completed todos', async () => {
    const catId = await addCategory('Work', 'indigo', testDb);
    const todoId = await addTodo(
      { title: 'Ship v2 PWA', categoryId: catId, dueDate: '2026-12-24' },
      testDb
    );

    const created = await testDb.todos.get(todoId);
    expect(created?.title).toBe('Ship v2 PWA');
    expect(created?.completed).toBe(false);
    expect(created?.categoryId).toBe(catId);
    expect(created?.dueDate).toBe('2026-12-24');

    await toggleTodo(todoId, testDb);
    const toggled = await testDb.todos.get(todoId);
    expect(toggled?.completed).toBe(true);
    expect(toggled?.completedAt).not.toBeNull();

    await updateTodo(todoId, { title: 'Ship v2 PWA today' }, testDb);
    expect((await testDb.todos.get(todoId))?.title).toBe('Ship v2 PWA today');

    const cleared = await clearCompletedTodos(undefined, testDb);
    expect(cleared).toBe(1);
    expect(await testDb.todos.count()).toBe(0);
  });

  it('uncategorizes todos when their category is deleted', async () => {
    const catId = await addCategory('Errands', 'amber', testDb);
    const todoId = await addTodo({ title: 'Pick up mail', categoryId: catId }, testDb);

    await deleteCategory(catId, testDb);

    const todo = await testDb.todos.get(todoId);
    expect(todo?.categoryId).toBeNull();
    expect(await testDb.categories.count()).toBe(0);
  });

  it('exports and imports JSON backups', async () => {
    const catId = await addCategory('Personal', 'emerald', testDb);
    await addTodo({ title: 'Read book', categoryId: catId }, testDb);

    const backup = await exportBackup(testDb);
    expect(backup.categories).toHaveLength(1);
    expect(backup.todos).toHaveLength(1);

    const otherDb = new TodomanDB(`todoman-import-${Math.random().toString(36).slice(2)}`, true);
    await otherDb.open();
    try {
      const result = await importBackup(backup, otherDb);
      expect(result).toEqual({ categories: 1, todos: 1 });
      expect(await otherDb.todos.count()).toBe(1);
    } finally {
      await otherDb.delete();
    }
  });
});
