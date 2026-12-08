import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import type { FitVerdict } from '@harpoon/contracts';

const LABEL: Record<FitVerdict, string> = {
  LOCKED: 'Locked',
  CONTACT: 'Contact',
  NOISE: 'Noise',
};

/** Score vocabulary: ≥80 Locked (teal), 60–79 Contact (sky), <60 Noise (ink). */
@Component({
  selector: 'hp-score-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (score() !== null) {
      <span class="score hp-mono">{{ score() }}</span>
      <span class="label">{{ label() }}</span>
    } @else {
      <span class="label">Not scored</span>
    }
  `,
  host: {
    '[class]': '"chip " + (verdict()?.toLowerCase() ?? "none")',
    '[attr.aria-label]': 'ariaLabel()',
    role: 'img',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font: var(--mat-sys-label-large);
      white-space: nowrap;
    }
    .score {
      font-weight: 500;
    }
    :host(.locked) {
      background: color-mix(in srgb, var(--hp-teal) 14%, white);
      color: #0a6b60;
    }
    :host(.contact) {
      background: color-mix(in srgb, var(--hp-sky) 14%, white);
      color: #1d4ed8;
    }
    :host(.noise),
    :host(.none) {
      background: var(--hp-paper-200);
      color: var(--hp-ink-700);
    }
  `,
})
export class ScoreChip {
  readonly score = input<number | null>(null);
  readonly verdict = input<FitVerdict | null>(null);

  protected readonly label = computed(() => {
    const verdict = this.verdict();
    return verdict ? LABEL[verdict] : '';
  });

  protected readonly ariaLabel = computed(() =>
    this.score() === null
      ? 'Not scored yet'
      : `Fit score ${this.score()}, ${this.label()}`,
  );
}
