import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ErrorResponse } from '../../../core/models/auth.models';
import { Booking, TicketStatus } from '../../../core/models/booking.models';
import { BookingService } from '../../../core/services/booking.service';
import { TICKET_BADGE, TICKET_LABEL, groupByPnr } from '../../../core/utils/booking.utils';
import { CancelTicketDialogComponent } from '../cancel-ticket-dialog/cancel-ticket-dialog.component';

type Filter = 'ALL' | TicketStatus;

@Component({
  selector: 'app-my-bookings',
  imports: [CurrencyPipe, DatePipe, RouterLink, MatButtonModule, MatButtonToggleModule, MatProgressSpinnerModule],
  templateUrl: './my-bookings.component.html',
  styleUrl: './my-bookings.component.scss'
})
export class MyBookingsComponent implements OnInit{

  private bookingService = inject(BookingService);
  private dialog = inject(MatDialog);

  readonly label = TICKET_LABEL;
  readonly badge = TICKET_BADGE;

  bookings = signal<Booking[]>([]);
  filter = signal<Filter>('ALL');
  loading = signal(true);
  errorMessage = signal('');

  counts = computed(() => {
    const all = this.bookings();
    const n = (s: TicketStatus) => all.filter((b) => b.ticketStatus === s).length;
    return { ALL: all.length, ACTIVE: n('ACTIVE'), INACTIVE: n('INACTIVE'), CANCELLED: n('CANCELLED') };
  });

  groups = computed(() => {
    const f = this.filter();
    const list = f === 'ALL' ? this.bookings() : this.bookings().filter((b) => b.ticketStatus === f);
    return groupByPnr(list);
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.bookingService.getMine().subscribe({
      next: (list) => { this.bookings.set(list); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  cancel(ticket: Booking): void {
    this.dialog
      .open(CancelTicketDialogComponent, { data: { booking: ticket }, width: '460px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((changed) => { if (changed) this.load(); });
  }
}