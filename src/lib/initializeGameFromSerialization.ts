import { Difficulty, GameState } from './gameTypes';
import { deserializePuzzle } from './shareCode';
import { analyzePuzzle } from './puzzleAnalysis';
import { difficultyRanges, getDifficultyForAnalyses, getDifficultyScore } from './puzzleGenerator';

/** Limits when v1 and v2 codes were created, so that shared puzzles keep playing the same. */
export const legacyLimits: Record<Difficulty, { maxRounds: number; maxTestsPerRound: number }> = {
  easy: { maxRounds: 6, maxTestsPerRound: 4 },
  medium: { maxRounds: 7, maxTestsPerRound: 3 },
  hard: { maxRounds: 7, maxTestsPerRound: 2 },
  expert: { maxRounds: 6, maxTestsPerRound: 2 },
};

/**
 * Initialize a game from a serialization string
 * @param serialization The serialization string
 * @returns A new game state initialized from the serialization string
 */
export function initializeGameFromSerialization(serialization: string): GameState {
  // Deserialize the puzzle to get the solution and cards
  const { solution, cards, difficulty: storedDifficulty, version } = deserializePuzzle(serialization);
  
  // v1 codes don't store the difficulty: they keep the expert limits they always had
  const params = (version === 3 ? difficultyRanges : legacyLimits)[storedDifficulty ?? 'expert'];

  const { analyses } = analyzePuzzle(cards, params.maxTestsPerRound);
  const difficultyScore = getDifficultyScore(analyses);
  const difficulty = storedDifficulty ?? getDifficultyForAnalyses(analyses);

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
    eliminatedRules: new Set(),
    serialization: serialization
  };
}
