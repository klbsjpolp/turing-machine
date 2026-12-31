import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { performTest, submitSolution } from '../gameLogic';
import { Combination, GameState } from '../gameTypes';
import { initializeGameFromSerialization } from '../initializeGameFromSerialization';
import { analyzePuzzle, countRemainingCandidates } from '../puzzleAnalysis';

const sentry = vi.hoisted(() => ({
  isInitialized: vi.fn(() => false),
  init: vi.fn(),
  flush: vi.fn(async () => true),
  logger: { info: vi.fn() },
}));
vi.mock('@sentry/browser', () => sentry);

const CODE = 'm9W9Ho_n_6TCSg'; // Solution 5-1-4
const SOLUTION: Combination = { saphir: 5, topaze: 1, amethyst: 4 };
const playing = initializeGameFromSerialization(CODE);
const initialCandidates = analyzePuzzle(playing.criteriaCards, playing.maxTestsPerRound).candidates[0];
const analyzeAll = (game: GameState, combination: Combination) =>
  game.criteriaCards.reduce((g, card) => performTest(g, { combination, cardId: card.id }), { ...game, maxTestsPerRound: 99 });

describe('countRemainingCandidates', () => {
  it('starts from what the cards alone allow', () => {
    expect(countRemainingCandidates(playing)).toBe(initialCandidates);
  });

  it('never rules out the solution, and decreases with analyses', () => {
    const remaining = countRemainingCandidates(analyzeAll(playing, playing.currentTest));
    expect(remaining).toBeGreaterThanOrEqual(1);
    expect(remaining).toBeLessThan(initialCandidates);
  });

  it('rules out a wrong proposal', () => {
    // Exactly the possible combinations lower the count when they are proposed
    let ruledOut = 0;
    for (const saphir of [1, 2, 3, 4, 5] as const) for (const topaze of [1, 2, 3, 4, 5] as const) for (const amethyst of [1, 2, 3, 4, 5] as const) {
      const game = submitSolution(playing, { saphir, topaze, amethyst });
      ruledOut += initialCandidates - countRemainingCandidates(game);
    }
    expect(ruledOut).toBe(initialCandidates - 1); // The solution is not a wrong proposal
  });
});

describe('reportGame', () => {
  const won = submitSolution(performTest(playing, { combination: playing.currentTest, cardId: playing.criteriaCards[0].id }), SOLUTION);
  const load = async (dsn: string) => {
    vi.stubEnv('VITE_SENTRY_DSN', dsn);
    return import('../telemetry');
  };

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });
  afterEach(() => vi.unstubAllEnvs());

  it('sends nothing without a DSN', async () => {
    const { isTelemetryEnabled, reportGame } = await load('');
    await reportGame(won, 0);
    expect(isTelemetryEnabled).toBe(false);
    expect(sentry.init).not.toHaveBeenCalled();
    expect(sentry.logger.info).not.toHaveBeenCalled();
  });

  it('sends what is needed to judge the difficulty', async () => {
    const { reportGame } = await load('https://key@example.com/1');
    await reportGame(won, 3);
    expect(sentry.logger.info).toHaveBeenCalledExactlyOnceWith('game.completed', {
      difficulty: won.difficulty,
      status: 'won',
      analyses: 1,
      reference_analyses: won.referenceAnalyses,
      round: 1,
      max_rounds: won.maxRounds,
      wrong_proposals: 0,
      remaining_candidates: countRemainingCandidates(won),
      previous_games: 3,
      is_daily: false,
      puzzle: CODE,
    });
  });

  it('does not disturb the game when sending fails', async () => {
    const { reportGame } = await load('https://key@example.com/1');
    sentry.flush.mockRejectedValueOnce(new Error('offline'));
    await expect(reportGame(won, 0)).resolves.toBeUndefined();
  });
});
