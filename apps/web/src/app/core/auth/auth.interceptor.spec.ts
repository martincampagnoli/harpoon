import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let token: string | null;

  beforeEach(() => {
    token = 'id-token-1';
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { idToken: async () => token } },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function lastRequest(url: string) {
    const response = firstValueFrom(http.get(url));
    await new Promise((r) => setTimeout(r)); // let the token promise resolve
    const req = backend.expectOne(url);
    req.flush({});
    await response;
    return req.request;
  }

  it('sends the ID token to our API', async () => {
    const req = await lastRequest('/api/profile');
    expect(req.headers.get('Authorization')).toBe('Bearer id-token-1');
  });

  it('never sends it anywhere else', async () => {
    const req = await lastRequest('https://example.com/api/profile');
    expect(req.headers.has('Authorization')).toBe(false);
  });

  it('sends the request without a token when signed out', async () => {
    token = null;
    const req = await lastRequest('/api/me');
    expect(req.headers.has('Authorization')).toBe(false);
  });
});
