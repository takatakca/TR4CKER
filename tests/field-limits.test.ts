import { describe, expect, it } from 'vitest';
import { keptAs } from '../lib/domain/field-limits';

describe('what a field will keep', () => {
  it('says nothing when all of it is kept', () => {
    expect([keptAs({ max: 30 }, ' Marie '), keptAs({ max: 30, how: 'person' }, 'Marc-André  Roy')]).toEqual([null, null]);
  });
  it('says what is cut or dropped', () => {
    expect(keptAs({ max: 5 }, 'Marie-Christine')).toEqual({ kept: 'Marie', over: 10 });
    expect(keptAs({ max: 30, how: 'person' }, 'Marc 2')).toEqual({ kept: 'Marc', over: 0 });
    expect(keptAs({ max: 30, how: 'person' }, '123')).toEqual({ kept: '', over: 0 });
  });
});
