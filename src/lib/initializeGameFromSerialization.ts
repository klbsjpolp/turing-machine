import { GameState } from './gameTypes';
import { deserializePuzzle } from './shareCode';
import {
  calculatePuzzleComplexity,
  difficultyRanges,
  getDifficultyForScore
} from './criteriaLogic';

/**
 * Initialize a game from a serialization string
 * @param serialization The serialization string
 * @returns A new game state initialized from the serialization string
 */
export function initializeGameFromSerialization(serialization: string): GameState {
  // Deserialize the puzzle to get the solution and cards
  const { solution, cards, difficulty: storedDifficulty } = deserializePuzzle(serialization);
  
  // v1 codes don't store the difficulty: they keep the expert limits they always had
  const params = difficultyRanges[storedDifficulty ?? 'expert'];

  const difficultyScore = calculatePuzzleComplexity(cards);
  const difficulty = storedDifficulty ?? getDifficultyForScore(difficultyScore);

  // Create a new game state with the deserialized puzzle
  return {
    masterCombination: solution,
    criteriaCards: cards,
    currentRound: 1,
    testsThisRound: 0,
    maxRounds: params.maxRounds,
    maxTestsPerRound: params.maxTestsPerRound,
    currentTest: { saphir: 1, topaze: 1, amethyst: 1 },
    combinationLocked: false,
    gameStatus: 'playing',
    difficulty: difficulty,
    difficultyScore: difficultyScore,
    testHistory: [],
    impossibleNumbers: {
      saphir: new Set(),
      topaze: new Set(),
      amethyst: new Set()
    },
    serialization: serialization
  };
}