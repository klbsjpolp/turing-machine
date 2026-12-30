import { describe, expect, it } from 'vitest';
import { createDailyGame, getDailyDifficulty, getDailyKey } from '../daily';
import { seededRandom } from '../random';

describe('daily challenge', () => {
  it('uses the local date', () => {
    expect(getDailyKey(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
    expect(getDailyKey(new Date(2027, 0, 6, 0, 0))).toBe('2027-01-06');
  });

  it('gets harder through the week', () => {
    // 2027-01-04 is a Monday
    const week = ['04', '05', '06', '07', '08', '09', '10'].map(day => getDailyDifficulty(`2027-01-${day}`));
    expect(week).toEqual(['easy', 'medium', 'medium', 'hard', 'hard', 'expert', 'expert']);
  });

  // A failure here means that players on the old and the new version get different puzzles.
  // That is acceptable for a deliberate change to the cards or the generator: update the codes.
  it.each([
    ['2027-01-04', 'g9DERoLU1VliSw'],
    ['2027-01-05', 'i8RMZ0ql3BtCLA'],
    ['2027-01-07', 'kyQSE8whFB1iaQ'],
    ['2027-01-09', 'mBGRe0d1ARN1hGw'],
  ] as const)('always gives the same puzzle on %s', (key, code) => {
    const game = createDailyGame(key);
    expect(game.serialization).toBe(code);
    expect(game.daily).toBe(key);
    expect(game.difficulty).toBe(getDailyDifficulty(key));
  });
});

describe('seededRandom', () => {
  it('repeats a sequence of its own for each seed, spread between 0 and 1', () => {
    const draw = (seed: string) => Array.from({ length: 1000 }, seededRandom(seed));
    expect(draw('a')).toEqual(draw('a'));
    expect(draw('a')).not.toEqual(draw('b'));
    expect(draw('a').every(n => n >= 0 && n < 1)).toBe(true);
    expect(draw('a').reduce((sum, n) => sum + n, 0) / 1000).toBeCloseTo(0.5, 1);
  });
});
