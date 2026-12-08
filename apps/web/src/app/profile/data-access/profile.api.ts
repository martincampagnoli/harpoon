import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  type Profile,
  ProfileSchema,
  type UpdateProfileRequest,
} from '@harpoon/contracts';
import { map, type Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ProfileApi {
  private readonly http = inject(HttpClient);

  /** Errors with status 404 until the first save. */
  get(): Observable<Profile> {
    return this.http
      .get<unknown>('/api/profile')
      .pipe(map((raw) => ProfileSchema.parse(raw)));
  }

  save(body: UpdateProfileRequest): Observable<Profile> {
    return this.http
      .put<unknown>('/api/profile', body)
      .pipe(map((raw) => ProfileSchema.parse(raw)));
  }
}
