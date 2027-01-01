import { describe, expect, it } from 'vitest';
import { median, timing } from '../lib/domain/timings';

describe('delivery times', () => {
  it('measures only what happened, and takes the middle value', () => {
    const d = { status: 'delivered', createdAt: '2026-12-15T17:00:00Z', pickedUpAt: '2026-12-15T17:12:00Z', deliveredAt: '2026-12-15T17:40:00Z' };
    expect(timing(d)).toEqual({ wait: 12, road: 28, total: 40 });
    expect(timing({ ...d, status: 'picked_up', deliveredAt: null })).toEqual({ wait: 12, road: null, total: null });
    expect(timing({ ...d, status: 'cancelled', pickedUpAt: null, deliveredAt: null })).toEqual({ wait: null, road: null, total: null });
    expect([median([10, 600, 20]), median([10, 20, null]), median([])]).toEqual([20, 15, null]);
  });
});
