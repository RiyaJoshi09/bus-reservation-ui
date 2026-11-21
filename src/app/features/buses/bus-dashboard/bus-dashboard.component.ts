
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { Bus } from '../../../core/models/bus.models';
import { BusService } from '../../../core/services/bus.service';
import { acLabel, layoutLabel, seatLabel } from '../../../core/utils/bus.utils';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-bus-dashboard',
  imports: [DatePipe, RouterLink, MatCardModule, MatButtonModule, MatTableModule, MatProgressSpinnerModule, StatusBadgeComponent],
  templateUrl: './bus-dashboard.component.html',
})
export class BusDashboardComponent implements OnInit {
  private busService = inject(BusService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  readonly columns = ['vehicleNumber', 'busType', 'layout', 'capacity', 'features', 'status', 'createdAt', 'actions'];
  readonly layoutLabel = layoutLabel;
  readonly acLabel = acLabel;
  readonly seatLabel = seatLabel;

  buses = signal<Bus[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  busyId = signal<string | null>(null);

  statCards = computed(() => {
    const list = this.buses();
    const count = (s: string) => list.filter((b) => b.approvalStatus === s).length;
    return [
      { label: 'Total buses', value: list.length },
      { label: 'Pending approval', value: count('PENDING') },
      { label: 'Approved', value: count('APPROVED') },
      { label: 'Rejected', value: count('REJECTED') },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.busService.getMyBuses().subscribe({
      next: (list) => { this.buses.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  /** Step 1: look for linked trips before offering to delete. */
  remove(bus: Bus): void {
    this.busyId.set(bus.id);
    this.busService.getTrips(bus.id).subscribe({
      next: (trips) => {
        this.busyId.set(null);
        if (trips.length > 0) {
          this.snackBar.open(
            `${bus.vehicleNumber} has ${trips.length} trip(s) linked and cannot be deleted. Remove those trips first.`,
            'Close', { duration: 8000 }
          );
          return;
        }
        this.confirmDelete(bus);
      },
      error: (err: ErrorResponse) => {
        this.busyId.set(null);
        this.snackBar.open(err.message, 'Close', { duration: 6000 });
      },
    });
  }

  /** Step 2: confirm, then delete. */
  private confirmDelete(bus: Bus): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: 'Delete bus?', message: `Delete ${bus.vehicleNumber}? This cannot be undone.`, confirmText: 'Delete' },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.busyId.set(bus.id);
        this.busService.delete(bus.id).subscribe({
          next: () => {
            this.buses.update((l) => l.filter((b) => b.id !== bus.id));
            this.busyId.set(null);
            this.snackBar.open(`${bus.vehicleNumber} deleted.`, 'Close', { duration: 4000 });
          },
          error: (err: ErrorResponse) => {
            this.busyId.set(null);
            this.snackBar.open(err.message, 'Close', { duration: 6000 });
          },
        });
      });
  }
}
