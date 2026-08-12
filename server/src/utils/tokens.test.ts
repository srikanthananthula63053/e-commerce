import { describe, it, expect } from 'vitest';
import { signAccessToken, verifyAccessToken, generateOpaqueToken, hashToken } from './tokens';

describe('access tokens', () => {
  it('round-trips the payload through sign and verify', () => {
    const token = signAccessToken({ sub: 'user-1', role: 'CUSTOMER' });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe('user-1');
    expect(payload.role).toBe('CUSTOMER');
  });

  it('rejects a tampered token', () => {
    const token = signAccessToken({ sub: 'user-1', role: 'CUSTOMER' });
    const tampered = token.slice(0, -2) + (token.at(-2) === 'a' ? 'b' : 'a') + token.at(-1);
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it('rejects a garbage string', () => {
    expect(() => verifyAccessToken('not.a.jwt')).toThrow();
  });
});

describe('opaque tokens', () => {
  it('generates sufficiently long, unique random tokens', () => {
    const a = generateOpaqueToken();
    const b = generateOpaqueToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(64);
    expect(a).toMatch(/^[a-f0-9]+$/);
  });
});

describe('hashToken', () => {
  it('is deterministic for the same input', () => {
    expect(hashToken('secret')).toBe(hashToken('secret'));
  });

  it('differs for different inputs', () => {
    expect(hashToken('secret-a')).not.toBe(hashToken('secret-b'));
  });

  it('never returns the raw input (not reversible at a glance)', () => {
    expect(hashToken('secret')).not.toBe('secret');
  });
});
