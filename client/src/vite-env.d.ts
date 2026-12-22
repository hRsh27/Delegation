/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** `true` takes the whole app down — see lib/maintenance.ts. */
  readonly VITE_MAINTENANCE_MODE?: string;
  /** Comma-separated page paths to take down individually, e.g. `/tasks,/checklists`. */
  readonly VITE_MAINTENANCE_PAGES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** The build id baked in by vite.config.ts; matches /version.json of the same deploy. */
declare const __APP_BUILD__: string;
