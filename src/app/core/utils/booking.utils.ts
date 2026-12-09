import { Booking, TicketStatus } from '../models/booking.models';

export const TICKET_LABEL: Record<TicketStatus, string> = {
  ACTIVE: 'Active', INACTIVE: 'Inactive', CANCELLED: 'Cancelled',
};
export const TICKET_BADGE: Record<TicketStatus, string> = {
  ACTIVE: 'text-bg-success', INACTIVE: 'text-bg-secondary', CANCELLED: 'text-bg-danger',
};

export interface BookingGroup {
  pnr: string;
  first: Booking;          // route, stops and times are the same for every ticket of a PNR
  tickets: Booking[];
  total: number;
}

/** Tickets booked together (same PNR) become one card. The order of the list is kept. */
export function groupByPnr(list: Booking[]): BookingGroup[] {
  const map = new Map<string, BookingGroup>();
  for (const b of list) {
    let g = map.get(b.pnrNumber);
    if (!g) {
      g = { pnr: b.pnrNumber, first: b, tickets: [], total: 0 };
      map.set(b.pnrNumber, g);
    }
    g.tickets.push(b);
    g.total += b.totalPrice;
  }
  for (const g of map.values()) g.tickets.sort((a, b) => a.seatNumber - b.seatNumber);
  return [...map.values()];
}
