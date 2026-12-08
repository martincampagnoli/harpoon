import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProfileStore } from './profile.store';
import { sampleProfile } from './sample-profile';

describe('ProfileStore', () => {
  let store: InstanceType<typeof ProfileStore>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProfileStore,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(ProfileStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the stored profile', async () => {
    const done = store.load();
    expect(store.status()).toBe('loading');
    http.expectOne('/api/profile').flush(sampleProfile());
    await done;

    expect(store.profile()).toEqual(sampleProfile());
    expect(store.isNew()).toBe(false);
  });

  it('treats 404 as "no profile yet", not an error', async () => {
    const done = store.load();
    http
      .expectOne('/api/profile')
      .flush(
        { message: 'No profile yet' },
        { status: 404, statusText: 'Not Found' },
      );
    await done;

    expect(store.isNew()).toBe(true);
    expect(store.error()).toBeNull();
  });

  it('reports other load failures', async () => {
    const done = store.load();
    http
      .expectOne('/api/profile')
      .flush(null, { status: 500, statusText: 'Oops' });
    await done;
    expect(store.status()).toBe('error');
    expect(store.error()).toBe('Could not load your profile.');
  });

  it('saves and keeps the server copy', async () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { updatedAt: _, ...body } = sampleProfile();
    const done = store.save(body);
    expect(store.saving()).toBe(true);

    const req = http.expectOne('/api/profile');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush(sampleProfile());

    expect(await done).toBe(true);
    expect(store.profile()?.updatedAt).toBe('2026-12-08T10:00:00.000Z');
  });

  it('shows the first server validation issue when a save is rejected', async () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { updatedAt: _, ...body } = sampleProfile();
    const done = store.save(body);
    http
      .expectOne('/api/profile')
      .flush(
        { issues: [{ path: 'masterCv.fullName', message: 'Too short' }] },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(await done).toBe(false);
    expect(store.error()).toBe('Not saved: masterCv.fullName: Too short');
  });
});
