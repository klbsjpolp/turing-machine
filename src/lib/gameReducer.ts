import { abandonGame, nextRound, performTest, submitSolution, toggleEliminatedRule } from './gameLogic';
import { Color, Combination, Digit, GameState, RuleLetter, TestSchema } from './gameTypes';

export type GameAction =
  | { type: 'start'; game: GameState }
  | { type: 'selectDigit'; color: Color; digit: Digit }
  | { type: 'toggleImpossible'; color: Color; digit: Digit }
  | { type: 'toggleRule'; cardId: string; rule: RuleLetter }
  | { type: 'recordTest'; test: TestSchema }
  | { type: 'nextRound' }
  | { type: 'propose'; solution: Combination }
  | { type: 'abandon' };

export function gameReducer(game: GameState | null, action: GameAction): GameState | null {
  if (action.type === 'start') return action.game;
  if (!game || game.gameStatus !== 'playing') return game;

  switch (action.type) {
    case 'selectDigit':
      return game.combinationLocked
        ? game
        : { ...game, currentTest: { ...game.currentTest, [action.color]: action.digit } };
    case 'toggleImpossible': {
      const digits = new Set(game.impossibleNumbers[action.color]);
      if (!digits.delete(action.digit)) digits.add(action.digit);
      return { ...game, impossibleNumbers: { ...game.impossibleNumbers, [action.color]: digits } };
    }
    case 'toggleRule':
      return toggleEliminatedRule(game, action.cardId, action.rule);
    case 'recordTest':
      return performTest(game, action.test);
    case 'nextRound':
      return nextRound(game);
    case 'propose':
      return submitSolution(game, action.solution);
    case 'abandon':
      return abandonGame(game);
  }
}
