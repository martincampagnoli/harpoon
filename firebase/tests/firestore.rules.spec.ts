import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, describe, it } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-harpoon',
    firestore: {
      rules: readFileSync(
        resolve(import.meta.dirname, '../firestore.rules'),
        'utf8',
      ),
    },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

describe('firestore.rules: clients have no direct access', () => {
  it('denies an anonymous read', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'users/alice/jobs/job-1')));
  });

  it('denies a signed-in user reading their own data', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await assertFails(getDoc(doc(db, 'users/alice/profile/main')));
  });

  it('denies a signed-in user writing their own data', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await assertFails(
      setDoc(doc(db, 'users/alice/jobs/job-1'), { title: 'x' }),
    );
  });
});
