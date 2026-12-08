import {
  ChangeDetectionStrategy,
  Component,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  validateStandardSchema,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  type JobDetail,
  type UpdateJobRequest,
  UpdateJobRequestSchema,
} from '@harpoon/contracts';
import { ChipListInput } from '../../profile/ui/chip-list-input';
import { fieldError } from '../../profile/ui/field-error';
import {
  COUNTRIES,
  CURRENCIES,
  LANGUAGE_LEVELS,
  LANGUAGES,
  SALARY_PERIODS,
  SENIORITIES,
  WORK_MODES,
} from '../../profile/ui/options';
import {
  JobEditFormSchema,
  toJobEditForm,
  toJobPatchInput,
} from '../data-access/job-edit.model';

@Component({
  selector: 'hp-job-edit-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ChipListInput,
    FormField,
    FormRoot,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    @let f = fields;
    <form
      [formRoot]="f"
      class="hp-section"
      novalidate
      aria-label="Edit job details"
    >
      <div class="hp-grid">
        <mat-form-field appearance="outline">
          <mat-label>Title</mat-label>
          <input matInput [formField]="f.title" />
          <mat-error>{{ error(f.title) }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Company</mat-label>
          <input matInput [formField]="f.company" />
          <mat-error>{{ error(f.company) }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Location</mat-label>
          <input matInput [formField]="f.location" />
          <mat-error>{{ error(f.location) }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Country</mat-label>
          <mat-select [formField]="f.countryCode">
            <mat-option value="">Unknown / anywhere</mat-option>
            @for (c of countries; track c.value) {
              <mat-option [value]="c.value">{{ c.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Work mode</mat-label>
          <mat-select [formField]="f.workMode">
            <mat-option value="">Unknown</mat-option>
            @for (m of workModes; track m.value) {
              <mat-option [value]="m.value">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Seniority</mat-label>
          <mat-select [formField]="f.seniority">
            <mat-option value="">Unknown</mat-option>
            @for (s of seniorities; track s.value) {
              <mat-option [value]="s.value">{{ s.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <fieldset>
        <legend>Salary (gross; leave both empty if not stated)</legend>
        <div class="hp-row">
          <mat-form-field appearance="outline">
            <mat-label>Min</mat-label>
            <input
              matInput
              type="number"
              class="hp-mono"
              [formField]="f.salary.min"
            />
            <mat-error>{{ error(f.salary.min) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Max</mat-label>
            <input
              matInput
              type="number"
              class="hp-mono"
              [formField]="f.salary.max"
            />
            <mat-error>{{ error(f.salary.max) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Currency</mat-label>
            <mat-select [formField]="f.salary.currency">
              @for (c of currencies; track c) {
                <mat-option [value]="c">{{ c }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Period</mat-label>
            <mat-select [formField]="f.salary.period">
              @for (p of periods; track p.value) {
                <mat-option [value]="p.value">{{ p.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
      </fieldset>

      <hp-chip-list-input [formField]="f.stack" label="Stack" />

      <fieldset>
        <legend>Language requirements</legend>
        @for (lang of f.languageReqs; track lang; let i = $index) {
          <div class="hp-row">
            <mat-form-field appearance="outline">
              <mat-label>Language</mat-label>
              <mat-select [formField]="lang.code">
                @for (o of languages; track o.value) {
                  <mat-option [value]="o.value">{{ o.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Level</mat-label>
              <mat-select [formField]="lang.level">
                @for (o of levels; track o.value) {
                  <mat-option [value]="o.value">{{ o.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-checkbox [formField]="lang.required">Required</mat-checkbox>
            <button
              mat-icon-button
              type="button"
              (click)="removeLanguage(i)"
              [attr.aria-label]="'Remove language requirement ' + (i + 1)"
            >
              <mat-icon fontSet="material-symbols-rounded">delete</mat-icon>
            </button>
          </div>
        }
        <button mat-stroked-button type="button" (click)="addLanguage()">
          <mat-icon fontSet="material-symbols-rounded">add</mat-icon> Add
          language
        </button>
      </fieldset>

      @if (saveError()) {
        <p class="error" role="alert">{{ saveError() }}</p>
      }
      <div class="actions">
        <button mat-button type="button" (click)="cancelled.emit()">
          Cancel
        </button>
        <button mat-flat-button type="submit" [disabled]="busy()">
          {{ busy() ? 'Saving…' : 'Save details' }}
        </button>
      </div>
    </form>
  `,
  styles: `
    fieldset {
      border: 0;
      margin: 0;
      padding: 0;
    }
    legend {
      font: var(--mat-sys-title-small);
      margin-bottom: 12px;
    }
    mat-checkbox {
      align-self: center;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }
    .error {
      margin: 0;
      color: var(--mat-sys-error);
    }
  `,
})
export class JobEditForm {
  readonly job = input.required<JobDetail>();
  readonly busy = input(false);
  readonly saveError = input<string | null>(null);
  readonly saved = output<UpdateJobRequest>();
  readonly cancelled = output<void>();

  protected readonly countries = COUNTRIES;
  protected readonly workModes = WORK_MODES;
  protected readonly seniorities = SENIORITIES;
  protected readonly currencies = CURRENCIES;
  protected readonly periods = SALARY_PERIODS;
  protected readonly languages = LANGUAGES;
  protected readonly levels = LANGUAGE_LEVELS;
  protected readonly error = fieldError;

  private readonly model = linkedSignal(() => toJobEditForm(this.job()));

  protected readonly fields = form(
    this.model,
    (path) => validateStandardSchema(path, JobEditFormSchema),
    {
      submission: {
        action: async () => {
          this.saved.emit(
            UpdateJobRequestSchema.parse(toJobPatchInput(this.model())),
          );
          return undefined;
        },
      },
    },
  );

  protected addLanguage(): void {
    this.fields
      .languageReqs()
      .value.update((list) => [
        ...list,
        { code: 'pl', level: 'B2', required: true },
      ]);
  }

  protected removeLanguage(index: number): void {
    this.fields
      .languageReqs()
      .value.update((list) => list.filter((_, i) => i !== index));
  }
}
