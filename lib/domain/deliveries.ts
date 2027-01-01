// TR4CKER — live tracking of the merchant's OWN deliveries.
// Private courier/customer links; GPS positions are retained only while en route.
// Recipient PIN: the customer sees a one-time six-digit handoff code on their private tracking page;
// the courier must enter it to complete a new delivery. Only an HMAC and an encrypted copy are stored.
// Clover order (2026-12-07): a delivery linked to a Clover order ID shows the order's payment state, total and tip, read
// live from the merchant's Clover on creation, on Orders/Payments webhooks and when the courier marks it delivered.
// The courier may give a first name on their link, so tips can be added up per courier (Premium).
import { cleanName } from './field-limits';
import { announce } from './suite-status';
import crypto from 'node:crypto';
import type { CloverEvent } from '../hooks';
import { hmacHex, openSecret, randomToken, safeEqual, sealSecret } from '../core/crypto';
import { getStore } from '../core/store';
import { getMerchant, merchantTier } from '../clover/oauth';
import { parseImage, saveProof, sweepProofs } from './proof';
import { listAll } from './all';
import { oneAtATime } from './lock';
import { isCloverId, orderOfPayment, readOrder, type OrderInfo } from './clover-order';

export type DStatus = 'created' | 'picked_up' | 'delivered' | 'cancelled';
export interface Delivery {
  id: string; label: string; orderRef: string | null; source: 'manual' | 'foodhub'; customerFirstName: string | null; address: string | null;
  status: DStatus; createdAt: string; pickedUpAt: string | null; deliveredAt: string | null; cancelledAt?: string | null;
  /** When the courier said they were arriving. */
  arrivingAt?: string | null;
  courierHash: string; trackHash: string; courierSealed: string; trackSealed: string;
  recipientPinHash: string; recipientPinSalt: string; recipientPinSealed: string; recipientPinFailedAttempts: number; recipientPinLockedUntil: string | null;
  lastPos: { lat: number; lng: number; at: string } | null; rating: number | null; feedback: string | null;
  /** First name the courier gave on their link (optional; older deliveries have none). */
  courierName?: string | null;
  /** The linked Clover order as last read (optional; null when no Clover order ID or Clover never answered). */
  clover?: OrderInfo | null;
}
export interface TrackerSettings { googleReviewUrl: string | null; tipUrl: string | null }
export const DELIVERIES = 'deliveries';
const key = (mid: string) => `m:${mid}:tracker:settings`;
const h = (s: string) => hmacHex('tr4cker-token', s);
const pinHash = (s: string, salt: string) => crypto.scryptSync(s, salt, 32).toString('hex');
/** Days the customer's first name and address are kept after the delivery ended (Law 25). */
export const CUSTOMER_KEEP_DAYS = 30;
const orderKey = (mid: string, orderId: string) => `m:${mid}:tracker:order:${orderId}`;
/** A first name: letters, spaces, apostrophes and dashes, 30 characters at most. */
export { cleanName };

export async function getSettings(mid: string): Promise<TrackerSettings> {
  return { googleReviewUrl: null, tipUrl: null, ...((await getStore().getKv<TrackerSettings>(key(mid))) ?? {}) };
}

/** The business's own Clover payment link for tips. Only clover.com: the customer page never sends anyone elsewhere
 *  to pay. TR4CKER moves no money and does not see what is paid there. */
export async function saveTipLink(mid: string, url: string | null): Promise<{ ok: boolean; error?: string }> {
  if (url) {
    let u: URL;
    try { u = new URL(url); } catch { return { ok: false, error: 'Address is not valid.' }; }
    if (u.protocol !== 'https:' || u.username || u.password || !(u.hostname === 'clover.com' || u.hostname.endsWith('.clover.com'))) return { ok: false, error: 'The tip link must be an https address on clover.com.' };
  }
  await getStore().setKv(key(mid), { ...(await getSettings(mid)), tipUrl: url || null });
  return { ok: true };
}

export async function saveSettings(mid: string, url: string | null): Promise<{ ok: boolean; error?: string }> {
  if (url) { try { const u = new URL(url); if (u.protocol !== 'https:') return { ok: false, error: 'Address must be https.' }; } catch { return { ok: false, error: 'Address is not valid.' }; } }
  await getStore().setKv(key(mid), { ...(await getSettings(mid)), googleReviewUrl: url || null });
  return { ok: true };
}

/** A pasted Clover order id often comes with spaces, quotes or in lower case; anything else is kept as typed. */
export function cleanOrderRef(v: unknown): string | null {
  const typed = String(v ?? '').trim().slice(0, 40);
  const bare = typed.replace(/[\s"'«»“”#]/g, '').toUpperCase();
  return (isCloverId(bare) ? bare : typed) || null;
}

/** How long creating a delivery waits for Clover. */
const ORDER_WAIT_MS = 5000;

export async function createDelivery(mid: string, input: { label?: unknown; orderRef?: unknown; customerFirstName?: unknown; address?: unknown; source?: 'manual' | 'foodhub'; id?: string }): Promise<{ ok: true; delivery: Delivery; courierToken: string; trackToken: string } | { ok: false; error: string }> {
  const label = String(input.label ?? '').trim().slice(0, 40);
  if (!label) return { ok: false, error: 'Give the delivery a label (order number).' };
  const id = input.id ?? crypto.randomUUID();
  const c = randomToken(18); const t = randomToken(18); const recipientPin = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0'); const recipientPinSalt = randomToken(16);
  const d: Delivery = {
    id, label, orderRef: cleanOrderRef(input.orderRef), source: input.source ?? 'manual',
    customerFirstName: input.customerFirstName ? String(input.customerFirstName).trim().slice(0, 30) : null,
    address: input.address ? String(input.address).trim().slice(0, 200) : null,
    status: 'created', createdAt: new Date().toISOString(), pickedUpAt: null, deliveredAt: null,
    courierHash: h(c), trackHash: h(t), courierSealed: sealSecret(c), trackSealed: sealSecret(t),
    recipientPinHash: pinHash(recipientPin, recipientPinSalt), recipientPinSalt, recipientPinSealed: sealSecret(recipientPin), recipientPinFailedAttempts: 0, recipientPinLockedUntil: null,
    lastPos: null, rating: null, feedback: null, courierName: null, clover: null,
  };
  await getStore().put(DELIVERIES, id, mid, d, d.createdAt);
  let out = d;
  if (isCloverId(d.orderRef)) {
    await getStore().setKv(orderKey(mid, d.orderRef), { deliveryId: id });
    // The links are what the merchant is waiting for: after a few seconds they are given without the order, whose
    // reading goes on and is saved when Clover answers.
    const reading = syncDeliveryOrder(mid, id).catch(() => null);
    out = (await Promise.race([reading, new Promise<null>((r) => setTimeout(() => r(null), ORDER_WAIT_MS))])) ?? d;
  }
  void announce(mid, d, 'created').catch(() => undefined);
  return { ok: true, delivery: out, courierToken: `${id}.${c}`, trackToken: `${id}.${t}` };
}

/** Resolve the recipient's one-time handoff PIN from the private customer tracking link. */
export async function recipientPinForCustomer(token: string): Promise<string | null> {
  const f = await byToken(token, 'track');
  if (!f || f.d.status === 'delivered' || f.d.status === 'cancelled' || !f.d.recipientPinSealed) return null;
  return openSecret(f.d.recipientPinSealed);
}

/** The delivery behind a link (courier or customer), or null. */
export async function byToken(token: string, kind: 'courier' | 'track'): Promise<{ merchantId: string; d: Delivery } | null> {
  const m = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{20,40})$/.exec(String(token ?? ''));
  if (!m) return null;
  const doc = await getStore().get<Delivery>(DELIVERIES, m[1]);
  if (!doc) return null;
  const want = kind === 'courier' ? doc.data.courierHash : doc.data.trackHash;
  return safeEqual(want, h(m[2])) ? { merchantId: doc.merchantId, d: doc.data } : null;
}

export function links(d: Delivery, base: string): { courier: string | null; track: string | null } {
  const c = openSecret(d.courierSealed); const t = openSecret(d.trackSealed);
  return { courier: c ? `${base}/c/${d.id}.${c}` : null, track: t ? `${base}/t/${d.id}.${t}` : null };
}

/** The delivery id in a private link, to queue its writes (the link itself is still checked by byToken). */
const idOf = (token: unknown) => String(token ?? '').split('.')[0];

const save = (mid: string, d: Delivery) => getStore().put(DELIVERIES, d.id, mid, d, d.createdAt);

export function courierUpdate(token: string, action: 'picked_up' | 'delivered' | 'position' | 'arriving' | 'check', pos?: { lat: unknown; lng: unknown }, verificationPin?: unknown, extra: { courierName?: unknown; signature?: unknown; photo?: unknown } = {}) {
  return oneAtATime(idOf(token), () => courierStep(token, action, pos, verificationPin, extra));
}

async function courierStep(token: string, action: 'picked_up' | 'delivered' | 'position' | 'arriving' | 'check', pos?: { lat: unknown; lng: unknown }, verificationPin?: unknown, extra: { courierName?: unknown; signature?: unknown; photo?: unknown } = {}): Promise<{ ok: true; status: DStatus } | { ok: false; error: string; status?: number }> {
  const f = await byToken(token, 'courier');
  if (!f) return { ok: false, error: 'Unknown link.', status: 404 };
  const d = { ...f.d };
  // The courier page asks where things stand, so that a cancellation reaches an open screen. Nothing is written.
  if (action === 'check') return { ok: true, status: d.status };
  if (d.status === 'delivered' || d.status === 'cancelled') return { ok: false, error: 'This delivery is closed.', status: 409 };
  const now = new Date().toISOString();
  if (action === 'position') {
    // Only real numbers: an empty value read as 0 would put the courier in the middle of the ocean on the customer's
    // map. A refused position leaves the last one in place, with its age.
    const coordinate = (v: unknown) => (typeof v === 'number' ? v : NaN);
    const lat = coordinate(pos?.lat); const lng = coordinate(pos?.lng);
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return { ok: false, error: 'Bad position.' };
    if (d.status !== 'picked_up') return { ok: true, status: d.status };
    d.lastPos = { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, at: now };
  } else if (action === 'arriving') {
    // Said by the courier with a button: TR4CKER does not know where the address is, so it cannot work it out.
    if (d.status !== 'picked_up') return { ok: false, error: 'Pick up the order first.', status: 409 };
    d.arrivingAt = d.arrivingAt ?? now;
  } else if (action === 'picked_up') {
    d.status = 'picked_up'; d.pickedUpAt = d.pickedUpAt ?? now;
    d.courierName = d.courierName ?? cleanName(extra.courierName);
  } else {
    // Existing legacy records without a PIN remain completable; every new delivery requires it.
    if (d.recipientPinHash) {
      const lockedUntil = d.recipientPinLockedUntil ? Date.parse(d.recipientPinLockedUntil) : 0;
      if (lockedUntil > Date.now()) return { ok: false, error: 'Too many incorrect PIN attempts. Try again in 15 minutes.', status: 429 };
      if (!safeEqual(d.recipientPinHash, pinHash(String(verificationPin ?? ''), d.recipientPinSalt ?? 'legacy-missing-salt'))) {
        const attempts = d.recipientPinFailedAttempts ?? 0;
        d.recipientPinFailedAttempts = attempts + 1;
        if (d.recipientPinFailedAttempts >= 5) {
          d.recipientPinFailedAttempts = 0;
          d.recipientPinLockedUntil = new Date(Date.now() + 15 * 60_000).toISOString();
        }
        await save(f.merchantId, d);
        return { ok: false, error: d.recipientPinLockedUntil ? 'Too many incorrect PIN attempts. Try again in 15 minutes.' : 'Incorrect PIN. Check the customer tracking page and try again.', status: d.recipientPinLockedUntil ? 429 : 400 };
      }
    }
    // Optional proof (VIP only; ignored for other plans). A bad image stops the confirmation so the courier can retry.
    if ((extra.signature || extra.photo) && merchantTier(await getMerchant(f.merchantId)) === 'vip') {
      const sig = parseImage(extra.signature); const photo = parseImage(extra.photo);
      if (!sig.ok || !photo.ok) return { ok: false, error: 'Signature or photo not accepted (PNG or JPEG, 200 KB at most).' };
      await saveProof(f.merchantId, d.id, sig.url, photo.url);
    }
    d.status = 'delivered'; d.deliveredAt = now; d.lastPos = null;
    d.recipientPinHash = ''; d.recipientPinSalt = ''; d.recipientPinSealed = ''; d.recipientPinFailedAttempts = 0; d.recipientPinLockedUntil = null;
  }
  await save(f.merchantId, d);
  if (action !== 'position' && d.status !== f.d.status) void announce(f.merchantId, d, d.status as 'picked_up' | 'delivered').catch(() => undefined);
  // The customer may have added a tip in Clover at the door: read the order again, without making the courier wait.
  if (d.status === 'delivered' && isCloverId(d.orderRef)) void syncDeliveryOrder(f.merchantId, d.id).catch(() => null);
  return { ok: true, status: d.status };
}

export function cancelDelivery(mid: string, id: string): Promise<boolean> {
  return oneAtATime(id, () => cancelStep(mid, id));
}

async function cancelStep(mid: string, id: string): Promise<boolean> {
  const doc = await getStore().get<Delivery>(DELIVERIES, id);
  if (!doc || doc.merchantId !== mid || doc.data.status === 'delivered') return false;
  await save(mid, { ...doc.data, status: 'cancelled', cancelledAt: doc.data.cancelledAt ?? new Date().toISOString(), lastPos: null, recipientPinHash: '', recipientPinSalt: '', recipientPinSealed: '', recipientPinFailedAttempts: 0, recipientPinLockedUntil: null });
  if (doc.data.status !== 'cancelled') void announce(mid, doc.data, 'cancelled').catch(() => undefined);
  return true;
}

/** Customer's review after delivery: returns where to send them (Google for 4–5 stars when set). */
export function leaveFeedback(token: string, rating: number, comment: unknown) {
  return oneAtATime(idOf(token), () => feedbackStep(token, rating, comment));
}

async function feedbackStep(token: string, rating: number, comment: unknown): Promise<{ ok: true; redirect: string | null } | { ok: false; error: string; status?: number }> {
  const f = await byToken(token, 'track');
  if (!f) return { ok: false, error: 'Unknown link.', status: 404 };
  if (f.d.status !== 'delivered') return { ok: false, error: 'Available after the delivery.', status: 409 };
  if (f.d.rating !== null) return { ok: false, error: 'Thank you, your review is already saved.', status: 409 };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: 'Rating: 1 to 5.' };
  await save(f.merchantId, { ...f.d, rating, feedback: rating <= 3 && comment ? String(comment).slice(0, 1000) : null });
  const s = await getSettings(f.merchantId);
  return { ok: true, redirect: rating >= 4 ? s.googleReviewUrl : null };
}

export async function listDeliveries(mid: string, hours = 24): Promise<Delivery[]> {
  return (await listAll<Delivery>(DELIVERIES, { merchantId: mid, since: new Date(Date.now() - hours * 3600_000).toISOString() })).map((x) => x.data);
}

/** The last 24 hours, plus anything still to pick up or on the way for up to 30 days (what History shows): an open delivery must not drop
 *  off the working screens because a day has passed. */
export async function listBoard(mid: string): Promise<Delivery[]> {
  const day = Date.now() - 24 * 3600_000;
  return (await listDeliveries(mid, 30 * 24)).filter((d) => Date.parse(d.createdAt) >= day || d.status === 'created' || d.status === 'picked_up');
}

/** Food Hub: a direct (own-fleet) delivery order → its delivery, once. */
export async function fromFoodHub(order: any): Promise<boolean> {
  const mid = order?.cloverMerchantId;
  if (!mid || order?.fulfillment !== 'delivery' || !order?.orderId) return false;
  if (!['direct', 'phone', 'storefront', 'website'].includes(String(order.channel))) return false;
  if (!(await getStore().claim(`m:${mid}:tracker:fh:${order.orderId}`, Date.now()))) return false;
  const r = await createDelivery(String(mid), { label: String(order.displayId ?? order.orderId).slice(0, 40), orderRef: order.cloverOrderId ?? order.orderId, source: 'foodhub' });
  return r.ok;
}

/** /api/cron: positions over 6 h are dropped; ended delivery links and recipient PINs expire after 48 h. */
export async function sweep(now = Date.now()): Promise<{ cleared: number }> {
  let cleared = await sweepProofs(now);
  for (const doc of await getStore().list<Delivery>(DELIVERIES, { since: new Date(now - 7 * 86400_000).toISOString(), limit: 10_000 })) {
    const d = doc.data;
    const ended = d.deliveredAt ?? (d.status === 'cancelled' ? d.createdAt : null);
    if (d.lastPos && now - Date.parse(d.lastPos.at) > 6 * 3600_000) { await getStore().put(DELIVERIES, d.id, doc.merchantId, { ...d, lastPos: null }, d.createdAt); cleared++; }
    else if (ended && now - Date.parse(ended) > 48 * 3600_000 && (d.courierSealed || d.trackSealed || d.recipientPinSealed)) {
      await getStore().put(DELIVERIES, d.id, doc.merchantId, { ...d, courierHash: '', trackHash: '', courierSealed: '', trackSealed: '', recipientPinHash: '', recipientPinSalt: '', recipientPinSealed: '', recipientPinFailedAttempts: 0, recipientPinLockedUntil: null }, d.createdAt); cleared++;
    }
  }
  // Law 25 (2026-12-07): the customer's first name and address are erased 30 days after the delivery ended; the delivery
  // itself (number, times, courier, Clover amounts, rating) stays for the merchant's reports.
  for (const doc of await listAll<Delivery>(DELIVERIES, { since: new Date(now - 60 * 86400_000).toISOString(), until: new Date(now - 30 * 86400_000).toISOString() })) {
    const d = doc.data;
    const ended = d.deliveredAt ?? (d.status === 'cancelled' ? d.createdAt : null);
    if (ended && now - Date.parse(ended) > CUSTOMER_KEEP_DAYS * 86400_000 && (d.customerFirstName || d.address)) {
      await getStore().put(DELIVERIES, d.id, doc.merchantId, { ...d, customerFirstName: null, address: null }, d.createdAt); cleared++;
    }
  }
  return { cleared };
}

/** Read the delivery's Clover order again and keep it on the delivery. Returns the delivery, or null if nothing changed. */
export async function syncDeliveryOrder(mid: string, id: string): Promise<Delivery | null> {
  const doc = await getStore().get<Delivery>(DELIVERIES, id);
  if (!doc || doc.merchantId !== mid || !isCloverId(doc.data.orderRef)) return null;
  const info = await readOrder(mid, doc.data.orderRef);
  if (!info) return null; // Clover did not answer: keep the last known state
  return oneAtATime(id, async () => {
    const fresh = (await getStore().get<Delivery>(DELIVERIES, id))?.data ?? doc.data; // courier may have moved on meanwhile
    const d = { ...fresh, clover: info };
    await save(mid, d);
    return d;
  });
}

/** Clover webhooks (Orders O, Payments P): refresh the delivery linked to that order, if there is one. */
export async function onCloverOrderEvent(e: CloverEvent): Promise<boolean> {
  let orderId: string | null = null;
  if (e.prefix === 'O') orderId = isCloverId(e.objectId) ? e.objectId : null;
  else if (e.prefix === 'P' && e.type !== 'DELETE') orderId = await orderOfPayment(e.merchantId, e.objectId);
  if (!orderId) return false;
  const link = await getStore().getKv<{ deliveryId: string }>(orderKey(e.merchantId, orderId));
  if (!link?.deliveryId) return false;
  return !!(await syncDeliveryOrder(e.merchantId, link.deliveryId));
}

export interface TipsReport { unread: number;
  days: number; totalCents: number; tippedDeliveries: number; deliveries: number;
  byCourier: Array<{ name: string | null; tipsCents: number; tipped: number; deliveries: number }>;
  rows: Delivery[];
}

/** Tips taken in Clover on the orders of the period's delivered deliveries, per courier and per delivery (Premium). */
/** Delivered, linked to a Clover order that was never read: its tip is missing from every total shown. */
export const unreadOrders = (done: Array<{ orderRef?: string | null; clover?: unknown }>) => done.filter((d) => isCloverId(d.orderRef) && !d.clover).length;

export async function tipsReport(mid: string, days: number): Promise<TipsReport> {
  const done = (await listDeliveries(mid, days * 24)).filter((d) => d.status === 'delivered');
  const by = new Map<string, { name: string | null; tipsCents: number; tipped: number; deliveries: number }>();
  for (const d of done) {
    const name = d.courierName ?? null;
    const k = (name ?? '').toLocaleLowerCase('fr-CA');
    const row = by.get(k) ?? { name, tipsCents: 0, tipped: 0, deliveries: 0 };
    if (name && row.name === row.name?.toLocaleLowerCase('fr-CA') && name !== name.toLocaleLowerCase('fr-CA')) row.name = name; // show « Karim » over « karim »
    const tip = d.clover?.tipCents ?? 0;
    row.deliveries++; row.tipsCents += tip; if (tip > 0) row.tipped++;
    by.set(k, row);
  }
  const rows = done.filter((d) => (d.clover?.tipCents ?? 0) > 0);
  return {
    // Linked to a Clover order that was never read: their tips are not in the totals, and the screen says so.
    unread: unreadOrders(done),
    days, deliveries: done.length, tippedDeliveries: rows.length,
    totalCents: rows.reduce((t, d) => t + (d.clover?.tipCents ?? 0), 0),
    byCourier: [...by.values()].sort((a, b) => b.tipsCents - a.tipsCents || b.deliveries - a.deliveries),
    rows,
  };
}

/** What the merchant's dashboard and dispatch stations may see of a delivery: never link secrets or PIN material. */
export function publicView(d: Delivery, base: string) {
  const { courierHash: _a, trackHash: _b, courierSealed: _c, trackSealed: _d, recipientPinHash: _e, recipientPinSalt: _f, recipientPinSealed: _g, ...rest } = d;
  return { ...rest, courierName: d.courierName ?? null, clover: d.clover ?? null, links: links(d, base) };
}
