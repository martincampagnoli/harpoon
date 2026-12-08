import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import type { ProfileForm } from '../data-access/profile-form.model';
import { ChipListInput } from './chip-list-input';
import { fieldError } from './field-error';
import {
  COUNTRIES,
  CURRENCIES,
  SALARY_PERIODS,
  SENIORITIES,
  WORK_MODES,
} from './options';

@Component({
  selector: 'hp-preferences-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ChipListInput,
    FormField,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
  ],
  template: `
    @let prefs = field();
    <section class="hp-section" aria-labelledby="preferences-title">
      <header>
        <h2 id="preferences-title">What you're looking for</h2>
        <p>
          Hard limits. A job that breaks one gets a red flag without spending an
          AI call.
        </p>
      </header>
      <div class="hp-grid">
        <mat-form-field appearance="outline">
          <mat-label>Countries</mat-label>
          <mat-select multiple [formField]="prefs.countries">
            @for (option of countries; track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
          <mat-error>{{ error(prefs.countries) }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Work modes</mat-label>
          <mat-select multiple [formField]="prefs.workModes">
            @for (option of workModes; track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
          <mat-error>{{ error(prefs.workModes) }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Seniority</mat-label>
          <mat-select multiple [formField]="prefs.seniority">
            @for (option of seniorities; track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
          <mat-error>{{ error(prefs.seniority) }}</mat-error>
        </mat-form-field>
      </div>

      <fieldset class="salary">
        <legend>Minimum salary (gross, optional)</legend>
        <div class="hp-row">
          <mat-form-field appearance="outline">
            <mat-label>Amount</mat-label>
            <input
              matInput
              type="number"
              class="hp-mono"
              [formField]="prefs.minSalary.amount"
            />
            <mat-error>{{ error(prefs.minSalary.amount) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Currency</mat-label>
            <mat-select [formField]="prefs.minSalary.currency">
              @for (currency of currencies; track currency) {
                <mat-option [value]="currency">{{ currency }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Period</mat-label>
            <mat-select [formField]="prefs.minSalary.period">
              @for (option of periods; track option.value) {
                <mat-option [value]="option.value">{{
                  option.label
                }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
      </fieldset>

      <div class="toggles">
        <mat-slide-toggle [formField]="prefs.euCitizen"
          >EU citizen</mat-slide-toggle
        >
        <mat-slide-toggle [formField]="prefs.needsVisaSponsorship"
          >I need visa sponsorship</mat-slide-toggle
        >
      </div>

      <hp-chip-list-input
        [formField]="prefs.dealBreakers"
        label="Deal-breakers"
        placeholder="on-call rotations"
        hint="Anything that rules a job out for you; the scorer reads these"
      />
    </section>
  `,
  styles: `
    .salary {
      border: 0;
      padding: 0;
      margin: 0;
    }
    legend {
      font: var(--mat-sys-title-small);
      margin-bottom: 12px;
    }
    .toggles {
      display: flex;
      flex-wrap: wrap;
      gap: 24px;
    }
  `,
})
export class PreferencesSection {
  readonly field = input.required<FieldTree<ProfileForm['preferences']>>();
  protected readonly countries = COUNTRIES;
  protected readonly workModes = WORK_MODES;
  protected readonly seniorities = SENIORITIES;
  protected readonly currencies = CURRENCIES;
  protected readonly periods = SALARY_PERIODS;
  protected readonly error = fieldError;
}
