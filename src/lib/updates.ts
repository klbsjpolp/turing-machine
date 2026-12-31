import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { Difficulty } from './gameTypes';
import { readStorage, writeStorage } from './storage';
import { reportSent } from './telemetry';

const VERSION_KEY = 'turing-machine:version';
const DRAFT_KEY = 'turing-machine:new-game-draft';
const CHECK_INTERVAL = 10 * 60 * 1000;
/** Coming back to the app fires several events at once. */
const MIN_CHECK_GAP = 30 * 1000;
const MAX_REPORT_WAIT = 2000;

/** What the player had entered in the new game dialog. */
export interface NewGameDraft {
  code: string;
  difficulty: Difficulty;
}

const version = import.meta.env.VITE_APP_VERSION;

function readStartup() {
  const previousVersion = readStorage(VERSION_KEY);
  // Session storage survives a reload, and other tabs do not see it
  const newGameDraft = readStorage(DRAFT_KEY, 'sessionStorage') as NewGameDraft | null;
  if (version) writeStorage(VERSION_KEY, version);
  writeStorage(DRAFT_KEY, null, 'sessionStorage');
  return {
    /** Whether this is the first page loaded with this version, on a device that had another one. */
    updated: Boolean(version && previousVersion && previousVersion !== version),
    /** Set when an update interrupted the choice of a new game. */
    newGameDraft,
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

function markUpdateReady() {
  updateReady = true;
  listeners.forEach(listener => listener());
}

let reloading = false;

/** Reloads on the new version, once the last finished game is sent. A draft reopens the new game dialog. */
export async function reloadToUpdate(draft: NewGameDraft | null = null): Promise<void> {
  if (reloading) return;
  reloading = true;
  document.body.inert = true; // Anything done while waiting would be lost
  await Promise.race([reportSent(), new Promise(resolve => setTimeout(resolve, MAX_REPORT_WAIT))]);
  writeStorage(DRAFT_KEY, draft, 'sessionStorage');
  window.location.reload();
}

/**
 * Registers the service worker, then looks for updates regularly: browsers only do it when
 * a page loads, and an installed app can stay open for days.
 */
export function initializeUpdates(): void {
  // workbox-window stops listening after the first update it did not start, even a failed one,
  // and misses one that another tab is installing. A change of controller is always reported.
  const serviceWorker = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  let hadController = Boolean(serviceWorker?.controller);
  serviceWorker?.addEventListener('controllerchange', () => {
    if (hadController) markUpdateReady();
    hadController = true; // The first one, on a first visit, is not an update
  });

  registerSW({
    immediate: true,
    // Replaces the default, which reloads at once. The page chooses the moment instead.
    onNeedReload: markUpdateReady,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      let lastCheck = Date.now(); // Registering just did one
      const check = () => {
        if (document.visibilityState === 'hidden' || Date.now() - lastCheck < MIN_CHECK_GAP) return;
        lastCheck = Date.now();
        registration.update().catch(() => {
          lastCheck = 0; // Offline: try again as soon as the network is back
        });
      };
      setInterval(check, CHECK_INTERVAL);
      document.addEventListener('visibilitychange', check);
      window.addEventListener('pageshow', check);
      window.addEventListener('online', check);
    },
  });
}
