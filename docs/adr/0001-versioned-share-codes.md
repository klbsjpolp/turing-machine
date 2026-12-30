# ADR-001: Versioned share codes that include difficulty

**Status:** Accepted, extended by [ADR-002](0002-multi-rule-cards-and-measured-difficulty.md) (v3 format)
**Date:** 2026-12-30
**Deciders:** Repo owner

## Context

_This section describes the app before v2._

A share code should recreate the same game for another player. Today it holds the solution, card positions and success rules, but not the difficulty or a format version. As a result:

- Every loaded code gets the expert limits (2 tests per round, 6 rounds), and its difficulty label is guessed from a score. Over 300 generated puzzles per level, all easy, medium and hard puzzles came back with the wrong limits. The label was wrong for 125 medium and 262 hard puzzles.
- Digits, code length and solution uniqueness are not validated. Of 20,000 random strings, 1,640 decoded; about half of those had missing cards, and most of the rest did not have exactly one solution.
- Cards are stored by position in `AllPossibleCards`, so inserting or reordering cards silently changes the meaning of existing codes.
- Both examples in `SERIALIZATION.md` are rejected by the current decoder, and their test asserts nothing.

Existing codes may already be in circulation, and there is no server to look anything up.

## Decision

Add a v2 format with a version marker, difficulty, permanent card numbers and a checksum. Keep reading v1 codes.

The first 3 bits currently store the card count and only use values 0–4. Value 7 can therefore mark v2 without clashing with any code the app has generated.

v2 layout:

| Field | Bits |
|---|---|
| Version marker (`7`) | 3 |
| Difficulty | 2 |
| Card count minus 4 | 3 |
| Solution (3 digits × 3 bits) | 9 |
| Cards (7-bit permanent number + 1-bit rule) | 8 per card |
| Checksum | At least 7, filling the last byte |

An 8-card expert puzzle takes 11 bytes, or 15 Base64 characters.

## Options considered

| | A: Patch v1 | B: Versioned v2 (chosen) | C: Seed + difficulty |
|---|---|---|---|
| Complexity | Low | Medium | Medium to high |
| Expert code length | 14 characters | About 15 | Shortest |
| Correct difficulty | No, still guessed | Yes | Yes |
| Old codes work | Yes | Yes | Only if the v1 decoder stays |
| Survives card changes | Only if cards are appended | Yes | No |
| Survives generator changes | Yes | Yes | No |

## Trade-off analysis

- **A** fixes validation, but cannot recover information that was never stored.
- **C** is elegant, but any change to the generator would break every shared code, and the generator has already been reworked once.
- **B** costs about one extra character and a small v1 decoder.

## Consequences

- **Easier:** sharing a fair challenge, adding cards and rejecting typos.
- **Harder:** card numbers can never be reused, and there are two decoders to maintain.
- **Limitation:** v1 codes still have no exact difficulty. They keep their current expert limits, so they play as they do today.
- **Revisit:** the 7-bit card number allows 128 cards; there are 79 today.

## Action items

1. [x] Give each card a permanent number matching its current position, with a test that locks the mapping.
2. [x] Add v2 encoding and decoding, and validate digits, length, duplicate cards and the single solution.
3. [x] Use the stored difficulty in `initializeGameFromSerialization`.
4. [x] Turn the documentation examples into real assertions and update `SERIALIZATION.md`.
