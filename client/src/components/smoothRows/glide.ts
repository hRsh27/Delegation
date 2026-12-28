export const CLOSED = { height: 0, opacity: 0 };
export const OPEN = { height: 'auto', opacity: 1 };
export const GLIDE = { duration: 0.22, ease: [0.22, 1, 0.36, 1] } as const;
export const STILL = { duration: 0 };

/** Clipped so a row never spills while it opens, with room left for the focus ring. */
export const ROW = 'min-w-0 overflow-clip [overflow-clip-margin:3px]';
