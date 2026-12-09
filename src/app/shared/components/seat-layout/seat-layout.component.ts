import { Component, computed, input, output } from '@angular/core';
import { Layout } from '../../../core/models/bus.models';

const SIDES: Record<Layout, [number, number]> = {
  ONE_TWO: [1, 2],
  TWO_TWO: [2, 2],
  TWO_THREE: [2, 3],
};

@Component({
  selector: 'app-seat-layout',
  styles: [`
    .bus { display: inline-block; padding: 1rem 1.25rem; background: #fff;
           border: 2px solid var(--color-sky-blue); border-radius: 1.25rem; }
    .front { text-align: center; padding-bottom: .5rem; margin-bottom: .75rem;
             border-bottom: 2px dashed var(--color-sky-blue); }
    .row-seats { display: flex; justify-content: center; gap: .4rem; margin-bottom: .4rem; }
    .seat { width: 2.5rem; height: 2.5rem; padding: 0; cursor: pointer; font-weight: 600; font-size: .85rem;
            border: 2px solid var(--color-navy); border-radius: .5rem;
            background: var(--color-cream); color: var(--color-navy); transition: transform .1s; }
    .seat:hover:not(:disabled) { transform: translateY(-2px); }
    .seat.selected { background: var(--color-navy); color: #fff; }
    .seat.booked { cursor: not-allowed; color: #6b7280; border-color: #9ca3af;
                   background: repeating-linear-gradient(45deg, #e5e7eb, #e5e7eb 4px, #d1d5db 4px, #d1d5db 8px); }
    .gap { width: 2.5rem; height: 2.5rem; }
    .aisle { width: 2.5rem; }
    .swatch { display: inline-block; width: 1rem; height: 1rem; border-radius: .25rem;
              border: 2px solid var(--color-navy); vertical-align: middle; margin-right: .3rem; }
  `],
  template: `
    <div class="bus">
      <div class="front small text-body-secondary">Front of the bus</div>
      @for (row of rows(); track $index) {
        <div class="row-seats">
          @for (cell of row; track $index) {
            @if (cell > 0) {
              <button type="button" class="seat"
                      [class.selected]="isSelected(cell)" [class.booked]="isBooked(cell)"
                      [disabled]="isBooked(cell) || disabled()"
                      [attr.aria-label]="'Seat ' + cell + (isBooked(cell) ? ', booked' : '')"
                      (click)="seatToggled.emit(cell)">{{ cell }}</button>
            } @else if (cell === 0) {
              <span class="aisle"></span>
            } @else {
              <span class="gap"></span>
            }
          }
        </div>
      }
    </div>
    <div class="d-flex flex-wrap gap-3 small mt-2">
      <span><span class="swatch" style="background: var(--color-cream)"></span>Available</span>
      <span><span class="swatch" style="background: var(--color-navy)"></span>Selected</span>
      <span><span class="swatch" style="background: #d1d5db; border-color: #9ca3af"></span>Booked</span>
    </div>
  `,
})
export class SeatLayoutComponent {
  layout = input.required<Layout>();
  capacity = input.required<number>();
  booked = input<number[]>([]);
  selected = input<number[]>([]);
  disabled = input(false);
  seatToggled = output<number>();

  private bookedSet = computed(() => new Set(this.booked()));
  private selectedSet = computed(() => new Set(this.selected()));

  /** Rows of cells: seat number, 0 = aisle, -1 = no seat. */
rows = computed(() => {
  const [left, right] = SIDES[this.layout()];
  const perRow = left + right;
  const total = this.capacity();
  const rows: number[][] = [];

  // The back row has a seat where the aisle would be, so it holds perRow + 1 seats.
  // That fits when capacity = perRow * (number of rows) + 1.
  const hasBackRow = total > perRow && (total - 1) % perRow === 0;
  const normalSeats = hasBackRow ? total - (perRow + 1) : total;

  let seat = 1;
  while (seat <= normalSeats) {
    const cells: number[] = [];
    for (let i = 0; i < perRow; i++) {
      if (i === left) cells.push(0);                          // aisle
      cells.push(seat <= normalSeats ? seat++ : -1);          // -1 = empty slot
    }
    rows.push(cells);
  }

  if (hasBackRow) {
    // One unbroken row: the seat in the middle sits where the aisle is
    rows.push(Array.from({ length: perRow + 1 }, (_, i) => seat + i));
  }
  return rows;
});


  isBooked(seat: number): boolean { return this.bookedSet().has(seat); }
  isSelected(seat: number): boolean { return this.selectedSet().has(seat); }
}
