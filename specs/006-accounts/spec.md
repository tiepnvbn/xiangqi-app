# 006 – Accounts and saved games

Status: implemented. Accounts are OPTIONAL: every game, local and online, still works without signing in.

## What users get
- Sign up / sign in with email + password (Supabase Auth), forgot-password email, optional "Continue with Google" (hidden unless `VITE_AUTH_GOOGLE=1` and the provider is enabled in Supabase).
- Display name (stored in the user's auth metadata, also used as the default name in online rooms).
- **Save game** button in Xiangqi, Jieqi, Chess, Caro, Go (local modes only). Saving again from a game you opened overwrites that save. Max 50 saves per user, 200 KB each.
- "Saved games" list in the account window: Open (resumes with the same board, moves, mode, level) or Delete.
- Delete account (removes saves too).

## Design
- One shared Supabase client (`src/online/client.js`) with session persistence; online rooms keep using guest seat tokens, so guests and signed-in users behave identically in rooms.
- `saved_games` table with RLS (select own rows only); writes only through `save_game`, `delete_saved_game`, `delete_my_account` (security definer, check `auth.uid()`). Tests in `supabase/test-schema.mjs`.
- Mock mode (`?mock=1`) keeps accounts and saves in localStorage for tests.
- Save formats: Go `{N,komi,moves,vs,lv,human}`, Caro `{N,rule,moves,...}`, Chess `{startFen,hist(SAN),...}`, Xiangqi/Jieqi compact boards + history (`src/App.jsx encB/decB`).

## Supabase dashboard setup (owner)
1. Authentication → URL Configuration: Site URL = the Vercel URL; add it (and `http://localhost:5173`) to Redirect URLs.
2. Authentication → Providers → Email: decide whether "Confirm email" is on (on = users must click the email link; the UI handles both).
3. Optional Google: enable the Google provider with a Google OAuth client, then set `VITE_AUTH_GOOGLE=1` in Vercel.
4. Re-run `supabase/schema.sql`.

## Not done / ideas
- Cloud auto-save and "continue last game", online game history ("my rooms"), stats/rating, avatars, share a saved position by link, rate limiting on sign-up (Supabase has its own limits), password rules beyond 6 chars, magic-link login, account-linked chat names.
