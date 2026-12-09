import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize, timeout } from 'rxjs';
import { Booking, RefundPreview } from '../../../core/models/booking.models';
import { BookingService } from '../../../core/services/booking.service';

@Component({
  selector: 'app-cancel-ticket-dialog',
  imports: [CurrencyPipe, DatePipe, MatDialogModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <h2 mat-dialog-title>Cancel ticket</h2>

    <mat-dialog-content>
      <p class="mb-2">
        Seat <strong>{{ booking.seatNumber }}</strong> · {{ booking.passengerName }}<br />
        <span class="small text-body-secondary">
          {{ booking.boardingCity }} → {{ booking.droppingCity }},
          {{ booking.departureTime | date: 'EEE, d MMM, h:mm a' }}
        </span>
      </p>

      @if (loading()) {
        <div class="d-flex justify-content-center py-3"><mat-spinner diameter="32" /></div>
      } @else {
        @if (preview(); as p) {
        <div class="rounded-3 p-3" style="background: var(--color-cream)">
          <div class="d-flex justify-content-between"><span>Amount paid</span>
            <span>{{ p.paidAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</span></div>
          <div class="d-flex justify-content-between"><span>Deduction</span>
            <span>− {{ p.deductionAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</span></div>
          <hr class="my-2" />
          <div class="d-flex justify-content-between fw-bold"><span>You get back ({{ p.refundPercent }}%)</span>
            <span>{{ p.refundAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</span></div>
        </div>
        @if (p.refundPercent === 0) {
          <p class="small mt-2 mb-0">This ticket is too close to departure to be refunded.</p>
        }
        <p class="small text-body-secondary mt-2 mb-0">This cannot be undone.</p>
        }
      }

      @if (error()) { <div class="alert alert-danger py-2 mt-3 mb-0">{{ error() }}</div> }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button [disabled]="busy()" (click)="dialogRef.close(false)">Keep ticket</button>
      <button mat-flat-button [disabled]="busy() || loading() || !preview()" (click)="confirm()">
        @if (busy()) { <mat-spinner diameter="20" /> } @else { Cancel ticket }
      </button>
    </mat-dialog-actions>
  `,
})
export class CancelTicketDialogComponent implements OnInit {
  private data = inject<{ booking: Booking }>(MAT_DIALOG_DATA);
  private bookingService = inject(BookingService);
  private snackBar = inject(MatSnackBar);
  readonly dialogRef = inject<MatDialogRef<CancelTicketDialogComponent, boolean>>(MatDialogRef);

  readonly booking = this.data.booking;
  preview = signal<RefundPreview | null>(null);
  loading = signal(true);
  busy = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.bookingService.getRefundPreview(this.booking.id).subscribe({
      next: (p) => { this.preview.set(p); this.loading.set(false); },
      error: (err) => { this.error.set(err.message); this.loading.set(false); },
    });
  }

  confirm(): void {
    this.busy.set(true);
    this.error.set('');
    this.bookingService.cancel(this.booking.id)
      .pipe(timeout(20000), finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Ticket cancelled.', 'Close', { duration: 4000 });
          this.dialogRef.close(true);
        },
        error: (err) => this.error.set(
          err?.name === 'TimeoutError' ? 'The server took too long to respond. Please try again.' : err.message
        ),
      });
  }
}
