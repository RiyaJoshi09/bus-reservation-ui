import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { SelectOption } from '../../../core/models/select-option.models';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { catchError, debounceTime, filter, map, Observable, of, Subject, switchMap, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatError, MatFormFieldModule, MatHint } from '@angular/material/form-field';
import { MatOptionModule } from '@angular/material/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatInput, MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-options-autocomplete',
  imports: [MatError, MatOptionModule, MatHint, ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule, MatAutocompleteModule],
  templateUrl: './options-autocomplete.component.html',
  styleUrl: './options-autocomplete.component.scss'
})
export class OptionsAutocompleteComponent {

  control = input.required<FormControl<SelectOption | string | null>>();
  label = input.required<string>();
  search = input.required<(q: string) => Observable<SelectOption[]>>();
  emptyText = input('No matches found');

  options = signal<SelectOption[]>([]);
  loading = signal(false);

  private destroyRef = inject(DestroyRef);
  private query$ = new Subject<string>();

  display = (o: SelectOption | string | null) => (typeof o === 'string' ? o : o?.name ?? '');

  ngOnInit() {
    this.control().valueChanges.pipe(
      filter((v): v is string => typeof v === 'string'),
      map(v => v.trim()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(q => this.query$.next(q));

    this.query$.pipe(
      debounceTime(250),
      tap(() => this.loading.set(true)),
      switchMap(q => this.search()(q).pipe(catchError(() => of([] as SelectOption[])))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(res => { this.options.set(res); this.loading.set(false); });
  }

  onFocus() {
    if (this.options().length) return;
    const v = this.control().value;
    this.query$.next(typeof v === 'string' ? v.trim() : '');
  }
}