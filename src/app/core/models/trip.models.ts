
import { AdminSummary, ApprovalStatus } from './bus.models';

export type DayOfWeekName =
  | 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

/** BusSummaryDto fields are not confirmed; only id is relied on. */
export interface BusSummary { id: string; vehicleNumber: string; busType?: string; capacity?: number; isAc?: boolean, isSeater?: boolean, isSleeper?: boolean}
export interface RouteSummary { id: string; routeName: string; approvalStatus: ApprovalStatus; }

export interface TripStop {
  routePointId: string;
  area: string;
  city: string;
  orderNumber: number;
  estimatedDuration: string | number;
  calculatedArrivalTime: string;
  calculatedFare: number;
}

export interface Trip {
  id: string;
  busId: BusSummary;
  routeId: RouteSummary;
  basePrice: number;
  startTime: string;
  endTime: string;
  journeyDays: DayOfWeekName[];
  approvalStatus: ApprovalStatus;
  createdBy: AdminSummary | null;
  createAt: string;
  updatedBy: AdminSummary | null;
  updatedAt: string | null;
  approvedBy: AdminSummary | null;
  approvedAt: string | null;
  calculatedStops: TripStop[];
}

export interface CreateTripRequest {
  busId: string;
  routeId: string;
  basePrice: number;
  startTime: string;
  journeyDays: DayOfWeekName[];
}

export interface UpdateTripRequest {
  busId: string;
  basePrice: number;
  startTime: string;
  journeyDays: DayOfWeekName[];
}

export interface TripApproval { approvalStatus: ApprovalStatus; }
