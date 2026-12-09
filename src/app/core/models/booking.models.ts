import { Layout } from './bus.models';

export type TicketStatus = 'ACTIVE' | 'INACTIVE' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED';

export interface StopOption {
  routePointId: string;
  orderNumber: number;
  area: string;
  city: string;
  time: string;            // ISO date-time of the bus at this stop
  fareFromStart: number;
}

export interface BookingFormData {
  tripId: string;
  routeName: string;
  layout: Layout;
  capacity: number;
  busType: string;
  isAc: boolean;
  isSeater: boolean;
  isSleeper: boolean;
  basePrice: number;
  boardingPoints: StopOption[];
  droppingPoints: StopOption[];
}

export interface SeatMap { capacity: number; layout: Layout; bookedSeats: number[]; }

export interface PassengerRequest {
  seatNumber: number;
  name: string;
  age: number;
  gender: string;
  phone: string;
}

export interface CreateBookingRequest {
  tripId: string;
  travelDate: string;          // yyyy-MM-dd
  boardingPointId: string;
  droppingPointId: string;
  amountPaid: boolean;
  passengers: PassengerRequest[];
}

/** One ticket (one seat). Tickets booked together share a pnrNumber. */
export interface Booking {
  id: string;
  pnrNumber: string;
  ticketNumber: string;
  tripId: string;
  routeName: string;
  vehicleNumber: string;
  busType: string;
  seatNumber: number;
  passengerName: string;
  passengerAge: number;
  passengerGender: string;
  passengerPhone: string;
  boardingArea: string;
  boardingCity: string;
  droppingArea: string;
  droppingCity: string;
  departureTime: string;
  arrivalTime: string;
  totalPrice: number;
  paymentStatus: PaymentStatus;
  ticketStatus: TicketStatus;
  refundAmount: number | null;
  bookedAt: string;
  cancelledAt: string | null;
}

export interface RefundPreview {
  paidAmount: number;
  refundPercent: number;
  refundAmount: number;
  deductionAmount: number;
  departureTime: string;
}