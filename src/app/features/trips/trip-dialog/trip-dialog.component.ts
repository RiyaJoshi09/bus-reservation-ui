import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, finalize, timeout } from 'rxjs';
import { ApprovalStatus } from '../../../core/models/bus.models';
import { CreateTripRequest, Trip, UpdateTripRequest } from '../../../core/models/trip.models';
import { AuthService } from '../../../core/services/auth.service';
import { TripService } from '../../../core/services/trip.service';
import { personName } from '../../../core/utils/bus.utils';
import { busFacts, daysLabel, scheduleLabel, stopsToTimeline, tripErrorText } from '../../../core/utils/trip.utils';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TripTimelineComponent } from '../../../shared/components/trip-timeline/trip-timeline.component';
import { TripFormComponent } from '../trip-form/trip-form.component';

export interface TripDialogData { trip: Trip; editable?: boolean; }

function errorText(err: { name?: string; message?: string }): string {
  return err?.name === 'TimeoutError'
    ? 'The server took too long to respond. Please try again.'
    : tripErrorText(err);
}


@Component({
  selector: 'app-trip-dialog',
  imports: [
    CurrencyPipe, DatePipe, MatDialogModule, MatButtonModule,
    StatusBadgeComponent, TripTimelineComponent, TripFormComponent,
  ],
  templateUrl: './trip-dialog.component.html',
})
export class TripDialogComponent {
  private data = inject<TripDialogData>(MAT_DIALOG_DATA);
  private dialogRef = inject<MatDialogRef<TripDialogComponent, boolean>>(MatDialogRef);
  private tripService = inject(TripService);
  private snackBar = inject(MatSnackBar);
  private auth = inject(AuthService);

  readonly trip = this.data.trip;
  readonly personName = personName;
  readonly schedule = scheduleLabel(this.trip);
  readonly days = daysLabel(this.trip.journeyDays);
  readonly stops = stopsToTimeline(this.trip);
  readonly facts = busFacts(this.trip.busId);

  readonly canModify = this.auth.role() === 'TRIP_MANAGER' && this.data.editable === true;
  readonly canReview = this.auth.role() === 'SUPER_MANAGER' && this.trip.approvalStatus === 'PENDING';
  readonly editNotice = this.trip.approvalStatus !== 'PENDING'
    ? `Saving changes will move this trip from ${this.trip.approvalStatus.toLowerCase()} back to pending. Your Super Manager will need to approve it again.`
    : null;

  mode = signal<'view' | 'edit' | 'delete'>('view');
  busy = signal(false);
  actionError = signal('');

  constructor() {
    this.dialogRef.disableClose = true; // we decide when it may close
    this.dialogRef.backdropClick().subscribe(() => this.close());
    this.dialogRef.keydownEvents().pipe(filter((e) => e.key === 'Escape')).subscribe(() => this.close());
  }

  close(): void {
    if (this.mode() === 'edit' || this.busy()) return; // protect unsaved edits
    this.dialogRef.close(true);
  }

  startEdit(): void { this.actionError.set(''); this.mode.set('edit'); }
  startDelete(): void { this.actionError.set(''); this.mode.set('delete'); }
  backToView(): void { this.actionError.set(''); this.mode.set('view'); }

  onSave(req: CreateTripRequest): void {
    // The form emits a full request. An update has no routeId.
    const update: UpdateTripRequest = {
      busId: req.busId, basePrice: req.basePrice, startTime: req.startTime, journeyDays: req.journeyDays,
    };
    const wasReviewed = this.trip.approvalStatus !== 'PENDING';
    this.run(this.tripService.update(this.trip.id, update),
      wasReviewed ? 'Trip updated and sent for approval again.' : 'Trip updated.');
  }

  confirmDelete(): void {
    this.run(this.tripService.delete(this.trip.id), 'Trip deleted.');
  }

  review(status: ApprovalStatus): void {
    this.run(this.tripService.setApproval(this.trip.id, status),
      `Trip ${status === 'APPROVED' ? 'approved' : 'rejected'}.`);
  }

  private run(request$: ReturnType<TripService['delete']>, successMessage: string): void {
    this.busy.set(true);
    this.actionError.set('');
    request$.pipe(timeout(20000), finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.snackBar.open(successMessage, 'Close', { duration: 4000 });
        this.dialogRef.close(true); // true = changed, so the list reloads
      },
      error: (err) => this.actionError.set(errorText(err)),
    });
  }
}
