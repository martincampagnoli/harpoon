import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { JobDetail } from '@harpoon/contracts';
import { formatLocation, formatSalary, workModeLabel } from './format';
import { ScoreChip } from './score-chip';

const MAX_STACK = 6;

@Component({
  selector: 'hp-job-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ScoreChip],
  template: `
    @let j = job();
    <article>
      <header>
        <h3>
          <a [routerLink]="['/jobs', j.id]">{{ j.title }}</a>
        </h3>
        <hp-score-chip
          [score]="j.latestScore?.score ?? null"
          [verdict]="j.latestScore?.verdict ?? null"
        />
      </header>
      <p class="meta">
        <span class="company">{{ j.company }}</span>
        <span>{{ location() }}</span>
        @if (mode()) {
          <span>{{ mode() }}</span>
        }
        @if (salary()) {
          <span class="hp-mono">{{ salary() }}</span>
        }
      </p>
      @if (j.stack.length) {
        <ul class="stack" aria-label="Stack">
          @for (tech of stack(); track tech) {
            <li class="hp-mono">{{ tech }}</li>
          }
          @if (j.stack.length > stack().length) {
            <li class="more">+{{ j.stack.length - stack().length }}</li>
          }
        </ul>
      }
    </article>
  `,
  styles: `
    article {
      position: relative;
      padding: 20px 24px;
      background: #ffffff;
      border: 1px solid var(--hp-paper-200);
      border-radius: var(--hp-radius);
    }
    article:hover {
      border-color: var(--hp-ink-400);
    }
    header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }
    h3 {
      margin: 0;
      font: var(--mat-sys-title-medium);
      font-weight: 600;
    }
    a {
      color: inherit;
      text-decoration: none;
    }
    /* Whole card is clickable; the link stays the single tab stop. */
    a::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    a:focus-visible {
      outline: none;
    }
    article:has(a:focus-visible) {
      outline: 2px solid var(--hp-ink-950);
      outline-offset: 2px;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      margin: 6px 0 0;
      color: var(--hp-ink-500);
      font: var(--mat-sys-body-medium);
    }
    .company {
      color: var(--hp-ink-950);
      font-weight: 500;
    }
    .stack {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 12px 0 0;
      padding: 0;
      list-style: none;
    }
    .stack li {
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--hp-paper);
      border: 1px solid var(--hp-paper-200);
      font-size: 12px;
    }
    .more {
      color: var(--hp-ink-500);
    }
  `,
})
export class JobCard {
  readonly job = input.required<JobDetail>();
  protected readonly location = computed(() => formatLocation(this.job()));
  protected readonly mode = computed(() => workModeLabel(this.job().workMode));
  protected readonly salary = computed(() => formatSalary(this.job().salary));
  protected readonly stack = computed(() =>
    this.job().stack.slice(0, MAX_STACK),
  );
}
