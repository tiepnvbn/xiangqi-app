# Board Games Hub Constitution

## Core Principles

### I. Static-first, serverless
The app is a static Vite + React PWA deployed on Vercel. Game rules, engines and AI run in the user's browser (Web Workers, WASM). A backend is added only when a feature cannot work without one (online rooms, AI vision proxy, community data) and then via managed services (Supabase, Vercel functions), never a self-run server.

### II. Offline and free to play
Every single-device mode (vs engine, 2 players on one screen, position setup) must work offline after first load. No account is required for any core play. Online features degrade gracefully when the server is unreachable.

### III. Mobile-first, touch-reliable
Primary users are on phones. Every control must respond to touch, layouts must work at ~380px width, and heavy work (engine search) must never block the UI thread (worker with main-thread fallback).

### IV. Tested rules and schema (NON-NEGOTIABLE)
Game logic (`xq.js`, `jieqi.js`, `caro.js`, chess wrapper) and the SQL schema have automated tests (`npm test`). Changes to rules, AI or SQL ship only with tests passing. UI flows are verified with Playwright (`?mock=1` for online).

### V. Security and secrets
Only the Supabase URL and publishable (anon) key may appear in the repo. Never commit or request `service_role` keys, DB passwords or API secrets; secrets live in Vercel/Supabase env settings. Browser clients may only SELECT from `rooms`; every write goes through SECURITY DEFINER RPCs; seat tokens live in `room_secrets` with no policy.

### VI. Honest limitations
Known trust gaps (client-validated rules in online play, no anti-abuse yet) are documented in README/specs and must be closed before any ranked/competitive or monetised feature depends on them.

### VII. Licensing
Stockfish is GPL-3.0; the project must keep source available and attribute it. Check licences before adding any engine, model or asset.

## Technical constraints
- Stack: Vite 5, React 18, vite-plugin-pwa, hash routing, chess.js, Stockfish 19 lite (single-thread WASM), @supabase/supabase-js.
- Bilingual UI target: Vietnamese + English.
- Deploy: push to `main` on GitHub -> Vercel build. Features are being tested, so direct pushes to `main` are authorised by the owner for now.

## Governance
This constitution supersedes ad-hoc decisions. Amendments need a note in the PR/commit and an update of dependent specs. Specs live in `specs/NNN-name/` (spec.md, plan.md, tasks.md) following GitHub Spec Kit; `/speckit.*` commands should be used for new features.

**Version**: 1.0.0 | **Ratified**: 2026-12-04
