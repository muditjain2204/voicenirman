# Nirman Studio — AI Voice Sales Calling Platform

Modular, compliance-first AI outbound voice sales calling workspace for **Nirman Studio** (`https://nirmanstudio.app`), built with Next.js App Router, TypeScript, Supabase PostgreSQL/Auth, and a persistent Node.js Voice Gateway for Google Gemini Live speech-to-speech conversations (Hindi, Hinglish, and Indian English).

## Current Implementation Status

- **Phase 1 (Complete)**:
  - Monorepo workspaces (`apps/web`, `packages/shared`, `packages/database`)
  - Supabase SQL schema (`0001_initial_schema.sql`) & Row Level Security (`0002_rls_policies.sql`) covering all 12 core tables + `audit_logs`
  - Supabase Auth (`/login`, `/auth/callback`, SSR middleware protection)
  - Dark navy/gold SaaS Dashboard (`Overview` + `Leads Management` with manual entry, CSV/Excel import preview, consent evidence, history timeline, and Do-Not-Call opt-out enforcement)
- **Phases 2–7**: Scheduled per [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md). Future pages clearly display their planned phase without placeholder/fake functionality.

## Documentation

- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Implementation Roadmap: [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md)

## Quick Start (Phase 1)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example apps/web/.env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. Apply Supabase SQL migrations in your Supabase SQL Editor in order:
   - `packages/database/migrations/0001_initial_schema.sql`
   - `packages/database/migrations/0002_rls_policies.sql`
4. Run checks and development server:
   ```bash
   npm run typecheck
   npm test
   npm run dev
   ```
