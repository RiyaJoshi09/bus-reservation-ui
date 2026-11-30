import { Component, computed, input } from '@angular/core';
import { formatTime, timeToMinutes } from '../../../core/utils/time.utils';
import { CurrencyPipe } from '@angular/common';

export interface TimelineStop {
  id: string;
  area: string;
  city: string;
  arrival: string | null; // 'HH:mm' or 'HH:mm:ss'
  fare: number | null;
}

@Component({
  selector: 'app-trip-timeline',
  imports: [CurrencyPipe],
  templateUrl: './trip-timeline.component.html',
  styleUrl: './trip-timeline.component.scss'
})
export class TripTimelineComponent {
stops = input<TimelineStop[]>([]);

  rows = computed(() => {
    let day = 0;
    let prev: number | null = null;
    return this.stops().map((s) => {
      const m = timeToMinutes(s.arrival);
      if (m !== null) {
        if (prev !== null && m < prev) day++;
        prev = m;
      }
      return { ...s, label: formatTime(s.arrival), dayOffset: day };
    });
  });

}
