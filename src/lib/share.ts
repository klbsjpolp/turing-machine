import { formatDailyDate, getDailyKey } from './daily';
import { countAnalyses, difficultyNames } from './gameLogic';
import { GameState } from './gameTypes';

const PARAM = 'code';

const getAppUrl = () => new URL(import.meta.env.BASE_URL, window.location.origin);

export function getShareUrl(code: string): string {
  const url = getAppUrl();
  url.searchParams.set(PARAM, code);
  return url.href;
}

/**
 * The link to send for a game. The code of today's challenge would open it as an ordinary
 * puzzle, which then could not count as the challenge.
 */
export function getGameUrl(game: GameState): string {
  return game.daily === getDailyKey() ? getAppUrl().href : getShareUrl(game.serialization);
}

/** Accepts a code or a whole share link. */
export function extractCode(input: string): string {
  const text = input.trim();
  try {
    return new URL(text).searchParams.get(PARAM) ?? text;
  } catch {
    return text;
  }
}

/** The code of the link that opened the app. */
export function readCodeFromUrl(): string {
  return new URLSearchParams(window.location.search).get(PARAM) ?? '';
}

/** Once the code was used or refused, so that a reload resumes the game instead of offering it again. */
export function removeCodeFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(PARAM)) return;
  url.searchParams.delete(PARAM);
  window.history.replaceState(window.history.state, '', url);
}

/** A result to paste in a message. It never gives the solution away. */
export function getResultText(game: GameState): string {
  const analyses = countAnalyses(game);
  const title = game.daily ? `défi du ${formatDailyDate(game.daily)}` : 'casse-tête';
  return [
    `Automate de déduction : ${title} (${difficultyNames[game.difficulty]})`,
    game.gameStatus === 'won'
      ? `✓ Résolu en ${analyses} ${analyses > 1 ? 'analyses' : 'analyse'} (machine : ${game.referenceAnalyses})`
      : `✗ Non résolu (machine : ${game.referenceAnalyses} analyses)`,
    getGameUrl(game),
  ].join('\n');
}
