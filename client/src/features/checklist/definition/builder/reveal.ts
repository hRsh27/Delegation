export const revealAfterRender = (find: () => HTMLElement | null, focus: boolean, block: ScrollLogicalPosition = focus ? 'center' : 'start') =>
  requestAnimationFrame(() => {
    const el = find();
    if (!el) return;
    el.scrollIntoView({ block, behavior: 'smooth' });
    if (focus) el.focus({ preventScroll: true });
  });

export const questionFieldId = (key: string) => `item-label-${key}`;
export const questionToggleId = (key: string) => `item-toggle-${key}`;

export const questionFieldOf = (key: string) =>
  document.getElementById(questionFieldId(key)) ?? document.getElementById(questionToggleId(key));
