import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const registerSW = vi.hoisted(() => vi.fn());
vi.mock('virtual:pwa-register', () => ({ registerSW }));

const load = (version = '') => {
  vi.stubEnv('VITE_APP_VERSION', version);
  vi.resetModules();
  return import('../updates');
};

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('startup', () => {
  it('announces an update once, and not on a first visit', async () => {
    expect((await load('aaaaaaaaa')).startup.updated).toBe(false);
    expect((await load('bbbbbbbbb')).startup.updated).toBe(true);
    expect((await load('bbbbbbbbb')).startup.updated).toBe(false);
  });

  it('reopens the choice of a new game once', async () => {
    localStorage.setItem('turing-machine:reopen-new-game', 'true');
    expect((await load()).startup.reopenNewGame).toBe(true);
    expect((await load()).startup.reopenNewGame).toBe(false);
  });

  it('shows the short commit', async () => {
    expect((await load('e33648e52bef')).versionLabel).toMatch(/^Version du .+ \(e33648e\)$/);
  });
});

describe('initializeUpdates', () => {
  it('looks for updates every 10 minutes and on return, but not in bursts', async () => {
    vi.useFakeTimers();
    const update = vi.fn(async () => {});
    const { initializeUpdates } = await load();
    initializeUpdates();
    registerSW.mock.lastCall![0].onRegisteredSW('sw.js', { update });

    document.dispatchEvent(new Event('visibilitychange'));
    expect(update).not.toHaveBeenCalled(); // The registration just looked

    vi.advanceTimersByTime(60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
    expect(update).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(10 * 60_000);
    expect(update).toHaveBeenCalledTimes(2);
  });
});
