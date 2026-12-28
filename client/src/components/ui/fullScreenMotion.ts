const TIMING = 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fill-mode-forwards data-[state=open]:duration-300 data-[state=closed]:duration-220 ease-[cubic-bezier(0.32,0.72,0,1)]';

/** What is behind a full-screen popup darkens and clears again. */
export const SCREEN_FADE = `${TIMING} data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0`;

/** A photo eases up into place as it fades in, and drops away the same way. */
export const SCREEN_LIFT = `${SCREEN_FADE} data-[state=open]:slide-in-from-bottom-6 data-[state=closed]:slide-out-to-bottom-6`;

/** The camera covers the page from the bottom edge, and leaves the same way. */
export const SCREEN_RISE = `${TIMING} data-[state=open]:slide-in-from-bottom-full data-[state=closed]:slide-out-to-bottom-full`;
