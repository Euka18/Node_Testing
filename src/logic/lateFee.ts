// src/logic/lateFee.ts
export function lateFee(daysOverdue: number): number {
  if (daysOverdue <= 0) return 0;
  return Math.min(daysOverdue * 0.5, 10);
}
