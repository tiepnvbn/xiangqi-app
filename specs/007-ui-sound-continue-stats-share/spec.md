# 007 – UI theme v2, sound, continue, stats/history, share links

Status: implemented (browser-tested in mock mode).

- **Theme v2** (`src/styles.css`, bottom block): lacquer + jade palette, wooden board frame, segmented mode switch, card panels, tile-style home cards, bottom-right dock (account · sound · language).
  Not done from the design preview: player strips with clocks for local games, a bottom action bar, selectable board styles (the board lines are drawn inside each game's SVG with fixed colours).
- **Sound** (`src/sound.js`, `src/SoundUI.jsx`): Web Audio synthesis (wood click, capture, stone tap, check, win/lose/draw). Settings in localStorage `snd_v1`: master on/off, volume, move sounds, jingles, vibration. Audio unlocks on first tap. Whole-game loads/replays stay silent. Opponent moves in online rooms play sounds too.
- **Continue** (`src/account/last.js`): the running local game (any of the five) is autosaved to localStorage; the home page shows a Resume card. Cleared when the game ends or a new game starts. Local only (not synced to the account).
- **Stats & history** (`src/account/history.js`): finished games vs the computer and online games (win/lose/draw, moves, opponent, room link). Device-local, max 200. Shown under "Stats & history" (home + account window).
- **Share links** (`src/share.js`): `#/s/<game>.<deflate+base64url>` carries the game/position; Xiangqi/Jieqi share the position only (no history) to keep links short. No server involved. Jieqi links include the hidden piece identities.

## Ideas / not done
- Cloud sync of autosave and stats for signed-in users (needs a table + RPCs, like `saved_games`).
- Server-side online history ("my rooms") instead of device-local.
- Board styles, player strips/clock bar, action bar, sound packs, open-graph preview image for shared links.
