export type DueStatus = 'overdue' | 'today' | 'tomorrow' | 'upcoming' | null;

export function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(now = new Date()): string {
  return toLocalISODate(now);
}

export function addDaysISO(days: number, now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return toLocalISODate(d);
}

export function parseLocalISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getDueStatus(
  dueDate: string | null,
  todayISO = getTodayISO()
): DueStatus {
  if (!dueDate) return null;
  const today = parseLocalISODate(todayISO);
  const due = parseLocalISODate(dueDate);
  if (!today || !due) return null;

  const diffDays = Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) return 'overdue';
  if (diffDays === 0) return 'today';
  if (diffDays === 1) return 'tomorrow';
  return 'upcoming';
}

export function formatDueDate(
  dueDate: string | null,
  todayISO = getTodayISO()
): string {
  if (!dueDate) return '';
  const due = parseLocalISODate(dueDate);
  const today = parseLocalISODate(todayISO);
  if (!due || !today) return dueDate;

  const status = getDueStatus(dueDate, todayISO);
  if (status === 'today') return 'Today';
  if (status === 'tomorrow') return 'Tomorrow';

  const sameYear = due.getFullYear() === today.getFullYear();
  const formatted = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(due);

  if (status === 'overdue') {
    return `Overdue · ${formatted}`;
  }

  const diffDays = Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays > 1 && diffDays <= 6) {
    const weekday = new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
    }).format(due);
    return `${weekday}, ${formatted}`;
  }

  return formatted;
}
