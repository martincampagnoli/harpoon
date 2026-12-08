import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'firebase-rules',
    environment: 'node',
    include: ['tests/**/*.spec.ts'],
    // Emulator-backed tests share one Firestore instance
    fileParallelism: false,
  },
});
