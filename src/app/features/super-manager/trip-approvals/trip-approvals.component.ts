
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { ApprovalStatus } from '../../../core/models/bus.models';
import { Trip } from '../../../core/models/trip.models';
import { TripService } from '../../../core/services/trip.service';
import { personName } from '../../../core/utils/bus.utils';
import { daysLabel, scheduleLabel, tripLastActivity } from '../../../core/utils/trip.utils';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TripDialogComponent } from '../../trips/trip-dialog/trip-dialog.component';

type Filter = 'ALL' | ApprovalStatus;

@Component({
  selector: 'app-trip-approvals',
  imports: [CurrencyPipe, DatePipe, MatTableModule, MatButtonModule, MatButtonToggleModule, MatProgressSpinnerModule, StatusBadgeComponent],
  templateUrl: './trip-approvals.component.html',
})
export class TripApprovalsComponent implements OnInit {
  private tripService = inject(TripService);
  private dialog = inject(MatDialog);

  readonly columns = ['bus', 'route', 'schedule', 'days', 'price', 'activity', 'status', 'actions'];
  readonly scheduleLabel = scheduleLabel;
  readonly daysLabel = daysLabel;
  readonly personName = personName;

  trips = signal<Trip[]>([]);
  filter = signal<Filter>('PENDING');
  loading = signal(true);
  errorMessage = signal('');

  visible = computed(() => {
    const f = this.filter();
    const list = f === 'ALL' ? this.trips() : this.trips().filter((t) => t.approvalStatus === f);
    return [...list];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.tripService.getAll().subscribe({
      next: (list) => { this.trips.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  open(t: Trip): void {
    this.dialog
      .open(TripDialogComponent, { data: { trip: t }, width: '760px', maxWidth: '95vw' }) // not editable here
      .afterClosed()
      .subscribe((changed) => { if (changed) this.load(); });
  }
}