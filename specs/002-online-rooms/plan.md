# Implementation Plan: Online rooms

**Backend**: Supabase (project `board-games`, URL/publishable key in `src/online/config.js`, env overrides `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Realtime via `postgres_changes` on `rooms` + presence channel.

## Data model (`supabase/schema.sql`)
- `rooms(id, game, config, moves jsonb, ply, players jsonb, seated bool[], result '0'|'1'|'d', reason, base_ms, time_left jsonb, last_move_at, draw_offer, rematch, created_at, updated_at)`
- `room_secrets(room_id, tokens text[])`
- RPCs: create_room, join_room, make_move(expected ply), set_result, resign, offer_draw, respond_draw, claim_timeout, set_rematch, server_now, cleanup of stale rooms. Spectator = seat -1.

## Client (`src/online/`)
`config.js`, `transport.js` (real vs mock), `supabaseTransport.js` (lazy import, maps missing-function to `setup_needed`), `mockTransport.js` (localStorage + BroadcastChannel), `useRoom.js` (state, actions, `?as=NAME` identity namespace), `OnlineBar.jsx`; `RoomPage.jsx` (+WaitBar); `NewRoom.jsx` exports reusable `OnlineSetup({game,onGo})` (embedded in App/ChessGame/CaroGame when mode = Online) and a default `NewRoom` page kept for old `#/new/<game>` links; game components take an `online` prop (App/ChessGame/CaroGame).

## Move encodings
xiangqi `"from,to"` indices; chess SAN; caro cell index string.

## Testing
`supabase/test-schema.mjs` (PGlite). Playwright two-tab flows with `?mock=1&as=A|B`.
