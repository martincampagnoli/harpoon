# Roadmap

Harpoon is built phase by phase, in small commits, with tests for every step.

## Phase 0: Brand ✅

- Name, logo (ink tile, sonar arcs, amber harpoon tip), "Paper & Amber" palette, type, score scale.

## Phase 1: Scaffold, profile, manual ingest, fit scoring

- [x] Nx workspace: Angular 22 (zoneless, standalone) web app, NestJS 12 API, Playwright e2e
- [x] Firebase config: Auth, Hosting, and Functions (the API runs as one 2nd-gen function)
- [x] `@harpoon/contracts`: zod schemas shared by web, API and the LLM layer
- [x] API core: env validation, Prisma on PostgreSQL, Firebase Auth guard (owner vs demo users), health check
- [x] CI: format, lint, unit tests, build, typecheck, Postgres integration tests
- [ ] LLM module: provider-agnostic interface, Claude provider, fake provider, usage logging
- [ ] Profile: master CV and preferences (API + Material-themed page with a signal store)
- [ ] Job ingestion: paste a URL or text, `SourceAdapter` interface, LLM parsing, jobs list and detail
- [ ] Fit scoring: deterministic constraint checks + LLM assessment, streamed over AG-UI
- [ ] Seed data and README v1 (architecture diagram, run locally, decisions)

## Phase 2: Pipeline and daily shortlist

- [ ] Status moves with dated events (new → applied → call → interview → offer / rejected)
- [ ] Board view and daily shortlist

## Phase 3: Tailored CV

- [ ] Role-specific CV where every bullet cites a real master-CV achievement
- [ ] ATS-friendly PDF export

## Phase 4: Demo, deploy, e2e

- [ ] Anonymous demo sessions with seeded data and no LLM cost
- [ ] Playwright e2e of the main flow (ingest → score → apply)
- [ ] Deploy: Firebase Hosting + Functions, Neon Postgres

## Phase 5: Source adapters

- [ ] JustJoin.it, No Fluff Jobs, CVKeskus, CVbankas via official feeds or alerts only, no scraping
- [ ] Scheduled daily ingest
