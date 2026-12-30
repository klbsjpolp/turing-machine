import { describe, expect, it } from 'vitest';
import { getDailyKey } from '../daily';
import { abandonGame, performTest, submitSolution } from '../gameLogic';
import { initializeGameFromSerialization } from '../initializeGameFromSerialization';
import { extractCode, getGameUrl, getResultText, getShareUrl } from '../share';
import { addResult, GameResult, getLevelStats, getStreaks, loadResults } from '../stats';

const CODE = 'm9W9Ho_n_6TCSg'; // Solution 5-1-4
const playing = initializeGameFromSerialization(CODE);
const tested = performTest(playing, { combination: playing.currentTest, cardId: playing.criteriaCards[0].id });
const won = submitSolution(tested, { saphir: 5, topaze: 1, amethyst: 4 });
const result = (wonGame: boolean, analyses = 5): GameResult => ({ code: '', difficulty: 'easy', won: wonGame, analyses });

describe('statistics', () => {
  it('adds finished games only, and each puzzle once', () => {
    expect(addResult([], tested)).toEqual([]);
    const results = addResult([], won);
    expect(results).toMatchObject([{ code: CODE, won: true, analyses: 1 }]);
    expect(addResult(results, abandonGame(playing))).toBe(results);
  });

  it('keeps the date of a daily challenge', () => {
    expect(addResult([], { ...won, daily: '2027-01-04' })[0].daily).toBe('2027-01-04');
  });

  it('ignores damaged results', () => {
    localStorage.setItem('turing-machine:results', JSON.stringify([null, 3, { code: 'x' }, result(true)]));
    expect(loadResults()).toEqual([result(true)]);
    localStorage.clear();
  });

  it('measures analyses over won games', () => {
    expect(getLevelStats([result(true, 4), result(false, 1), result(true, 7)]))
      .toEqual({ played: 3, won: 2, averageAnalyses: 5.5, bestAnalyses: 4 });
    expect(getLevelStats([])).toEqual({ played: 0, won: 0, averageAnalyses: null, bestAnalyses: null });
  });

  it('counts the current and the best streak', () => {
    expect(getStreaks([true, true, false, true].map(w => result(w)))).toEqual({ current: 1, best: 2 });
  });
});

describe('sharing', () => {
  it('reads the code back from a link', () => {
    expect(extractCode(getShareUrl(CODE))).toBe(CODE);
    expect(extractCode(` ${CODE} `)).toBe(CODE);
  });

  it('describes a result without the solution', () => {
    const text = getResultText(won);
    expect(text).toContain('Résolu en 1 analyse (machine : ');
    expect(text).toContain(getShareUrl(CODE));
    expect(text).not.toContain('5-1-4');
  });

  it('links a past daily puzzle by its code', () => {
    expect(getGameUrl({ ...won, daily: '2020-01-04' })).toBe(getShareUrl(CODE));
  });

  it('does not link a daily result to the ordinary puzzle', () => {
    const text = getResultText({ ...won, daily: getDailyKey() });
    expect(text).toContain('défi du ');
    expect(text).not.toContain(CODE);
  });
});
