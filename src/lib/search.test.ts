import { describe, expect, it } from 'vitest';
import { getHighlightSegments, searchTodos, sortTodos } from './search';
import type { Category, TodoItem } from './types';

const categories: Category[] = [
  { id: 'cat-1', name: 'Groceries', color: 'emerald', order: 0, createdAt: 1 },
  { id: 'cat-2', name: 'Work', color: 'indigo', order: 1, createdAt: 2 },
];
const catMap = new Map(categories.map((c) => [c.id, c]));

const todos: TodoItem[] = [
  {
    id: 't1',
    title: 'Buy avocados and tortillas',
    categoryId: 'cat-1',
    completed: false,
    dueDate: '2026-12-25',
    createdAt: 100,
    updatedAt: 100,
    completedAt: null,
  },
  {
    id: 't2',
    title: 'Prepare quarterly roadmap presentation',
    categoryId: 'cat-2',
    completed: false,
    dueDate: '2026-12-22',
    createdAt: 200,
    updatedAt: 200,
    completedAt: null,
  },
  {
    id: 't3',
    title: 'Walk the dog',
    categoryId: null,
    completed: false,
    dueDate: null,
    createdAt: 300,
    updatedAt: 300,
    completedAt: null,
  },
];

describe('fuzzy search and sorting', () => {
  it('matches typos via fuzzy search and returns match indices', () => {
    const results = searchTodos(todos, catMap, 'avcado');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].todo.id).toBe('t1');
    expect(results[0].titleMatches.length).toBeGreaterThan(0);
  });

  it('matches by category name', () => {
    const results = searchTodos(todos, catMap, 'grocer');
    expect(results.map((r) => r.todo.id)).toContain('t1');
  });

  it('sorts due dates chronologically before undated items in smart mode', () => {
    const sorted = sortTodos(todos, 'smart');
    expect(sorted.map((t) => t.id)).toEqual(['t2', 't1', 't3']);
  });

  it('sorts newest first in newest mode', () => {
    const sorted = sortTodos(todos, 'newest');
    expect(sorted.map((t) => t.id)).toEqual(['t3', 't2', 't1']);
  });

  it('merges highlight segments cleanly', () => {
    const segments = getHighlightSegments('Buy avocados', [
      [4, 6],
      [6, 8],
    ]);
    expect(segments).toEqual([
      { text: 'Buy ', highlight: false },
      { text: 'avoca', highlight: true },
      { text: 'dos', highlight: false },
    ]);
  });
});
