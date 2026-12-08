import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { sampleJob } from '../data-access/sample-job';
import { JobsPage } from './jobs.page';

async function setup(jobs = [sampleJob()]) {
  TestBed.configureTestingModule({
    imports: [JobsPage],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(JobsPage);
  fixture.detectChanges();
  http.expectOne((r) => r.url === '/api/jobs').flush(jobs);
  await fixture.whenStable();
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

describe('JobsPage', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('lists saved jobs with their key facts', async () => {
    const { el } = await setup();
    const card = el.querySelector('hp-job-card') as HTMLElement;
    expect(card.textContent).toContain('Senior Angular Engineer');
    expect(card.textContent).toContain('Tallinn, Estonia');
    expect(card.textContent).toContain('5,500–7,000 EUR / month');
    expect(card.textContent).toContain('Not scored');
    expect(card.querySelector('a')?.getAttribute('href')).toBe(
      `/jobs/${sampleJob().id}`,
    );
  });

  it('invites a first paste when nothing is saved', async () => {
    const { el } = await setup([]);
    expect(el.textContent).toContain('Nothing saved yet');
  });

  it('sends a pasted link and clears the box when it is added', async () => {
    const { el, fixture, http } = await setup([]);
    const input = el.querySelector('input[type=url]') as HTMLInputElement;
    input.value = 'https://jobs.example/1';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    (
      el.querySelector(
        'hp-ingest-panel button[type=submit]',
      ) as HTMLButtonElement
    ).click();

    const req = await vi.waitFor(() => http.expectOne('/api/jobs/ingest'));
    expect(req.request.body).toEqual({ url: 'https://jobs.example/1' });
    req.flush({ job: sampleJob(), duplicate: false });
    await vi.waitFor(() =>
      http.expectOne((r) => r.url === '/api/jobs').flush([sampleJob()]),
    );
    await fixture.whenStable();

    expect(input.value).toBe('');
    expect(el.querySelectorAll('hp-job-card')).toHaveLength(1);
  });

  it('checks the link before sending it', async () => {
    const { el, fixture, http } = await setup([]);
    const input = el.querySelector('input[type=url]') as HTMLInputElement;
    input.value = 'not a link';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    (
      el.querySelector(
        'hp-ingest-panel button[type=submit]',
      ) as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    http.expectNone('/api/jobs/ingest');
    expect(el.textContent).toContain('does not look like a web link');
  });
});
