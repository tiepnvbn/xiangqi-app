# Project guide for Claude Code

Board Games Hub: Vite + React PWA with Cờ tướng, Cờ úp, Cờ vua, Cờ caro, online 2-player rooms (Supabase).

- Read `.specify/memory/constitution.md` first, then the relevant `specs/NNN-*/` (spec.md, plan.md, tasks.md). Follow Spec Kit SDD: specify -> plan -> tasks -> implement; update tasks.md checkboxes as work completes.
- Commands: `npm install`, `npm run dev`, `npm run build`, `npm test` (rules + SQL via PGlite).
- Online testing without a server: add `?mock=1` (and `&as=NAME` to separate identities in one browser).
- User writes Vietnamese or English; reply in the language used.
- Never ask for or commit secrets (service_role, DB password). Only the Supabase URL + publishable key are in `src/online/config.js`.
- Sandbox used earlier could not reach supabase.co, so the real Supabase path needs verification on a networked machine (see specs/002 T020+).
