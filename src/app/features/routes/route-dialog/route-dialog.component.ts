import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, finalize, switchMap, timeout } from 'rxjs';
import { ErrorResponse } from '../../../core/models/auth.models';
import { ApprovalStatus } from '../../../core/models/bus.models';
import { BusRoute, UpdateRouteRequest } from '../../../core/models/route.models';
import { AuthService } from '../../../core/services/auth.service';
import { RouteService } from '../../../core/services/route.service';
import { personName } from '../../../core/utils/bus.utils';
import { RouteTimelineComponent } from '../../../shared/components/route-timeline/route-timeline.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { RouteFormComponent } from '../route-form/route-form.component';

export interface RouteDialogData { routeId: string; editable?: boolean;}

@Component({
  selector: 'app-route-dialog',
  imports: [
    DatePipe, MatDialogModule, MatButtonModule, MatProgressSpinnerModule,
    StatusBadgeComponent, RouteTimelineComponent, RouteFormComponent,
  ],
  templateUrl: './route-dialog.component.html',
})
export class RouteDialogComponent {
  private data = inject<RouteDialogData>(MAT_DIALOG_DATA);
  private dialogRef = inject<MatDialogRef<RouteDialogComponent, boolean>>(MatDialogRef);
  private routeService = inject(RouteService);
  private snackBar = inject(MatSnackBar);
  private auth = inject(AuthService);

  readonly personName = personName;

  route = signal<BusRoute | null>(null);
  loading = signal(true);
  loadError = signal('');
  mode = signal<'view' | 'edit' | 'delete'>('view');
  busy = signal(false);
  actionError = signal('');
  private changed = false;

  isTripManager = computed(() => this.auth.role() === 'TRIP_MANAGER');
  canModify = computed(() => this.isTripManager() && this.data.editable === true);
  canReview = computed(() => this.auth.role() === 'SUPER_MANAGER' && this.route()?.approvalStatus === 'PENDING');

  constructor() {
    // We decide when the dialog may close (see close()).
    this.dialogRef.disableClose = true;
    this.dialogRef.backdropClick().subscribe(() => this.close());
    this.dialogRef.keydownEvents().pipe(filter((e) => e.key === 'Escape')).subscribe(() => this.close());
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.routeService.getById(this.data.routeId).subscribe({
      next: (r) => { this.route.set(r); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.loadError.set(err.message); this.loading.set(false); },
    });
  }

  /** Result tells the list whether to reload. Blocked while editing or saving. */
  close(): void {
    if (this.mode() === 'edit' || this.busy()) return;
    this.dialogRef.close(this.changed);
  }

  startEdit(): void { if (this.route()?.locked) return; this.actionError.set(''); this.mode.set('edit'); }
  startDelete(): void { if (this.route()?.locked) return; this.actionError.set(''); this.mode.set('delete'); }
  backToView(): void { this.actionError.set(''); this.mode.set('view'); }

  onSave(req: UpdateRouteRequest): void {
    const wasReviewed = this.route()?.approvalStatus !== 'PENDING';
    this.busy.set(true);
    this.actionError.set('');
    this.routeService.update(this.data.routeId, req)
      .pipe(timeout(20000),
      finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open(
            wasReviewed ? 'Route updated and sent for approval again.' : 'Route upated.',
            'Close', {duration: 4000}
          );
          this.dialogRef.close(true);
        },
        error: (err: ErrorResponse) => { this.actionError.set(err.message); this.busy.set(false); },
      });
  }

  confirmDelete(): void {
    this.busy.set(true);
    this.actionError.set('');
    this.routeService.delete(this.data.routeId).subscribe({
      next: () => {
        this.snackBar.open('Route deleted.', 'Close', { duration: 4000 });
        this.busy.set(false);
        this.dialogRef.close(true);
      },
      error: (err: ErrorResponse) => { this.actionError.set(err.message); this.busy.set(false); },
    });
  }

  review(status: ApprovalStatus): void {
    this.busy.set(true);
    this.actionError.set('');
    this.routeService.setApproval(this.data.routeId, status)
      .pipe(switchMap(() => this.routeService.getById(this.data.routeId)))
      .subscribe({
        next: (fresh) => {
          this.route.set(fresh);
          this.changed = true;
          this.busy.set(false);
          this.snackBar.open(`Route ${status === 'APPROVED' ? 'approved' : 'rejected'}.`, 'Close', { duration: 4000 });
        },
        error: (err: ErrorResponse) => { this.actionError.set(err.message); this.busy.set(false); },
      });
  }
}
