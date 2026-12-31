import { flushSync } from 'react-dom';
import { lifelessCopy } from './useExitGhost';

const CAN_GLIDE = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
const GLIDE: KeyframeAnimationOptions = { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
const FADE_OUT_MS = 140;

let moving: Animation[] = [];
let toggling = false;

/** True while the menu changes width: its marks then move with their rows, not on their own. */
export const isTogglingRail = () => toggling;

const allInRail = (rail: HTMLElement, selector: string) => Array.from(rail.querySelectorAll<HTMLElement>(selector));

/** Where each menu icon is, by the page it opens. */
const readIcons = (rail: HTMLElement) =>
  new Map(allInRail(rail, '[data-nav-row]').map((row) => {
    const { left, top } = (row.querySelector('svg') ?? row).getBoundingClientRect();
    return [row.dataset.navRow, { row, left, top }] as const;
  }));

const shift = (el: Element, from: number, to: number) =>
  el.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], GLIDE);

/** Cuts a menu off at its moving edge. The menu slides and its contents slide back, so they look still and nothing is repainted. */
const cutAtEdge = (menu: HTMLElement, from: number, to: number) =>
  [shift(menu, from, to), ...Array.from(menu.children, (part) => shift(part, -from, -to))];

/** The old labels fade where they stood instead of vanishing. */
const fadeOldLabels = (copy: HTMLElement, rail: HTMLElement, travel: number) => {
  copy.style.cssText += ';position:absolute;inset:0 auto 0 0;pointer-events:none';
  rail.append(copy);
  cutAtEdge(copy, 0, -travel);
  copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_OUT_MS, easing: 'ease-out', fill: 'forwards' }).onfinish = () => copy.remove();
};

/**
 * Opens or folds the side menu. The page is laid out once; the menu's edge, its arrow and the page then slide there
 * together, so a heavy page never slows it down.
 */
export const glideRail = (toggle: () => void) => {
  const rail = document.querySelector<HTMLElement>('[data-rail]');
  const menu = rail?.querySelector<HTMLElement>('aside');
  const sheet = rail?.querySelector<HTMLElement>('[data-rail-edge]');
  if (!rail || !menu || !sheet || !window.matchMedia(CAN_GLIDE).matches) {
    toggle();
    return;
  }

  const edgeBefore = sheet.getBoundingClientRect().right;
  const iconsBefore = readIcons(rail);
  const widthBefore = menu.offsetWidth;
  const copy = lifelessCopy(menu);
  copy.style.width = `${widthBefore}px`;

  for (const animation of moving) animation.cancel();
  toggling = true;
  flushSync(toggle);
  toggling = false;

  const icons = readIcons(rail);
  const travel = edgeBefore - sheet.getBoundingClientRect().right;
  const opening = menu.offsetWidth > widthBefore;

  const page = document.querySelector<HTMLElement>('[data-rail-page]');
  moving = [...allInRail(rail, '[data-rail-edge]'), ...(page ? [page] : [])]
    .map((el) => shift(el, travel, 0));
  for (const [key, { row, left, top }] of icons) {
    const from = iconsBefore.get(key);
    if (from) moving.push(row.animate([{ transform: `translate(${from.left - left}px, ${from.top - top}px)` }, { transform: 'none' }], GLIDE));
  }
  if (!opening) {
    fadeOldLabels(copy, rail, travel);
    return;
  }
  moving.push(...cutAtEdge(menu, travel, 0));
  // Sub-pages wait for the rows gliding past them.
  for (const pages of allInRail(rail, '.fold[data-open="true"]')) {
    moving.push(pages.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], GLIDE));
  }
};
