import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, NonNullableFormBuilder, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MAX_SEATS_PER_BOOKING } from '../../../core/constants/booking-policy';
import { GENDERS } from '../../../core/constants/form-options';
import { PHONE_PATTERN } from '../../../core/constants/patterns';
import { ErrorResponse } from '../../../core/models/auth.models';
import { Booking, BookingFormData, CreateBookingRequest } from '../../../core/models/booking.models';
import { BookingService } from '../../../core/services/booking.service';
import { busFacts } from '../../../core/utils/trip.utils';
import { SeatLayoutComponent } from '../../../shared/components/seat-layout/seat-layout.component';
  
function passengerGroup(fb: NonNullableFormBuilder, seat: number, phone: string) {
  return fb.group({
    seatNumber: [seat],
    name: ['', [Validators.required, Validators.maxLength(60)]],
    age: [null as number | null, [Validators.required, Validators.min(1), Validators.max(120)]],
    gender: ['', Validators.required],
    phone: [phone, [Validators.required, Validators.pattern(PHONE_PATTERN)]],
  });
}
type PassengerGroup = ReturnType<typeof passengerGroup>;

@Component({
  selector: 'app-book-trip',
  imports: [CurrencyPipe, DatePipe, RouterLink, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatProgressSpinnerModule,
    SeatLayoutComponent,],
  templateUrl: './book-trip.component.html',
  styleUrl: './book-trip.component.scss'
})

export class BookTripComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder).nonNullable;
  private bookingService = inject(BookingService);

  readonly maxSeats = MAX_SEATS_PER_BOOKING;
  readonly genders = GENDERS;
  readonly facts = busFacts;

  // What the search page sent us
  readonly tripId = this.route.snapshot.paramMap.get('tripId') ?? '';
  readonly fromCityId = this.route.snapshot.queryParamMap.get('from') ?? '';
  readonly toCityId = this.route.snapshot.queryParamMap.get('to') ?? '';
  readonly travelDate = this.route.snapshot.queryParamMap.get('date') ?? '';

  data = signal<BookingFormData | null>(null);
  loading = signal(true);
  loadError = signal('');

  boardingId = signal('');
  droppingId = signal('');
  booked = signal<number[]>([]);
  seatsLoading = signal(false);
  selected = signal<number[]>([]);

  passengers = new FormArray<PassengerGroup>([]);
  submitting = signal(false);
  submitError = signal('');
  confirmed = signal<Booking[] | null>(null);

  boardingStop = computed(() => this.data()?.boardingPoints.find((s) => s.routePointId === this.boardingId()) ?? null);
  droppingStop = computed(() => this.data()?.droppingPoints.find((s) => s.routePointId === this.droppingId()) ?? null);
  droppingOptions = computed(() => this.droppingFor(this.boardingId()));
  basePrice = computed(() => this.data()?.basePrice ?? 0);

  perSeat = computed(() => {
    const b = this.boardingStop();
    const d = this.droppingStop();
    return b && d ? Math.max(0, d.fareFromStart - b.fareFromStart)  + this.basePrice() : 0;
  });

  total = computed(() => this.perSeat() * this.selected().length);

  ngOnInit(): void {
    if (!this.fromCityId || !this.toCityId || !this.travelDate) {
      this.loading.set(false);
      return;
    }
    this.bookingService.getFormData(this.tripId, this.fromCityId, this.toCityId, this.travelDate).subscribe({
      next: (d) => {
        this.data.set(d);
        const first = d.boardingPoints[0];
        this.boardingId.set(first.routePointId);
        this.droppingId.set(this.droppingFor(first.routePointId)[0]?.routePointId ?? '');
        this.loading.set(false);
        this.loadSeats();
      },
      error: (err: ErrorResponse) => { this.loadError.set(err.message); this.loading.set(false); },
    });
  }

  /** You can only get off at a stop that comes after where you board. */
  private droppingFor(boardingId: string) {
    const d = this.data();
    const b = d?.boardingPoints.find((s) => s.routePointId === boardingId);
    return (d?.droppingPoints ?? []).filter((s) => !b || s.orderNumber > b.orderNumber);
  }

  onBoardingChange(id: string): void {
    this.boardingId.set(id);
    const options = this.droppingFor(id);
    if (!options.some((s) => s.routePointId === this.droppingId())) {
      this.droppingId.set(options[0]?.routePointId ?? '');
    }
    this.loadSeats();
  }

  onDroppingChange(id: string): void {
    this.droppingId.set(id);
    this.loadSeats();
  }

  private loadSeats(): void {
    if (!this.boardingId() || !this.droppingId()) return;
    this.seatsLoading.set(true);
    this.bookingService
      .getSeatMap(this.tripId, this.travelDate, this.boardingId(), this.droppingId())
      .pipe(finalize(() => this.seatsLoading.set(false)))
      .subscribe({
        next: (m) => { this.booked.set(m.bookedSeats); this.dropTakenSeats(); },
        error: (err: ErrorResponse) => this.submitError.set(err.message),
      });
  }

  /** A seat we had picked may have been taken for this stretch. */
  private dropTakenSeats(): void {
    const taken = new Set(this.booked());
    const keep = this.selected().filter((s) => !taken.has(s));
    if (keep.length !== this.selected().length) {
      this.selected.set(keep);
      this.syncPassengers();
    }
  }

  toggleSeat(seat: number): void {
    this.submitError.set('');
    const current = this.selected();
    if (current.includes(seat)) {
      this.selected.set(current.filter((s) => s !== seat));
    } else if (current.length >= this.maxSeats) {
      this.submitError.set(`You can book at most ${this.maxSeats} seats at a time.`);
      return;
    } else {
      this.selected.set([...current, seat].sort((a, b) => a - b));
    }
    this.syncPassengers();
  }

  /** Keep one passenger form per selected seat, in seat order. */
  private syncPassengers(): void {
    const seats = this.selected();

    for (let i = this.passengers.length - 1; i >= 0; i--) {
      if (!seats.includes(this.passengers.at(i).controls.seatNumber.value)) this.passengers.removeAt(i);
    }
    for (const seat of seats) {
      const exists = this.passengers.controls.some((g) => g.controls.seatNumber.value === seat);
      if (exists) continue;
      const firstPhone = this.passengers.length ? this.passengers.at(0).controls.phone.value : '';
      const index = this.passengers.controls.filter((g) => g.controls.seatNumber.value < seat).length;
      this.passengers.insert(index, passengerGroup(this.fb, seat, firstPhone));
    }
  }

  pay(): void {
    this.submitError.set('');
    if (this.selected().length === 0) {
      this.submitError.set('Select at least one seat.');
      return;
    }
    if (this.passengers.invalid) {
      this.passengers.markAllAsTouched();
      return;
    }

    const req: CreateBookingRequest = {
      tripId: this.tripId,
      travelDate: this.travelDate,
      boardingPointId: this.boardingId(),
      droppingPointId: this.droppingId(),
      amountPaid: true,                    // stands in for the payment gateway, for now
      passengers: this.passengers.controls.map((g) => {
        const v = g.getRawValue();
        return { seatNumber: v.seatNumber, name: v.name.trim(), age: Number(v.age), gender: v.gender, phone: v.phone.trim() };
      }),
    };

    this.submitting.set(true);
    this.bookingService.create(req).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: (tickets) => this.confirmed.set(tickets),
      error: (err: ErrorResponse) => {
        this.submitError.set(err.message);
        this.loadSeats();                  // a seat may have just been taken
      },
    });
  }

  paidTotal(tickets: Booking[]): number {
    return tickets.reduce((sum, t) => sum + t.totalPrice, 0);
  }
}