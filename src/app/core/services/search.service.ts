import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CityOption, TripSearchRequest, TripSearchResult } from '../models/search.models';

@Injectable({ providedIn: 'root' })
export class SearchService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/search`;

  searchCities(q: string): Observable<CityOption[]> {
    return this.http.get<CityOption[]>(`${this.base}/cities`, { params: { q } });
  }

  search(req: TripSearchRequest): Observable<TripSearchResult[]> {
    return this.http.get<TripSearchResult[]>(this.base, { params: { ...req } });
  }
}