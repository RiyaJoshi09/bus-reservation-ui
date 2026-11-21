import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { ApprovalStatus, Bus } from '../../../core/models/bus.models';
import { BusService } from '../../../core/services/bus.service';
import { acLabel, layoutLabel, personName, seatLabel } from '../../../core/utils/bus.utils';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type Filter = 'ALL' | ApprovalStatus;

interface BusAction {
  target: ApprovalStatus;
  label: string;
  title: string;
  message: (vehicle: string) => string;
  done: string;
}

// Which buttons appear for which status. Approved/Rejected are final in the UI (assumption).
const ACTIONS: Record<string, BusAction[]> = {
  PENDING: [
    { target: 'APPROVED', label: 'Approve', title: 'Approve bus?', done: 'approved',
      message: (v) => `Approve ${v}? It becomes available for scheduling trips.` },
    { target: 'REJECTED', label: 'Reject', title: 'Reject bus?', done: 'rejected',
      message: (v) => `Reject ${v}? The Bus Manager will see it as rejected.` },
  ],
};

@Component({
  selector: 'app-bus-approvals',
  imports: [DatePipe, MatTableModule, MatButtonModule, MatButtonToggleModule, MatProgressSpinnerModule, StatusBadgeComponent],
  templateUrl: './bus-approvals.component.html',
})
export class BusApprovalsComponent implements OnInit {
  private busService = inject(BusService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  readonly columns = ['vehicleNumber', 'busType', 'layout', 'capacity', 'features', 'createdBy', 'status', 'actions'];
  readonly layoutLabel = layoutLabel;
  readonly acLabel = acLabel;
  readonly seatLabel = seatLabel;
  readonly personName = personName;

  buses = signal<Bus[]>([]);
  filter = signal<Filter>('PENDING');
  loading = signal(true);
  errorMessage = signal('');
  busyId = signal<string | null>(null);

  visible = computed(() => {
    const f = this.filter();
    return f === 'ALL' ? this.buses() : this.buses().filter((b) => b.approvalStatus === f);
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.busService.getAllBuses().subscribe({
      next: (list) => { this.buses.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  actionsFor(b: Bus): BusAction[] {
    return ACTIONS[b.approvalStatus] ?? [];
  }

  decide(bus: Bus, action: BusAction): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: { title: action.title, message: action.message(bus.vehicleNumber), confirmText: action.label },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.busyId.set(bus.id);
        this.busService.setApproval(bus.id, action.target).subscribe({
          next: () => {
            this.buses.update((l) => l.map((b) => (b.id === bus.id ? { ...b, approvalStatus: action.target } : b)));
            this.busyId.set(null);
            this.snackBar.open(`${bus.vehicleNumber} ${action.done}.`, 'Close', { duration: 4000 });
          },
          error: (err: ErrorResponse) => {
            this.busyId.set(null);
            this.snackBar.open(err.message, 'Close', { duration: 6000 });
          },
        });
      });
  }
}
