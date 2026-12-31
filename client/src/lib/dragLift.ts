import { defaultDropAnimationSideEffects, type DropAnimation } from '@dnd-kit/core';

/** The card under the finger: it lifts and tilts as it is picked up (`index.css`). Goes inside a plain element, which is what dnd-kit measures. */
export const LIFTED = 'drag-lift cursor-grabbing will-change-transform';

const SETTLE = { duration: 320, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' };
const dimOriginal = defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } });

/** Let go, the card straightens up as it springs back into its slot. */
export const DROP_ANIMATION: DropAnimation = {
  ...SETTLE,
  sideEffects: (args) => {
    const cleanup = dimOriginal(args);
    const lifted = args.dragOverlay.node.querySelector<HTMLElement>('.drag-lift');
    if (lifted) {
      const { rotate, scale } = getComputedStyle(lifted);
      lifted.animate([{ rotate, scale }, { rotate: '0deg', scale: '1' }], { ...SETTLE, fill: 'forwards' });
    }
    return cleanup;
  },
};
