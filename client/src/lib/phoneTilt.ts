/** Quarter turns: 0 upright, 1 with the top to the left, 2 upside down, 3 with the top to the right. */
export type Quarter = 0 | 1 | 2 | 3;

interface Pull {
  x: number | null;
  y: number | null;
}

/** Below this the phone lies nearly flat, pointing at a floor or a paper, and which way is up cannot be told. */
const MIN_PULL = 4;
/** How far past the diagonal a tilt has to be, so a phone held at an angle does not flip back and forth. */
const CLEAR_LEAD = 1.4;

/** How the phone is held, read from gravity. Keeps the last known way while the phone lies flat or halfway. */
export const heldQuarter = ({ x, y }: Pull, last: Quarter | null): Quarter | null => {
  if (x == null || y == null || Math.hypot(x, y) < MIN_PULL) return last;
  if (Math.abs(y) >= Math.abs(x) * CLEAR_LEAD) return y > 0 ? 0 : 2;
  if (Math.abs(x) >= Math.abs(y) * CLEAR_LEAD) return x > 0 ? 1 : 3;
  return last;
};

/**
 * Clockwise quarter turns that stand a camera frame upright. The browser already turns the frame with the
 * screen, so only a screen that did not follow the phone (rotation locked) leaves something to correct.
 */
export const uprightTurn = (held: Quarter | null, screenAngle: number, front: boolean): Quarter => {
  if (held === null) return 0;
  const screen = Math.round(screenAngle / 90);
  // The front camera looks the other way, so the same tilt turns its picture the opposite way.
  const off = front ? held - screen : screen - held;
  return (((off % 4) + 4) % 4) as Quarter;
};

/** Follows how the phone is held until stopped. On a computer, or without the sensor, it stays unknown. */
export const watchHeldQuarter = (onChange: (held: Quarter | null) => void): (() => void) => {
  let held: Quarter | null = null;
  const onMotion = ({ accelerationIncludingGravity: pull }: DeviceMotionEvent) => {
    if (!pull) return;
    held = heldQuarter(pull, held);
    onChange(held);
  };
  window.addEventListener('devicemotion', onMotion);
  return () => window.removeEventListener('devicemotion', onMotion);
};

/** Draws the current video frame, turned clockwise. */
export const drawFrame = (video: HTMLVideoElement, turn: Quarter): HTMLCanvasElement => {
  const { videoWidth: w, videoHeight: h } = video;
  const sideways = turn % 2 === 1;
  const canvas = document.createElement('canvas');
  canvas.width = sideways ? h : w;
  canvas.height = sideways ? w : h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((turn * Math.PI) / 2);
    ctx.drawImage(video, -w / 2, -h / 2, w, h);
  }
  return canvas;
};
