import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, PendingTasks } from '@angular/core';
import type { Profile, UpdateProfileRequest } from '@harpoon/contracts';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { ProfileApi } from './profile.api';

export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'saving' | 'error';

interface ProfileState {
  profile: Profile | null;
  status: ProfileStatus;
  error: string | null;
}

const initialState: ProfileState = {
  profile: null,
  status: 'idle',
  error: null,
};

export const ProfileStore = signalStore(
  withState(initialState),
  withComputed(({ profile, status }) => ({
    /** Loaded, and the user has never saved a profile. */
    isNew: computed(() => status() !== 'loading' && profile() === null),
    saving: computed(() => status() === 'saving'),
  })),
  // PendingTasks keeps the app "unstable" until state is patched, so
  // whenStable() (tests, SSR) waits for the result, not just the request.
  withMethods(
    (store, api = inject(ProfileApi), tasks = inject(PendingTasks)) => ({
      load: (): Promise<void> =>
        whilePending(tasks, async () => {
          patchState(store, { status: 'loading', error: null });
          try {
            const profile = await firstValueFrom(api.get());
            patchState(store, { profile, status: 'ready' });
          } catch (error) {
            if (error instanceof HttpErrorResponse && error.status === 404) {
              patchState(store, { profile: null, status: 'ready' });
            } else {
              patchState(store, {
                status: 'error',
                error: 'Could not load your profile.',
              });
            }
          }
        }),

      /** Resolves to true when saved. */
      save: (body: UpdateProfileRequest): Promise<boolean> =>
        whilePending(tasks, async () => {
          patchState(store, { status: 'saving', error: null });
          try {
            const profile = await firstValueFrom(api.save(body));
            patchState(store, { profile, status: 'ready' });
            return true;
          } catch (error) {
            patchState(store, {
              status: 'error',
              error: saveErrorMessage(error),
            });
            return false;
          }
        }),
    }),
  ),
);

/** Runs fn while holding a pending task, and returns its result. */
async function whilePending<T>(
  tasks: PendingTasks,
  fn: () => Promise<T>,
): Promise<T> {
  const done = tasks.add();
  try {
    return await fn();
  } finally {
    done();
  }
}

function saveErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 400) {
    const issue = (
      error.error as { issues?: { path: string; message: string }[] }
    )?.issues?.[0];
    if (issue) return `Not saved: ${issue.path || 'profile'}: ${issue.message}`;
  }
  return 'Could not save your profile. Please try again.';
}
