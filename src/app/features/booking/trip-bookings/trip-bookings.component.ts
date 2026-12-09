import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatNativeDateModule, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { Booking } from '../../../core/models/booking.models';
import { DayOfWeekName, Trip } from '../../../core/models/trip.models';
import { AuthService } from '../../../core/services/auth.service';
import { BookingService } from '../../../core/services/booking.service';
import { TripService } from '../../../core/services/trip.service';
import { TICKET_BADGE, TICKET_LABEL } from '../../../core/utils/booking.utils';
import { TicketStatus } from '../../../core/models/booking.models';
import { toLocalDateString } from '../../../core/utils/date.utils';
import { daysLabel, scheduleLabel, busFacts } from '../../../core/utils/trip.utils';

// JavaScript's Date.getDay(): 0 = Sunday
const DAY_NAMES: DayOfWeekName[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);


@Component({
  selector: 'app-trip-bookings',
  imports: [ CurrencyPipe, DatePipe, RouterLink, MatFormFieldModule, MatInputModule, MatDatepickerModule,
    MatNativeDateModule, MatButtonModule, MatSlideToggleModule, MatTableModule, MatProgressSpinnerModule,
],
providers: [provideNativeDateAdapter()],
  templateUrl: './trip-bookings.component.html',
  styleUrl: './trip-bookings.component.scss'
})
export class TripBookingsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private tripService = inject(TripService);
  private bookingService = inject(BookingService);

  readonly tripId = this.route.snapshot.paramMap.get('tripId') ?? '';
  readonly columns = ['seat', 'passenger', 'phone', 'stops', 'pnr', 'status'];
  readonly vehicle = busFacts;
  readonly scheduleLabel = scheduleLabel;
  readonly daysLabel = daysLabel;

  statusLabel(s: TicketStatus): string { return TICKET_LABEL[s]; }

  badgeClass(s: TicketStatus): string { return 'badge' + TICKET_BADGE[s]; }

  trip = signal<Trip | null>(null);
  date = signal<Date | null>(null);
  bookings = signal<Booking[]>([]);
  showCancelled = signal(true);

  loadingTrip = signal(true);
  loading = signal(false);
  errorMessage = signal('');

  summary = computed(() => {
    const all = this.bookings();
    const live = all.filter((b) => b.ticketStatus !== 'CANCELLED');
    return {
      tickets: live.length,
      cancelled: all.length - live.length,
      amount: live.reduce((sum, b) => sum + b.totalPrice, 0),
    };
  });

  /** Earliest boarding first, then by seat. */
  visible = computed(() => {
    const list = this.showCancelled() ? this.bookings() : this.bookings().filter((b) => b.ticketStatus !== 'CANCELLED');
    return [...list].sort((a, b) => a.departureTime.localeCompare(b.departureTime) || a.seatNumber - b.seatNumber);
  });

  runsOn = (d: Date): boolean => !!this.trip()?.journeyDays.includes(DAY_NAMES[d.getDay()]);
  /** Used by the datepicker to grey out days the trip does not run. */
  dateFilter = (d: Date | null): boolean => !!d && this.runsOn(d);

  ngOnInit(): void {
    const source$ = this.auth.role() === 'SUPER_MANAGER' ? this.tripService.getAll() : this.tripService.getMine();
    source$.subscribe({
      next: (list) => {
        const found = list.find((t) => t.id === this.tripId) ?? null;
        this.loadingTrip.set(false);
        if (!found) {
          this.errorMessage.set('Trip not found.');
          return;
        }
        this.trip.set(found);
        this.date.set(this.stepToRunning(new Date(), 1, true));   // today, or the next day it runs
        this.load();
      },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loadingTrip.set(false); },
    });
  }

  /** Walk day by day until we land on a weekday the trip runs. */
  private stepToRunning(from: Date, step: 1 | -1, includeSelf: boolean): Date {
    let d = includeSelf ? startOfDay(from) : addDays(startOfDay(from), step);
    for (let i = 0; i < 7; i++) {
      if (this.runsOn(d)) return d;
      d = addDays(d, step);
    }
    return startOfDay(from);
  }

  shift(step: 1 | -1): void {
    const current = this.date();
    if (current) this.setDate(this.stepToRunning(current, step, false));
  }

  setDate(d: Date | null): void {
    if (!d) return;
    this.date.set(d);
    this.load();
  }

  load(): void {
    const d = this.date();
    if (!d) return;
    this.loading.set(true);
    this.errorMessage.set('');
    this.bookingService.getForTrip(this.tripId, toLocalDateString(d)).subscribe({
      next: (list) => { this.bookings.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.bookings.set([]); this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }
}
