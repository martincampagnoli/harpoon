import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import type { ProfileForm } from '../data-access/profile-form.model';
import { ChipListInput } from './chip-list-input';
import { fieldError } from './field-error';

@Component({
  selector: 'hp-basics-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChipListInput, FormField, MatFormFieldModule, MatInputModule],
  template: `
    @let cv = field();
    <section class="hp-section" aria-labelledby="basics-title">
      <header>
        <h2 id="basics-title">About you</h2>
        <p>The top of your CV. Scoring compares jobs against this.</p>
      </header>
      <div class="hp-grid">
        <mat-form-field appearance="outline">
          <mat-label>Full name</mat-label>
          <input matInput [formField]="cv.fullName" autocomplete="name" />
          <mat-error>{{ error(cv.fullName) }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Location</mat-label>
          <input
            matInput
            [formField]="cv.location"
            placeholder="Warsaw, Poland"
          />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline">
        <mat-label>Headline</mat-label>
        <input
          matInput
          [formField]="cv.headline"
          placeholder="Senior Angular engineer moving to full stack"
        />
        <mat-error>{{ error(cv.headline) }}</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Summary</mat-label>
        <textarea matInput [formField]="cv.summary" rows="4"></textarea>
        <mat-hint align="end"
          >{{ cv.summary().value().length }} / 1500</mat-hint
        >
        <mat-error>{{ error(cv.summary) }}</mat-error>
      </mat-form-field>
      <hp-chip-list-input
        [formField]="cv.links"
        label="Links"
        placeholder="https://github.com/…"
        hint="GitHub, LinkedIn, portfolio"
      />
    </section>
  `,
})
export class BasicsSection {
  readonly field = input.required<FieldTree<ProfileForm['masterCv']>>();
  protected readonly error = fieldError;
}
