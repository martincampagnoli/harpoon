import {
  ChangeDetectionStrategy,
  Component,
  inject,
  type OnInit,
  viewChild,
} from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import type {
  IngestJobRequest,
  JobStatus,
  ListJobsQuery,
} from '@harpoon/contracts';
import { COUNTRIES } from '../../profile/ui/options';
import { JobsStore } from '../data-access/jobs.store';
import { IngestPanel } from '../ui/ingest-panel';
import { JobCard } from '../ui/job-card';

const STATUSES: { value: JobStatus; label: string }[] = [
  { value: 'NEW', label: 'New' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'CALL', label: 'Call' },
  { value: 'INTERVIEW', label: 'Interview' },
  { value: 'OFFER', label: 'Offer' },
  { value: 'REJECTED', label: 'Rejected' },
];

@Component({
  selector: 'hp-jobs-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IngestPanel,
    JobCard,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  templateUrl: './jobs.page.html',
  styleUrl: './jobs.page.scss',
})
export class JobsPage implements OnInit {
  protected readonly store = inject(JobsStore);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly panel = viewChild.required(IngestPanel);

  protected readonly statuses = STATUSES;
  protected readonly countries = COUNTRIES;

  ngOnInit(): void {
    void this.store.load();
  }

  protected async ingest(request: IngestJobRequest): Promise<void> {
    const result = await this.store.ingest(request);
    if (!result) return;
    this.panel().reset();
    const message = result.duplicate
      ? `Already saved: ${result.job.title}`
      : `Added ${result.job.title} at ${result.job.company}`;
    this.snackBar
      .open(message, 'Open', { duration: 6000 })
      .onAction()
      .subscribe(() => void this.router.navigate(['/jobs', result.job.id]));
  }

  protected filter(patch: Partial<ListJobsQuery>): void {
    void this.store.setQuery(patch);
  }
}
