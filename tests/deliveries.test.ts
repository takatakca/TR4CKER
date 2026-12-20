// TR4CKER: private links, courier steps and position, recipient PIN, review routing, Food Hub orders, sweep.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { byToken, cancelDelivery, courierUpdate, createDelivery, fromFoodHub, leaveFeedback, listDeliveries, publicView, recipientPinForCustomer, saveSettings, sweep } from '@/lib/domain/deliveries';
import { getStore } from '@/lib/core/store';
import { connect, fakeClover, MID } from './helpers';

beforeEach(async () => { fakeClover(); await connect(); });
afterEach(() => vi.unstubAllGlobals());

async function make() {
  const r = await createDelivery(MID, { label: 'A123', customerFirstName: 'Ana', address: '6280 av. Somerled' });
  if (!r.ok) throw new Error(r.error);
  return r;
}

describe('deliveries', () => {
  it('links work only with the right secret and kind; secrets are not stored in clear', async () => {
    process.env.TOKEN_ENCRYPTION_KEY = 'b'.repeat(64);
    const r = await make();
    expect((await byToken(r.courierToken, 'courier'))?.d.label).toBe('A123');
    expect(await byToken(r.courierToken, 'track')).toBeNull();
    expect(await byToken(`${r.delivery.id}.xxxxxxxxxxxxxxxxxxxxxxxx`, 'courier')).toBeNull();
    expect(JSON.stringify(await getStore().list('deliveries'))).not.toContain(r.courierToken.split('.')[1]);
    expect(JSON.stringify(await getStore().list('deliveries'))).not.toContain(await recipientPinForCustomer(r.trackToken));
    delete process.env.TOKEN_ENCRYPTION_KEY;
  });

  it('merchant delivery views omit every stored link secret and recipient PIN secret', async () => {
    const r = await make();
    const view = publicView(r.delivery, 'https://tr4cker.on2go.ca');
    const secrets = [
      'courierHash', 'trackHash', 'courierSealed', 'trackSealed',
      'recipientPinHash', 'recipientPinSalt', 'recipientPinSealed',
    ] as const;
    for (const key of secrets) {
      expect(view).not.toHaveProperty(key);
      expect(JSON.stringify(view)).not.toContain(r.delivery[key]);
    }
    expect(view.links.courier).toBe(`https://tr4cker.on2go.ca/c/${r.courierToken}`);
    expect(view.links.track).toBe(`https://tr4cker.on2go.ca/t/${r.trackToken}`);
  });

  it('recipient PIN is visible only through the customer link and required to complete a new delivery', async () => {
    const r = await make();
    const pin = await recipientPinForCustomer(r.trackToken);
    expect(pin).toMatch(/^\d{6}$/);
    expect(await recipientPinForCustomer(r.courierToken)).toBeNull();
    await courierUpdate(r.courierToken, 'picked_up');
    expect(await courierUpdate(r.courierToken, 'delivered', undefined, '111111')).toMatchObject({ ok: false });
    expect((await byToken(r.trackToken, 'track'))?.d.status).toBe('picked_up');
    expect(await courierUpdate(r.courierToken, 'delivered', undefined, pin)).toEqual({ ok: true, status: 'delivered' });
    expect(await recipientPinForCustomer(r.trackToken)).toBeNull();
  });

  it('locks the courier handoff after five incorrect recipient PIN attempts', async () => {
    const r = await make();
    await courierUpdate(r.courierToken, 'picked_up');
    for (let i = 0; i < 4; i++) {
      expect(await courierUpdate(r.courierToken, 'delivered', undefined, '111111')).toMatchObject({ ok: false, status: 400 });
    }
    expect(await courierUpdate(r.courierToken, 'delivered', undefined, '111111')).toMatchObject({ ok: false, status: 429 });
    expect(await courierUpdate(r.courierToken, 'delivered', undefined, await recipientPinForCustomer(r.trackToken))).toMatchObject({ ok: false, status: 429 });
  });

  it('courier: position only while on the way, dropped at delivery; closed after', async () => {
    const r = await make();
    const pin = await recipientPinForCustomer(r.trackToken);
    expect(await courierUpdate(r.courierToken, 'position', { lat: 45.47, lng: -73.62 })).toEqual({ ok: true, status: 'created' });
    expect((await byToken(r.trackToken, 'track'))?.d.lastPos).toBeNull();
    await courierUpdate(r.courierToken, 'picked_up');
    expect(await courierUpdate(r.courierToken, 'position', { lat: 999, lng: 0 })).toMatchObject({ ok: false });
    await courierUpdate(r.courierToken, 'position', { lat: 45.4712345, lng: -73.6212345 });
    expect((await byToken(r.trackToken, 'track'))?.d.lastPos).toMatchObject({ lat: 45.47123, lng: -73.62123 });
    await courierUpdate(r.courierToken, 'delivered', undefined, pin);
    expect((await byToken(r.trackToken, 'track'))?.d).toMatchObject({ status: 'delivered', lastPos: null });
    expect(await courierUpdate(r.courierToken, 'picked_up')).toMatchObject({ ok: false, status: 409 });
  });

  it('reviews: after delivery only, once; 4–5 stars go to Google, 1–3 stay private', async () => {
    await saveSettings(MID, 'https://g.page/r/test/review');
    const a = await make();
    expect(await leaveFeedback(a.trackToken, 5, '')).toMatchObject({ ok: false, status: 409 });
    await courierUpdate(a.courierToken, 'delivered', undefined, await recipientPinForCustomer(a.trackToken));
    expect(await leaveFeedback(a.trackToken, 5, '')).toEqual({ ok: true, redirect: 'https://g.page/r/test/review' });
    expect(await leaveFeedback(a.trackToken, 5, '')).toMatchObject({ ok: false });
    const b = await make();
    await courierUpdate(b.courierToken, 'delivered', undefined, await recipientPinForCustomer(b.trackToken));
    expect(await leaveFeedback(b.trackToken, 2, 'Froid')).toEqual({ ok: true, redirect: null });
    expect((await byToken(b.trackToken, 'track'))?.d).toMatchObject({ rating: 2, feedback: 'Froid' });
  });

  it('Food Hub direct delivery orders create a delivery once; platform orders do not', async () => {
    const o = { orderId: 'fh1', cloverMerchantId: MID, fulfillment: 'delivery', channel: 'direct', displayId: 'D-77' };
    expect(await fromFoodHub(o)).toBe(true);
    expect(await fromFoodHub(o)).toBe(false);
    expect(await fromFoodHub({ ...o, orderId: 'fh2', channel: 'uber_eats' })).toBe(false);
    expect((await listDeliveries(MID)).map((d) => d.label)).toEqual(['D-77']);
  });

  it('cancel, and the sweep drops stale positions and old links', async () => {
    const r = await make();
    expect(await cancelDelivery(MID, r.delivery.id)).toBe(true);
    const s = await make();
    await courierUpdate(s.courierToken, 'picked_up');
    await courierUpdate(s.courierToken, 'position', { lat: 45, lng: -73 });
    expect(await sweep(Date.now() + 7 * 3600_000)).toMatchObject({ cleared: 1 });
    expect(await sweep(Date.now() + 49 * 3600_000)).toMatchObject({ cleared: 1 });
    expect(await byToken(r.trackToken, 'track')).toBeNull();
  });
});
