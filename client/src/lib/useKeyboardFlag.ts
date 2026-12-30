import { useEffect } from 'react';

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'tel', 'url', 'password', 'number']);

const opensKeyboard = (el: Element | null): boolean => {
  if (!(el instanceof HTMLElement)) return false;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(el.type) && !el.readOnly && !el.disabled;
  return el.isContentEditable;
};

/** Left above a sheet, so the page behind it still shows. */
const SHEET_TOP_GAP_PX = 8;
const SHEET = '[data-slot="dialog-content"], [data-slot="sheet-content"]';

/**
 * Tells `index.css` whether a phone keyboard is up (`data-keyboard`), how much of the page it covers (`--keyboard-inset`)
 * and how tall a sheet can be above it (`--sheet-room`). An iPhone lays its keyboard over the page without shrinking it.
 */
export const useKeyboardFlag = () => {
  useEffect(() => {
    const touch = window.matchMedia('(pointer: coarse)');
    const root = document.documentElement;
    const view = window.visualViewport;
    let timer = 0;

    const fitSheets = () => {
      // Zoomed in with two fingers, the visible part says nothing about the keyboard.
      if (!view || root.dataset.keyboard !== 'open' || view.scale > 1.01) {
        root.style.removeProperty('--keyboard-inset');
        root.style.removeProperty('--sheet-room');
        return;
      }
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      root.style.setProperty('--keyboard-inset', `${Math.round(covered)}px`);
      root.style.setProperty('--sheet-room', `${Math.round(view.height) - SHEET_TOP_GAP_PX}px`);
    };
    const onResize = () => {
      fitSheets();
      const field = document.activeElement;
      if (root.dataset.keyboard === 'open' && field?.closest(SHEET)) field.scrollIntoView({ block: 'nearest' });
    };

    const sync = () => {
      if (touch.matches && opensKeyboard(document.activeElement)) root.setAttribute('data-keyboard', 'open');
      else root.removeAttribute('data-keyboard');
      fitSheets();
    };
    const syncLater = () => { window.clearTimeout(timer); timer = window.setTimeout(sync, 120); };
    // Tapping a button focuses it mid-tap. Moving the bottom bar right then would slide the button away before the click lands.
    const onFocusIn = () => {
      if (!opensKeyboard(document.activeElement)) { syncLater(); return; }
      window.clearTimeout(timer);
      sync();
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', syncLater);
    view?.addEventListener('resize', onResize);
    view?.addEventListener('scroll', fitSheets);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', syncLater);
      view?.removeEventListener('resize', onResize);
      view?.removeEventListener('scroll', fitSheets);
      root.removeAttribute('data-keyboard');
      fitSheets();
    };
  }, []);
};
