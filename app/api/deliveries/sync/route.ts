import { isCtx, requireMerchant } from '@/lib/core/guard';
import { ok } from '@/lib/core/http';
import { isCloverId } from '@/lib/domain/clover-order';
import { listDeliveries, syncDeliveryOrder } from '@/lib/domain/deliveries';
import { mapLimit } from '@/lib/domain/pool';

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
  // Four orders at a time (Clover allows five requests per merchant). Past the budget, or when Clover is plainly down,
  // no new read is started: the rest is counted in « left ».
  await mapLimit(due.slice(0, AT_ONCE), 4, async (d) => {
    if (Date.now() > until || (failed >= 3 && read === 0)) return;
    if (await syncDeliveryOrder(c.merchantId, d.id).catch(() => null)) read++;
    else failed++;
  });
  return ok({ read, failed, slow: read === 0 && failed > 0, left: Math.max(0, due.length - read) });
}
