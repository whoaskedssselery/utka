import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/env.js';

describe('parseEnv', () => {
  it('names the missing variable', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it('defaults the port to 3000', () => {
    expect(parseEnv({ DATABASE_URL: 'postgresql://x' }).PORT).toBe(3000);
  });
});
