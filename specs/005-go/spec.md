# 005 – Go (Cờ vây)

Status: implemented (local + online), tests in `src/test.go.js`.

## Scope
- Boards 9/13/19, komi default 7 (9×9) / 7.5, Black = first = seat 0.
- Rules: captures, suicide forbidden, positional superko, pass, two passes end the game, area scoring.
- AI: MCTS/UCT, 5 levels (Beginner random-ish … Expert ~10 s), runs in a Web Worker with main-thread fallback.
- Modes: vs AI, 2 players same screen, online room (reuses spec 002 transport; result reported as `score`).

## Known limits
- Online scoring has no dead-stone agreement: all stones count as alive.
- AI weak on 13×13/19×19. Rules and results are client-trusted (friendly games).
- Chat/filters unchanged (spec 004).

## Future
- Dead-stone proposal/accept online; Japanese rules; handicap stones; SGF export; stronger engine (KataGo via server or WASM).
