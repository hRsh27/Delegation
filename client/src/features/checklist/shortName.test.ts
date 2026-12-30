import { describe, expect, it } from 'vitest';
import { shortName } from './shortName';

describe('shortName', () => {
  it('drops the words every checklist tile already says', () => {
    expect(shortName('Store Opening Checklist for all Store')).toBe('Store Opening');
    expect(shortName('Store Closing Checklist for All Stores')).toBe('Store Closing');
    expect(shortName('Housekeeping Checklist Morning')).toBe('Housekeeping Morning');
    expect(shortName('Sale Assistant Opening CL')).toBe('Sale Assistant Opening');
    expect(shortName('Checklist for Sales')).toBe('Sales');
    expect(shortName('Housekeeping Audit Checklist')).toBe('Housekeeping Audit');
  });

  it('drops the store only where the tile shows it', () => {
    expect(shortName('Housekeeping Checklist Morning (Rohru)', 'Rohru')).toBe('Housekeeping Morning');
    expect(shortName('Security Guard Checklist Rohru', 'Rohru')).toBe('Security Guard');
    expect(shortName('Security Guard Checklist Rohru')).toBe('Security Guard Rohru');
    expect(shortName('Billing Checklist (Rohru)', 'Solan')).toBe('Billing (Rohru)');
  });

  it('keeps the full name when nothing telling would be left, and never cuts into a word', () => {
    expect(shortName('Checklist')).toBe('Checklist');
    expect(shortName('Daily Checklist')).toBe('Daily Checklist');
    expect(shortName('Rohru', 'Rohru')).toBe('Rohru');
    expect(shortName('Clean checklists')).toBe('Clean checklists');
    expect(shortName('Cash - Reporting & Closing (30th)')).toBe('Cash - Reporting & Closing (30th)');
  });
});
