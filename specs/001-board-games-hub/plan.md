# Implementation Plan: Board Games Hub

**Stack**: Vite 5, React 18, vite-plugin-pwa, chess.js, Stockfish 19 lite WASM (copied to `public/stockfish` by `scripts/copy-stockfish.mjs` on pre-build/dev), Vercel serverless `api/scan.js` for AI photo scan.

## Structure
- `src/Hub.jsx`, `games.js`: hub + routing (`#/xiangqi|jieqi|chess|caro`, `#/new/<game>`, `#/room/<game>/<id>`)
- `src/App.jsx`: xiangqi/jieqi UI; `xq.js`, `jieqi.js`, `engine*.js`, `jieqiAI.js`, `notation.js`, `vision.js`, `templates.json`
- `src/ChessGame.jsx`, `stockfishClient.js`; `src/CaroGame.jsx`, `caro*.js`
- `src/engineHost.js`/`engineTask.js`: worker host with main-thread fallback, stale-search handling
- `vercel.json`, `public/_headers`: COOP/COEP headers
- Tests: `src/test*.js` (`npm test`)

## Decisions
- Hash routing (no server rewrites). Default esbuild target (chess.js uses BigInt). Caro AI gets attack bias (`agg:1.25`) so Hard beats Easy rather than drawing.
