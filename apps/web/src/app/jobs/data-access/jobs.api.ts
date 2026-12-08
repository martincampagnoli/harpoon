import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  type IngestJobRequest,
  type IngestJobResponse,
  IngestJobResponseSchema,
  type JobDetail,
  JobDetailSchema,
  type ListJobsQuery,
  type UpdateJobRequest,
} from '@harpoon/contracts';
import { map, type Observable } from 'rxjs';
import { z } from 'zod';

const JobListSchema = z.array(JobDetailSchema);

@Injectable({ providedIn: 'root' })
export class JobsApi {
  private readonly http = inject(HttpClient);

  list(query: ListJobsQuery): Observable<JobDetail[]> {
    let params = new HttpParams().set('sort', query.sort);
    if (query.status) params = params.set('status', query.status);
    if (query.country) params = params.set('country', query.country);
    if (query.minScore !== undefined)
      params = params.set('minScore', query.minScore);
    return this.http
      .get<unknown>('/api/jobs', { params })
      .pipe(map((raw) => JobListSchema.parse(raw)));
  }

  ingest(body: IngestJobRequest): Observable<IngestJobResponse> {
    return this.http
      .post<unknown>('/api/jobs/ingest', body)
      .pipe(map((raw) => IngestJobResponseSchema.parse(raw)));
  }

  update(id: string, patch: UpdateJobRequest): Observable<JobDetail> {
    return this.http
      .patch<unknown>(`/api/jobs/${id}`, patch)
      .pipe(map((raw) => JobDetailSchema.parse(raw)));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`/api/jobs/${id}`);
  }
}
