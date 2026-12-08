import { TitleCasePipe } from '@angular/common';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import {
  type JobDetail,
  JobDetailSchema,
  type UpdateJobRequest,
} from '@harpoon/contracts';
import { firstValueFrom } from 'rxjs';
import { JobsApi } from '../data-access/jobs.api';
import { JobsStore } from '../data-access/jobs.store';
import {
  formatLocation,
  formatSalary,
  languageLabel,
  workModeLabel,
} from '../ui/format';
import { JobEditForm } from '../ui/job-edit-form';
import { ScoreChip } from '../ui/score-chip';

@Component({
  selector: 'hp-job-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    JobEditForm,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    RouterLink,
    ScoreChip,
    TitleCasePipe,
  ],
  templateUrl: './job-detail.page.html',
  styleUrl: './job-detail.page.scss',
})
export class JobDetailPage {
  /** Route param (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly api = inject(JobsApi);
  private readonly store = inject(JobsStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly resource = httpResource<JobDetail>(
    () => `/api/jobs/${this.id()}`,
    { parse: (raw) => JobDetailSchema.parse(raw) },
  );
  protected readonly job = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );
  protected readonly notFound = computed(() => {
    const error = this.resource.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  protected readonly editing = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly confirmDelete = signal(false);

  protected readonly location = computed(() => {
    const job = this.job();
    return job ? formatLocation(job) : '';
  });
  protected readonly salary = computed(() =>
    formatSalary(this.job()?.salary ?? null),
  );
  protected readonly mode = computed(() =>
    workModeLabel(this.job()?.workMode ?? null),
  );
  protected readonly languages = computed(
    () =>
      this.job()?.languageReqs.map((l) => ({
        label: languageLabel(l.code, l.level),
        required: l.required,
      })) ?? [],
  );

  protected async save(patch: UpdateJobRequest): Promise<void> {
    this.saving.set(true);
    this.saveError.set(null);
    try {
      const updated = await firstValueFrom(this.api.update(this.id(), patch));
      this.resource.set(updated);
      this.store.replace(updated);
      this.editing.set(false);
      this.snackBar.open('Details saved', undefined, { duration: 3000 });
    } catch (error) {
      this.saveError.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Another saved job already has this title, company and location.'
          : 'Could not save. Please try again.',
      );
    } finally {
      this.saving.set(false);
    }
  }

  protected async delete(): Promise<void> {
    if (await this.store.remove(this.id())) {
      this.snackBar.open('Job deleted', undefined, { duration: 3000 });
      await this.router.navigateByUrl('/jobs');
    } else {
      this.snackBar.open('Could not delete the job', undefined, {
        duration: 4000,
      });
    }
  }
}
