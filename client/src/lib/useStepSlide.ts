import { useLayoutEffect, useRef } from 'react';
import { copyLiveState, lifelessCopy } from './useExitGhost';

const GLIDE = 'cubic-bezier(0.32, 0.72, 0, 1)';
/** On a phone the steps swap like the app's pages, edge to edge. Wider, a short glide with a fade is enough. */
const PHONE = { ms: 280, travel: '100%', fades: false } as const;
const WIDE = { ms: 260, travel: '3rem', fades: true } as const;
/** For a step that changed on its own, with nothing kept to leave. */
const APPEAR_MS = 180;
/** How far into the glide the old step has faded out and the new one starts to show, so their words never overlap. */
const HANDOVER = 0.4;

interface LeavingStep { copy: HTMLElement; top: number; height: number }

/**
 * Moves from one step to the next as one motion: the old step leaves to one side, the new one follows it in, and the box
 * around them glides to its new height, so the buttons under it never jump. Call `keepStep` just before the step changes.
 */
export const useStepSlide = (step: number, toTop: () => void) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const leaving = useRef<LeavingStep | null>(null);
  const shown = useRef(step);
  const scrollToTop = useRef(toTop);
  useLayoutEffect(() => { scrollToTop.current = toTop; });

  const keepStep = () => {
    const stage = stageRef.current;
    const old = stepRef.current;
    if (!stage || !old || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const copy = lifelessCopy(old);
    copyLiveState(old, copy);
    leaving.current = { copy, top: old.getBoundingClientRect().top, height: stage.offsetHeight };
  };

  useLayoutEffect(() => {
    if (shown.current === step) return;
    const forward = step > shown.current;
    shown.current = step;
    scrollToTop.current();

    const old = leaving.current;
    leaving.current = null;
    const stage = stageRef.current;
    const entering = stepRef.current;
    if (!stage || !entering || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!old) {
      const appearing = entering.animate([{ opacity: 0 }, { opacity: 1 }], { duration: APPEAR_MS, easing: 'ease-out' });
      return () => appearing.cancel();
    }

    const { ms, travel, fades } = window.matchMedia('(max-width: 767px)').matches ? PHONE : WIDE;
    const timing: KeyframeAnimationOptions = { duration: ms, easing: GLIDE };
    const side = (way: 1 | -1): Keyframe => ({ transform: `translateX(calc(${way} * ${travel}))` });
    const here: Keyframe = { transform: 'translateX(0)' };
    const fade = (keyframes: Keyframe[]) => (fades ? keyframes : []);

    const stageTop = stage.getBoundingClientRect().top;
    // Only the part on screen has to glide: a long step would otherwise spend the whole motion out of view.
    const room = Math.max(0, window.innerHeight - stageTop);
    const [from, to] = [Math.min(old.height, room), Math.min(stage.offsetHeight, room)];
    stage.animate([{ height: `${from}px`, overflow: 'clip' }, { height: `${to}px`, overflow: 'clip' }], timing);

    // The page has scrolled to the new step's top, so the old one is held where it was last seen.
    Object.assign(old.copy.style, { position: 'absolute', left: '0', width: '100%', top: `${old.top - stageTop}px` });
    stage.append(old.copy);
    const out = old.copy.animate([here, side(forward ? -1 : 1)], { ...timing, fill: 'forwards' });
    old.copy.animate(fade([{ opacity: 1 }, { opacity: 0, offset: HANDOVER }, { opacity: 0 }]), { ...timing, fill: 'forwards' });
    const remove = () => old.copy.remove();
    out.finished.then(remove, remove);
    const into = [
      entering.animate([side(forward ? 1 : -1), here], timing),
      entering.animate(fade([{ opacity: 0 }, { opacity: 0, offset: HANDOVER }, { opacity: 1 }]), timing),
    ];
    return () => {
      into.forEach((motion) => motion.cancel());
      remove();
    };
  }, [step]);

  return { stageRef, stepRef, keepStep };
};
