import Fuse, { type RangeTuple } from 'fuse.js';
import { formatDueDate } from './dates';
import type { Category, SortMode, TodoItem } from './types';

export interface SearchableTodo {
  todo: TodoItem;
  title: string;
  categoryName: string;
  dueLabel: string;
}

export interface TodoSearchResult {
  todo: TodoItem;
  titleMatches: readonly RangeTuple[];
  categoryMatches: readonly RangeTuple[];
  score: number;
}

export function sortTodos(todos: TodoItem[], mode: SortMode): TodoItem[] {
  const copy = [...todos];

  copy.sort((a, b) => {
    // Incomplete items always come before completed items when mixed
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (a.completed && b.completed) {
      return (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt);
    }

    if (mode === 'newest') {
      return b.createdAt - a.createdAt;
    }

    if (mode === 'dueDate' || mode === 'smart') {
      if (a.dueDate && b.dueDate) {
        if (a.dueDate !== b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        return b.createdAt - a.createdAt;
      }
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
      return b.createdAt - a.createdAt;
    }

    return b.createdAt - a.createdAt;
  });

  return copy;
}

export function searchTodos(
  todos: TodoItem[],
  categoriesById: Map<string, Category>,
  query: string
): TodoSearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return todos.map((todo) => ({
      todo,
      titleMatches: [],
      categoryMatches: [],
      score: 0,
    }));
  }

  const items: SearchableTodo[] = todos.map((todo) => {
    const category = todo.categoryId ? categoriesById.get(todo.categoryId) : undefined;
    return {
      todo,
      title: todo.title,
      categoryName: category?.name ?? '',
      dueLabel: todo.dueDate ? `${formatDueDate(todo.dueDate)} ${todo.dueDate}` : '',
    };
  });

  const fuse = new Fuse(items, {
    keys: [
      { name: 'title', weight: 0.72 },
      { name: 'categoryName', weight: 0.2 },
      { name: 'dueLabel', weight: 0.08 },
    ],
    threshold: 0.38,
    ignoreLocation: true,
    includeMatches: true,
    includeScore: true,
    minMatchCharLength: 1,
  });

  return fuse.search(trimmed).map((res) => {
    const titleMatch = res.matches?.find((m) => m.key === 'title');
    const categoryMatch = res.matches?.find((m) => m.key === 'categoryName');
    return {
      todo: res.item.todo,
      titleMatches: titleMatch?.indices ?? [],
      categoryMatches: categoryMatch?.indices ?? [],
      score: res.score ?? 0,
    };
  });
}

export interface TextSegment {
  text: string;
  highlight: boolean;
}

export function getHighlightSegments(
  text: string,
  indices: readonly RangeTuple[]
): TextSegment[] {
  if (!indices || indices.length === 0 || !text) {
    return [{ text, highlight: false }];
  }

  // Merge overlapping or adjacent intervals
  const sorted = [...indices]
    .filter(([start, end]) => start >= 0 && end >= start && start < text.length)
    .sort((a, b) => a[0] - b[0]);

  const merged: Array<[number, number]> = [];
  for (const [start, end] of sorted) {
    const clampedEnd = Math.min(end, text.length - 1);
    const last = merged[merged.length - 1];
    if (last && start <= last[1] + 1) {
      last[1] = Math.max(last[1], clampedEnd);
    } else {
      merged.push([start, clampedEnd]);
    }
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), highlight: false });
    }
    segments.push({ text: text.slice(start, end + 1), highlight: true });
    cursor = end + 1;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlight: false });
  }
  return segments;
}
