# Tasks: Chat and comments (proposal)

- [ ] T200 Decide remaining open questions in spec.md section 9 (decided so far: guests muted by default, invited player auto-allowed, room default Off)
- [x] T201 C1: `room_messages` table + `send_room_message` RPC (preset only) + RLS/realtime + PGlite tests
- [x] T202 C1: reactions UI in OnlineBar (drawer), i18n keys vi/en/zh, mock transport support
- [ ] T203 C2: free text with length cap, rate limit, URL/profanity filter, mute, unread badge
- [x] T204 C2: roles and permissions: invited player auto-allowed; guests muted by default; `rooms.guest_chat` (off/ask/on), `room_chat_grants`, owner RPCs (`set_guest_chat`, `grant_guest`, `mute_seat`), guest `request_chat`; server-side enforcement + PGlite tests
- [x] T204b C2: owner Guests panel UI (Allow / Mute / Kick, requests badge), muted-guest message and Request to chat; creator "No chat" option in OnlineSetup
- [x] T205 (done for presets; extend when free text lands) C2: Playwright two-tab tests (send, rate limit, mute, spectator)
- [ ] T206 C3: `position_comments`, `reports`, auto-hide threshold, moderation view (after specs/003 T112)
- [ ] T207 C3/C4: optional sign-in for public comments; ban list; abuse analytics
- [x] T208 Retention: `rooms.chat_keep_days` (default 3), owner setting in room, scheduled cleanup of expired messages + tests
- [ ] T209 Word filter: normalisation + versioned word lists for vi, en, zh (`src/chatFilter.js` client-side preview and the same list enforced in the RPC), URL/contact blocking for guests, unit tests with evasion cases (spacing, accents, digit substitution, full-width, simplified/traditional)

_Status 2026-12-04: Phase C1 (quick reactions + roles/permissions + retention) implemented: SQL (`room_messages`, `room_chat_grants`, `send_room_message`, `chat_status`, `set_guest_chat`, `grant_guest`, `mute_seat`, `request_chat`, `delete_message`, `set_chat_keep`, `cleanup_chat`), transports (supabase + mock), `useChat`, `ChatPanel`, vi/en/zh strings, PGlite tests and a three-browser Playwright test (owner / invited player / guest). Still to do: free text + word filter (T203, T209), position comments (T206/T207), and scheduling `cleanup_chat()` (pg_cron) so expired messages are really deleted._
