/**
 * Cloud Functions (2nd gen) entry point: the whole Nest app behind one
 * HTTPS function. The app is created once per instance and reused.
 */
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import { defineSecret } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import { createApp } from './bootstrap';

const databaseUrl = defineSecret('DATABASE_URL');
const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

const server = express();
let ready: Promise<unknown> | null = null;

function init(): Promise<unknown> {
  ready ??= createApp(new ExpressAdapter(server))
    .then((app) => app.init())
    .catch((error: unknown) => {
      ready = null; // let the next request retry
      throw error;
    });
  return ready;
}

export const api = onRequest(
  {
    region: 'europe-west1',
    memory: '512MiB',
    // Scoring streams for a while; keep the connection open.
    timeoutSeconds: 300,
    concurrency: 40,
    secrets: [databaseUrl, anthropicApiKey],
  },
  async (req, res) => {
    await init();
    server(req, res);
  },
);
