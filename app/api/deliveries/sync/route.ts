import { isCtx, requireMerchant } from '@/lib/core/guard';
import { ok } from '@/lib/core/http';
import { isCloverId } from '@/lib/domain/clover-order';
import { listDeliveries, syncDeliveryOrder } from '@/lib/domain/deliveries';

export const dynamic = 'force-dynamic';

/** Orders read per click: enough after a short outage, gentle with Clover. */
const AT_ONCE = 25;
/** One click never waits much longer than this. */
const BUDGET_MS = 10_000;

// Read again from Clover the linked orders that were never read, or not paid yet (last 30 days). Clover is only read.
export async function POST(req: Request) {
  const c = await requireMerchant(req, 'base', { action: 'deliveries.manage' });
  if (!isCtx(c)) return c;
  const due = (await listDeliveries(c.merchantId, 30 * 24)).filter((d) => d.status !== 'cancelled' && isCloverId(d.orderRef) && (!d.clover || (!d.clover.missing && d.clover.paymentState !== 'PAID')));
  let read = 0; let failed = 0;
  const until = Date.now() + BUDGET_MS;
  for (const d of due.slice(0, AT_ONCE)) {
    if (Date.now() > until) break; // slow Clover: answer now, the rest is counted in « left »
    if (await syncDeliveryOrder(c.merchantId, d.id).catch(() => null)) read++;
    else failed++;
    if (failed >= 3 && read === 0) break; // Clover is still down: stop asking
  }
  return ok({ read, failed, slow: read === 0 && failed > 0, left: Math.max(0, due.length - read) });
}
