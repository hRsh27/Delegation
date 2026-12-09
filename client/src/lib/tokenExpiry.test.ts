import { describe, expect, it } from 'vitest';
import { tokenExpiresAt } from './tokenExpiry';

const encode = (obj: object) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (payload: object) => `${encode({ alg: 'HS256' })}.${encode(payload)}.sig`;

describe('tokenExpiresAt', () => {
  it('reads exp as milliseconds', () => {
    expect(tokenExpiresAt(jwt({ sub: 'u1', exp: 1_700_000_000 }))).toBe(1_700_000_000_000);
  });

  it('returns null when exp is missing or the token is not a JWT', () => {
    expect(tokenExpiresAt(jwt({ sub: 'u1' }))).toBeNull();
    expect(tokenExpiresAt('fake.token.value')).toBeNull();
    expect(tokenExpiresAt('nodots')).toBeNull();
  });
});
