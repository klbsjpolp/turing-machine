# ADR-003: Daily challenge and local data

**Status:** Accepted
**Date:** 2026-12-30

## Context

A daily challenge needs the same puzzle for every player, and statistics and saved games need storage. The app is a static site with no server.

## Decision

- **Daily puzzle:** each browser generates it from the local date, with a seeded random generator. The level depends on the weekday.
- **Saved game:** only the share code and what the player did are saved. The code recreates the rest.
- **Results:** finished games are kept in `localStorage`, one per share code, up to 1000. Statistics are computed from them. [ADR-004](0004-game-telemetry.md) also sends a summary of each game.

## Consequences

- The generator must give the same result in every browser. `Math.log2` may differ in its last bits, so `puzzleAnalysis.ts` rounds it, and nothing in the generator may call `Math.random` directly.
- **Changing the cards, the generator or the analysis changes the daily puzzles.** Players on two versions of the app then get different ones. `daily.test.ts` locks a few dates to make such a change visible.
- Players in different time zones start the day at different times.
- Results are not synchronized between devices, and clearing the browser data deletes them.
- Nothing prevents cheating: anyone can change the date of their device.

## Options considered

- **A list of puzzles in the repository** would not depend on the generator, but someone would have to extend it.
- **A server** would allow rankings, but it adds hosting and accounts to a static game.
