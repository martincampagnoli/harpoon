import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {
  type IngestJobRequest,
  IngestJobRequestSchema,
} from '@harpoon/contracts';

type Mode = 'url' | 'text';

/** Paste a link or the posting text; emits a validated request. */
@Component({
  selector: 'hp-ingest-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <form
      class="hp-section"
      novalidate
      (submit)="$event.preventDefault(); submit()"
      aria-labelledby="ingest-title"
    >
      <header class="head">
        <h2 id="ingest-title">Add a job</h2>
        <mat-button-toggle-group
          [value]="mode()"
          (change)="mode.set($event.value); localError.set(null)"
          aria-label="Add by"
          hideSingleSelectionIndicator
        >
          <mat-button-toggle value="url">Link</mat-button-toggle>
          <mat-button-toggle value="text">Text</mat-button-toggle>
        </mat-button-toggle-group>
      </header>
      @if (mode() === 'url') {
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Job posting link</mat-label>
          <input
            matInput
            type="url"
            [formField]="fields.url"
            placeholder="https://…"
          />
          <mat-hint
            >Harpoon reads the page once. If the site needs a login or
            JavaScript, paste the text instead.</mat-hint
          >
        </mat-form-field>
      } @else {
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Posting text</mat-label>
          <textarea matInput rows="8" [formField]="fields.text"></textarea>
          <mat-hint
            >Paste the whole ad: title, company, requirements, salary.</mat-hint
          >
        </mat-form-field>
      }
      @if (localError() || error()) {
        <p class="error" role="alert">{{ localError() || error() }}</p>
      }
      <div>
        <button mat-flat-button type="submit" [disabled]="busy() || empty()">
          {{ busy() ? 'Reading the posting…' : 'Add job' }}
        </button>
      </div>
    </form>
  `,
  styles: `
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .error {
      margin: 0;
      color: var(--mat-sys-error);
    }
  `,
})
export class IngestPanel {
  readonly busy = input(false);
  /** Error from the server, shown under the input. */
  readonly error = input<string | null>(null);
  readonly ingest = output<IngestJobRequest>();

  protected readonly mode = signal<Mode>('url');
  protected readonly localError = signal<string | null>(null);
  private readonly model = signal({ url: '', text: '' });
  protected readonly fields = form(this.model);

  protected readonly empty = computed(() => {
    const value = this.model()[this.mode()];
    return value.trim() === '';
  });

  /** Clears the input after a successful add. */
  reset(): void {
    this.model.set({ url: '', text: '' });
    this.localError.set(null);
  }

  protected submit(): void {
    const value = this.model()[this.mode()].trim();
    const parsed = IngestJobRequestSchema.safeParse(
      this.mode() === 'url' ? { url: value } : { text: value },
    );
    if (!parsed.success) {
      this.localError.set(
        this.mode() === 'url'
          ? 'That does not look like a web link (https://…).'
          : (parsed.error.issues[0]?.message ?? 'Paste the full posting.'),
      );
      return;
    }
    this.localError.set(null);
    this.ingest.emit(parsed.data);
  }
}
