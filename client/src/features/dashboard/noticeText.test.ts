import { describe, expect, it } from 'vitest';
import { readNotice } from './noticeText';

describe('readNotice', () => {
  it('lifts the quoted name out as the title and keeps the rest as the status', () => {
    expect(readNotice('Checklist is open', '"STOCK RECEIVING · Manali" is open now. It closes at 11:59 PM.'))
      .toEqual({ title: 'STOCK RECEIVING · Manali', detail: 'Open now. It closes at 11:59 PM' });
  });

  it('falls back to the notice title when nothing follows the name', () => {
    expect(readNotice('Checklist is open', '"Opening Checks"')).toEqual({ title: 'Opening Checks', detail: 'Checklist is open' });
  });

  it('leaves a message without a quoted name as it is', () => {
    expect(readNotice('New ticket', 'A ticket was given to you')).toEqual({ title: 'New ticket', detail: 'A ticket was given to you' });
  });
});
