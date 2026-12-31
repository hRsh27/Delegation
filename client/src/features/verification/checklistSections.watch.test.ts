import { describe, expect, it } from 'vitest';
import type { ChecklistInstance } from '../../api/checklistInstances';
import { buildSections } from './checklistSections';
import type { ChecklistRow } from './verificationModel';

const row = (id: string, canDecide?: boolean) => ({ id, dayKey: '2026-12-20', risk: { clean: true }, instance: { canDecide } as ChecklistInstance }) as ChecklistRow;

describe('a run the viewer only watches', () => {
  it('is listed, but never offered for approval with the ready ones', () => {
    const [section] = buildSections([row('mine'), row('watched', false)], '2026-12-31');
    expect(section.rows.map((r) => r.id)).toEqual(['mine', 'watched']);
    expect(section.cleanIds).toEqual(['mine']);
  });
});
