/** 'HH:mm' or 'HH:mm:ss' → minutes since midnight (null if unreadable). */
export function timeToMinutes(t: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(t ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Minutes (may pass 24h) → 'HH:mm', wrapped past midnight. */
export function minutesToTime(total: number): string {
  const wrapped = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

/** '14:05:00' → '2:05 PM' */
export function formatTime(t: string | null | undefined): string {
  const m = timeToMinutes(t);
  if (m === null) return '—';
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
