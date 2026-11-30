import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { catchError, distinctUntilChanged, forkJoin, map, of, switchMap } from 'rxjs';
import { BusRoute } from '../../../core/models/route.models';
import { CreateTripRequest, DayOfWeekName, Trip } from '../../../core/models/trip.models';
import { BusService } from '../../../core/services/bus.service';
import { RouteService } from '../../../core/services/route.service';
import { toMinutes } from '../../../core/utils/duration.utils';
import { sortedPoints } from '../../../core/utils/route.utils';
import { minutesToTime, timeToMinutes } from '../../../core/utils/time.utils';
import { WEEK_DAYS } from '../../../core/utils/trip.utils';
import { TimelineStop, TripTimelineComponent } from '../../../shared/components/trip-timeline/trip-timeline.component';
import { OptionsAutocompleteComponent } from '../../../shared/components/options-autocomplete/options-autocomplete.component';
import { SelectOption } from '../../../core/models/select-option.models';
import { busFacts } from '../../../core/utils/trip.utils';
import { BusSummary } from '../../../core/models/trip.models';

/** The control must hold a picked object, not free text. */
const mustSelect = (c: AbstractControl): ValidationErrors | null =>
  c.value && typeof c.value === 'object' ? null : { mustSelect: true };

const atLeastOneDay = (c: AbstractControl): ValidationErrors | null =>
  (c.value as unknown[])?.length ? null : { noDays: true };

@Component({
  selector: 'app-trip-form',
  imports: [
    ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatAutocompleteModule,
    MatButtonModule, MatButtonToggleModule, MatProgressSpinnerModule, TripTimelineComponent, OptionsAutocompleteComponent
  ],
  templateUrl: './trip-form.component.html',
})

export class TripFormComponent implements OnInit {
  private fb = inject(FormBuilder).nonNullable;
  private busService = inject(BusService);
  private routeService = inject(RouteService);

  trip = input<Trip | null>(null);            // null = creating
  submitLabel = input('Save trip');
  busy = input(false);
  errorMessage = input('');
  notice = input<string | null>(null);
  saved = output<CreateTripRequest>();
  cancelled = output<void>();

  readonly days = WEEK_DAYS;

  submitted = signal(false);

  form = this.fb.group({
    bus: [null as SelectOption | string | null, [Validators.required, mustSelect]],
    route: [null as SelectOption | string | null, [Validators.required, mustSelect]],
    basePrice: [null as number | null, [Validators.required, Validators.min(1)]],
    startTime: ['', Validators.required],
    journeyDays: [[] as DayOfWeekName[], atLeastOneDay],
  });

  readonly searchBuses = (q: string) => this.busService.searchApprovedBuses(q);
  readonly searchRoutes = (q: string) => this.routeService.searchApprovedBuses(q);

  private selectedRoute = toSignal(
    this.form.controls.route.valueChanges.pipe(
      map((v) => (v && typeof v === 'object' ? v.id : null)),
      distinctUntilChanged(),
      switchMap((id) => (id ? this.routeService.getById(id).pipe(catchError(() => of(null))) : of(null)))
    ),
    { initialValue: null as BusRoute | null }
  )
  private startQuery = toSignal(this.form.controls.startTime.valueChanges, { initialValue: '' });

  private busValue = toSignal(this.form.controls.bus.valueChanges, {
    initialValue: this.form.controls.bus.value,
  });
  readonly busFacts = busFacts;

  busInfo = computed<BusSummary | null>(() => {
    const v = this.busValue() as Partial<BusSummary> | string | null;
    if (!v || typeof v !== 'object') return null;
    const t = this.trip();
    if (t && v.id === t.busId.id) return t.busId;            // editing: use the trip's own bus
    return v.busType ? (v as BusSummary) : null;              // creating: picked option
  });


  /** Estimated arrival at every stop, from the route's legs (creating only). */
  preview = computed<TimelineStop[]>(() => {
    const r = this.selectedRoute();
    const start = timeToMinutes(this.startQuery());
    if (!r || start === null) return [];
    let elapsed = 0;
    return sortedPoints(r.routePoints).map((p, i) => {
      if (i > 0) elapsed += toMinutes(p.estimatedDuration);
      return {
        id: p.id,
        area: p.areaId?.areaName ?? '',
        city: p.areaId?.cityName ?? '',
        arrival: minutesToTime(start + elapsed),
        fare: p.fare
      };
    });
  });

  ngOnInit(): void {
    const t = this.trip();
    if (t) {
      // The route cannot change after creation.
      this.form.controls.route.setValue(t.routeId.routeName);
      this.form.controls.route.disable();
      this.form.controls.bus.setValue({ id: t.busId.id, name: t.busId.vehicleNumber });
      this.form.patchValue({
        basePrice: t.basePrice,
        startTime: t.startTime.slice(0, 5), // <input type="time"> wants HH:mm
        journeyDays: [...t.journeyDays],
      });
    }
  }
  setDays(days: DayOfWeekName[]): void {
    this.form.controls.journeyDays.setValue(days);
  }
  readonly allDays = WEEK_DAYS.map((d) => d.value);
  readonly weekdays = this.allDays.slice(0, 5);

  submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const t = this.trip();
    this.saved.emit({
      busId: (v.bus as SelectOption).id,
      routeId: t ? t.routeId.id : (v.route as SelectOption).id,
      basePrice: Number(v.basePrice),
      startTime: v.startTime,
      journeyDays: this.allDays.filter((d) => v.journeyDays.includes(d)), // always in week order
    });
  }
}
