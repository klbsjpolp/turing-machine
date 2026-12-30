import { describe, expect, it } from 'vitest';
import { AllPossibleCards, validateCriteria } from '../criteriaLogic';
import { CriteriaCard, Difficulty, RuleLetter } from '../gameTypes';
import { analyzePuzzle, findSolutions, hasNoSuperfluousCard } from '../puzzleAnalysis';
import { difficultyRanges, generatePuzzleWithDifficulty, getDifficultyForAnalyses } from '../puzzleGenerator';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

const makeCards = (...descriptions: string[]): CriteriaCard[] => descriptions.map(description => {
  const [id, successRule] = description.split(':');
  return { ...AllPossibleCards.find(card => card.id === id)!, successRule: successRule as RuleLetter, testResult: null };
});

describe('analyzePuzzle', () => {
  it('needs no analysis when the visible cards allow only one combination', () => {
    // Only 1-1-1 stays alone: any "≠ 1" leaves several combinations
    const cards = makeCards('A_equality_saphir_1:A', 'A_equality_topaze_1:A', 'A_equality_amethyst_1:A');
    expect(analyzePuzzle(cards, 3)).toEqual({ candidates: [1], analyses: 0, rounds: 1 });
  });

  it('needs at most one analysis per two-rule card', () => {
    const cards = makeCards(
      'A_equality_topaze_3:A', 'B_compare_eq_amethyst_topaze:B', 'C_odds_eq1:B', 'A_parity_saphir:A',
      'B_compare_eq_saphir_amethyst:B', 'D_at_least_one_2:A', 'A_threshold_topaze_lt3:B', 'D_sum_SA_gt_T:B',
    );
    expect(analyzePuzzle(cards, 2).analyses).toBeLessThanOrEqual(cards.length);
  });

  it('never loses the solution and gives the same result every time', () => {
    const { cards } = generatePuzzleWithDifficulty('expert');
    const analysis = analyzePuzzle(cards, 2);
    expect(analysis.candidates[analysis.candidates.length - 1]).toBe(1);
    expect(analysis.candidates).toEqual([...analysis.candidates].sort((a, b) => b - a));
    expect(analyzePuzzle(cards, 2)).toEqual(analysis);
  });
});

describe('hasNoSuperfluousCard', () => {
  const needed = ['A_equality_saphir_1:A', 'A_equality_topaze_1:A', 'A_equality_amethyst_1:A'];

  it('accepts cards that are all needed and rejects one that adds nothing', () => {
    expect(hasNoSuperfluousCard(makeCards(...needed))).toBe(true);
    expect(hasNoSuperfluousCard(makeCards(...needed, 'C_sum_gt6:B'))).toBe(false);
  });
});

describe('generatePuzzleWithDifficulty', () => {
  it.each(DIFFICULTIES)('generates %s puzzles with a single solution and the promised difficulty', difficulty => {
    const settings = difficultyRanges[difficulty];
    for (let i = 0; i < 30; i++) {
      const { cards, solution, difficultyScore } = generatePuzzleWithDifficulty(difficulty);
      expect(findSolutions(cards)).toEqual([solution]);
      expect(cards.every(card => validateCriteria(solution, card))).toBe(true);
      expect(new Set(cards.map(card => card.family)).size).toBe(cards.length);
      expect(hasNoSuperfluousCard(cards)).toBe(true);

      const { candidates, analyses, rounds } = analyzePuzzle(cards, settings.maxTestsPerRound);
      expect(candidates[0]).toBeGreaterThanOrEqual(settings.minCandidates);
      expect(analyses).toBeGreaterThanOrEqual(settings.analyses.min);
      expect(analyses).toBeLessThanOrEqual(settings.analyses.max);
      expect(rounds).toBeLessThan(settings.maxRounds);
      expect(difficultyScore).toBeGreaterThan(0);
      expect(difficultyScore).toBeLessThanOrEqual(100);
    }
  }, 30_000);

  it('makes every level strictly harder than the previous one', () => {
    DIFFICULTIES.slice(1).forEach((difficulty, i) => {
      expect(difficultyRanges[difficulty].analyses.min).toBeGreaterThan(difficultyRanges[DIFFICULTIES[i]].analyses.max);
    });
  });
});

describe('getDifficultyForAnalyses', () => {
  it.each([[0, 'easy'], [3, 'easy'], [4, 'medium'], [6, 'hard'], [7, 'expert'], [12, 'expert']] as const)(
    'labels %i analyses as %s', (analyses, expected) => {
      expect(getDifficultyForAnalyses(analyses)).toBe(expected);
    });
});
