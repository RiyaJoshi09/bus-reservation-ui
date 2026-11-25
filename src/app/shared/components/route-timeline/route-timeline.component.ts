import { Component, computed, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RoutePoint } from '../../../core/models/route.models';
import { formatDuration } from '../../../core/utils/duration.utils';
import { sortedPoints } from '../../../core/utils/route.utils';


@Component({
  selector: 'app-route-timeline',
  imports: [CurrencyPipe],
  templateUrl: './route-timeline.component.html',
  styleUrl: './route-timeline.component.scss'
})
export class RouteTimelineComponent {
  points = input<RoutePoint[]>([]);
  sorted = computed(() => sortedPoints(this.points()));
  last = computed(() => this.sorted().at(-1) ?? null);
  readonly duration = formatDuration;

}
