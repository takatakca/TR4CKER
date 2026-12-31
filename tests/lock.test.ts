import { describe, expect, it } from 'vitest';
import { oneAtATime } from '../lib/domain/lock';

const later = () => new Promise((r) => setTimeout(r, 5));

describe('one writer at a time', () => {
  it('keeps both changes of two read-then-write operations', async () => {
    let record: Record<string, number> = {};
    const change = (field: string) => oneAtATime('d1', async () => { const copy = { ...record }; await later(); record = { ...copy, [field]: 1 }; });
    await Promise.all([change('rating'), change('clover')]);
    expect(record).toEqual({ rating: 1, clover: 1 });
  });
  it('goes on after a failure and returns the value', async () => {
    await expect(oneAtATime('d2', async () => { throw new Error('boom'); })).rejects.toThrow('boom');
    await expect(oneAtATime('d2', async () => 7)).resolves.toBe(7);
  });
});
