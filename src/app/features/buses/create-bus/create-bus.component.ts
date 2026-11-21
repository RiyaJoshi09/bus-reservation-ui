import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ErrorResponse } from '../../../core/models/auth.models';
import { CreateBusRequest, Layout } from '../../../core/models/bus.models';
import { BusService } from '../../../core/services/bus.service';
import { acLabel, BUS_LAYOUTS, layoutLabel, seatLabel } from '../../../core/utils/bus.utils';
import {
  atLeastOneChecked, integerValidator, normalizeVehicleNumber, vehicleNumberValidator,
} from '../../../core/validators/bus.validators';

@Component({
  selector: 'app-create-bus',
  imports: [
    ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCheckboxModule, MatSlideToggleModule, MatButtonModule, MatProgressSpinnerModule,
  ],
  templateUrl: './create-bus.component.html',
})
export class CreateBusComponent {
  private fb = inject(FormBuilder);
  private busService = inject(BusService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  readonly layouts = BUS_LAYOUTS;
  readonly layoutLabel = layoutLabel;
  readonly acLabel = acLabel;
  readonly seatLabel = seatLabel;

  form = this.fb.nonNullable.group(
    {
      vehicleNumber: ['', [Validators.required, vehicleNumberValidator]],
      busType: ['', [Validators.required, Validators.maxLength(50)]],
      layout: [null as Layout | null, Validators.required],
      capacity: [null as number | null, [Validators.required, Validators.min(1), Validators.max(60), integerValidator]],
      isAc: [false],
      isSeater: [false],
      isSleeper: [false],
    },
    { validators: atLeastOneChecked('isSeater', 'isSleeper') }
  );

  review = signal<CreateBusRequest | null>(null);
  confirmed = signal(false);
  loading = signal(false);
  errorMessage = signal('');

  goToReview(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.review.set({
      vehicleNumber: normalizeVehicleNumber(v.vehicleNumber), // review shows exactly what gets saved
      busType: v.busType.trim(),
      layout: v.layout!,
      capacity: v.capacity!,
      isAc: v.isAc,
      isSeater: v.isSeater,
      isSleeper: v.isSleeper,
    });
    this.confirmed.set(false);
    this.errorMessage.set('');
  }

  backToEdit(): void {
    this.review.set(null);
  }

  submit(): void {
    const payload = this.review();
    if (!payload || !this.confirmed() || this.loading()) return;

    this.loading.set(true);
    this.errorMessage.set('');

    this.busService.create(payload).subscribe({
      next: () => {
        this.snackBar.open(`${payload.vehicleNumber} was submitted for approval.`, 'Close', { duration: 5000 });
        this.router.navigateByUrl('/buses');
      },
      error: (err: ErrorResponse) => {
        this.errorMessage.set(err.message); // stays on the review step; "Back to edit" fixes e.g. a duplicate plate
        this.loading.set(false);
      },
    });
  }
}
