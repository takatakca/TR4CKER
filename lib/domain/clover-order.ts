// TR4CKER — the Clover order behind a delivery, read live from the merchant's own Clover (Orders Read + Payments Read).
// Only what the dispatcher and the courier need: is it paid, how much, and the tip the customer gave in Clover.
// Nothing is written to Clover here. Amounts are in cents, as Clover keeps them.
import { cloverGet, mpath } from '../clover/api';

export interface OrderInfo {
  orderId: string;
  /** Clover paymentState: OPEN, PAID, PARTIALLY_PAID, REFUNDED, PARTIALLY_REFUNDED… (null when Clover does not say). */
  paymentState: string | null;
  totalCents: number | null;
  paidCents: number;
  tipCents: number;
  syncedAt: string;
  /** Clover answered 404: the order was deleted or never existed in this merchant. */
  missing?: boolean;
}

/** A Clover object id: 13 characters, capital letters and digits. */
export const isCloverId = (v: unknown): v is string => typeof v === 'string' && /^[A-Z0-9]{13}$/.test(v);

const cents = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);

/** Successful payments only: a declined or voided card attempt carries no money and no tip. */
export function summarizeOrder(json: any, now = new Date()): OrderInfo | null {
  if (!json || !isCloverId(json.id)) return null;
  const payments: any[] = Array.isArray(json.payments?.elements) ? json.payments.elements : [];
  const ok = payments.filter((p) => !p?.result || p.result === 'SUCCESS');
  return {
    orderId: json.id,
    paymentState: typeof json.paymentState === 'string' ? json.paymentState : null,
    totalCents: Number.isFinite(Number(json.total)) ? cents(json.total) : null,
    paidCents: ok.reduce((t, p) => t + cents(p.amount), 0),
    tipCents: ok.reduce((t, p) => t + cents(p.tipAmount), 0),
    syncedAt: now.toISOString(),
  };
}

/** Read one order with its payments. null = Clover could not answer (network, not connected): keep what we had. */
export async function readOrder(merchantId: string, orderId: string): Promise<OrderInfo | null> {
  if (!isCloverId(orderId)) return null;
  const r = await cloverGet(merchantId, mpath(merchantId, `/orders/${orderId}`), { expand: 'payments' });
  if (r.status === 404) return { orderId, paymentState: null, totalCents: null, paidCents: 0, tipCents: 0, syncedAt: new Date().toISOString(), missing: true };
  return r.ok ? summarizeOrder(r.json) : null;
}

/** The order a Clover payment belongs to (payment webhooks only name the payment). */
export async function orderOfPayment(merchantId: string, paymentId: string): Promise<string | null> {
  if (!isCloverId(paymentId)) return null;
  const r = await cloverGet(merchantId, mpath(merchantId, `/payments/${paymentId}`));
  const id = r.ok ? r.json?.order?.id : null;
  return isCloverId(id) ? id : null;
}
