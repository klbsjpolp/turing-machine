# ADR-005: App updates

**Status:** Accepted
**Date:** 2026-12-31

## Context

The game is an installable app that works offline, so players run a cached version. Updates were only looked for when the page loaded, and the page then reloaded at once, even during a game. An installed app that stays open could keep an old version for a long time. Two versions can give different daily challenges (see [ADR-003](0003-daily-challenge-and-local-data.md)), and old versions blur the statistics of [ADR-004](0004-game-telemetry.md).

## Decision

- **Look more often:** every 10 minutes, and when the player comes back to the app or online.
- **Choose when to reload:** at once when no game has started. Otherwise the player gets an "Update" button, and opening the new game dialog updates first, then reopens it with what was entered. The game in progress is saved and continues, and the reload waits up to 2 seconds for a finished game to be sent.
- **Detect every update:** workbox-window can miss one after a failed install, or when another tab installs it, so the page also watches for a change of service worker controller.
- **Show the version:** a notice after an update, and the build date and commit in the statistics.

The new service worker still activates at once (`registerType: 'autoUpdate'`), and only the reload waits. Players whose page has the old code therefore update as before.

## Consequences

- Until the reload, the page runs the old version while its files are gone from the server and the cache. Any file loaded on demand must be downloaded early, as `prepareTelemetry` does.
- A player who never starts a new game nor uses the button stays on the old version until the next load. So does a game that cannot be saved, until it ends.

## Options considered

- **`registerType: 'prompt'`, as in Skip-Bo,** keeps the old files until the player accepts, but the new version stays blocked while a page from before this change is open.
- **A minimum version, as in Skip-Bo,** protects online play, which this game does not have.
