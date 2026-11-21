import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  styles: [`
    .pill { padding: .2rem .7rem; border-radius: 1rem; font-size: .8rem; font-weight: 600; text-transform: capitalize; }
    .pending  { background: var(--color-sky-blue); color: var(--color-navy); }
    .approved, .active { background: var(--color-navy); color: #fff; }
    .rejected, .inactive { background: var(--color-dark-red); color: #fff; }
  `],
  templateUrl: `./status-badge.component.html`,
})
export class StatusBadgeComponent {
  status = input.required<string>();
  cls = computed(() => this.status().toLowerCase());
}
