import { describe, expect, it } from 'vitest';
import { count } from '../lib/domain/count';

describe('a count on screen', () => {
  it('separates thousands as the language does', () => {
    expect(count('en', 12345)).toBe('12,345');
    expect(count('fr', 12345).replace(/\s/g, ' ')).toBe('12 345');
    expect(count('fr', 999)).toBe('999');
  });
});
