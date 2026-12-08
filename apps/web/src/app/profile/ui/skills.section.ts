import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { newSkill, type SkillForm } from '../data-access/profile-form.model';
import { fieldError } from './field-error';
import { SKILL_LEVELS } from './options';

@Component({
  selector: 'hp-skills-section',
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
    <section class="hp-section" aria-labelledby="skills-title">
      <header>
        <h2 id="skills-title">Skills</h2>
        <p>Be honest about levels: gaps are flagged, not hidden.</p>
      </header>
      @for (skill of field(); track skill; let i = $index) {
        <div class="hp-row">
          <mat-form-field appearance="outline">
            <mat-label>Skill</mat-label>
            <input matInput [formField]="skill.name" />
            <mat-error>{{ error(skill.name) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Level</mat-label>
            <mat-select [formField]="skill.level">
              @for (level of levels; track level.value) {
                <mat-option [value]="level.value">{{ level.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="years">
            <mat-label>Years</mat-label>
            <input matInput type="number" [formField]="skill.years" />
            <mat-error>{{ error(skill.years) }}</mat-error>
          </mat-form-field>
          <button
            mat-icon-button
            type="button"
            (click)="remove(i)"
            [attr.aria-label]="
              'Remove skill ' + (skill.name().value() || i + 1)
            "
          >
            <mat-icon fontSet="material-symbols-rounded">delete</mat-icon>
          </button>
        </div>
      }
      <div>
        <button mat-stroked-button type="button" (click)="add()">
          <mat-icon fontSet="material-symbols-rounded">add</mat-icon> Add skill
        </button>
      </div>
    </section>
  `,
  styles: `
    .years {
      flex: 0 1 110px !important;
    }
  `,
})
export class SkillsSection {
  readonly field = input.required<FieldTree<SkillForm[]>>();
  protected readonly levels = SKILL_LEVELS;
  protected readonly error = fieldError;

  protected add(): void {
    this.field()().value.update((list) => [...list, newSkill()]);
  }

  protected remove(index: number): void {
    this.field()().value.update((list) => list.filter((_, i) => i !== index));
  }
}
