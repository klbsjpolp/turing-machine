import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const registerSW = vi.hoisted(() => vi.fn());
vi.mock('virtual:pwa-register', () => ({ registerSW }));
vi.mock('../telemetry', () => ({ reportSent: () => new Promise(() => {}) }));

const load = (version = '') => {
  vi.stubEnv('VITE_APP_VERSION', version);
  vi.resetModules();
  return import('../updates');
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'serviceWorker');
  vi.useRealTimers();
});

describe('startup', () => {
  it('announces an update once, and not on a first visit', async () => {
    expect((await load('aaaaaaaaa')).startup.updated).toBe(false);
    expect((await load('bbbbbbbbb')).startup.updated).toBe(true);
    expect((await load('bbbbbbbbb')).startup.updated).toBe(false);
  });

  it('reopens the choice of a new game once', async () => {
    const draft = { code: 'abc', difficulty: 'easy' };
    sessionStorage.setItem('turing-machine:new-game-draft', JSON.stringify(draft));
    expect((await load()).startup.newGameDraft).toEqual(draft);
    expect((await load()).startup.newGameDraft).toBeNull();
  });

  it('shows the short commit', async () => {
    expect((await load('e33648e52bef')).versionLabel).toMatch(/^Version du .+ \(e33648e\)$/);
  });
});

describe('reloadToUpdate', () => {
  it('blocks the page while a finished game is being sent', async () => {
    vi.useFakeTimers();
    const { reloadToUpdate } = await load();
    void reloadToUpdate();
    expect(document.body.inert).toBe(true);
    document.body.inert = false;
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

  it('tries again as soon as the network is back', async () => {
    vi.useFakeTimers();
    const update = vi.fn(async () => {}).mockRejectedValueOnce(new Error('offline'));
    const { initializeUpdates } = await load();
    initializeUpdates();
    registerSW.mock.lastCall![0].onRegisteredSW('sw.js', { update });

    await vi.advanceTimersByTimeAsync(60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(1000);
    window.dispatchEvent(new Event('online'));
    expect(update).toHaveBeenCalledTimes(2);
  });

  describe.each([
    ['a first visit', null, false],
    ['an open page', {}, true],
  ])('when the service worker changes on %s', (_name, controller, expected) => {
    it(`${expected ? 'announces' : 'does not announce'} an update`, async () => {
      const serviceWorker = Object.assign(new EventTarget(), { controller });
      Object.defineProperty(navigator, 'serviceWorker', { value: serviceWorker, configurable: true });
      vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
      const { initializeUpdates, useUpdateReady } = await load();
      const { act, createElement } = await import('react');
      const { createRoot } = await import('react-dom/client');
      const container = document.createElement('div');
      const root = createRoot(container);
      const Probe = () => String(useUpdateReady());
      act(() => root.render(createElement(Probe)));

      initializeUpdates();
      act(() => { serviceWorker.dispatchEvent(new Event('controllerchange')); });
      expect(container.textContent).toBe(String(expected));
      act(() => root.unmount());
    });
  });
});
