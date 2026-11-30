import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApprovalStatus, Bus, BusApproval, CreateBusRequest } from '../models/bus.models';
import { SelectOption } from '../models/select-option.models';

@Injectable({ providedIn: 'root' })
export class BusService {
  private http = inject(HttpClient);
  private busUrl = `${environment.apiUrl}/buses`;           
  private adminUrl = `${environment.apiUrl}/admin/buses`; 

  // BUS_MANAGER
  create(request: CreateBusRequest): Observable<string> {
    return this.http.post(`${this.busUrl}/add`, request, { responseType: 'text' });
  }
  getMyBuses(): Observable<Bus[]> {
    return this.http.get<Bus[]>(this.busUrl);
  }
  delete(id: string): Observable<string> {
    return this.http.delete(`${this.busUrl}/${id}`, { responseType: 'text' });
  }
  /** Trip DTO not shared yet, so we only use the array length. */
  getTrips(id: string): Observable<unknown[]> {
    return this.http.get<unknown[]>(`${this.busUrl}/${id}/trips`);
  }

  // SUPER_MANAGER
  getAllBuses(): Observable<Bus[]> {
    return this.http.get<Bus[]>(this.adminUrl);
  }
  setApproval(id: string, status: ApprovalStatus): Observable<string> {
    const body: BusApproval = { approvalStatus: status };
    return this.http.patch(`${this.adminUrl}/${id}`, body, { responseType: 'text' });
  }

  // search
  searchApprovedBuses (q: string){
    return this.http.get<SelectOption[]>(`${this.busUrl}/options`, {params: {q}});
  }
}

