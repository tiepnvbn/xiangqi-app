# Feature Analysis: Chat and comments for users

**Status**: Analysis / proposal (not implemented) | **Date**: 2026-12-04

## 1. Why
Chat is the cheapest way to make online rooms feel alive (friends talk, strangers become regulars) and comments on shared positions are the core loop of a community feed (spec 003 Phase 2). It also raises the biggest risk: abuse of an anonymous, no-sign-up product.

## 2. Three distinct features (different cost and risk)
| Feature | Where | Value | Risk | Recommendation |
|---|---|---|---|---|
| A. **Quick reactions / preset phrases** ("Good game", "Nice move", "Thinking...", "Rematch?", emoji) | In an online room | Medium; works across languages (phrases translated per viewer: vi/en/zh) | Very low (no free text) | **Do first** |
| B. **Free-text room chat** (players, optional spectators) | In an online room, below the board | High for friends who share a link | Medium: spam, insults, links, minors | Do second, with safeguards below |
| C. **Comments on shared positions / puzzles** (threaded or flat) | Community feed (spec 003 T112) | High for retention and SEO | High: public, persistent, moderation needed | Do with the feed, behind reporting + rate limits |
Not recommended now: global lobby chat, private DMs, voice/video.

## 2b. Roles and permissions (owner decision, 2026-12-04)
Roles in a room: **Owner** (the person who created the room, seat holder), **Invited player** (the opponent who joined through the invite link and took the second seat), **Guest** (anyone else who opens the link and watches, seat -1).

| Role | Read chat | Write chat | Can moderate |
|---|---|---|---|
| Owner | yes | yes (always) | yes |
| Invited player | yes | **yes, auto-allowed** (no approval needed) | no |
| Guest | yes (if room chat is visible) | **no by default; the Owner can Allow or Mute each guest** | no |

Rules:
- The invited player is allowed to chat automatically as soon as they take their seat; the owner cannot be muted by anyone, and the owner may also mute the invited player (e.g. abuse), shown as a per-user toggle.
- Guests start as **muted (read-only)**. The owner sees a list of guests (display name + short id) with **Allow** / **Mute** buttons, and a room-wide switch: *Guests can chat: Off / Ask me / On* (default Off; "Ask me" shows a request from the guest the owner can approve; "On" lets every guest write, still rate limited).
- Owner can also remove a message and **kick/ban** a guest token from the room's chat.
- Presets/reactions (feature A) follow the same permission: a muted guest cannot send reactions either; the invited player can.
- Permissions are enforced on the server in the RPC (never only in the UI): `send_room_message` checks the sender's token -> seat/role, and for guests checks `room_chat_grants`.

## 3. User stories
1. As a player I send a quick reaction and my opponent sees it instantly, in their own language.
2. As a player I type a short message to my opponent during or after the game.
3. As a guest (spectator) I can read the room chat; I can write only if the room owner has allowed me (default muted). I can ask to be allowed.
3b. As the owner I can allow or mute any guest, switch guest chat Off / Ask me / On for the whole room, and mute the invited player if needed. The invited player can chat immediately without approval.
4. As any user I can mute/hide chat (per room, remembered), and report a message.
5. As a visitor of a shared position I can read comments, and post one with a display name.
6. As an owner/moderator I can remove a message or ban a client token.

## 4. Functional requirements
- FR-01 Messages are scoped to a room (`room_id`) or a position (`position_id`); never global.
- FR-02 Length cap (e.g. 200 chars), no HTML (plain text only, escaped), rate limit (e.g. 1 msg / 1.5s, 20 / minute per seat).
- FR-03 Seated players (owner and invited player) can post as soon as they hold a valid seat token. Guests can post only if granted by the owner (per-guest grant or room setting *Guests can chat = On*). All checks run server-side in the RPC.
- FR-03b Owner controls: Allow/Mute per guest, room setting Off / Ask me / On (default Off), mute/unmute the invited player, delete a message, kick a guest.
- FR-04 Realtime delivery < 1s using the existing Supabase Realtime path; polling fallback like rooms.
- FR-05 Chat can be turned off per room (creator toggle) and per user (local mute). A "chat off" default for rooms created with the "No chat" option.
- FR-06 Basic profanity/link filter, **word lists for Vietnamese, English and Chinese (owner decision 2026-12-04)**. Normalise text before matching (lower-case, strip accents/diacritics for vi, remove spaces/punctuation between letters, map common digit/symbol substitutions, full-width to half-width and simplified/traditional variants for zh). Block URLs and contact info from guests. Filtered text is replaced by `***` or rejected with a message. Lists live in a versioned file so they can be updated without a code change; the owner's mute/kick controls and the report button remain the main defence because no filter catches everything.
- FR-07 Report button creates a record (`reports`), visible to the owner; threshold hides a comment automatically (comments feed).
- FR-08 Retention (owner decision 2026-12-04): the room owner can set how long chat history is kept (e.g. 1 / 3 / 7 / 30 days); **default when not configured: delete after 3 days**. A scheduled cleanup removes expired messages (`rooms.chat_keep_days int default 3`). Position comments are kept until removed.
- FR-09 i18n: UI strings via `t()`; preset phrases are keys, so each viewer sees them in their own language.
- FR-10 Accessibility/mobile: collapsible chat drawer so it never covers the board on a phone; unread badge.

## 5. Data model (Supabase)
```
room_chat_grants(room_id text, client_id text, role text check in ('allowed','muted','requested','banned'), updated_at, pk(room_id, client_id))  -- guests identified by a random client_id stored in the browser; `rooms.guest_chat` text check in ('off','ask','on') default 'off'; `rooms.chat_muted_seat` boolean[] for muting a seated player
room_messages(id bigint pk, room_id text fk rooms, seat smallint, kind text check in ('text','preset'),
              body text (<=200), preset_key text, created_at timestamptz default now())
position_comments(id bigint pk, position_id uuid, author_name text, client_id text, body text, parent_id bigint null,
                  hidden boolean default false, created_at)
reports(id, target_type, target_id, reason, client_id, created_at)
```
- Browser may only SELECT messages for rooms it knows (RLS: select allowed; no insert/update/delete policy).
- All writes through SECURITY DEFINER RPCs: `send_room_message(room_id, token|client_id, kind, body|preset_key)` (validates seat token -> seat or guest client_id -> grant, checks `guest_chat` and mute flags, length, rate limit), owner-only RPCs `set_guest_chat(room_id, token, mode)`, `grant_guest(room_id, token, client_id, allow|mute|ban)`, `mute_seat(room_id, token, seat, bool)`, guest RPC `request_chat(room_id, client_id)`, `report_message(...)`, `post_comment(...)`.
- Realtime: add `room_messages` to the `supabase_realtime` publication (filter by `room_id`).
- Rate limit in SQL (compare `now()` to the seat's last message) plus a max N messages per room.

## 6. UX sketch
- Owner sees a small **Guests** panel in the chat drawer: room switch (Off / Ask me / On), list of guests with Allow / Mute / Kick, pending requests with a badge. A muted guest sees a disabled input with "The room owner has not allowed guests to chat" and a **Request to chat** button.
- Online bar gains a chat button with unread count; opens a bottom drawer (phone) or side panel (desktop): message list, text input (Enter to send), row of quick-reaction buttons, mute toggle, report on long-press/menu.
- Preset phrases (keys): good_game, nice_move, oops, thinking, rematch, thanks, hello, gg_wp; emoji reactions: 👍 😮 😅 🙏.
- System messages (not user text): "Opponent joined", "Draw offered", "Opponent reconnected" (reuse existing events).

## 7. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Spam / abuse with anonymous tokens | Rate limits, length cap, filter, per-room mute, report, auto-hide; later optional sign-in (Supabase Auth, Google) for public comments |
| Harassment of minors / legal duties | Chat off by default for spectators; no personal data collected; privacy notice; ability to delete; keep text-only (no images/links) |
| Illegal content in public comments | Reports + moderation queue; kill switch to disable posting server-side; terms of use |
| Cost / free-tier limits (Supabase Realtime messages, DB size) | Short messages, room message cap (e.g. 200), cleanup of old rooms, preset-first design, monitor usage |
| Client-trusted identity | Display names are not unique; show seat colour as identity inside rooms; do not allow impersonation of "Opponent"/system |
| Moderation burden | Start with A (presets) and B inside private friend rooms (low risk) before public comments |

## 8. Phased plan
1. **Phase C1 - Presets/reactions** in rooms (no free text), vi/en/zh. ~1-2 days.
2. **Phase C2 - Room text chat** for the two players (+ read-only spectators), rate limit, filter, mute, unread badge, tests (PGlite for RPC + rate limit; Playwright two-tab with `?mock=1`). ~3-4 days.
3. **Phase C3 - Position comments** in the community feed with report + auto-hide + moderation view; optional sign-in. Depends on spec 003 T112.
4. **Phase C4 - Hardening**: server-side word filter, ban list by client token/IP hash, analytics on abuse.

## 9. Open decisions for the owner
1. Should strangers be able to chat (public rooms/matchmaking) or only people who share a link? (Recommendation: link-only for now.)
2. Can spectators write? **Decided: guests are muted by default; the owner can allow or mute each one; the invited player is auto-allowed.** **Decided: the room-wide *Guests can chat* setting defaults to Off** (guests read-only until the owner allows them or switches the room to Ask me / On).
3. Require sign-in for public comments? (Recommendation: yes before launching the feed.)
4. Word filter languages: **Decided: Vietnamese, English and Chinese.** Still open: who moderates public comments (the project owner at first?).
5. Chat history: **Decided: owner-configurable retention, default delete after 3 days.**
