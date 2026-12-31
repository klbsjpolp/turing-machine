# ADR-004: Sending finished games

**Status:** Accepted
**Date:** 2026-12-31

## Context

The levels are set by simulated players who never guess (see [ADR-002](0002-multi-rule-cards-and-measured-difficulty.md)). Nothing shows whether real players find them as hard as intended, because results stay on each device.

## Decision

Send one Sentry log, `game.completed`, for each finished or abandoned game. As in the local statistics, a puzzle counts once per device.

| Attribute | Use |
|---|---|
| `difficulty`, `status` | Win rate per level. `status` is `won`, `lost` or `abandoned` |
| `analyses`, `reference_analyses` | What the player needed, compared with the simulated player |
| `round`, `max_rounds`, `wrong_proposals` | Whether the limits are too tight, and how often players propose wrongly |
| `remaining_candidates` | Combinations the player could not rule out by logic. More than 1 on a win means a guess |
| `previous_games` | Games already finished on the device, to separate beginners from regular players |
| `is_daily` | Whether the game was a daily challenge |
| `puzzle` | The share code, to replay a surprising puzzle |

The release is the deployed commit, so that games before and after a change to the levels can be compared.

Sentry's default integrations are off, and it is told not to infer the IP address. It is downloaded once a game has started or resumed, so that a deployment during the game does not prevent sending, and left out of the files kept for offline play. The statistics dialog tells players that a summary is sent.

## Setup

`deploy.yml` sets `VITE_SENTRY_DSN` to the DSN of the `turing-machine` Sentry project. It is not a secret: the built site contains it, and it only allows sending. Without it, as in development and in tests, nothing is sent and Sentry is not loaded.

## Reading the results

In Sentry, open Explore > Logs and filter on `message:game.completed environment:production`. Numbers must be written as `tags[name,number]`:

- `count()` grouped by `difficulty` and `status` gives the win rate. Leave out abandoned games with 0 `analyses` and 0 `wrong_proposals`, which were never really played.
- `avg(tags[analyses,number])` with `status:won tags[remaining_candidates,number]:1 tags[wrong_proposals,number]:0` is comparable with `avg(tags[reference_analyses,number])`, since neither includes guesses.
- The share of wins with `tags[remaining_candidates,number]:>1` or `tags[wrong_proposals,number]:>0` shows how much guessing pays. A wrong proposal rules out a combination, so a guess can end with 1 remaining. It can also be a reasoning error.

## Consequences

- Games finished offline, or with a content blocker, are not counted.
- There is no player identifier, so one very active player weighs more than others.
- Time played is not measured: a game can stay open for days.

## Options considered

- **The whole Sentry SDK, as in Skip-Bo,** would also report errors and sessions, which this decision does not need.
- **Our own server** would need hosting for a static game.
