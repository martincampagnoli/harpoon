import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Logo A: ink tile, sonar arcs, amber harpoon tip (docs/brand). */
@Component({
  selector: 'hp-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0B1220" />
      <path
        d="M12 40 A12 12 0 0 1 24 52"
        stroke="#FAF8F4"
        stroke-opacity="0.9"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M12 30 A22 22 0 0 1 34 52"
        stroke="#FAF8F4"
        stroke-opacity="0.55"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M12 20 A32 32 0 0 1 44 52"
        stroke="#FAF8F4"
        stroke-opacity="0.25"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path
        d="M14 50 L45 19"
        stroke="#FAF8F4"
        stroke-width="3.2"
        stroke-linecap="round"
      />
      <path d="M54 10 L40.5 15.6 L48.4 23.5 Z" fill="#F5A524" />
    </svg>
    @if (wordmark()) {
      <span class="wordmark">harpoon</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: var(--hp-ink-950);
    }
    .wordmark {
      font-weight: 700;
      font-size: 22px;
      letter-spacing: -0.045em;
    }
  `,
})
export class Logo {
  readonly size = input(32);
  readonly wordmark = input(true);
}
