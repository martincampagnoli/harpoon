import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  newEducation,
  type ProfileForm,
} from '../data-access/profile-form.model';
import { fieldError } from './field-error';
import { LANGUAGE_LEVELS, LANGUAGES } from './options';

@Component({
  selector: 'hp-languages-education-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    @let cv = field();
    <section class="hp-section" aria-labelledby="languages-title">
      <header>
        <h2 id="languages-title">Languages</h2>
        <p>
          Many PL and Baltic roles require the local language; this is checked
          before any AI call.
        </p>
      </header>
      @for (language of cv.languages; track language; let i = $index) {
        <div class="hp-row">
          <mat-form-field appearance="outline">
            <mat-label>Language</mat-label>
            <mat-select [formField]="language.code">
              @for (option of languages; track option.value) {
                <mat-option [value]="option.value">{{
                  option.label
                }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Level</mat-label>
            <mat-select [formField]="language.level">
              @for (option of levels; track option.value) {
                <mat-option [value]="option.value">{{
                  option.label
                }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <button
            mat-icon-button
            type="button"
            (click)="removeLanguage(i)"
            [attr.aria-label]="'Remove language ' + (i + 1)"
          >
            <mat-icon fontSet="material-symbols-rounded">delete</mat-icon>
          </button>
        </div>
      }
      <div>
        <button mat-stroked-button type="button" (click)="addLanguage()">
          <mat-icon fontSet="material-symbols-rounded">add</mat-icon> Add
          language
        </button>
      </div>

      <header>
        <h2>Education</h2>
      </header>
      @for (school of cv.education; track school; let i = $index) {
        <div class="hp-item">
          <div class="hp-grid">
            <mat-form-field appearance="outline">
              <mat-label>Institution</mat-label>
              <input matInput [formField]="school.institution" />
              <mat-error>{{ error(school.institution) }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Degree</mat-label>
              <input matInput [formField]="school.degree" />
              <mat-error>{{ error(school.degree) }}</mat-error>
            </mat-form-field>
          </div>
          <div class="hp-row">
            <mat-form-field appearance="outline">
              <mat-label>From</mat-label>
              <input matInput type="month" [formField]="school.from" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>To</mat-label>
              <input matInput type="month" [formField]="school.to" />
            </mat-form-field>
            <button
              mat-icon-button
              type="button"
              (click)="removeEducation(i)"
              [attr.aria-label]="'Remove education ' + (i + 1)"
            >
              <mat-icon fontSet="material-symbols-rounded">delete</mat-icon>
            </button>
          </div>
        </div>
      }
      <div>
        <button mat-stroked-button type="button" (click)="addEducation()">
          <mat-icon fontSet="material-symbols-rounded">add</mat-icon> Add
          education
        </button>
      </div>
    </section>
  `,
})
export class LanguagesEducationSection {
  readonly field = input.required<FieldTree<ProfileForm['masterCv']>>();
  protected readonly languages = LANGUAGES;
  protected readonly levels = LANGUAGE_LEVELS;
  protected readonly error = fieldError;

  protected addLanguage(): void {
    this.field()
      .languages()
      .value.update((list) => [...list, { code: 'pl', level: 'A1' }]);
  }

  protected removeLanguage(index: number): void {
    this.field()
      .languages()
      .value.update((list) => list.filter((_, i) => i !== index));
  }

  protected addEducation(): void {
    this.field()
      .education()
      .value.update((list) => [...list, newEducation()]);
  }

  protected removeEducation(index: number): void {
    this.field()
      .education()
      .value.update((list) => list.filter((_, i) => i !== index));
  }
}
