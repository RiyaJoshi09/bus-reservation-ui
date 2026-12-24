import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, Role, Session } from '../models/auth.models';
import { stripRolePrefix } from '../utils/role.utils';

declare const google: any;

const ROLE_HOME: Record<Role, string> = {
  USER: '/search',
  SUPER_ADMIN: '/admin',
  SUPER_MANAGER: '/super-manager',
  TRIP_MANAGER: '/trip-manager',
  BUS_MANAGER: '/buses',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private baseUrl = `${environment.apiUrl}/auth`;

  // Private writable signal, public read-only view
  private _session = signal<Session | null>(null);
  readonly session = this._session.asReadonly();

  readonly isLoggedIn = computed(() => this._session() !== null);
  readonly role = computed(() => this._session()?.role ?? null);
  readonly username = computed(() => this._session()?.username ?? null);
  readonly passwordChangeRequired = computed(
    () => this._session()?.passwordChangeRequired ?? false
  );
  private refreshInFlight$?: Observable<string>;

  constructor() {
    try { localStorage.removeItem('bus_session'); } catch { /* ignore */ }
  }


  token(): string | null {
    return this._session()?.token ?? null;
  }

  login(request: LoginRequest): Observable<AuthResponse> {
  return this.http.post<AuthResponse>(`${this.baseUrl}/login`, request).pipe(
    map((res) => ({ ...res, role: stripRolePrefix(res.role) })),
    tap((res) => this.saveSession(res))
  );
}

  loginWithGoogle(idToken: string): Observable<AuthResponse>{
    return this.http.post<AuthResponse>(`${this.baseUrl}/google`, {idToken}).pipe(
      tap((res) => this.saveSession(res)),
    );
  }

  restoreSession(): Promise<void> {
    return firstValueFrom(
      this.refreshAccessToken().pipe(map(() => undefined), catchError(() => of(undefined))),
    );
  }

  /** One refresh at a time, however many requests ask for it. */
  refreshAccessToken(): Observable<string> {
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.http.post<AuthResponse>(`${this.baseUrl}/refresh`, {}).pipe(
        tap((res) => this.saveSession(res)),
        map((res) => res.token),
        finalize(() => (this.refreshInFlight$ = undefined)),
        shareReplay(1),
      );
    }
    return this.refreshInFlight$;
  }

  changePassword(oldPassword: string, newPassword: string): Observable<unknown> {
    const username = this._session()?.username;
    return this.http.post(`${this.baseUrl}/change-password`, {
      username,
      oldPassword,
      newPassword,
    });
  }

   logout(redirectTo: string | null = '/'): void {
    this.http.post(`${this.baseUrl}/logout`, {}).subscribe({ error: () => undefined });  // revokes the cookie's token
    this.clearSession();
    if (typeof google !== 'undefined') google.accounts.id.disableAutoSelect();
    if (redirectTo) this.router.navigateByUrl(redirectTo);
  }

  clearSession(): void { this._session.set(null); }

  private saveSession(res: AuthResponse): void {
    this._session.set({
      token: res.token,
      username: res.username,
      role: stripRolePrefix(res.role),
      passwordChangeRequired: res.passwordChangeRequired,
    });
  }


  landingUrl(): string {
    const s = this._session();
    if (!s) return '/login';
    if (s.passwordChangeRequired) return '/change-password';
    return ROLE_HOME[s.role] ?? '/login';
  }

  home(): string {
    return this.isLoggedIn() ? this.landingUrl() : '/search'
  }
}