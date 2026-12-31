/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** When the app was built, as an ISO date. */
declare const __BUILD_DATE__: string;

interface ImportMetaEnv {
  /** Where finished games are sent. Without it, nothing leaves the device. */
  readonly VITE_SENTRY_DSN?: string;
  /** The deployed commit, to tell versions apart. */
  readonly VITE_APP_VERSION?: string;
}
