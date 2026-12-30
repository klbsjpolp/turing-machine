import { initializeGame } from './gameLogic';
import { Difficulty, GameState } from './gameTypes';
import { seededRandom } from './random';

// Easy on Monday, then harder through the week
const DIFFICULTY_BY_WEEKDAY: readonly Difficulty[] = ['expert', 'easy', 'medium', 'medium', 'hard', 'hard', 'expert'];

/** The player's local date, as YYYY-MM-DD. */
export function getDailyKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getDailyDifficulty(key: string): Difficulty {
  return DIFFICULTY_BY_WEEKDAY[new Date(`${key}T00:00:00Z`).getUTCDay()];
}

/**
 * The puzzle of a day, the same for every player on the same version of the app.
 * Changing the cards, the generator or the analysis changes the puzzles of all days.
 */
export function createDailyGame(key: string): GameState {
  return { ...initializeGame(getDailyDifficulty(key), seededRandom(`daily-${key}`)), daily: key };
}

export function formatDailyDate(key: string): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}
