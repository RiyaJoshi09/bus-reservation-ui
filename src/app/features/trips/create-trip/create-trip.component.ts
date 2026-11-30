import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { ErrorResponse } from '../../../core/models/auth.models';
import { CreateTripRequest } from '../../../core/models/trip.models';
import { TripService } from '../../../core/services/trip.service';
import { TripFormComponent } from '../trip-form/trip-form.component';
import { tripErrorText } from '../../../core/utils/trip.utils';


@Component({
  selector: 'app-create-trip',
  imports: [MatCardModule, TripFormComponent],
  templateUrl: './create-trip.component.html',
  styleUrl: './create-trip.component.scss'
})
export class CreateTripComponent {
  private tripService = inject(TripService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  loading = signal(false);
  errorMessage = signal('');

  create(req: CreateTripRequest): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.tripService.create(req).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => {
        this.snackBar.open('Trip submitted for approval.', 'Close', { duration: 5000 });
        this.router.navigateByUrl('/trip-manager/trips');
      },

      error: (err: ErrorResponse) => {
        const msg = tripErrorText(err);
        this.errorMessage.set(msg);
        this.snackBar.open(msg, 'Close', { duration: 6000 });
      },

    });
  }

  back(): void { this.router.navigateByUrl('/trip-manager/trips'); }

}
