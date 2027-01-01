import { describe, expect, it } from 'vitest';
import { courierUpdate, createDelivery, listDeliveries } from '../lib/domain/deliveries';

describe('a position that is not two numbers', () => {
  it('is refused and leaves the last one in place', async () => {
    const made = await createDelivery('POS1', { label: 'P' });
    if (!made.ok) throw new Error(made.error);
    await courierUpdate(made.courierToken, 'picked_up');
    await courierUpdate(made.courierToken, 'position', { lat: 45.5, lng: -73.5 });
    for (const pos of [{ lat: null, lng: null }, { lat: '', lng: '' }, { lat: false, lng: [] }, { lat: 45.6, lng: null }])
      expect(await courierUpdate(made.courierToken, 'position', pos)).toMatchObject({ ok: false, error: 'Bad position.' });
    expect((await listDeliveries('POS1'))[0].lastPos).toMatchObject({ lat: 45.5, lng: -73.5 });
  });
});
