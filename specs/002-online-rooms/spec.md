# Feature Specification: Online 2-player rooms (Phase 1)

**Status**: Implemented, awaiting live verification | **Created**: 2026-12-04

## Summary
Play Xiangqi, Chess or Caro with a friend over the internet via an invite link. No sign-up. Cờ úp online is excluded (hidden identities need a trusted server).

## User Stories
1. **P1 Create & invite (inside each game)**: in Cờ tướng / Cờ vua / Cờ caro the mode row is **vs Engine | 2 players | Online**. Choosing Online opens an inline panel under the mode row with: name, time (none/3/5/10/15 min), side (random/first/second), caro size/rule; get link with Copy/Share; a sticky bar shows "waiting for opponent".
2. **P1 Join**: opening the link seats the second player; further visitors are spectators. Refresh keeps your seat (token in localStorage).
3. **P1 Play live**: moves sync in ~1s (Realtime, 5s polling fallback); turn order and expected-ply guard enforced server-side.
4. **P2 Clocks**: server-time clocks start after each side's first move; timeout is claimed and decided server-side.
5. **P2 End states**: checkmate/five-in-a-row/draw reported by clients (first report wins), resign, draw offer/accept/decline, rematch link with swapped sides.
6. **P3 Presence**: online dots, spectator count.

## UX decision (2026-12-04)
No separate hub section for online play. The hub cards only carry an `online` tag; the entry point is the Online mode inside each game. `#/new/<game>` remains as a fallback page that reuses the same `OnlineSetup` component. Cờ úp has no Online mode.

## Requirements
- FR-001 Browser may only SELECT `rooms`; all writes via SECURITY DEFINER RPCs; seat tokens in `room_secrets` (no policy).
- FR-002 Graceful errors: missing room, `setup_needed` when SQL not applied.
- FR-003 Mock transport (`?mock=1`) for tests.

## Known limitations (must be tracked, see spec 003 hardening)
Client-trusted rules and results (cheating possible), no rate limiting, no room expiry for abandoned rooms beyond cleanup function, Supabase free project pauses after ~1 week idle.
