import { beforeEach, describe, expect, it } from 'vitest';
import { nextRound, performTest, submitSolution } from '../gameLogic';
import { gameReducer } from '../gameReducer';
import { GameState } from '../gameTypes';
import { initializeGameFromSerialization } from '../initializeGameFromSerialization';
import { loadGame, saveGame } from '../savedGame';

const KEY = 'turing-machine:game';
const newGame = () => initializeGameFromSerialization('m9W9Ho_n_6TCSg'); // Solution 5-1-4
const test = (game: GameState, card: number) =>
  performTest(game, { combination: game.currentTest, cardId: game.criteriaCards[card].id });

describe('saved game', () => {
  beforeEach(() => localStorage.clear());

  it('restores a game exactly', () => {
    let game: GameState = { ...newGame(), daily: '2027-01-04' };
    game = nextRound(test(game, 0));
    game = gameReducer(game, { type: 'selectDigit', color: 'topaze', digit: 4 })!;
    game = gameReducer(game, { type: 'toggleImpossible', color: 'saphir', digit: 2 })!;
    game = gameReducer(game, { type: 'toggleRule', cardId: game.criteriaCards[1].id, rule: 'B' })!;
    game = test(test(game, 0), 2);
    saveGame(game);
    expect(loadGame()).toEqual(game);

    const afterMistake = submitSolution(game, { saphir: 1, topaze: 1, amethyst: 1 });
    saveGame(afterMistake);
    expect(loadGame()).toEqual(afterMistake);

    const won = submitSolution(afterMistake, { saphir: 5, topaze: 1, amethyst: 4 });
    expect(won.gameStatus).toBe('won');
    saveGame(won);
    expect(loadGame()).toEqual(won);
  });

  it('ignores a missing, damaged or incompatible save', () => {
    expect(loadGame()).toBeNull();
    localStorage.setItem(KEY, '{oops');
    expect(loadGame()).toBeNull();

    saveGame(newGame());
    const saved = JSON.parse(localStorage.getItem(KEY)!);
    for (const change of [{ version: 0 }, { code: 'nope' }, { round: 99 }, { combination: { saphir: 9 } }, { history: null }, { status: 'x' }]) {
      localStorage.setItem(KEY, JSON.stringify({ ...saved, ...change }));
      expect(loadGame()).toBeNull();
    }
  });
});
