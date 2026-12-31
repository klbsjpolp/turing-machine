import { AllCombinations } from './criteriaLogic';
import { FAILED_SOLUTION } from './gameLogic';
import { Combination, Digit, GameState } from './gameTypes';
import { initializeGameFromSerialization } from './initializeGameFromSerialization';
import { readStorage, writeStorage } from './storage';

const KEY = 'turing-machine:game';
const VERSION = 1;

/**
 * Only what the player did is saved. The share code recreates the rest, so a saved
 * game survives changes to card texts and to the shape of `GameState`.
 */
interface SavedGame {
  version: typeof VERSION;
  code: string;
  daily?: string;
  status: GameState['gameStatus'];
  round: number;
  combination: Combination;
  history: GameState['testHistory'];
  impossible: Record<keyof GameState['impossibleNumbers'], Digit[]>;
  eliminated: string[];
}

/** Returns whether the game was saved. */
export function saveGame(game: GameState | null): boolean {
  if (!game) return writeStorage(KEY, null);
  const saved: SavedGame = {
    version: VERSION,
    code: game.serialization,
    daily: game.daily,
    status: game.gameStatus,
    round: game.currentRound,
    combination: game.currentTest,
    history: game.testHistory,
    impossible: {
      saphir: [...game.impossibleNumbers.saphir],
      topaze: [...game.impossibleNumbers.topaze],
      amethyst: [...game.impossibleNumbers.amethyst],
    },
    eliminated: [...game.eliminatedRules],
  };
  return writeStorage(KEY, saved);
}

const isCombination = (value: Combination) => AllCombinations.some(({ saphir, topaze, amethyst }) =>
  saphir === value.saphir && topaze === value.topaze && amethyst === value.amethyst);

/** The saved game, or null when there is none or it cannot be read. */
export function loadGame(): GameState | null {
  try {
    const saved = readStorage(KEY) as SavedGame | null;
    if (saved?.version !== VERSION) return null;

    const game = initializeGameFromSerialization(saved.code);
    const cardIds = new Set([FAILED_SOLUTION, ...game.criteriaCards.map(card => card.id)]);
    const isValid = Number.isInteger(saved.round) && saved.round >= 1 && saved.round <= game.maxRounds
      && ['playing', 'won', 'lost', 'abandoned'].includes(saved.status)
      && isCombination(saved.combination)
      && saved.history.every(entry => cardIds.has(entry.cardId) && isCombination(entry.test));
    if (!isValid) return null;

    const thisRound = saved.history.filter(entry => entry.round === saved.round && entry.cardId !== FAILED_SOLUTION);
    return {
      ...game,
      daily: saved.daily,
      gameStatus: saved.status,
      currentRound: saved.round,
      currentTest: saved.combination,
      testHistory: saved.history,
      testsThisRound: thisRound.length,
      combinationLocked: thisRound.length > 0,
      criteriaCards: game.criteriaCards.map(card => ({
        ...card,
        testResult: thisRound.find(entry => entry.cardId === card.id)?.result ?? null,
      })),
      impossibleNumbers: {
        saphir: new Set(saved.impossible.saphir),
        topaze: new Set(saved.impossible.topaze),
        amethyst: new Set(saved.impossible.amethyst),
      },
      eliminatedRules: new Set(saved.eliminated) as GameState['eliminatedRules'],
    };
  } catch {
    return null;
  }
}
