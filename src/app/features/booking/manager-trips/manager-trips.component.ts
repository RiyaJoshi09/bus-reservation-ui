
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { Trip } from '../../../core/models/trip.models';
import { AuthService } from '../../../core/services/auth.service';
import { TripService } from '../../../core/services/trip.service';
import { daysLabel, scheduleLabel, tripVehicle } from '../../../core/utils/trip.utils';

@Component({
  selector: 'app-manager-trips',
  imports: [RouterLink, MatTableModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './manager-trips.component.html',
  styleUrl: './manager-trips.component.scss'
})
export class ManagerTripsComponent implements OnInit{

  private tripService = inject(TripService);
  private auth = inject(AuthService);

  readonly columns = ['bus', 'route', 'schedule', 'days', 'actions'];
  readonly vehicle = tripVehicle;
  readonly scheduleLabel = scheduleLabel;
  readonly daysLabel = daysLabel;

  trips = signal<Trip[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  /** Only approved trips can have bookings. */
  visible = computed(() =>
    this.trips().filter((t) => t.approvalStatus === 'APPROVED')
  );

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    const source$ = this.auth.role() === 'SUPER_MANAGER' ? this.tripService.getAll() : this.tripService.getMine();
    source$.subscribe({
      next: (list) => { this.trips.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }
}