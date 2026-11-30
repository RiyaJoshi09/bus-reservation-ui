import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApprovalStatus } from '../models/bus.models';
import { BusRoute, CreateRouteRequest, RouteApproval, UpdateRouteRequest } from '../models/route.models';
import { SelectOption } from '../models/select-option.models';

@Injectable({ providedIn: 'root' })
export class RouteService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/routes`;
  private adminBase = `${environment.apiUrl}/admin/routes`;

  getAll(): Observable<BusRoute[]> {
    return this.http.get<BusRoute[]>(this.adminBase);
  }
  getById(id: string): Observable<BusRoute> {
    return this.http.get<BusRoute>(`${this.base}/${id}`);
  }
  getMyRoutes(): Observable<BusRoute[]>{
    return this.http.get<BusRoute[]>(this.base)
  }
  create(req: CreateRouteRequest): Observable<string> {
    return this.http.post(`${this.base}/add`, req, { responseType: 'text' });
  }
  update(id: string, req: UpdateRouteRequest): Observable<string> {
    return this.http.put(`${this.base}/${id}/points`, req, { responseType: 'text' }); // PUT assumed
  }
  delete(id: string): Observable<string> {
    return this.http.delete(`${this.base}/${id}`, { responseType: 'text' });
  }
  setApproval(id: string, status: ApprovalStatus): Observable<string> {
    const body: RouteApproval = { approvalStatus: status };
    return this.http.patch(`${this.adminBase}/${id}`, body, { responseType: 'text' });
  }
  // search
    searchApprovedBuses (q: string){
      return this.http.get<SelectOption[]>(`${this.base}/options`, {params: {q}});
    }
}
