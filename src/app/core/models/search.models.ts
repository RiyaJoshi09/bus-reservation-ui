import { Layout } from './bus.models';

export interface CityOption { id: string; city: string; state?: string; }

export interface TripSearchRequest {
  originCityId: string;
  destinationCityId: string;
  travelDate: string;          // yyyy-MM-dd
}

export interface TripSearchResult {
  tripId: string;
  capacity: number;
  layout: Layout;
  busType: string;
  isAc: boolean;
  isSeater: boolean;
  isSleeper: boolean;
  routeName: string;
  fare: number;
  sourceTime: string;          // ISO date-time, e.g. 2026-12-05T21:30:00
  destinationTime: string;
  sourceCity: string;
  destinationCity: string;
  availableSeats: number;
}
