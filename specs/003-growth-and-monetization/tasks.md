# Tasks: Growth and monetisation

## Phase 1 remainder
- [x] T100 i18n infrastructure: `src/i18n.js` (English strings are keys; VI dictionary + regex rules for dynamic text), `useLang`, `LangSwitch` (EN|VI, remembered in localStorage). Auto-detect: saved choice -> Vietnamese anywhere in the browser language list -> time zone Asia/Ho_Chi_Minh -> otherwise English (English-browser users in Vietnam get Vietnamese). The EN|VI switch is shown on every screen, including inside each game. No IP geolocation (needs a third-party service and adds privacy cost; browser language is the reliable signal).
- [x] T101 Translate Hub, all games, online screens, scan messages, error messages (vi + en); verified by an automated scan of visible text in vi locale
- [x] T103 Chinese (zh, simplified) added: dictionary + rules, auto-detect (zh in browser language list or China/HK/Taiwan time zone), switch EN | VI | 中文; game titles are now translatable (English default: Xiangqi, Jieqi, Chess, Gomoku; vi: Cờ tướng, Cờ úp, Cờ vua, Cờ caro)
- [ ] T102 Native-speaker review of Vietnamese and Chinese wording; add a unit test that every UI key used via `t()` has a VI entry (CI guard); consider more languages (add a dictionary + LANGS entry)
## Phase 2
- [ ] T110 Share-position links for xiangqi, chess, caro (URL encoding + open handler)
- [ ] T111 OG image + meta tags function (`api/og.js`), test link previews on Zalo/Facebook/Messenger
- [ ] T112 Community positions table, submit/like RPCs, feed page, basic moderation/reporting
## Phase 3
- [ ] T120 VietQR donate page/button
- [ ] T121 Usage counters + soft limits for strongest engine / image scan
- [ ] T122 Rewarded-ad integration (feature flag, consent), only when traffic exists
- [ ] T123 Display ads evaluation
## Cross-cutting
- [ ] T130 Analytics (privacy-friendly) for the success metrics
- [ ] T131 Server-side validation + rate limiting (see specs/002 T025, T026)
