import { unreadable } from '@/lib/domain/plain-values';
import { staleScreen } from '@/lib/domain/same-business';
import { spoken } from '@/lib/domain/spoken';
import { once } from '@/lib/domain/once';
import { langOf, say } from '@/lib/domain/errors';
import { cloverConfig } from '@/lib/clover/config';
import { isCtx, requireMerchantOrDevice } from '@/lib/core/guard';
import { fail, ok, readJson } from '@/lib/core/http';
import { cancelDelivery, createDelivery, listDeliveries, publicView, listBoard } from '@/lib/domain/deliveries';

export const dynamic = 'force-dynamic';

// Link secrets and the recipient PIN (hash, salt, sealed copy) never leave the server: see publicView.
const view = publicView;

export const GET = spoken(async (req: Request) => {
  const c = await requireMerchantOrDevice(req);
  if (!isCtx(c)) return c;
  const base = cloverConfig.appBaseUrl || new URL(req.url).origin;
  return ok({ deliveries: (await listBoard(c.merchantId)).map((d) => view(d, base)) });
});

// { label, orderRef?, customerFirstName?, address? } → courier link + customer tracking link (deliveries.manage;
// a signed-in person or a dispatch station's device key).
export const POST = spoken(async (req: Request) => {
  const c = await requireMerchantOrDevice(req, 'base', { action: 'deliveries.manage' });
  if (!isCtx(c)) return c;
  const b = await readJson(req);
  if (!b) return fail(say(langOf(req), 'JSON body required'));
  const other = staleScreen(req, b.forMerchant, c.merchantId);
  if (other) return other;
  // A list, an object or « true » where a text is expected would be stored and shown to the courier and the customer.
  if (unreadable(b, ['label', 'orderRef', 'customerFirstName', 'address'])) return fail(say(langOf(req), 'This value cannot be read.'));
  // The screen stamp is not part of what is being created.
  const r = await once(c.merchantId, b, () => createDelivery(c.merchantId, { label: b.label, orderRef: b.orderRef, customerFirstName: b.customerFirstName, address: b.address }));
  if (!r.ok) return fail(say(langOf(req), r.error));
  const base = cloverConfig.appBaseUrl || new URL(req.url).origin;
  // An order id was given but nothing could be read from Clover: say it, payment and tip would stay empty.
  return ok({ delivery: view(r.delivery, base), unread: !!r.delivery.orderRef && !r.delivery.clover,
    // Allowed, but said: two deliveries under one number are easy to mix up.
    twin: (await listDeliveries(c.merchantId)).some((d) => d.id !== r.delivery.id && d.label === r.delivery.label && d.status !== 'cancelled') });
});

export const DELETE = spoken(async (req: Request) => {
  const c = await requireMerchantOrDevice(req, 'base', { action: 'deliveries.manage' });
  if (!isCtx(c)) return c;
  const stale = staleScreen(req, req.headers.get('x-screen'), c.merchantId);
  if (stale) return stale;
  return (await cancelDelivery(c.merchantId, new URL(req.url).searchParams.get('id') ?? '')) ? ok() : fail(say(langOf(req), 'Not found or already delivered'), 404);
});
