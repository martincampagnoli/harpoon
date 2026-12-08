import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { sampleJob } from '../data-access/sample-job';
import { JobDetailPage } from './job-detail.page';

const job = sampleJob();

async function setup(
  respond: (req: ReturnType<HttpTestingController['expectOne']>) => void,
) {
  TestBed.configureTestingModule({
    imports: [JobDetailPage],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(JobDetailPage);
  fixture.componentRef.setInput('id', job.id);
  fixture.detectChanges();
  respond(await vi.waitFor(() => http.expectOne(`/api/jobs/${job.id}`)));
  await fixture.whenStable();
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

const button = (el: HTMLElement, text: string) =>
  Array.from(el.querySelectorAll('button')).find((b) =>
    b.textContent?.includes(text),
  ) as HTMLButtonElement | undefined;

describe('JobDetailPage', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('shows the parsed facts and the saved posting', async () => {
    const { el } = await setup((req) => req.flush(job));
    expect(el.querySelector('h1')?.textContent).toContain(
      'Senior Angular Engineer',
    );
    expect(el.textContent).toContain('English C1');
    expect(el.textContent).toContain('5,500–7,000 EUR / month');
    expect(el.querySelector('pre')?.textContent).toContain('Kalev Payments');
  });

  it('says so when the job does not exist', async () => {
    const { el } = await setup((req) =>
      req.flush({}, { status: 404, statusText: 'Not Found' }),
    );
    expect(el.textContent).toContain('does not exist');
  });

  it('saves corrected details', async () => {
    const { el, fixture, http } = await setup((req) => req.flush(job));
    button(el, 'Fix details')?.click();
    await fixture.whenStable();

    const location = Array.from(el.querySelectorAll('mat-form-field'))
      .find(
        (f) => f.querySelector('mat-label')?.textContent?.trim() === 'Location',
      )
      ?.querySelector('input') as HTMLInputElement;
    location.value = 'Tartu';
    location.dispatchEvent(new Event('input'));
    button(el, 'Save details')?.click();

    const req = await vi.waitFor(() => http.expectOne(`/api/jobs/${job.id}`));
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body.location).toBe('Tartu');
    req.flush({ ...job, location: 'Tartu' });
    await fixture.whenStable();

    expect(el.querySelector('.sub')?.textContent).toContain('Tartu');
  });

  it('asks before deleting, then goes back to the list', async () => {
    const { el, fixture, http } = await setup((req) => req.flush(job));
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);

    button(el, 'Delete')?.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Delete this job?');
    http.expectNone(`/api/jobs/${job.id}`);

    Array.from(el.querySelectorAll('button.danger'))[0]?.dispatchEvent(
      new Event('click'),
    );
    const req = await vi.waitFor(() => http.expectOne(`/api/jobs/${job.id}`));
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith('/jobs'));
  });
});
