import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApprovalStatus } from '../models/bus.models';
import { CreateTripRequest, Trip, TripApproval, UpdateTripRequest } from '../models/trip.models';

@Injectable({ providedIn: 'root' })
export class TripService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/trips`;        // check the capitalisation of your mapping
  private adminBase = `${environment.apiUrl}/admin/trips`;

  getMine(): Observable<Trip[]> {
    return this.http.get<Trip[]>(this.base);
  }
  getTripById(id: string): Observable<Trip> {
    return this.http.get<Trip>(`${this.base}/${id}`);
  }
  getAll(): Observable<Trip[]> {
    return this.http.get<Trip[]>(this.adminBase);
  }
  create(req: CreateTripRequest): Observable<string> {
    return this.http.post(`${this.base}/add`, req, { responseType: 'text' });
  }
  update(id: string, req: UpdateTripRequest): Observable<string> {
    return this.http.patch(`${this.base}/${id}`, req, { responseType: 'text' });
  }
  delete(id: string): Observable<string> {
    return this.http.delete(`${this.base}/${id}`, { responseType: 'text' });
  }
  setApproval(id: string, status: ApprovalStatus): Observable<string> {
    const body: TripApproval = { approvalStatus: status };
    return this.http.patch(`${this.adminBase}/${id}`, body, { responseType: 'text' });
  }
}
