import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { Trip } from '../../../core/models/trip.models';
import { TripService } from '../../../core/services/trip.service';
import { personName } from '../../../core/utils/bus.utils';
import { daysLabel, scheduleLabel, tripLastActivity } from '../../../core/utils/trip.utils';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TripDialogComponent } from '../trip-dialog/trip-dialog.component';
import { CreateTripComponent } from '../create-trip/create-trip.component';

@Component({
  selector: 'app-trips-page',
  imports: [CurrencyPipe, DatePipe, RouterLink, MatTableModule, MatButtonModule, MatProgressSpinnerModule, StatusBadgeComponent],
  templateUrl: './trips-page.component.html',
})
export class TripsPageComponent implements OnInit {
  private tripService = inject(TripService);
  private dialog = inject(MatDialog);

  readonly columns = ['bus', 'route', 'schedule', 'days', 'price', 'status', 'activity', 'actions'];
  readonly scheduleLabel = scheduleLabel;
  readonly daysLabel = daysLabel;
  readonly personName = personName;

  trips = signal<Trip[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  visible = computed(() => [...this.trips()]);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.tripService.getMine().subscribe({
      next: (list) => { this.trips.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  open(t: Trip): void {
    this.dialog
      .open(TripDialogComponent, { data: { trip: t, editable: true }, width: '760px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((changed) => { if (changed) this.load(); });
  }

  add(): void {
    this.dialog.open(CreateTripComponent, { width: '760px', maxWidth: '95vw'})
    .afterClosed().subscribe((created) => {if (created) this.load();});
  }
}
