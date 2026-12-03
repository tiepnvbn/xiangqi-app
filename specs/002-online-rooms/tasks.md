# Tasks: Online rooms

## Done
- [x] T001 Schema, RPCs, RLS, realtime publication + PGlite tests
- [x] T002 Transports (supabase + mock), `useRoom` hook
- [x] T003 OnlineBar (players, presence, clocks, invite, result, draw, resign, rematch)
- [x] T004 Integrate into Xiangqi, Chess, Caro; Hub entry; NewRoom/RoomPage routes
- [x] T005 Two-tab Playwright verification in mock mode (chess, xiangqi, caro, spectator, resign, draw, rematch, reload, timeout)
- [x] T006 Mobile layout check; sticky waiting bar with Copy/Share
- [x] T007 README Supabase setup; pushed to `main` (commit 73d571d)
- [x] T008 User ran `supabase/schema.sql`; `rooms` (realtime on) and `room_secrets` exist

## Remaining
- [ ] T020 **Live test on two real devices** against Supabase: create/join, moves, clocks, resign, draw, rematch, spectator; report errors. (Sandbox could not reach supabase.co.)
- [ ] T021 Add in-app connection diagnostic (shows which of RPC/realtime/site is failing)
- [ ] T022 Verify Vercel deploy + `vercel.json` headers don't break supabase-js/realtime (COEP `require-corp` vs Supabase websocket/CORS)
- [ ] T023 Handle Supabase free-tier pause (friendly message, README note; optional keep-alive cron)
- [ ] T024 Abandoned-room cleanup scheduled (pg_cron or on-create) and verify
- [ ] T025 Server-side move validation (needed before ranked play): port rules to SQL/Edge Function or verify via Edge Function using chess.js/xq.js
- [ ] T026 Rate limiting / abuse protection on create_room and make_move
- [ ] T027 Cờ úp online via trusted server (commit-reveal or server-held hidden identities)
