// Naming what is used keeps the rest of the SDK, such as session replay, out of the build.
// The name of this file is also the name of its chunk, which vite.config.ts does not precache.
export { flush, init, isInitialized, logger } from '@sentry/browser';
