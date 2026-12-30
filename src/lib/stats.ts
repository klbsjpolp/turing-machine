import { countAnalyses, difficultyNames } from './gameLogic';
import { Difficulty, GameState } from './gameTypes';
import { readStorage, writeStorage } from './storage';

const KEY = 'turing-machine:results';
const MAX_RESULTS = 1000;

export interface GameResult {
  code: string;
  difficulty: Difficulty;
  won: boolean;
  analyses: number;
  daily?: string;
}

export interface LevelStats {
  played: number;
  won: number;
  /** Over won games only. */
  averageAnalyses: number | null;
  bestAnalyses: number | null;
}

const isResult = (value: GameResult | null): value is GameResult =>
  typeof value?.code === 'string' && value.difficulty in difficultyNames
  && typeof value.won === 'boolean' && typeof value.analyses === 'number';

export function loadResults(): GameResult[] {
  const results = readStorage(KEY);
  return Array.isArray(results) ? results.filter(isResult) : [];
}

/**
 * Adds a finished game, oldest first. A puzzle only counts once: its solution is known
 * afterwards. That is also why an abandoned game counts as a loss.
 */
export function addResult(results: GameResult[], game: GameState): GameResult[] {
  if (game.gameStatus === 'playing' || results.some(result => result.code === game.serialization)) return results;
  return [...results, {
    code: game.serialization,
    difficulty: game.difficulty,
    won: game.gameStatus === 'won',
    analyses: countAnalyses(game),
    daily: game.daily,
  }].slice(-MAX_RESULTS);
}

export function saveResults(results: GameResult[]): void {
  writeStorage(KEY, results);
}

export function getLevelStats(results: GameResult[]): LevelStats {
  const analyses = results.filter(result => result.won).map(result => result.analyses);
  return {
    played: results.length,
    won: analyses.length,
    averageAnalyses: analyses.length ? analyses.reduce((sum, n) => sum + n, 0) / analyses.length : null,
    bestAnalyses: analyses.length ? Math.min(...analyses) : null,
  };
}

export function getStreaks(results: GameResult[]): { current: number; best: number } {
  let current = 0;
  let best = 0;
  for (const { won } of results) {
    current = won ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return { current, best };
}
