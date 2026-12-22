import { describe, expect, it } from 'vitest';
import { settingsSchema } from './schema';

const alarmTimes = settingsSchema.shape.checklistAlarmTimes;

describe('checklist alarm times', () => {
  it('accepts one to four different times', () => {
    expect(alarmTimes.safeParse(['11:00']).success).toBe(true);
    expect(alarmTimes.safeParse(['09:00', '11:00', '16:00', '18:30']).success).toBe(true);
  });

  it('refuses none, five, a repeat and an empty time', () => {
    expect(alarmTimes.safeParse([]).success).toBe(false);
    expect(alarmTimes.safeParse(['08:00', '09:00', '11:00', '16:00', '18:00']).success).toBe(false);
    expect(alarmTimes.safeParse(['11:00', '11:00']).success).toBe(false);
    expect(alarmTimes.safeParse(['11:00', '']).success).toBe(false);
  });
});
