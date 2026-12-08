import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, PendingTasks } from '@angular/core';
import type {
  IngestJobRequest,
  IngestJobResponse,
  JobDetail,
  ListJobsQuery,
} from '@harpoon/contracts';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { whilePending } from '../../core/pending';
import { JobsApi } from './jobs.api';

interface JobsState {
  jobs: JobDetail[];
  query: ListJobsQuery;
  loading: boolean;
  ingesting: boolean;
  error: string | null;
  ingestError: string | null;
}

const initialState: JobsState = {
  jobs: [],
  query: { sort: 'createdAt' },
  loading: false,
  ingesting: false,
  error: null,
  ingestError: null,
};

export const JobsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ jobs, query }) => ({
    count: computed(() => jobs().length),
    filtered: computed(() => {
      const q = query();
      return !!(q.status || q.country || q.minScore !== undefined);
    }),
  })),
  withMethods((store, api = inject(JobsApi), tasks = inject(PendingTasks)) => {
    const load = (): Promise<void> =>
      whilePending(tasks, async () => {
        patchState(store, { loading: true, error: null });
        try {
          const jobs = await firstValueFrom(api.list(store.query()));
          patchState(store, { jobs, loading: false });
        } catch {
          patchState(store, {
            loading: false,
            error: 'Could not load your jobs.',
          });
        }
      });

    return {
      load,

      setQuery(patch: Partial<ListJobsQuery>): Promise<void> {
        patchState(store, { query: { ...store.query(), ...patch } });
        return load();
      },

      /** null when ingestion failed (ingestError says why). */
      ingest: (body: IngestJobRequest): Promise<IngestJobResponse | null> =>
        whilePending(tasks, async () => {
          patchState(store, { ingesting: true, ingestError: null });
          try {
            const result = await firstValueFrom(api.ingest(body));
            patchState(store, { ingesting: false });
            if (!result.duplicate) await load();
            return result;
          } catch (error) {
            patchState(store, {
              ingesting: false,
              ingestError: ingestErrorMessage(error),
            });
            return null;
          }
        }),

      /** Keeps the list in sync after a detail-page edit. */
      replace(job: JobDetail): void {
        patchState(store, {
          jobs: store.jobs().map((j) => (j.id === job.id ? job : j)),
        });
      },

      remove: (id: string): Promise<boolean> =>
        whilePending(tasks, async () => {
          try {
            await firstValueFrom(api.delete(id));
            patchState(store, {
              jobs: store.jobs().filter((j) => j.id !== id),
            });
            return true;
          } catch {
            return false;
          }
        }),
    };
  }),
);

function ingestErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as { message?: unknown } | null;
    if (
      (error.status === 422 || error.status === 400) &&
      typeof body?.message === 'string'
    ) {
      return body.message;
    }
  }
  return 'Could not add that job. Please try again.';
}
