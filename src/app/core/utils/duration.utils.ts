
export interface HoursMinutes { hours: number; minutes: number; }

/** Reads ISO-8601 ('PT2H30M') or plain seconds (number or numeric string). */
export function parseDuration(value: string | number | null | undefined): HoursMinutes {
  if (value === null || value === undefined || value === '') return { hours: 0, minutes: 0 };

  let seconds = 0;
  if (typeof value === 'number' || /^\d+(\.\d+)?$/.test(value)) {
    seconds = Number(value);
  } else {
    const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(value);
    if (m) {
      seconds = Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600
              + Number(m[3] ?? 0) * 60 + Math.round(Number(m[4] ?? 0));
    }
  }
  const totalMinutes = Math.round(seconds / 60);
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

export function toIsoDuration(hours: number, minutes: number): string {
  const total = hours * 60 + minutes;
  return total <= 0 ? 'PT0S' : `PT${Math.floor(total / 60)}H${total % 60}M`;
}

export function formatDuration(value: string | number | null | undefined): string {
  const { hours, minutes } = parseDuration(value);
  if (hours && minutes) return `${hours}h ${minutes}m`;
  return hours ? `${hours}h` : `${minutes}m`;
}

/** Total minutes in an ISO-8601 duration ('PT1H30M') or a seconds value. */
export function toMinutes(value: string | number | null | undefined): number {
  const { hours, minutes } = parseDuration(value);
  return hours * 60 + minutes;
}
