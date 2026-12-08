import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { JobsStore } from './jobs.store';
import { sampleJob } from './sample-job';

describe('JobsStore', () => {
  let store: InstanceType<typeof JobsStore>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(JobsStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads with the current filters as query params', async () => {
    const done = store.setQuery({
      status: 'NEW',
      country: 'EE',
      sort: 'score',
    });
    const req = http.expectOne((r) => r.url === '/api/jobs');
    expect(req.request.params.toString()).toBe(
      'sort=score&status=NEW&country=EE',
    );
    req.flush([sampleJob()]);
    await done;
    expect(store.count()).toBe(1);
    expect(store.filtered()).toBe(true);
  });

  it('reloads the list after adding a new job', async () => {
    const done = store.ingest({ url: 'https://jobs.example/1' });
    http
      .expectOne('/api/jobs/ingest')
      .flush({ job: sampleJob(), duplicate: false });
    await vi.waitFor(() =>
      http.expectOne((r) => r.url === '/api/jobs').flush([sampleJob()]),
    );
    expect((await done)?.duplicate).toBe(false);
    expect(store.jobs()).toHaveLength(1);
  });

  it('does not reload for a duplicate', async () => {
    const done = store.ingest({ url: 'https://jobs.example/1' });
    http
      .expectOne('/api/jobs/ingest')
      .flush({ job: sampleJob(), duplicate: true });
    expect((await done)?.duplicate).toBe(true);
    http.expectNone((r) => r.url === '/api/jobs');
  });

  it('shows the server explanation when a posting cannot be read', async () => {
    const done = store.ingest({ url: 'https://spa.example/1' });
    http.expectOne('/api/jobs/ingest').flush(
      {
        message:
          'Could not find the posting on that page. Paste the text instead.',
      },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    expect(await done).toBeNull();
    expect(store.ingestError()).toContain('Paste the text instead');
  });

  it('removes a deleted job from the list', async () => {
    const load = store.load();
    http.expectOne((r) => r.url === '/api/jobs').flush([sampleJob()]);
    await load;

    const done = store.remove(sampleJob().id);
    http
      .expectOne(`/api/jobs/${sampleJob().id}`)
      .flush(null, { status: 204, statusText: 'No Content' });
    expect(await done).toBe(true);
    expect(store.count()).toBe(0);
  });
});
