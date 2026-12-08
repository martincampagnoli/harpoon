import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { sampleProfile } from '../data-access/sample-profile';
import { ProfilePage } from './profile.page';

async function setup(stored: ReturnType<typeof sampleProfile> | null) {
  TestBed.configureTestingModule({
    imports: [ProfilePage],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(ProfilePage);
  fixture.detectChanges();
  const req = http.expectOne('/api/profile');
  if (stored) req.flush(stored);
  else req.flush({}, { status: 404, statusText: 'Not Found' });
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, http, el };
}

const input = (el: HTMLElement, label: string) =>
  Array.from(el.querySelectorAll('mat-form-field'))
    .find((f) => f.querySelector('mat-label')?.textContent?.trim() === label)
    ?.querySelector('input, textarea') as HTMLInputElement;

describe('ProfilePage', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('fills the form from the stored profile', async () => {
    const { el } = await setup(sampleProfile());
    expect(input(el, 'Full name').value).toBe('Alex Demo');
    expect(input(el, 'Company').value).toBe('Acme');
    expect(el.textContent).not.toContain('No profile yet');
  });

  it('invites new users to start, and blocks saving an empty profile', async () => {
    const { el, fixture, http } = await setup(null);
    expect(el.textContent).toContain('No profile yet');

    (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
    await fixture.whenStable();

    http.expectNone('/api/profile');
    expect(el.textContent).toContain('Some fields need attention.');
  });

  it('saves edits through the API', async () => {
    const { el, fixture, http } = await setup(sampleProfile());
    const headline = input(el, 'Headline');
    headline.value = 'Full-stack engineer (Angular + NestJS)';
    headline.dispatchEvent(new Event('input'));

    (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
    // Not whenStable(): it would wait for the very save we're about to answer.
    const req = await vi.waitFor(() => http.expectOne('/api/profile'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.masterCv.headline).toBe(
      'Full-stack engineer (Angular + NestJS)',
    );
    req.flush({ ...sampleProfile(), masterCv: req.request.body.masterCv });
    await fixture.whenStable();
  });
});
