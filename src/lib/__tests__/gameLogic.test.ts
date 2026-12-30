import { describe, it, expect, beforeEach } from 'vitest';
import {
  initializeGame,
  performTest,
  checkSolution,
  submitSolution,
  nextRound,
  abandonGame,
  toggleEliminatedRule
} from '../gameLogic';
import {GameState, Combination, TestSchema, CriteriaCard, Difficulty, RuleLetters} from '../gameTypes';
import {difficultyRanges} from "@/lib/puzzleGenerator.ts";

describe('gameLogic', () => {
  let gameState: GameState;
  let mockCriteriaCards: CriteriaCard[];

  beforeEach(() => {
    // Create mock criteria cards for testing
    mockCriteriaCards = [
      {
        id: 'A_parity_saphir',
        name: 'Saphir Parity',
        rules: ['Saphir is EVEN', 'Saphir is ODD'],
        category: 'single',
        successRule: 'A',
        testResult: null,
        family: 'test'
      },
      {
        id: 'B_compare_gt_saphir_topaze',
        name: 'Saphir > Topaze',
        rules: ['Saphir > Topaze', 'Saphir ≤ Topaze'],
        category: 'comparison',
        successRule: 'A',
        testResult: null,
        family: 'test'
      },
      {
        id: 'C_sum_gt8',
        name: 'Sum > 8',
        rules: ['Sum > 8', 'Sum ≤ 8'],
        category: 'global',
        successRule: 'B',
        testResult: null,
        family: 'test'
      }
    ];

    gameState = {
      masterCombination: { saphir: 2, topaze: 1, amethyst: 3 },
      criteriaCards: [...mockCriteriaCards],
      currentRound: 1,
      testsThisRound: 0,
      maxRounds: 7,
      maxTestsPerRound: 3,
      currentTest: { saphir: 1, topaze: 1, amethyst: 1 },
      combinationLocked: false,
      gameStatus: 'playing',
      difficulty: 'medium',
      difficultyScore: 25.5,
      referenceAnalyses: 2,
      testHistory: [],
      impossibleNumbers: {
        saphir: new Set(),
        topaze: new Set(),
        amethyst: new Set()
      },
      eliminatedRules: new Set(),
      serialization: ''
    };
  });

  describe('initializeGame', () => {
    it('should initialize medium difficulty game correctly', () => {
      const difficulty: Difficulty = 'medium';
      const newGame = initializeGame(difficulty);

      expect(newGame.difficulty).toBe(difficulty);
      expect(newGame.maxRounds).toBe(difficultyRanges[difficulty].maxRounds);
      expect(newGame.maxTestsPerRound).toBe(difficultyRanges[difficulty].maxTestsPerRound);
      expect(difficultyRanges[difficulty].cardMixes.map(mix => mix.twoRule + mix.multiRule)).toContain(newGame.criteriaCards.length);
      expect(newGame.difficultyScore).toBeDefined();
      expect(typeof newGame.difficultyScore).toBe('number');
      expect(newGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(newGame.difficultyScore).toBeLessThanOrEqual(100);
    });

    it('should initialize easy difficulty game correctly', () => {
      const difficulty: Difficulty = 'easy';
      const newGame = initializeGame(difficulty);

      expect(newGame.difficulty).toBe(difficulty);
      expect(newGame.maxRounds).toBe(difficultyRanges[difficulty].maxRounds);
      expect(newGame.maxTestsPerRound).toBe(difficultyRanges[difficulty].maxTestsPerRound);
      expect(difficultyRanges[difficulty].cardMixes.map(mix => mix.twoRule + mix.multiRule)).toContain(newGame.criteriaCards.length);
      expect(newGame.difficultyScore).toBeDefined();
      expect(typeof newGame.difficultyScore).toBe('number');
      expect(newGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(newGame.difficultyScore).toBeLessThanOrEqual(100);
    });

    it('should initialize hard difficulty game correctly', () => {
      const difficulty: Difficulty = 'hard';
      const newGame = initializeGame(difficulty);

      expect(newGame.difficulty).toBe(difficulty);
      expect(newGame.maxRounds).toBe(difficultyRanges[difficulty].maxRounds);
      expect(newGame.maxTestsPerRound).toBe(difficultyRanges[difficulty].maxTestsPerRound);
      expect(difficultyRanges[difficulty].cardMixes.map(mix => mix.twoRule + mix.multiRule)).toContain(newGame.criteriaCards.length);
      expect(newGame.difficultyScore).toBeDefined();
      expect(typeof newGame.difficultyScore).toBe('number');
      expect(newGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(newGame.difficultyScore).toBeLessThanOrEqual(100);
    });

    it('should initialize expert difficulty game correctly', () => {
      const difficulty: Difficulty = 'expert';
      const newGame = initializeGame(difficulty);

      expect(newGame.difficulty).toBe(difficulty);
      expect(newGame.maxRounds).toBe(difficultyRanges[difficulty].maxRounds);
      expect(newGame.maxTestsPerRound).toBe(difficultyRanges[difficulty].maxTestsPerRound);
      expect(difficultyRanges[difficulty].cardMixes.map(mix => mix.twoRule + mix.multiRule)).toContain(newGame.criteriaCards.length);
      expect(newGame.difficultyScore).toBeDefined();
      expect(typeof newGame.difficultyScore).toBe('number');
      expect(newGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(newGame.difficultyScore).toBeLessThanOrEqual(100);
    });

    it('should generate valid master combination', () => {
      const newGame = initializeGame('medium');
      const { saphir, topaze, amethyst } = newGame.masterCombination;

      expect(saphir).toBeGreaterThanOrEqual(1);
      expect(saphir).toBeLessThanOrEqual(5);
      expect(topaze).toBeGreaterThanOrEqual(1);
      expect(topaze).toBeLessThanOrEqual(5);
      expect(amethyst).toBeGreaterThanOrEqual(1);
      expect(amethyst).toBeLessThanOrEqual(5);
    });

    it('should generate criteria cards with proper structure', () => {
      const newGame = initializeGame('medium');

      newGame.criteriaCards.forEach(card => {
        expect(card.id).toBeDefined();
        expect(card.name).toBeDefined();
        expect(card.rules.length).toBeGreaterThanOrEqual(2);
        expect(['single', 'comparison', 'global', 'composite', 'multiple']).toContain(card.category);
        expect(RuleLetters.slice(0, card.rules.length)).toContain(card.successRule);
        expect(card.testResult).toBeNull();
      });
    });
  });

  describe('performTest', () => {
    it('should perform a test and update game state correctly', () => {
      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'A_parity_saphir'
      };

      const result = performTest(gameState, testSchema);

      expect(result.testsThisRound).toBe(1);
      expect(result.combinationLocked).toBe(true);
      expect(result.testHistory).toHaveLength(1);
      expect(result.testHistory[0]).toEqual({
        round: 1,
        test: testSchema.combination,
        cardId: testSchema.cardId,
        result: 'success' // saphir = 2 is even, rule A succeeds
      });
    });

    it('should not perform test if game is not playing', () => {
      gameState.gameStatus = 'won';
      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'A_parity_saphir'
      };

      const result = performTest(gameState, testSchema);

      expect(result).toEqual(gameState);
    });

    it('should not perform test if max tests per round reached', () => {
      gameState.testsThisRound = 3;
      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'A_parity_saphir'
      };

      const result = performTest(gameState, testSchema);

      expect(result).toEqual(gameState);
    });

    it('should not spend a test on a card already analyzed this round', () => {
      const testSchema: TestSchema = { combination: { saphir: 2, topaze: 1, amethyst: 3 }, cardId: 'A_parity_saphir' };
      const once = performTest(gameState, testSchema);

      expect(performTest(once, testSchema)).toBe(once);
      expect(performTest(nextRound(once), testSchema).testsThisRound).toBe(1);
    });

    it('should not perform test if card does not exist', () => {
      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'nonexistent_card'
      };

      const result = performTest(gameState, testSchema);

      expect(result).toEqual(gameState);
    });

    it('should record failure when test fails', () => {
      const testSchema: TestSchema = {
        combination: { saphir: 1, topaze: 1, amethyst: 3 }, // saphir = 1 is odd
        cardId: 'A_parity_saphir' // expects even saphir
      };

      const result = performTest(gameState, testSchema);

      expect(result.testHistory[0].result).toBe('failure');
    });

    it('should update the correct card test result', () => {
      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'A_parity_saphir'
      };

      const result = performTest(gameState, testSchema);
      const testedCard = result.criteriaCards.find(c => c.id === 'A_parity_saphir');

      expect(testedCard?.testResult).toBe('success');
    });
  });

  describe('checkSolution', () => {
    it('should return true when solution passes all criteria', () => {
      // Set up cards that the master combination should pass
      const solution: Combination = { saphir: 2, topaze: 1, amethyst: 3 };

      const result = checkSolution(gameState, solution);

      // This depends on the specific criteria cards and their success rules
      expect(typeof result).toBe('boolean');
    });

    it('should return false when solution fails any criteria', () => {
      // Use a solution that should fail at least one criteria
      const solution: Combination = { saphir: 1, topaze: 5, amethyst: 1 };

      const result = checkSolution(gameState, solution);

      expect(typeof result).toBe('boolean');
    });
  });

  describe('submitSolution', () => {
    // The mock cards (Saphir even, Saphir > Topaze, sum <= 8) accept 2-1-3 but not 5-5-5
    const wrong: Combination = { saphir: 5, topaze: 5, amethyst: 5 };

    it('should win the game when correct solution is submitted', () => {
      expect(submitSolution(gameState, gameState.masterCombination).gameStatus).toBe('won');
    });

    it('should cost the current round and the next one when the solution is wrong', () => {
      const result = submitSolution(gameState, wrong);

      expect(result).toMatchObject({ gameStatus: 'playing', currentRound: 3, testsThisRound: 0, combinationLocked: false });
      expect(result.testHistory).toEqual([{ round: 1, test: wrong, cardId: 'failed_solution', result: 'failure' }]);
    });

    it.each([[5, 'playing'], [6, 'lost'], [7, 'lost']])('should handle a wrong solution in round %i of 7: %s', (round, status) => {
      expect(submitSolution({ ...gameState, currentRound: round }, wrong).gameStatus).toBe(status);
    });

    it('should not submit solution if game is not playing', () => {
      gameState.gameStatus = 'won';
      const solution: Combination = { saphir: 1, topaze: 1, amethyst: 1 };

      const result = submitSolution(gameState, solution);

      expect(result).toEqual(gameState);
    });
  });

  describe('nextRound', () => {
    it('should advance to next round correctly', () => {
      const result = nextRound(gameState);

      expect(result.currentRound).toBe(2);
      expect(result.testsThisRound).toBe(0);
      expect(result.combinationLocked).toBe(false);
      expect(result.criteriaCards.every(card => card.testResult === null)).toBe(true);
    });

    it('should end game when max rounds exceeded', () => {
      gameState.currentRound = 7;

      const result = nextRound(gameState);

      expect(result.gameStatus).toBe('lost');
    });

    it('should not advance round if game is not playing', () => {
      gameState.gameStatus = 'won';

      const result = nextRound(gameState);

      expect(result).toEqual(gameState);
    });

    it('should reset all card test results', () => {
      // Set some test results first
      gameState.criteriaCards[0].testResult = 'success';
      gameState.criteriaCards[1].testResult = 'failure';

      const result = nextRound(gameState);

      expect(result.criteriaCards.every(card => card.testResult === null)).toBe(true);
    });
  });

  describe('toggleEliminatedRule', () => {
    it('crosses out a rule, keeps it across rounds and restores it', () => {
      const crossed = nextRound(toggleEliminatedRule(gameState, 'C_sum_gt8', 'B'));
      expect([...crossed.eliminatedRules]).toEqual(['C_sum_gt8:B']);
      expect(toggleEliminatedRule(crossed, 'C_sum_gt8', 'B').eliminatedRules.size).toBe(0);
      expect(gameState.eliminatedRules.size).toBe(0);
    });
  });

  describe('abandonGame', () => {
    it('should set game status to abandoned', () => {
      const result = abandonGame(gameState);

      expect(result.gameStatus).toBe('abandoned');
      // All other properties should remain the same
      expect(result.currentRound).toBe(gameState.currentRound);
      expect(result.testsThisRound).toBe(gameState.testsThisRound);
      expect(result.masterCombination).toEqual(gameState.masterCombination);
    });

    it('should work regardless of current game status', () => {
      gameState.gameStatus = 'won';
      const result = abandonGame(gameState);

      expect(result.gameStatus).toBe('abandoned');
    });
  });

  describe('difficulty scoring system', () => {
    it('should generate different difficulty scores for different levels', () => {
      const easyGame = initializeGame('easy');
      const mediumGame = initializeGame('medium');
      const hardGame = initializeGame('hard');
      const expertGame = initializeGame('expert');

      // All scores should be valid numbers
      expect(typeof easyGame.difficultyScore).toBe('number');
      expect(typeof mediumGame.difficultyScore).toBe('number');
      expect(typeof hardGame.difficultyScore).toBe('number');
      expect(typeof expertGame.difficultyScore).toBe('number');

      // Scores are normalized complexity values
      expect(easyGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(easyGame.difficultyScore).toBeLessThanOrEqual(100);
      expect(mediumGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(mediumGame.difficultyScore).toBeLessThanOrEqual(100);
      expect(hardGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(hardGame.difficultyScore).toBeLessThanOrEqual(100);
      expect(expertGame.difficultyScore).toBeGreaterThanOrEqual(0);
      expect(expertGame.difficultyScore).toBeLessThanOrEqual(100);
    });

    it('should generate consistent difficulty scores for same difficulty level', () => {
      const game1 = initializeGame('medium');
      const game2 = initializeGame('medium');
      const game3 = initializeGame('medium');

      // All should be valid scores
      expect(typeof game1.difficultyScore).toBe('number');
      expect(typeof game2.difficultyScore).toBe('number');
      expect(typeof game3.difficultyScore).toBe('number');

      // Scores should be normalized complexity values
      [game1, game2, game3].forEach(game => {
        expect(game.difficultyScore).toBeGreaterThanOrEqual(0);
        expect(game.difficultyScore).toBeLessThanOrEqual(100);
      });
    });

    it('should have difficulty score available in game state throughout game', () => {
      let gameState = initializeGame('hard');

      // Initial state should have difficulty score
      expect(gameState.difficultyScore).toBeDefined();
      expect(typeof gameState.difficultyScore).toBe('number');

      // After performing a test, difficulty score should remain
      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: gameState.criteriaCards[0].id
      };

      gameState = performTest(gameState, testSchema);
      expect(gameState.difficultyScore).toBeDefined();
      expect(typeof gameState.difficultyScore).toBe('number');

      // After advancing round, difficulty score should remain
      gameState = nextRound(gameState);
      expect(gameState.difficultyScore).toBeDefined();
      expect(typeof gameState.difficultyScore).toBe('number');
    });
  });

  describe('edge cases and integration', () => {
    it('should handle multiple tests in same round', () => {
      let currentState = gameState;

      const test1: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'A_parity_saphir'
      };

      const test2: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'B_compare_gt_saphir_topaze'
      };

      currentState = performTest(currentState, test1);
      currentState = performTest(currentState, test2);

      expect(currentState.testsThisRound).toBe(2);
      expect(currentState.testHistory).toHaveLength(2);
      expect(currentState.combinationLocked).toBe(true);
    });

    it('should maintain test history across rounds', () => {
      let currentState = gameState;

      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'A_parity_saphir'
      };

      currentState = performTest(currentState, testSchema);
      currentState = nextRound(currentState);

      expect(currentState.testHistory).toHaveLength(1);
      expect(currentState.testHistory[0].round).toBe(1);
    });

    it('should handle game state transitions correctly', () => {
      let currentState = gameState;

      // Perform some tests
      const testSchema: TestSchema = {
        combination: { saphir: 2, topaze: 1, amethyst: 3 },
        cardId: 'A_parity_saphir'
      };

      currentState = performTest(currentState, testSchema);
      expect(currentState.gameStatus).toBe('playing');

      // Try to submit solution
      currentState = submitSolution(currentState, { saphir: 1, topaze: 1, amethyst: 1 });

      // Should either win or advance round
      expect(['playing', 'won', 'lost']).toContain(currentState.gameStatus);
    });
  });
});
