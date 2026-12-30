import { GameState, Combination, TestSchema, TestResult, Difficulty, RuleLetter } from './gameTypes';
import { validateCriteria } from './criteriaLogic';
import { difficultyRanges, generatePuzzleWithDifficulty } from './puzzleGenerator';
import { Random } from './random';
import { serializePuzzle } from './shareCode';

const WRONG_SOLUTION_EXTRA_ROUNDS = 1;

/** Marks a wrong proposal in the history, where analyses have the id of their card. */
export const FAILED_SOLUTION = 'failed_solution';

export const difficultyNames: Record<Difficulty, string> = {
  easy: 'Facile',
  medium: 'Moyen',
  hard: 'Difficile',
  expert: 'Expert',
};

type NewGame = Pick<GameState,
  'masterCombination' | 'criteriaCards' | 'maxRounds' | 'maxTestsPerRound' |
  'difficulty' | 'difficultyScore' | 'referenceAnalyses' | 'serialization'>;

/** A game at its first round, before the player does anything. */
export function createGame(puzzle: NewGame): GameState {
  return {
    ...puzzle,
    currentRound: 1,
    testsThisRound: 0,
    currentTest: { saphir: 1, topaze: 1, amethyst: 1 },
    combinationLocked: false,
    gameStatus: 'playing',
    testHistory: [],
    impossibleNumbers: { saphir: new Set(), topaze: new Set(), amethyst: new Set() },
    eliminatedRules: new Set(),
  };
}

export function initializeGame(difficulty: Difficulty, random?: Random): GameState {
  const { cards, solution, analyses, difficultyScore } = generatePuzzleWithDifficulty(difficulty, random);
  const { maxRounds, maxTestsPerRound } = difficultyRanges[difficulty];

  return createGame({
    masterCombination: solution,
    criteriaCards: cards,
    maxRounds,
    maxTestsPerRound,
    difficulty,
    difficultyScore,
    referenceAnalyses: analyses,
    serialization: serializePuzzle(solution, cards, difficulty),
  });
}

/** Analyses done since the start of the game. Proposals do not count. */
export function countAnalyses(game: GameState): number {
  return game.testHistory.filter(entry => entry.cardId !== FAILED_SOLUTION).length;
}

export function performTest(gameState: GameState, testSchema: TestSchema): GameState {
  if (gameState.gameStatus !== 'playing') {
    return gameState;
  }

  if (gameState.testsThisRound >= gameState.maxTestsPerRound) {
    return gameState;
  }

  const card = gameState.criteriaCards.find(c => c.id === testSchema.cardId);
  if (!card || card.testResult !== null) { // Already analyzed this round
    return gameState;
  }

  const isSuccess = validateCriteria(testSchema.combination, card);
  const result: TestResult = isSuccess ? 'success' : 'failure';

  const updatedCards = gameState.criteriaCards.map(c => 
    c.id === testSchema.cardId ? { ...c, testResult: result } : c
  );

  const newHistory = [{
    round: gameState.currentRound,
    test: testSchema.combination,
    cardId: testSchema.cardId,
    result
  }, ...gameState.testHistory];

  return {
    ...gameState,
    criteriaCards: updatedCards,
    testsThisRound: gameState.testsThisRound + 1,
    combinationLocked: true, // Lock the combination after a test
    testHistory: newHistory
  };
}

export function checkSolution(gameState: GameState, solution: Combination): boolean {
  // A solution is valid if it passes all criteria cards.
  return gameState.criteriaCards.every(card => validateCriteria(solution, card));
}

export function submitSolution(gameState: GameState, solution: Combination): GameState {
  if (gameState.gameStatus !== 'playing') {
    return gameState;
  }

  if (checkSolution(gameState, solution)) {
    return {
      ...gameState,
      gameStatus: 'won',
    };
  }

  // Add the failed solution to the history
  const newHistory = [
    {
      round: gameState.currentRound,
      test: solution,
      cardId: FAILED_SOLUTION,
      result: 'failure' as TestResult
    },
    ...gameState.testHistory
  ];

  // A wrong solution also costs the next round. Otherwise guessing would be free
  // once the analyses of the current round are used.
  return advanceRounds({
    ...gameState,
    testHistory: newHistory
  }, 1 + WRONG_SOLUTION_EXTRA_ROUNDS);
}

export function nextRound(gameState: GameState): GameState {
  return advanceRounds(gameState, 1);
}

function advanceRounds(gameState: GameState, rounds: number): GameState {
  if (gameState.gameStatus !== 'playing') {
    return gameState;
  }

  const newRound = gameState.currentRound + rounds;

  if (newRound > gameState.maxRounds) {
    return {
      ...gameState,
      gameStatus: 'lost'
    };
  }

  // Reset all card test results for the new round
  const resetCards = gameState.criteriaCards.map(card => ({
    ...card,
    testResult: null
  }));

  return {
    ...gameState,
    currentRound: newRound,
    testsThisRound: 0,
    combinationLocked: false, // Unlock the combination for the new round
    criteriaCards: resetCards, // Reset all card test results
  };
}

export function abandonGame(gameState: GameState): GameState {
  return {
    ...gameState,
    gameStatus: 'abandoned'
  };
}

/** Crosses out a rule in the player's notes, or restores it. */
export function toggleEliminatedRule(gameState: GameState, cardId: string, rule: RuleLetter): GameState {
  const eliminatedRules = new Set(gameState.eliminatedRules);
  if (!eliminatedRules.delete(`${cardId}:${rule}`)) {
    eliminatedRules.add(`${cardId}:${rule}`);
  }
  return { ...gameState, eliminatedRules };
}
