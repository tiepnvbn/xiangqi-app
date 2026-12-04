# Feature Specification: Growth and monetisation roadmap

**Status**: Planned | **Goal**: attract users, then earn money.

## Phases
### Phase 1 - Online rooms (spec 002) + i18n
vi/en language toggle with a dictionary and `t()`; remember choice; default from browser language.
### Phase 2 - Sharing and community
- Share-position links (`#/p/<fen>` style) with a generated OG image so links preview well on Zalo/Facebook/Messenger. Needs a Vercel function for OG image + HTML meta (hash routes are not crawlable, so use a path or `/api/og`).
- Community feed of positions/puzzles (Supabase table, submit + like), moderation basics.
### Phase 3 - Monetisation
- VietQR donate button (static QR / bank link, no payment backend).
- Usage limits (e.g. daily strongest-engine analyses) unlockable via rewarded ads. Facts: web rewarded ads exist (Google Ad Manager GPT / AdSense); the publisher builds the opt-in UI and grants the reward; no server-side verification on web, so limits are soft.
- Display ads only once traffic justifies it; keep UX light.

## Requirements
- FR-001 Language is auto-detected (saved choice, then browser language, then Vietnam time zone; default English) and can be switched manually (EN|VI). Covers all UI text including online screens and errors. Game and brand names (Cờ tướng...) stay as-is.
- FR-002 Shared links open the exact position/game in <2s and show an image preview.
- FR-003 Monetisation never blocks core free play; ad/consent compliance (GDPR/Vietnam rules) reviewed before ads.
- FR-004 Anti-cheat/server validation (spec 002 T025/T026) completed before any ranking, prizes or paid features rely on online results.

## Success metrics
Weekly active users, rooms created/completed per day, share-link opens, donate clicks.
