# Project Status and Checklist (as of 2026-12-04)

**Board Games Hub**: free, offline-capable PWA at the owner's Vercel deployment; repo https://github.com/tiepnvbn/xiangqi-app (push to `main` deploys).

## Done
- Hub with icon cards; Cờ tướng, Cờ úp, Cờ vua (Stockfish), Cờ caro
- Engine levels in each game, 2 players on one screen, undo, history/replay, FEN/PGN
- Xiangqi position setup and photo scan (on-device + AI fallback)
- PWA offline, COOP/COEP headers, worker fallback, error bar, build stamp
- Online 2-player rooms via invite link (Supabase): clocks, spectators, resign, draw, rematch; SQL applied in Supabase; mock-mode browser tests pass; `npm test` passes

## Next, in order
1. Live two-device test of online rooms and fix issues (specs/002 T020-T022)
2. i18n vi/en (specs/003 T100-T101)
3. Share-position links + OG image (T110-T111), community feed (T112)
4. VietQR donate, soft limits, rewarded ads (T120-T122)
5. Hardening: server-side validation, rate limiting, Cờ úp online (specs/002 T025-T027)

## Open issues / risks
- Real Supabase path untested from the build sandbox
- Mobile "buttons unresponsive" report not reproduced
- Online results are client-trusted (friendly play only)
- Supabase free tier pauses after ~1 week idle
- GPL-3.0 Stockfish: keep source available and attribute

- Go (005) and optional accounts + saved games (006) are implemented. Needs live testing against real Supabase Auth (sign-up email, redirect URLs).
- UI theme v2, sound, continue-last-game, local stats/history and share links are implemented (spec 007).
