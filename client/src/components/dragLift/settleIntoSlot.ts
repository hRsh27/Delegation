import type { DropAnimation } from '@dnd-kit/core';

const SETTLE = { duration: 320, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' };

/** Lands a `DragLift`: it straightens and loses its shadow while the overlay travels to the slot. The one left behind stays dim until it is covered. */
export const settleIntoSlot: DropAnimation = {
  ...SETTLE,
  sideEffects: ({ active, dragOverlay }) => {
    active.node.animate({ opacity: [0.4, 0.4, 1] }, { duration: SETTLE.duration });
    const lift = dragOverlay.node.querySelector('[data-drag-lift]');
    lift?.animate({ rotate: '0deg', scale: '1' }, { ...SETTLE, fill: 'forwards' });
    lift?.animate({ opacity: 0 }, { duration: SETTLE.duration, fill: 'forwards', pseudoElement: '::before' });
  },
};
