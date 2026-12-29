import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, finalize } from 'rxjs';
import { DeletionPreview } from '../../../core/models/user.models';
import { ErrorResponse } from '../../../core/models/auth.models';

export interface DeleteAccountDialogData {
  kind: 'user' | 'admin';
  loadPreview?: () => Observable<DeletionPreview>;   // customers only
  delete: () => Observable<unknown>;
}

@Component({
  selector: 'app-delete-account-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, CurrencyPipe, DatePipe],
  templateUrl: './delete-account-dialog.component.html',
})
export class DeleteAccountDialogComponent implements OnInit {
  private ref = inject(MatDialogRef<DeleteAccountDialogComponent, boolean>);
  data = inject<DeleteAccountDialogData>(MAT_DIALOG_DATA);

  loading = signal(!!this.data.loadPreview);
  loadError = signal('');
  deleting = signal(false);
  errorMessage = signal('');
  preview = signal<DeletionPreview | null>(null);
  showTickets = signal(false);

  ngOnInit(): void {
    this.data.loadPreview?.().subscribe({
      next: (p) => { this.preview.set(p); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.loadError.set(err.message); this.loading.set(false); },
    });
  }

  confirm(): void {
    this.deleting.set(true);
    this.errorMessage.set('');
    this.data.delete().pipe(finalize(() => this.deleting.set(false))).subscribe({
      next: () => this.ref.close(true),
      error: (err: ErrorResponse) => this.errorMessage.set(err.message),   // e.g. "must be at least one super manager"
    });
  }

  close(): void { this.ref.close(false); }
}
