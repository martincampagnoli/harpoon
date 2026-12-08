import type { FieldTree } from '@angular/forms/signals';

/** First error message of a field once the user has touched it, else ''. */
export function fieldError(field: FieldTree<unknown>): string {
  const state = field();
  if (!state.touched()) return '';
  return state.errors()[0]?.message ?? '';
}
