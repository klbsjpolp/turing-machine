import { countAnalyses } from './gameLogic';
import { GameState } from './gameTypes';
import { countRemainingCandidates } from './puzzleAnalysis';

const dsn = import.meta.env.VITE_SENTRY_DSN;

export const isTelemetryEnabled = Boolean(dsn);

/** What is sent about a finished game. Nothing in it identifies the player. See docs/adr/0004. */
export function describeGame(game: GameState, previousGames: number) {
  const analyses = countAnalyses(game);
  return {
    difficulty: game.difficulty,
    status: game.gameStatus,
    analyses,
    reference_analyses: game.referenceAnalyses,
    round: game.currentRound,
    max_rounds: game.maxRounds,
    wrong_proposals: game.testHistory.length - analyses,
    remaining_candidates: countRemainingCandidates(game),
    previous_games: previousGames,
    is_daily: game.daily !== undefined,
    puzzle: game.serialization,
  };
}

async function loadSentry() {
  const { flush, init, isInitialized, logger } = await import('./sentry');
  if (!isInitialized()) {
    init({
      dsn,
      environment: import.meta.env.MODE,
      release: import.meta.env.VITE_APP_VERSION,
      // Only finished games are sent: no errors, sessions, page views or IP address
      defaultIntegrations: false,
      dataCollection: { userInfo: false },
    });
  }
  return { flush, logger };
}

/**
 * Downloads Sentry while a game is played: once a new version is deployed, a page that
 * still runs the old one can no longer download its files.
 */
export function prepareTelemetry(): void {
  if (isTelemetryEnabled) import('./sentry').catch(() => {}); // Tried again at the end
}

let lastReport: Promise<void> = Promise.resolve();

/** Resolves once the last finished game is sent. A reload before that would lose it. */
export const reportSent = () => lastReport;

/** Sends a finished game, to compare the levels with what players really achieve. Never fails. */
export function reportGame(game: GameState, previousGames: number): Promise<void> {
  if (isTelemetryEnabled) lastReport = send(game, previousGames);
  return lastReport;
}

async function send(game: GameState, previousGames: number): Promise<void> {
  try {
    const { flush, logger } = await loadSentry();
    logger.info('game.completed', describeGame(game, previousGames));
    await flush(); // The player may close the page right after the end
  } catch {
    // Offline or blocked: the game goes on without it
  }
}
