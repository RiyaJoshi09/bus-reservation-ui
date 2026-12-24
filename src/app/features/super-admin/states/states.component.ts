import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormGroupDirective, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LocationService } from '../../../core/services/location.service';
import { StateItem } from '../../../core/models/location.models';
import { ErrorResponse } from '../../../core/models/auth.models';

@Component({
  selector: 'app-states',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule,
            MatIconModule, MatTableModule, MatProgressSpinnerModule],
  templateUrl: './states.component.html',
})
export class StatesComponent implements OnInit {
  private fb = inject(NonNullableFormBuilder);
  private locations = inject(LocationService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private formDir = viewChild(FormGroupDirective);

  readonly columns = ['name', 'country', 'actions'];

  states = signal<StateItem[]>([]);
  loading = signal(true);
  saving = signal(false);
  deletingId = signal<string | null>(null);
  errorMessage = signal('');     // load errors
  formError = signal('');        // add errors (409 duplicate etc.)
  search = signal('');

  visible = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.states().filter((s) => !q || s.name.toLowerCase().includes(q));
  });

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    country: ['India', [Validators.required, Validators.maxLength(100)]],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.locations.getStatesDetailed().subscribe({            
      next: (list) => { this.states.set(this.sorted(list)); this.loading.set(false); },
      error: (err: ErrorResponse) => { this.errorMessage.set(err.message); this.loading.set(false); },
    });
  }

  add(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.formError.set('');
    const value = this.form.getRawValue();
    this.locations.addState(value).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (created) => {
        this.states.update((list) => this.sorted([...list, created]));
        // resetForm clears the "submitted" state too, so no instant red errors on the empty field
        this.formDir()?.resetForm({ name: '', country: value.country });
        this.snackBar.open(`${created.name} added.`, 'Close', { duration: 3000 });
      },
      error: (err: ErrorResponse) => this.formError.set(err.message),
    });
  }

  remove(state: StateItem): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${state.name}?`,
        message: 'This only works if no cities have been added under this state.',
        confirmText: 'Delete',
      },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.deletingId.set(state.id);
      this.locations.deleteState(state.id).pipe(finalize(() => this.deletingId.set(null))).subscribe({
        next: () => {
          this.states.update((list) => list.filter((s) => s.id !== state.id));
          this.snackBar.open(`${state.name} deleted.`, 'Close', { duration: 3000 });
        },
        error: (err: ErrorResponse) => this.snackBar.open(err.message, 'Close', { duration: 6000 }),
      });
    });
  }

  private sorted(list: StateItem[]): StateItem[] {
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }
}