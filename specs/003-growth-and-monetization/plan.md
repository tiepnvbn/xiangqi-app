# Plan: Growth and monetisation

1. **i18n**: `src/i18n.js` with `vi`/`en` dictionaries, `useLang()` context, toggle in Hub header, persist in localStorage; replace hard-coded strings screen by screen (Hub, games, online, errors).
2. **Share position**: encode game + FEN/moves in URL; `api/og.js` renders an SVG->PNG board image; server-rendered meta tags via a Vercel function route for crawlers; "Share" button in each game.
3. **Community feed**: Supabase table `positions` (public read, RPC to insert with rate limit), simple list + like RPC; optional puzzle solve mode using engine verification.
4. **Donate**: VietQR image/link page, footer button.
5. **Limits and ads**: counters in localStorage (soft), rewarded-ad slot behind a feature flag; start after traffic exists.
6. **Hardening**: server-side validation and rate limits (spec 002 T025-T027) before ranked features.
