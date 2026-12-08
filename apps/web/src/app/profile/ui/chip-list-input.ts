import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';

let nextId = 0;

/**
 * A list of short strings edited as chips (links, skills, deal-breakers).
 * Binds with [formField] like a native input.
 */
@Component({
  selector: 'hp-chip-list-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatChipsModule, MatFormFieldModule, MatIconModule],
  template: `
    <mat-form-field
      appearance="outline"
      class="field"
      subscriptSizing="dynamic"
    >
      <mat-label>{{ label() }}</mat-label>
      <mat-chip-grid #grid [attr.aria-label]="label()" [disabled]="disabled()">
        @for (item of value(); track $index) {
          <mat-chip-row (removed)="remove($index)">
            {{ item }}
            <button
              matChipRemove
              type="button"
              [attr.aria-label]="'Remove ' + item"
            >
              <mat-icon fontSet="material-symbols-rounded">close</mat-icon>
            </button>
          </mat-chip-row>
        }
        <input
          [id]="inputId"
          [placeholder]="placeholder()"
          [matChipInputFor]="grid"
          [matChipInputAddOnBlur]="true"
          (matChipInputTokenEnd)="add($event)"
        />
      </mat-chip-grid>
      @if (hint()) {
        <mat-hint>{{ hint() }}</mat-hint>
      }
    </mat-form-field>
    @for (error of errors(); track $index) {
      <p class="error" role="alert">{{ error.message }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .field {
      width: 100%;
    }
    .error {
      margin: 4px 16px 0;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-error);
    }
  `,
})
export class ChipListInput implements FormValueControl<string[]> {
  readonly value = model<string[]>([]);
  readonly disabled = input(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly label = input.required<string>();
  readonly placeholder = input('Type and press Enter');
  readonly hint = input<string>('');

  protected readonly inputId = `hp-chip-input-${nextId++}`;

  protected add(event: MatChipInputEvent): void {
    const text = event.value.trim();
    if (text && !this.value().includes(text)) {
      this.value.update((list) => [...list, text]);
    }
    event.chipInput.clear();
  }

  protected remove(index: number): void {
    this.value.update((list) => list.filter((_, i) => i !== index));
  }
}
