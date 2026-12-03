# Feature Specification: Board Games Hub (single device)

**Status**: Implemented | **Created**: 2026-12-04

## Summary
A free, offline-capable web app hub where users pick a board game from icon cards and play against an engine or a friend on the same screen. Started as a Xiangqi position-setup + engine app with photo-to-position scanning.

## User Stories
1. **P1 - Play vs engine**: As a player I choose a game and a level and play against the computer. *Acceptance*: 6 levels for xiangqi/chess, 5 for caro; engine never blocks the UI; moves are always legal.
2. **P1 - Two players, one device**: As two people sitting together we play on one screen. *Acceptance*: turn alternates, rules enforced, undo and new game available.
3. **P2 - Hub**: As a user I see game cards (Cờ tướng, Cờ úp, Cờ vua, Cờ caro) and open one; the browser back/hash routes work.
4. **P2 - Setup position and scan photo (xiangqi)**: Set up any position, enter FEN, or upload a board photo (on-device detection, AI scan fallback via `/api/scan`), correct pieces, then play.
5. **P2 - Cờ úp (jieqi)**: Hidden pieces revealed on first move, vs engine and 2 players.
6. **P3 - PWA/offline**: Installable, works offline after first load.

## Functional Requirements
- FR-001 Rules: Xiangqi (`xq.js`), Jieqi (`jieqi.js`), Chess (chess.js), Gomoku/Caro 15x15/19x19 with free and standard rules (`caro.js`).
- FR-002 Engines: xiangqi/jieqi alpha-beta (`engine.js`, `jieqiAI.js`), Stockfish 19 WASM for chess, caro threat-based search with attack bias (`caroAI.js`); run in workers with fallback (`engineHost.js`).
- FR-003 Move history with replay, PGN/move list export, FEN load/get.
- FR-004 Touch-friendly controls on mobile.

## Non-Functional
Offline, <~3s to first interaction on mid phones, works at 380px width, no account.

## Out of scope here
Online play (spec 002), growth features (spec 003).
