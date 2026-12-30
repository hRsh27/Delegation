import { describe, expect, it, vi } from 'vitest';

vi.mock('../api/auth', () => ({ ADMIN_AREA_ROLES: ['ADMIN', 'PC'] }));

const { canPreviewRole } = await import('./previewRules');

describe('canPreviewRole', () => {
  it('lets an Admin preview anyone but another Admin', () => {
    expect(canPreviewRole('ADMIN', 'OWNER')).toBe(true);
    expect(canPreviewRole('ADMIN', 'USER')).toBe(true);
    expect(canPreviewRole('ADMIN', 'ADMIN')).toBe(false);
  });

  it('keeps a PC out of Admin and Owner accounts', () => {
    expect(canPreviewRole('PC', 'MANAGER')).toBe(true);
    expect(canPreviewRole('PC', 'OWNER')).toBe(false);
    expect(canPreviewRole('PC', 'ADMIN')).toBe(false);
  });

  it('is for nobody else', () => {
    expect(canPreviewRole('MANAGER', 'USER')).toBe(false);
    expect(canPreviewRole(undefined, 'USER')).toBe(false);
  });
});
