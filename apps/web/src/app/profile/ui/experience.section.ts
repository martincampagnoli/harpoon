import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  type AchievementForm,
  type ExperienceForm,
  newAchievement,
  newExperience,
} from '../data-access/profile-form.model';
import { ChipListInput } from './chip-list-input';
import { fieldError } from './field-error';

@Component({
  selector: 'hp-experience-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ChipListInput,
    FormField,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `
    <section class="hp-section" aria-labelledby="experience-title">
      <header>
        <h2 id="experience-title">Experience</h2>
        <p>
          Tailored CVs may only reorder and rephrase these achievements, never
          invent new ones. Concrete results with numbers score best.
        </p>
      </header>
      @for (job of field(); track job; let i = $index) {
        <article class="hp-item" [attr.aria-label]="'Role ' + (i + 1)">
          <div class="hp-grid">
            <mat-form-field appearance="outline">
              <mat-label>Company</mat-label>
              <input matInput [formField]="job.company" />
              <mat-error>{{ error(job.company) }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Role</mat-label>
              <input matInput [formField]="job.role" />
              <mat-error>{{ error(job.role) }}</mat-error>
            </mat-form-field>
          </div>
          <div class="hp-row">
            <mat-form-field appearance="outline">
              <mat-label>From</mat-label>
              <input matInput type="month" [formField]="job.from" />
              <mat-error>{{ error(job.from) }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>To</mat-label>
              <input matInput type="month" [formField]="job.to" />
              <mat-hint>Leave empty for your current role</mat-hint>
              <mat-error>{{ error(job.to) }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Location</mat-label>
              <input matInput [formField]="job.location" />
            </mat-form-field>
          </div>

          <h3>Achievements</h3>
          @for (
            achievement of job.achievements;
            track achievement;
            let j = $index
          ) {
            <div class="achievement">
              <mat-form-field appearance="outline" class="hp-full">
                <mat-label>What you did and what changed</mat-label>
                <textarea
                  matInput
                  rows="2"
                  [formField]="achievement.text"
                ></textarea>
                <mat-error>{{ error(achievement.text) }}</mat-error>
              </mat-form-field>
              <div class="hp-row">
                <mat-form-field appearance="outline">
                  <mat-label>Metric</mat-label>
                  <input
                    matInput
                    [formField]="achievement.metrics"
                    placeholder="−40% bundle size"
                  />
                </mat-form-field>
                <button
                  mat-icon-button
                  type="button"
                  (click)="removeAchievement(i, j)"
                  [attr.aria-label]="
                    'Remove achievement ' + (j + 1) + ' of role ' + (i + 1)
                  "
                >
                  <mat-icon fontSet="material-symbols-rounded">delete</mat-icon>
                </button>
              </div>
              <hp-chip-list-input
                [formField]="achievement.skills"
                label="Skills used"
              />
            </div>
          }
          <div class="actions">
            <button
              mat-stroked-button
              type="button"
              (click)="addAchievement(i)"
            >
              <mat-icon fontSet="material-symbols-rounded">add</mat-icon> Add
              achievement
            </button>
            <button mat-button type="button" (click)="remove(i)">
              Remove role
            </button>
          </div>
        </article>
      }
      <div>
        <button mat-stroked-button type="button" (click)="add()">
          <mat-icon fontSet="material-symbols-rounded">add</mat-icon> Add role
        </button>
      </div>
    </section>
  `,
  styles: `
    h3 {
      font: var(--mat-sys-title-small);
      margin: 8px 0 12px;
    }
    .achievement {
      padding: 12px 0;
      border-top: 1px dashed var(--hp-paper-200);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 8px;
    }
  `,
})
export class ExperienceSection {
  readonly field = input.required<FieldTree<ExperienceForm[]>>();
  protected readonly error = fieldError;

  protected add(): void {
    this.update((list) => [newExperience(), ...list]);
  }

  protected remove(index: number): void {
    this.update((list) => list.filter((_, i) => i !== index));
  }

  protected addAchievement(jobIndex: number): void {
    this.updateAchievements(jobIndex, (list) => [...list, newAchievement()]);
  }

  protected removeAchievement(jobIndex: number, index: number): void {
    this.updateAchievements(jobIndex, (list) =>
      list.filter((_, i) => i !== index),
    );
  }

  private update(fn: (list: ExperienceForm[]) => ExperienceForm[]): void {
    this.field()().value.update(fn);
  }

  private updateAchievements(
    jobIndex: number,
    fn: (list: AchievementForm[]) => AchievementForm[],
  ): void {
    this.update((jobs) =>
      jobs.map((job, i) =>
        i === jobIndex ? { ...job, achievements: fn(job.achievements) } : job,
      ),
    );
  }
}
