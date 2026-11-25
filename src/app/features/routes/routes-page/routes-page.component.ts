
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { ErrorResponse } from '../../../core/models/auth.models';
import { BusRoute } from '../../../core/models/route.models';
import { RouteService } from '../../../core/services/route.service';
import { routePath } from '../../../core/utils/route.utils';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { RouteDialogComponent } from '../route-dialog/route-dialog.component';
import { personName } from '../../../core/utils/bus.utils';

@Component({
  selector: 'app-routes-page',
  imports: [
    DatePipe, RouterLink, MatTableModule, MatButtonModule,
    MatProgressSpinnerModule, StatusBadgeComponent,
  ],
  templateUrl: './routes-page.component.html',
})
export class RoutesPageComponent implements OnInit {
  private routeService = inject(RouteService);
  private dialog = inject(MatDialog);

  readonly columns = ['routeName', 'path', 'status', 'updated', 'actions'];
  readonly personName = personName;
  readonly routePath = routePath;

  routes = signal<BusRoute[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  visible = computed(() => [... this.routes()]);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.routeService.getMyRoutes().subscribe({
      next: (list) => { this.routes.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  open(r: BusRoute): void {
    this.dialog
      .open(RouteDialogComponent, {
        data: { routeId: r.id, editable: true },
        width: '760px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((changed) => { if (changed) this.load(); });
  }
}