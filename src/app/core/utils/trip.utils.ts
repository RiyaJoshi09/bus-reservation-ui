import { DayOfWeekName, Trip } from '../models/trip.models';
import { TimelineStop } from '../../shared/components/trip-timeline/trip-timeline.component';
import { formatTime, timeToMinutes } from './time.utils';
import { BusSummary } from '../models/trip.models';

export const WEEK_DAYS: { value: DayOfWeekName; short: string }[] = [
  { value: 'MONDAY', short: 'Mon' },
  { value: 'TUESDAY', short: 'Tue' },
  { value: 'WEDNESDAY', short: 'Wed' },
  { value: 'THURSDAY', short: 'Thu' },
  { value: 'FRIDAY', short: 'Fri' },
  { value: 'SATURDAY', short: 'Sat' },
  { value: 'SUNDAY', short: 'Sun' },
];

/** 'Every day' or 'Mon, Wed, Fri' (always in week order). */
export function daysLabel(days: DayOfWeekName[] | null | undefined): string {
  const set = new Set(days ?? []);
  if (set.size === 7) return 'Every day';
  return WEEK_DAYS.filter((d) => set.has(d.value)).map((d) => d.short).join(', ') || '—';
}

/** '8:00 PM → 6:30 AM (+1 day)' */
export function scheduleLabel(t: Trip): string {
  const s = timeToMinutes(t.startTime);
  const e = timeToMinutes(t.endTime);
  const overnight = s !== null && e !== null && e < s;
  return `${formatTime(t.startTime)} → ${formatTime(t.endTime)}${overnight ? ' (+1 day)' : ''}`;
}

/** An edit counts only when updatedBy is set, as with routes. */
export const tripLastActivity = (t: Trip): string =>
  t.updatedBy && t.updatedAt ? t.updatedAt : t.createAt;

export function stopsToTimeline(t: Trip): TimelineStop[] {
  return [...(t.calculatedStops ?? [])]
    .sort((a, b) => a.orderNumber - b.orderNumber)
    .map((s) => ({ id: s.routePointId, area: s.area, city: s.city, arrival: s.calculatedArrivalTime, fare: s.calculatedFare, }));
}

export function tripErrorText(err: { message?: string } | null | undefined): string {
  const m = err?.message ?? 'Something went wrong.';
  return /already scheduled/i.test(m)
    ? 'This bus is already scheduled for another trip. Choose a different bus.'
    : m;
}

/** ['Volvo', 'AC', 'Seater + Sleeper', '40 seats'] */
export function busFacts(b: Partial<BusSummary> | null | undefined): string[] {
  if (!b) return [];
  const facts: string[] = [];
  if (b.busType) facts.push(b.busType);
  if (b.isAc != null) facts.push(b.isAc ? 'AC' : 'Non-AC');
  const berth = [b.isSeater && 'Seater', b.isSleeper && 'Sleeper'].filter(Boolean).join(' + ');
  if (berth) facts.push(berth);
  if (b.capacity != null) facts.push(`${b.capacity} seats`);
  return facts;
}

export const tripVehicle = (t: Trip): string => t.busId.vehicleNumber || '-' ;
