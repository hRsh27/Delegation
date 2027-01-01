/** What to call the thing in the person's hands: "Alerts on this phone". */
export const deviceWord = (): 'phone' | 'tablet' | 'computer' => {
  if (!window.matchMedia('(pointer: coarse)').matches) return 'computer';
  return Math.min(window.screen.width, window.screen.height) < 600 ? 'phone' : 'tablet';
};
