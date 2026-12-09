
  import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { BOOKING_WINDOW_DAYS, MAX_SEATS_PER_BOOKING, REFUND_TIERS } from '../../../core/constants/booking-policy';

@Component({
  selector: 'app-help-page',
  imports: [RouterLink, MatButtonModule, MatExpansionModule],
  templateUrl: './help-page.component.html',
  styleUrl: './help-page.component.scss'
})
export class HelpPageComponent {
  readonly windowDays = BOOKING_WINDOW_DAYS;
  readonly maxSeats = MAX_SEATS_PER_BOOKING;
  readonly tiers = REFUND_TIERS;
}