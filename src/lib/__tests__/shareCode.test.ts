import { describe, expect, it } from 'vitest';
import { AllPossibleCards, generatePuzzleWithDifficulty, difficultyRanges } from '../criteriaLogic';
import { CriteriaCard, Difficulty } from '../gameTypes';
import { initializeGame } from '../gameLogic';
import { initializeGameFromSerialization } from '../initializeGameFromSerialization';
import { deserializePuzzle, serializePuzzle, ShareCodeCardIds } from '../shareCode';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

// Real codes. v1Code comes from the encoder that v2 replaced. If one of these stops
// matching, codes that players already shared are broken: fix the code, not the fixture.
const FIXTURES = [
  {
    difficulty: 'easy',
    v1Code: 'b9YthjNVjQ',
    v2Code: 'ozheQUncQ1E',
    solution: { saphir: 4, topaze: 4, amethyst: 1 },
    cards: [
      'A_equality_amethyst_1:A',
      'A_equality_saphir_4:A',
      'A_equality_topaze_1:B',
      'A_parity_topaze:A',
      'A_equality_topaze_4:A',
    ],
  },
  {
    difficulty: 'medium',
    v1Code: 'ExXpU7JEeec',
    v2Code: 'qN5AZ-XUzOJp',
    solution: { saphir: 5, topaze: 3, amethyst: 5 },
    cards: [
      'A_equality_topaze_3:A',
      'B_compare_gt_saphir_amethyst:B',
      'B_largest_is_topaze:B',
      'A_parity_saphir:B',
      'A_threshold_saphir_lt3:B',
      'B_largest_is_saphir:A',
    ],
  },
  {
    difficulty: 'hard',
    v1Code: 'L-QOUYedO7Ey',
    v2Code: 'sTnPX_R6BvDx_w',
    solution: { saphir: 4, topaze: 4, amethyst: 4 },
    cards: [
      'A_threshold_saphir_gt3:A',
      'B_compare_gt_saphir_topaze:B',
      'C_all_gt2:A',
      'C_odds_eq0:A',
      'D_at_least_one_3:B',
      'C_strictly_increasing:B',
      'C_all_unique:B',
    ],
  },
  {
    difficulty: 'expert',
    v1Code: 'x1XusVJQdAZ6pA',
    v2Code: 'vnxAWPLUbI1Lk9A',
    solution: { saphir: 2, topaze: 3, amethyst: 1 },
    cards: [
      'A_equality_topaze_3:A',
      'B_compare_eq_amethyst_topaze:B',
      'C_odds_eq1:B',
      'A_parity_saphir:A',
      'B_compare_eq_saphir_amethyst:B',
      'D_at_least_one_2:A',
      'A_threshold_topaze_lt3:B',
      'D_sum_SA_gt_T:B',
    ],
  },
] as const;

const describeCards = (cards: CriteriaCard[]) => cards.map(card => `${card.id}:${card.successRule}`);
const makeCards = (descriptions: readonly string[]) => descriptions.map(description => {
  const [id, successRule] = description.split(':');
  return { ...AllPossibleCards.find(card => card.id === id)!, successRule: successRule as 'A' | 'B', testResult: null };
});

describe('share codes', () => {
  describe.each(FIXTURES)('$difficulty fixture', fixture => {
    it('encodes to its v2 code', () => {
      expect(serializePuzzle(fixture.solution, makeCards(fixture.cards), fixture.difficulty)).toBe(fixture.v2Code);
    });

    it('decodes its v2 code', () => {
      const puzzle = deserializePuzzle(fixture.v2Code);
      expect(puzzle.solution).toEqual(fixture.solution);
      expect(describeCards(puzzle.cards)).toEqual(fixture.cards);
      expect(puzzle.difficulty).toBe(fixture.difficulty);
    });

    it('still decodes its v1 code', () => {
      const puzzle = deserializePuzzle(fixture.v1Code);
      expect(puzzle.solution).toEqual(fixture.solution);
      expect(describeCards(puzzle.cards)).toEqual(fixture.cards);
      expect(puzzle.difficulty).toBeNull();
    });

    it('keeps the expert limits for its v1 code', () => {
      const game = initializeGameFromSerialization(fixture.v1Code);
      expect(game.maxRounds).toBe(difficultyRanges.expert.maxRounds);
      expect(game.maxTestsPerRound).toBe(difficultyRanges.expert.maxTestsPerRound);
    });
  });

  it.each(DIFFICULTIES)('recreates the same %s game', difficulty => {
    for (let i = 0; i < 20; i++) {
      const game = initializeGame(difficulty);
      expect(initializeGameFromSerialization(game.serialization)).toEqual(game);
    }
  });

  it('gives every card exactly one permanent number', () => {
    expect(new Set(ShareCodeCardIds).size).toBe(ShareCodeCardIds.length);
    expect(ShareCodeCardIds.length).toBeLessThanOrEqual(128);
    expect(AllPossibleCards.filter(card => !ShareCodeCardIds.includes(card.id))).toEqual([]);
  });

  it('rejects every single-character typo in a v2 code', () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const code = FIXTURES[3].v2Code;
    for (let i = 0; i < code.length; i++) {
      for (const char of alphabet) {
        if (char === code[i]) continue;
        expect(() => deserializePuzzle(code.slice(0, i) + char + code.slice(i + 1))).toThrow();
      }
    }
  });

  it.each([
    ['empty', ''],
    ['not Base64', '!!!!'],
    ['truncated v1', FIXTURES[0].v1Code.slice(0, 8)],
    ['truncated v2', FIXTURES[0].v2Code.slice(0, 8)],
    ['too long', FIXTURES[0].v2Code + 'AAAA'],
  ])('rejects a code that is %s', (_, code) => {
    expect(() => deserializePuzzle(code)).toThrow('Invalid serialization format');
  });

  it('rejects well-formed codes for unplayable puzzles', () => {
    const { solution, cards } = generatePuzzleWithDifficulty('easy');
    const decode = (badSolution: typeof solution, badCards: CriteriaCard[]) =>
      () => deserializePuzzle(serializePuzzle(badSolution, badCards, 'easy'));

    expect(decode({ ...solution, saphir: 6 as never }, cards)).toThrow('Invalid digit');
    expect(decode(solution, [...cards, cards[0]])).toThrow('Duplicate cards');
    expect(decode({ ...solution, saphir: solution.saphir === 1 ? 2 : 1 }, cards)).toThrow('exactly the given solution');
  });

  it('refuses to encode unknown cards or an unsupported number of cards', () => {
    const { solution, cards } = generatePuzzleWithDifficulty('easy');
    expect(() => serializePuzzle(solution, [...cards.slice(1), { ...cards[0], id: 'FAKE_ID' }], 'easy')).toThrow('Unknown card ID');
    expect(() => serializePuzzle(solution, cards.slice(0, 3), 'easy')).toThrow('4-8 cards');
  });
});
