import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ErrorResponse } from '../../../core/models/auth.models';
import { CreateRouteRequest } from '../../../core/models/route.models';
import { RouteService } from '../../../core/services/route.service';
import { RouteFormComponent } from '../route-form/route-form.component';

@Component({
  selector: 'app-create-route',
  imports: [MatCardModule, RouteFormComponent],
  templateUrl: './create-route.component.html',
})
export class CreateRouteComponent {
  private routeService = inject(RouteService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  loading = signal(false);
  errorMessage = signal('');

  create(req: CreateRouteRequest): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.routeService.create(req).subscribe({
      next: () => {
        this.snackBar.open(`"${req.routeName}" was submitted for approval.`, 'Close', { duration: 5000 });
        this.router.navigateByUrl('/trip-manager/routes');
      },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  back(): void { this.router.navigateByUrl('/trip-manager/routes'); }
}
