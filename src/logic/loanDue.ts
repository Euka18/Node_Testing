// src/logic/loanDue.ts
export const LOAN_PERIOD_DAYS = 14;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function calculateDueDate(borrowedAt: Date): Date {
  return new Date(borrowedAt.getTime() + LOAN_PERIOD_DAYS * DAY_MS);
}

export function isOverdue(dueDate: Date): boolean {
  return Date.now() > dueDate.getTime();
}

// Ein angefangener Tag zählt als ganzer Tag
export function daysOverdue(dueDate: Date): number {
  const diff = Date.now() - dueDate.getTime();
  return diff <= 0 ? 0 : Math.ceil(diff / DAY_MS);
}

// Erinnert einen Tag vor Fälligkeit. Gibt null zurück, wenn es dafür schon zu spät ist.
export function scheduleReminder(
  dueDate: Date,
  remind: () => void,
): NodeJS.Timeout | null {
  const msUntilReminder = dueDate.getTime() - DAY_MS - Date.now();
  if (msUntilReminder <= 0) return null;
  return setTimeout(remind, msUntilReminder);
}
