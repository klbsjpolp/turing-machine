import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { readStorage, writeStorage } from './storage';

const VERSION_KEY = 'turing-machine:version';
const REOPEN_KEY = 'turing-machine:reopen-new-game';
const CHECK_INTERVAL = 10 * 60 * 1000;
/** Coming back to the app fires several events at once. */
const MIN_CHECK_GAP = 30 * 1000;

const version = import.meta.env.VITE_APP_VERSION;

function readStartup() {
  const previousVersion = readStorage(VERSION_KEY);
  const reopenNewGame = readStorage(REOPEN_KEY) === true;
  if (version) writeStorage(VERSION_KEY, version);
  writeStorage(REOPEN_KEY, null);
  return {
    /** Whether this is the first page loaded with this version, on a device that had another one. */
    updated: Boolean(version && previousVersion && previousVersion !== version),
    /** Whether an update interrupted the choice of a new game. */
    reopenNewGame,
  };
}

/** What the previous page left for this one. */
export const startup = readStartup();

/** For players who report a problem, e.g. "Version du 31 décembre 2026 (e33648e)". */
export const versionLabel = version
  ? `Version du ${new Date(__BUILD_DATE__).toLocaleDateString('fr-CA', { dateStyle: 'long' })} (${version.slice(0, 7)})`
  : 'Version de développement';

let updateReady = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Whether a new version is installed and only waits for a reload. */
export const useUpdateReady = () => useSyncExternalStore(subscribe, () => updateReady);

/** The game in progress is saved, so it continues after the reload. */
export function reloadToUpdate({ reopenNewGame = false } = {}): void {
  if (reopenNewGame) writeStorage(REOPEN_KEY, true);
  window.location.reload();
}

/**
 * Registers the service worker, then looks for updates regularly: browsers only do it when
 * a page loads, and an installed app can stay open for days.
 */
export function initializeUpdates(): void {
  registerSW({
    immediate: true,
    // Replaces the default, which reloads at once. The page chooses the moment instead.
    onNeedReload() {
      updateReady = true;
      listeners.forEach(listener => listener());
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      let lastCheck = Date.now(); // Registering just did one
      const check = () => {
        if (document.visibilityState === 'hidden' || Date.now() - lastCheck < MIN_CHECK_GAP) return;
        lastCheck = Date.now();
        registration.update().catch(() => {}); // Offline: the next check will do
      };
      setInterval(check, CHECK_INTERVAL);
      document.addEventListener('visibilitychange', check);
      window.addEventListener('pageshow', check);
      window.addEventListener('online', check);
    },
  });
}
