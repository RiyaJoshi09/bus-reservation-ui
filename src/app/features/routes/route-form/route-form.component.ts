import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormArray, FormBuilder, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BusRoute, CreateRouteRequest } from '../../../core/models/route.models';
import { LocationOption } from '../../../core/models/location.models';
import { parseDuration, toIsoDuration } from '../../../core/utils/duration.utils';
import { sortedPoints } from '../../../core/utils/route.utils';
import { integerValidator } from '../../../core/validators/bus.validators';
import { increasingFromStart, minPoints, uniqueAreas } from '../../../core/validators/route.validators';
import { LocationPickerComponent, buildLocationGroup, toRoutePointLocation} from '../../../shared/components/location/location-picker.component';

interface PointSeed {
  state: LocationOption; city: LocationOption; area: LocationOption;
  hours: number; minutes: number; fare: number;
}

function createPoint(fb: NonNullableFormBuilder, seed: Partial<PointSeed> = {}) {
  return fb.group({
    location: buildLocationGroup(seed),
    hours: [seed.hours ?? 0, [Validators.required, Validators.min(0), Validators.max(99), integerValidator]],
    minutes: [seed.minutes ?? 0, [Validators.required, Validators.min(0), Validators.max(59), integerValidator]],
    fare: [seed.fare ?? 0, [Validators.required, Validators.min(0)]],
  });
}
type PointGroup = ReturnType<typeof createPoint>;

@Component({
  selector: 'app-route-form',
  imports: [
    ReactiveFormsModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule, LocationPickerComponent,
  ],
  templateUrl: './route-form.component.html',
})
export class RouteFormComponent implements OnInit {
  private fb = inject(FormBuilder).nonNullable;

  route = input<BusRoute | null>(null);
  submitLabel = input('Save route');
  busy = input(false);
  errorMessage = input('');
  saved = output<CreateRouteRequest>();
  cancelled = output<void>();

  submitted = signal(false);

  points = new FormArray<PointGroup>([], { validators: [minPoints(2), uniqueAreas, increasingFromStart] });
  form = this.fb.group({
    routeName: ['', [Validators.required, Validators.maxLength(100)]],
    points: this.points,
  });

  ngOnInit(): void {
    const r = this.route();
    if (r) {
      this.form.controls.routeName.setValue(r.routeName);
      sortedPoints(r.routePoints).forEach((p) => {
        const a = p.areaId;                       // AreaInfo, now carrying cityId and stateId
        const d = parseDuration(p.estimatedDuration);
        this.points.push(createPoint(this.fb, {
          state: a ? { id: a.stateId, name: a.stateName } : undefined,
          city:  a ? { id: a.cityId,  name: a.cityName }  : undefined,
          area:  a ? { id: a.id,      name: a.areaName }  : undefined,
          hours: d.hours, minutes: d.minutes, fare: p.fare,
        }));
      });
    } else {
      this.points.push(createPoint(this.fb)); // start
      this.points.push(createPoint(this.fb)); // destination
    }
  }

  //stops
  addPoint(): void {
    this.points.insert(Math.max(this.points.length - 1, 0), createPoint(this.fb));
  }
  remove(i: number): void {
    if (this.points.length > 2) this.points.removeAt(i);
  }
  move(i: number, delta: -1 | 1): void {
    const ctrl = this.points.at(i);
    this.points.removeAt(i);
    this.points.insert(i + delta, ctrl);
  }

  submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const lastIndex = v.points.length - 1;

    this.saved.emit({
      routeName: v.routeName.trim(),
      routePoints: v.points.map((p, i) => ({
        ...toRoutePointLocation(this.points.at(i).controls.location), // stateId, cityId, cityName, areaId, areaName
        orderNumber: i + 1,
        isEnd: i === lastIndex,
        estimatedDuration: i === 0 ? 'PT0S' : toIsoDuration(p.hours ?? 0, p.minutes ?? 0),
        fare: i === 0 ? 0 : Number(p.fare ?? 0),
      })),
    });
  }
}
