
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { ApprovalStatus } from '../../../core/models/bus.models';
import { BusRoute } from '../../../core/models/route.models';
import { RouteService } from '../../../core/services/route.service';
import { personName } from '../../../core/utils/bus.utils';
import { routePath } from '../../../core/utils/route.utils';
import { RouteDialogComponent } from '../../routes/route-dialog/route-dialog.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type Filter = 'ALL' | ApprovalStatus;

@Component({
  selector: 'app-route-approvals',
  imports: [DatePipe, MatTableModule, MatButtonModule, MatButtonToggleModule, MatProgressSpinnerModule, StatusBadgeComponent],
  templateUrl: './route-approvals.component.html',
})
export class RouteApprovalsComponent implements OnInit {
  private routeService = inject(RouteService);
  private dialog = inject(MatDialog);

  readonly columns = ['routeName', 'path', 'createdBy', 'status', 'actions'];
  readonly personName = personName;
  readonly routePath = routePath;

  routes = signal<BusRoute[]>([]);
  filter = signal<Filter>('PENDING');
  loading = signal(true);
  errorMessage = signal('');

  visible = computed(() => {
    const f = this.filter();
    const list = f === 'ALL' ? this.routes() : this.routes().filter((r) => r.approvalStatus === f);
    return [...list];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.routeService.getAll().subscribe({
      next: (list) => { this.routes.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  open(r: BusRoute): void {
    this.dialog
      .open(RouteDialogComponent, { data: { routeId: r.id }, width: '760px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((changed) => { if (changed) this.load(); });
  }
}