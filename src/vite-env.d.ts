/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Where finished games are sent. Without it, nothing leaves the device. */
  readonly VITE_SENTRY_DSN?: string;
  /** The deployed commit, to compare games before and after a change to the levels. */
  readonly VITE_APP_VERSION?: string;
}
