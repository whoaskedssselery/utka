import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/env.js';

describe('parseEnv', () => {
  it('names the missing variable', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it('refuses a short secret', () => {
    expect(() => parseEnv({ DATABASE_URL: 'postgresql://x', JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('defaults the port to 3000', () => {
    expect(parseEnv({ DATABASE_URL: 'postgresql://x', JWT_SECRET: 'x'.repeat(32) }).PORT).toBe(3000);
  });
});
