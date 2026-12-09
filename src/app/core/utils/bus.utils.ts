import { AdminSummary, Layout } from '../models/bus.models';

export const BUS_LAYOUTS: { value: Layout; label: string; hint: string }[] = [
  { value: 'ONE_TWO', label: '2 + 1', hint: '3 seats per row' },
  { value: 'TWO_TWO', label: '2 + 2', hint: '4 seats per row' },
  { value: 'TWO_THREE', label: '3 + 2', hint: '5 seats per row' },
];

export const layoutLabel = (l: Layout): string => BUS_LAYOUTS.find((x) => x.value === l)?.label ?? l;
export const acLabel = (isAc: boolean): string => (isAc ? 'AC' : 'Non-AC');

export function seatLabel(isSeater: boolean, isSleeper: boolean): string {
  if (isSeater && isSleeper) return 'Seater + Sleeper';
  return isSleeper ? 'Sleeper' : 'Seater';
}

export function personName(a: AdminSummary | null | undefined): string {
  return a?.name ?? a?.username ?? '—';
}
