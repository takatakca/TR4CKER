import { describe, expect, it } from 'vitest';
import { ageLabel } from '../lib/domain/age';

describe('an age or a duration on screen', () => {
  it('is said in minutes, hours or days', () => {
    expect([ageLabel('fr', 0), ageLabel('en', 59), ageLabel('es', 125), ageLabel('fr', 1439)]).toEqual(['0 min', '59 min', '2 h 05', '23 h 59']);
    expect([ageLabel('fr', 11520), ageLabel('en', 1500), ageLabel('es', 2880)]).toEqual(['8 j', '1 d 1 h', '2 d']);
  });
});
