import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateStateRequest, LocationOption, StateItem } from '../models/location.models';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/locations`;
  private states$?: Observable<LocationOption[]>;

  getStates(): Observable<LocationOption[]> {
    if (!this.states$) {
      this.states$ = this.http
        .get<LocationOption[]>(`${this.base}/states`)
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.states$;
  }

  searchCities(stateId: string, q: string): Observable<LocationOption[]> {
    return this.http.get<LocationOption[]>(`${this.base}/states/${stateId}/cities`, {
      params: { q },
    });
  }

  searchAreas(cityId: string, q: string): Observable<LocationOption[]> {
    return this.http.get<LocationOption[]>(`${this.base}/cities/${cityId}/areas`, {
      params: { q },
    });
  }

  addState(body: CreateStateRequest): Observable<StateItem> {
    return this.http.post<StateItem>(`${this.base}/states`, body);
  }

  deleteState(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/states/${id}`);
  }

  getStatesDetailed(): Observable<StateItem[]> {
    return this.http.get<StateItem[]>(`${this.base}/states/all`);
  }

}