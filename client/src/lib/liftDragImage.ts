import type { DragEvent } from 'react';
import { lifelessCopy } from './useExitGhost';

/** The browser draws the picture for its own drag and drop, so it is handed a tilted copy to draw. */
export const liftDragImage = (e: DragEvent<HTMLElement>) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const row = e.currentTarget;
  const box = row.getBoundingClientRect();
  const lift = lifelessCopy(row);
  lift.classList.add('drag-lift');
  lift.style.setProperty('--lift-tilt', '1deg');
  // Room for the tilted corners and the shadow, out of sight. Already lifted: only one frame of it is ever drawn.
  const stage = document.createElement('div');
  stage.style.cssText = `position:fixed;top:0;left:-200vw;padding:40px;width:${box.width + 80}px;pointer-events:none`;
  lift.style.animation = 'none';
  lift.style.background = 'var(--color-surface)';
  stage.append(lift);
  document.body.append(stage);
  e.dataTransfer.setDragImage(stage, e.clientX - box.left + 40, e.clientY - box.top + 40);
  requestAnimationFrame(() => stage.remove());
};
