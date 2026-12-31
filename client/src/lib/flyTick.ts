import { reducedMotion } from './reducedMotion';

const SIZE = 24;
const FLY_MS = 400;
const TAKE_IN: KeyframeAnimationOptions = { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const TICK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

const onScreen = (el: Element) => {
  const box = el.getBoundingClientRect();
  return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
};

/** The count the item joins: marked `data-tally`, in the same `data-tally-scope` when there is one. */
const tallyFor = (from: Element) => {
  const scope = from.closest('[data-tally-scope]') ?? document;
  return [...scope.querySelectorAll<HTMLElement>('[data-tally]')].find(onScreen);
};

/** A tick leaves the item that was just done and lands on the count it was added to. Nothing happens when that count is off the screen. */
export const flyTick = (from: Element | null) => {
  if (!from?.animate || reducedMotion() || !onScreen(from)) return;
  const tally = tallyFor(from);
  if (!tally) return;
  const start = from.getBoundingClientRect();

  const tick = document.createElement('span');
  tick.setAttribute('aria-hidden', 'true');
  tick.className = 'pointer-events-none fixed z-[70] flex items-center justify-center rounded-full bg-success-strong text-white';
  Object.assign(tick.style, { width: `${SIZE}px`, height: `${SIZE}px`, left: `${start.left + (start.width - SIZE) / 2}px`, top: `${start.top + (start.height - SIZE) / 2}px` });
  tick.innerHTML = TICK;
  document.body.append(tick);

  // The count can move while the tick is on its way, as the list around it closes up: it is followed every frame.
  let began: number | null = null;
  const fly = (now: number) => {
    began ??= now;
    const t = Math.min(1, (now - began) / FLY_MS);
    if (t === 1 || !tally.isConnected) {
      tick.remove();
      tally.animate([{ transform: 'none' }, { transform: 'scale(1.15)' }, { transform: 'none' }], TAKE_IN);
      return;
    }
    const end = tally.getBoundingClientRect();
    const x = end.left + end.width / 2 - (start.left + start.width / 2);
    const y = end.top + end.height / 2 - (start.top + start.height / 2);
    const gone = easeInOut(t);
    tick.style.transform = `translate(${x * gone}px, ${y * gone}px) scale(${1 - gone / 2})`;
    tick.style.opacity = `${Math.min(1, (1 - t) * 5)}`;
    requestAnimationFrame(fly);
  };
  requestAnimationFrame(fly);
};
