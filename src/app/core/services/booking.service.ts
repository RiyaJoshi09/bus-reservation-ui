import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Booking, BookingFormData, CreateBookingRequest, RefundPreview, SeatMap,
} from '../models/booking.models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/bookings`;

  getFormData(tripId: string, originCityId: string, destinationCityId: string, travelDate: string): Observable<BookingFormData> {
    return this.http.get<BookingFormData>(`${this.base}/form-data`, {
      params: { tripId, originCityId, destinationCityId, travelDate },
    });
  }

  getSeatMap(tripId: string, travelDate: string, boardingPointId: string, droppingPointId: string): Observable<SeatMap> {
    return this.http.get<SeatMap>(`${this.base}/seats`, {
      params: { tripId, travelDate, boardingPointId, droppingPointId },
    });
  }

  create(req: CreateBookingRequest): Observable<Booking[]> {
    return this.http.post<Booking[]>(this.base, req);
  }

  getMine(): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.base}/my`);
  }

  getRefundPreview(id: string): Observable<RefundPreview> {
    return this.http.get<RefundPreview>(`${this.base}/${id}/refund-preview`);
  }

  cancel(id: string): Observable<Booking> {
    return this.http.post<Booking>(`${this.base}/${id}/cancel`, {});
  }

  /** Manager view: bookings of one bus on one journey date. */
  getForTrip(tripId: string, date: string): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${environment.apiUrl}/admin/bookings`, { params: { tripId, date } });
  }
}
