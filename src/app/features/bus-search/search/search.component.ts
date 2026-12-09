import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatNativeDateModule, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, startWith, switchMap } from 'rxjs';
import { ErrorResponse } from '../../../core/models/auth.models';
import { CityOption, TripSearchResult } from '../../../core/models/search.models';
import { SearchService } from '../../../core/services/search.service';
import { toLocalDateString } from '../../../core/utils/date.utils';
import { toMinutes } from '../../../core/utils/duration.utils';
import { busFacts } from '../../../core/utils/trip.utils';
import { BOOKING_WINDOW_DAYS } from '../../../core/constants/booking-policy';

type CityValue = CityOption | string | null;

const mustSelect = (c: AbstractControl): ValidationErrors | null =>
  c.value && typeof c.value === 'object' ? null : { mustSelect: true };

/** From and To must be different cities. */
const differentCities = (g: AbstractControl): ValidationErrors | null => {
  const a = g.get('origin')?.value as CityValue;
  const b = g.get('destination')?.value as CityValue;
  return a && b && typeof a === 'object' && typeof b === 'object' && a.id === b.id
    ? { sameCity: true } : null;
};

const dayStart = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

@Component({
  selector: 'app-search-page',
  imports: [
    CurrencyPipe, DatePipe, RouterLink, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatAutocompleteModule, MatDatepickerModule,
    MatNativeDateModule, MatButtonModule, MatProgressSpinnerModule,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './search.component.html',
  styleUrl: './search.component.scss'
})
export class SearchComponent {
  private fb = inject(FormBuilder).nonNullable;
  private searchService = inject(SearchService);

  readonly today = new Date();
  readonly maxDate = (() => { 
    const d = new Date();
    d.setDate(d.getDate() + BOOKING_WINDOW_DAYS);
    return d;  
  })();

  form = this.fb.group(
    {
      origin: [null as CityValue, [Validators.required, mustSelect]],
      destination: [null as CityValue, [Validators.required, mustSelect]],
      date: [null as Date | null, Validators.required],
    },
    { validators: differentCities }
  );

  originCities = this.cityOptions(this.form.controls.origin);
  destinationCities = this.cityOptions(this.form.controls.destination);

  readonly displayCity = (c: CityValue): string => (typeof c === 'string' ? c : c ? this.cityLabel(c) : '');
  cityLabel(c: CityOption): string { return c.state ? `${c.city}, ${c.state}` : c.city; }

  loading = signal(false);
  errorMessage = signal('');
  searched = signal(false);
  results = signal<TripSearchResult[]>([]);
  bookParams = signal<Record<string, string>>({});

  /** Everything the template needs, worked out once per search. */
  rows = computed(() =>
    this.results().map((r) => {
      const src = new Date(r.sourceTime);
      const dst = new Date(r.destinationTime);
      return {
        ...r,
        duration: toMinutes(Math.round((dst.getTime() - src.getTime()) / 60000)),
        dayDiff: Math.round((dayStart(dst) - dayStart(src)) / 86_400_000),
        facts: busFacts(r),
      };
    })
  );

  /** Server-side typeahead: waits for a pause, cancels outdated requests. */
  private cityOptions(ctrl: FormControl<CityValue>) {
    return toSignal(
      ctrl.valueChanges.pipe(
        startWith(ctrl.value),
        map((v) => (typeof v === 'string' ? v : '')),
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((q) => this.searchService.searchCities(q).pipe(catchError(() => of([] as CityOption[]))))
      ),
      { initialValue: [] as CityOption[] }
    );
  }

  swap(): void {
    const { origin, destination } = this.form.getRawValue();
    this.form.patchValue({ origin: destination, destination: origin });
  }

  search(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const origin = v.origin as CityOption;
    const destination = v.destination as CityOption;
    const travelDate = toLocalDateString(v.date as Date);

    this.loading.set(true);
    this.errorMessage.set('');
    this.searchService
      .search({ originCityId: origin.id, destinationCityId: destination.id, travelDate })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => {
          this.results.set(list);
          this.bookParams.set({ from: origin.id, to: destination.id, date: travelDate });
          this.searched.set(true);
        },
        error: (err: ErrorResponse) => {
          this.results.set([]);
          this.searched.set(false);
          this.errorMessage.set(err.message);
        },
      });
  }
}
