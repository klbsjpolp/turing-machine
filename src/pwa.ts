import { registerSW } from 'virtual:pwa-register';

// An update reloads the page. The game in progress is saved, so the player resumes it.
registerSW({ immediate: true });
