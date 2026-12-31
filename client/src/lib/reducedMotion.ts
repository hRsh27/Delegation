/** For motion started from an event. Components read `useReducedMotion`. */
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
