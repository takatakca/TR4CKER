import { describe, expect, it } from 'vitest';
import { cleanOrderRef } from '../lib/domain/deliveries';

describe('pasted Clover order id', () => {
  it('drops spaces, quotes and lower case; keeps anything else as typed', () => {
    expect(cleanOrderRef(' "order00000001"\n')).toBe('ORDER00000001');
    expect(cleanOrderRef('« ORDER 0000 0001 »')).toBe('ORDER00000001');
    expect(cleanOrderRef(' table 12 ')).toBe('table 12');
    expect(cleanOrderRef('  ')).toBeNull();
  });
});
