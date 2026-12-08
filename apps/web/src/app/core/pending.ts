import type { PendingTasks } from '@angular/core';

/**
 * Runs fn while holding a pending task and returns its result, so
 * whenStable() (tests, SSR) waits for state updates, not just requests.
 */
export async function whilePending<T>(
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
