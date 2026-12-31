# ADR-002: Multi-rule cards and measured difficulty

**Status:** Accepted
**Date:** 2026-12-30
**Deciders:** Repo owner

## Context

_This section describes the app before this change._

Players solved expert puzzles in 3 or 4 analyses. Measuring 300 generated puzzles per level explains why:

| Level | Combinations possible before any analysis (of 125) | Analyses needed |
|---|---|---|
| Easy | 3.6 | 1.8 |
| Medium | 8.2 | 3.0 |
| Hard | 14.1 | 3.7 |
| Expert | 22.0 | 4.4 |

- **The cards give away the answer.** A puzzle has a single solution, so any combination that shares its results with another one can be ruled out by reading the cards.
- **One analysis reveals a whole card.** With two opposite rules, ✓ or ✗ identifies the secret rule. A puzzle never needs more analyses than it has cards, and expert allowed 12 for 7-8 cards.
- **Nothing measured difficulty.** The generator chose card categories and counts, and the score did not reflect how many analyses were needed.

A locked combination also could not be changed when proposing a solution. Players had to start a new round first, which made the last round's analyses useless.

## Decision

1. Add 34 cards with 3 to 6 rules, of which one is secret. Rules can overlap, as in the board game, so one analysis rarely identifies the rule.
2. Measure every generated puzzle with a deterministic reference player (`analyzePuzzle`) that never guesses and picks the most informative analysis. Reject puzzles outside the level's range.
3. Check that four players with slightly different choices need as many analyses on average. Otherwise the generator would select easy puzzles on which the reference player was unlucky.
4. Reject puzzles with a superfluous card, as in the board game. Before this rule, 97% of expert puzzles had one.
5. Require all of them to finish with at least one round to spare, so every puzzle can be won by logic.
6. Allow any combination to be proposed at any time. A wrong one costs the current round and the next.
7. Add a v3 share code with 3 bits per rule. v1 and v2 codes still load, with the limits they had.

Results over 200 puzzles per level:

| Level | Possible before any analysis | Possible after 4 analyses | Analyses needed |
|---|---|---|---|
| Easy | 5.7 | 1.0 | 2.6 |
| Medium | 15.1 | 1.0 | 4.0 |
| Hard | 35.6 | 2.8 | 5.5 |
| Expert | 56.4 | 6.6 | 7.3 (7.0 for varied players) |

Expert first allowed 2 analyses per round. It now allows 3, as in the board game, because 2 left too little room to separate the last candidates.

Generating an expert puzzle takes about 70 ms. Run `src/lib/testDifficultyDistribution.ts` to measure again.

## Options considered

- **Fewer rounds or analyses:** does not change how much the cards reveal, and only punishes bad luck.
- **Only filter two-rule puzzles by measured difficulty:** one analysis would still reveal a card.
- **Multi-rule cards plus measurement (chosen).**

## Consequences

- **Harder ceiling:** 125 combinations hold about 7 bits and an analysis gives at most 1, so levels much beyond expert would need more digits or colors.
- **Limitation:** the simulated players are greedy, not optimal. A stronger or lucky player can finish sooner.
- **Guessing:** the measure ignores guesses. In a simulation of 200 expert puzzles, a player who proposes the likeliest combination after every round still wins 99.5% of the time with 5 rounds, even though each error costs two.
- **Real players:** [ADR-004](0004-game-telemetry.md) collects finished games to check these simulated numbers.
- **Notes:** players can cross out rules, because more rules are hard to track from memory.
- **Card numbers:** 113 of 128 are used.
