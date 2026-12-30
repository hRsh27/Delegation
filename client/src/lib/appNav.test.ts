import { describe, expect, it } from 'vitest';
import { parentPath, slideBetween } from './appNav';

describe('slideBetween', () => {
  it.each([
    ['/', '/tickets', 'forward'],
    ['/checklists', '/todo', 'back'],
    ['/admin/owner', '/admin', 'forward'],
    ['/admin/scores', '/admin', 'back'],
  ])('follows the order of the bottom bar: %s to %s', (from, to, slide) => {
    expect(slideBetween(from, to)).toBe(slide);
    expect(slideBetween(from, to, true)).toBe(slide);
  });

  it('opens a detail from the right and returns it', () => {
    expect(slideBetween('/checklists', '/checklists/run1')).toBe('forward');
    expect(slideBetween('/checklists/run1', '/checklists')).toBe('back');
  });

  it('treats a page beside the tabs as one step in', () => {
    expect(slideBetween('/', '/events')).toBe('forward');
    expect(slideBetween('/events', '/')).toBe('back');
    expect(slideBetween('/events', '/calendar')).toBe('forward');
    expect(slideBetween('/events', '/calendar', true)).toBe('back');
  });
});

describe('parentPath', () => {
  it('goes one step up', () => {
    expect(parentPath('/checklists/run1')).toBe('/checklists');
    expect(parentPath('/admin/labels')).toBe('/');
  });

  it('never opens an empty builder on the way back from editing a checklist', () => {
    expect(parentPath('/admin/scheduled-checklists/builder/c1')).toBe('/admin/scheduled-checklists');
    expect(parentPath('/admin/scheduled-checklists/builder')).toBe('/admin/scheduled-checklists');
  });
});
