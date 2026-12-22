// Build-time flags from astro.config.mjs (vite.define): whether Ron's files are in public/.
declare const __HAS_PORTRAIT__: boolean;
declare const __HAS_RESUME__: boolean;

// Set in .env.production. Missing in dev, which turns PostHog off.
interface ImportMetaEnv {
  readonly PUBLIC_POSTHOG_PROJECT_TOKEN?: string;
  readonly PUBLIC_POSTHOG_HOST?: string;
}
