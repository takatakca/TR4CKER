import { describe, expect, it } from 'vitest';
import { events } from '../lib/domain/events';

describe('events', () => {
  it('lists what happened inside the window, newest first, without personal details', () => {
    const t = (h: number) => `2026-12-15T${h}:00:00.000Z`;
    const out = events([{ id: 'a', label: 'A', courierName: 'Lou', createdAt: t(10), pickedUpAt: t(11), deliveredAt: t(13) }, { id: 'b', label: 'B', createdAt: t(12), pickedUpAt: null, deliveredAt: null, cancelledAt: t(14) }], Date.parse(t(11)));
    expect(out.map((e) => `${e.label}:${e.kind}`)).toEqual(['B:cancelled', 'A:delivered', 'B:created', 'A:picked_up']);
    expect(Object.keys(out[0]).sort()).toEqual(['at', 'courier', 'id', 'kind', 'label']);
  });
});
