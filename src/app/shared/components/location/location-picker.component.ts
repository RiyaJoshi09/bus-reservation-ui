import { Component, DestroyRef, Input, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatInputModule } from '@angular/material/input';
import { LocationOption } from '../../../core/models/location.models';
import { LocationService } from '../../../core/services/location.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, Observable, of, switchMap, tap } from 'rxjs';
import { MatOptionModule } from '@angular/material/core';

export const isOption = (v: unknown): v is LocationOption => !!v && typeof v === 'object';
export const optionRequired: ValidatorFn = c => (isOption(c.value) ? null : { option: true });

export function buildLocationGroup(seed: {state?: LocationOption; city?: LocationOption; area?: LocationOption} = {}) {
  return new FormGroup({
    state: new FormControl<LocationOption | string | null>(seed.state ?? null, optionRequired),
    city: new FormControl<LocationOption | string | null>(seed.city ?? null, optionRequired),
    area: new FormControl<LocationOption | string | null>(seed.area ?? null, optionRequired),
  });
}

@Component({
  selector: 'app-location-picker',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatOptionModule, MatAutocompleteModule],
  templateUrl: './location-picker.component.html',
  styleUrl: './location-picker.component.scss'
})
export class LocationPickerComponent implements OnInit{

  @Input({ required: true }) group!: FormGroup;

  private allStates: LocationOption[] = [];
  stateOptions: LocationOption[] = [];
  cityOptions: LocationOption[] = [];
  areaOptions: LocationOption[] = [];
  loading = { city: false, area: false };
  addOption: { city: LocationOption | null; area: LocationOption | null } = { city: null, area: null };

  constructor(private api: LocationService, private destroyRef: DestroyRef) {}

  get state() { return this.group.get('state')!; }
  get city()  { return this.group.get('city')!; }
  get area()  { return this.group.get('area')!; }

  display = (o: LocationOption | string | null) => (typeof o === 'string' ? o : o?.name ?? '');

  ngOnInit() {
    if(!isOption(this.state.value)) this.city.disable();
    if(!isOption(this.city.value)) this.area.disable();

    this.api.getStates().subscribe(s => { this.allStates = s; this.stateOptions = s; });

    // STATE: filter the preloaded list locally; any change resets everything below it
    this.state.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(v => {
      if (typeof v === 'string') {
        const q = v.trim().toLowerCase();
        this.stateOptions = this.allStates.filter(s => s.name.toLowerCase().includes(q));
      }
      this.city.reset(null);
      this.city.disable();
      if (isOption(v)) { this.city.enable(); this.city.setValue(''); }
    });

    // CITY changes reset the area
    this.city.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(v => {
      this.area.reset(null);
      this.area.disable();
      if (isOption(v)) { this.area.enable(); this.area.setValue(''); }
    });

    this.typeahead(this.city, 'city', q => this.api.searchCities(this.state.value.id, q))
      .subscribe(o => (this.cityOptions = o));

    // a brand-new city has no areas yet, so skip the API call
    this.typeahead(this.area, 'area', q => {
      const c = this.city.value as LocationOption;
      return c?.id ? this.api.searchAreas(c.id, q) : of([]);
    }).subscribe(o => (this.areaOptions = o));
  }

  private typeahead(
    ctrl: AbstractControl,
    key: 'city' | 'area',
    fetch: (q: string) => Observable<LocationOption[]>
  ) {
    return ctrl.valueChanges.pipe(
      map(v => (typeof v === 'string' ? v.trim() : null)),   // non-string = selected/reset
      debounceTime(250),
      tap(q => { if (q !== null) this.loading[key] = true; }),
      switchMap(q => {
        if (q === null) { this.addOption[key] = null; return of([] as LocationOption[]); }
        return fetch(q).pipe(
          catchError(() => of([] as LocationOption[])),
          tap(opts => {
            const exact = opts.some(o => o.name.toLowerCase() === q.toLowerCase());
            this.addOption[key] = q.length >= 2 && !exact ? { id: null, name: q, isNew: true } : null;
            this.loading[key] = false;
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    );
  }
}

// use when building the request
export function toRoutePointLocation(g: FormGroup) {
  const { state, city, area } = g.getRawValue();
  return {
    stateId: state.id,
    cityId: city.id,        // null if the user added a new city
    cityName: city.name,
    areaId: area.id,        // null if the user added a new area
    areaName: area.name,
  };
}