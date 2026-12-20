// TR4CKER (2026-12-07): the Clover order behind a delivery (payment state, total, tip), Orders/Payments webhooks,
// courier first name and tips per courier, what the dashboard API may show, Law 25 retention, public-page languages.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getStore } from '@/lib/core/store';
import { summarizeOrder, isCloverId } from '@/lib/domain/clover-order';
import { cleanName, courierUpdate, createDelivery, onCloverOrderEvent, publicView, recipientPinForCustomer, sweep, tipsReport } from '@/lib/domain/deliveries';
import { hooks } from '@/lib/domain';
import { publicLang, safeBack } from '@/lib/domain/public-i18n';
import { paymentLine } from '@/lib/domain/public-page';
import { connect, fakeClover, json, MID, type Route } from './helpers';

const ORDER = 'ORDERAAAA0001';
let order: any;
const routes: Route[] = [
  (url) => (url.pathname === `/v3/merchants/${MID}/orders/${ORDER}` ? (order ? json(order) : json({ message: 'Not found' }, 404)) : undefined),
  (url) => (url.pathname === `/v3/merchants/${MID}/payments/PAYMENTBBBB01` ? { id: 'PAYMENTBBBB01', order: { id: ORDER } } : undefined),
];
let calls: ReturnType<typeof fakeClover>;
beforeEach(async () => {
  order = { id: ORDER, total: 3450, paymentState: 'OPEN', payments: { elements: [] } };
  calls = fakeClover(routes); await connect();
});
afterEach(() => vi.unstubAllGlobals());

const orderCalls = () => calls.filter((c) => c.path.includes('/orders/') || c.path.includes('/payments/')).length;

async function delivered(label: string, courierName: string | null, tipCents: number | null) {
  const r = await createDelivery(MID, { label, orderRef: tipCents === null ? null : ORDER });
  if (!r.ok) throw new Error(r.error);
  await courierUpdate(r.courierToken, 'picked_up', undefined, undefined, { courierName });
  if (tipCents !== null) order = { id: ORDER, total: 3450, paymentState: 'PAID', payments: { elements: [{ id: 'PAYMENTBBBB01', amount: 3450, tipAmount: tipCents, result: 'SUCCESS' }] } };
  await courierUpdate(r.courierToken, 'delivered', undefined, (await recipientPinForCustomer(r.trackToken))!);
  await new Promise((ok) => setTimeout(ok, 0)); // the re-read at delivery does not make the courier wait
  return r;
}

describe('Clover order', () => {
  it('reads only successful payments, in cents', () => {
    expect(isCloverId(ORDER)).toBe(true);
    expect(isCloverId('fh-123')).toBe(false);
    expect(summarizeOrder({ id: ORDER, total: 5000, paymentState: 'PAID', payments: { elements: [
      { amount: 5000, tipAmount: 700, result: 'SUCCESS' }, { amount: 5000, tipAmount: 900, result: 'DECLINED' },
    ] } })).toMatchObject({ orderId: ORDER, totalCents: 5000, paidCents: 5000, tipCents: 700, paymentState: 'PAID' });
    expect(summarizeOrder({ elements: [] })).toBeNull();
  });

  it('a delivery linked to a Clover order shows its state right away; one without a Clover ID calls nothing', async () => {
    const r = await createDelivery(MID, { label: 'B1', orderRef: ORDER });
    expect(r.ok && r.delivery.clover).toMatchObject({ paymentState: 'OPEN', totalCents: 3450, tipCents: 0 });
    const before = orderCalls();
    const plain = await createDelivery(MID, { label: 'B2', orderRef: 'fh-123' });
    expect(plain.ok && plain.delivery.clover).toBeNull();
    expect(orderCalls()).toBe(before);
  });

  it('Orders and Payments webhooks refresh the linked delivery; other orders are ignored', async () => {
    const r = await createDelivery(MID, { label: 'B3', orderRef: ORDER });
    if (!r.ok) throw new Error(r.error);
    order = { id: ORDER, total: 3450, paymentState: 'PAID', payments: { elements: [{ amount: 3450, tipAmount: 500, result: 'SUCCESS' }] } };
    await hooks.onCloverEvent!({ merchantId: MID, prefix: 'P', objectId: 'PAYMENTBBBB01', type: 'CREATE', ts: Date.now() } as any);
    const d1 = (await getStore().get<any>('deliveries', r.delivery.id))!.data;
    expect(d1.clover).toMatchObject({ paymentState: 'PAID', tipCents: 500 });
    expect(await onCloverOrderEvent({ merchantId: MID, prefix: 'O', objectId: 'OTHERORDER001', type: 'UPDATE', ts: Date.now() } as any)).toBe(false);
    order = null; // deleted in Clover
    expect(await onCloverOrderEvent({ merchantId: MID, prefix: 'O', objectId: ORDER, type: 'DELETE', ts: Date.now() } as any)).toBe(true);
    expect((await getStore().get<any>('deliveries', r.delivery.id))!.data.clover).toMatchObject({ missing: true });
  });

  it('the courier’s first name is kept at pickup; tips add up per courier and per delivery', async () => {
    expect(cleanName('  Jo<script>  ')).toBe('Joscript');
    expect(cleanName('Marie-Ève O’Neil')).toBe('Marie-Ève O’Neil');
    expect(cleanName('')).toBeNull();
    await delivered('C1', 'Karim', 500);
    await delivered('C2', 'karim', 300);
    await delivered('C3', 'Lina', 0);
    await delivered('C4', null, null);
    const t = await tipsReport(MID, 1);
    expect(t).toMatchObject({ deliveries: 4, tippedDeliveries: 2, totalCents: 800 });
    expect(t.byCourier[0]).toMatchObject({ name: 'Karim', tipsCents: 800, tipped: 2, deliveries: 2 });
    expect(t.rows.map((d) => d.label).sort()).toEqual(['C1', 'C2']);
  });

  it('the dashboard API never shows link secrets or PIN material', async () => {
    const r = await createDelivery(MID, { label: 'D1' });
    if (!r.ok) throw new Error(r.error);
    const v = JSON.stringify(publicView(r.delivery, 'https://app.example.ca'));
    for (const k of ['courierHash', 'trackHash', 'courierSealed', 'trackSealed', 'recipientPinHash', 'recipientPinSalt', 'recipientPinSealed']) expect(v).not.toContain(`"${k}"`);
    expect(v).toContain('"links"');
  });

  it('Law 25: the customer’s first name and address are erased 30 days after the delivery', async () => {
    const r = await createDelivery(MID, { label: 'E1', customerFirstName: 'Ana', address: '1 rue Test' });
    if (!r.ok) throw new Error(r.error);
    await courierUpdate(r.courierToken, 'picked_up');
    await courierUpdate(r.courierToken, 'delivered', undefined, (await recipientPinForCustomer(r.trackToken))!);
    await sweep(Date.now() + 29 * 86400_000);
    expect((await getStore().get<any>('deliveries', r.delivery.id))!.data.address).toBe('1 rue Test');
    await sweep(Date.now() + 31 * 86400_000);
    const d = (await getStore().get<any>('deliveries', r.delivery.id))!.data;
    expect(d).toMatchObject({ customerFirstName: null, address: null, label: 'E1', status: 'delivered' });
  });
});

describe('public pages', () => {
  it('language: own choice, then the suite cookie, then the browser, then French', () => {
    expect(publicLang('es', 'en', 'fr-CA')).toBe('es');
    expect(publicLang(null, 'en', 'es-MX')).toBe('en');
    expect(publicLang(undefined, undefined, 'es-MX,es;q=0.9')).toBe('es');
    expect(publicLang('de', 'xx', 'de-DE')).toBe('fr');
  });

  it('the language switch only returns to a TR4CKER private link', () => {
    const tok = `/t/${'1'.repeat(8)}-${'2'.repeat(4)}-${'3'.repeat(4)}-${'4'.repeat(4)}-${'5'.repeat(12)}.${'a'.repeat(24)}`;
    expect(safeBack(tok)).toBe(tok);
    expect(safeBack('https://evil.example/t/x')).toBeNull();
    expect(safeBack('//evil.example')).toBeNull();
    expect(safeBack('/app/settings')).toBeNull();
  });

  it('the payment line says paid, or what is left to collect', () => {
    const fmt = (c: number) => `${(c / 100).toFixed(2)} $`;
    expect(paymentLine({ paymentState: 'PAID', totalCents: 3450, paidCents: 3450 }, 'fr', fmt)).toBe('Commande payée.');
    expect(paymentLine({ paymentState: 'PARTIALLY_PAID', totalCents: 3450, paidCents: 1000 }, 'es', fmt)).toBe('A pagar en la puerta: 24.50 $.');
    expect(paymentLine({ paymentState: 'OPEN', totalCents: null, paidCents: 0 }, 'en', fmt)).toBeNull();
    expect(paymentLine({ paymentState: 'PAID', totalCents: 1, paidCents: 1, missing: true }, 'en', fmt)).toBeNull();
  });
});
