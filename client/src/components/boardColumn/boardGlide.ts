import { spring } from 'framer-motion';

interface Place { x: number; y: number; column: string; card: HTMLElement; inView: boolean }
export type Places = ReadonlyMap<string, Place>;

const SPRING = spring({ keyframes: [0, 1], stiffness: 260, damping: 28, mass: 0.9 }).toString();
const [SPRING_MS, SPRING_CURVE] = [parseFloat(SPRING), SPRING.slice(SPRING.indexOf(' ') + 1)];
/** Older Safari can't draw a spring as a curve. */
const easing = () => (CSS.supports('transition-timing-function', SPRING_CURVE) ? SPRING_CURVE : 'cubic-bezier(0.22, 1, 0.36, 1)');

const TILT_DEG = 2;
const GLIDE_ID = 'board-glide';

/** Where every card is on screen, counted from the board, so the board itself moving is not a card moving. */
export const readPlaces = (board: HTMLElement): Places => {
  const origin = board.getBoundingClientRect();
  const places = new Map<string, Place>();
  board.querySelectorAll<HTMLElement>('[data-board-card]').forEach((card) => {
    const box = card.getBoundingClientRect();
    places.set(card.dataset.boardCard!, {
      card,
      x: box.left - origin.left,
      y: box.top - origin.top,
      column: card.closest<HTMLElement>('[data-board-column]')?.dataset.boardColumn ?? '',
      inView: box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth,
    });
  });
  return places;
};

const stopGliding = (board: HTMLElement) => {
  board.querySelectorAll('[data-board-card]').forEach((card) => {
    card.getAnimations().forEach((animation) => { if (animation.id === GLIDE_ID) animation.cancel(); });
  });
};

/** Moves every card from where it was seen to where it is now. One that changed column tilts and stays above the rest. */
export const glideFrom = (before: Places, board: HTMLElement) => {
  stopGliding(board);
  const curve = easing();
  readPlaces(board).forEach(({ card, x, y, column, inView }, id) => {
    const was = before.get(id);
    if (!was || !(was.inView || inView)) return;
    const [dx, dy] = [was.x - x, was.y - y];
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

    const glide = card.animate({ translate: [`${dx}px ${dy}px`, '0px 0px'] }, { id: GLIDE_ID, duration: SPRING_MS, easing: curve });
    if (was.column === column) return;

    card.animate({ rotate: ['0deg', `${dx < 0 ? TILT_DEG : -TILT_DEG}deg`, '0deg'] }, { id: GLIDE_ID, duration: SPRING_MS, easing: 'ease-in-out' });
    card.dataset.crossing = '';
    const land = () => { delete card.dataset.crossing; };
    glide.finished.then(land, land);
  });
};
