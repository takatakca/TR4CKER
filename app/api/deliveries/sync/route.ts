import { spoken } from '@/lib/domain/spoken';
import { staleScreen } from '@/lib/domain/same-business';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { fail, ok, readJson } from '@/lib/core/http';
import { langOf } from '@/lib/domain/errors';
import { isCloverId } from '@/lib/domain/clover-order';
import { listDeliveries, syncDeliveryOrder } from '@/lib/domain/deliveries';
import { mapLimit } from '@/lib/domain/pool';

export const dynamic = 'force-dynamic';

/** Orders read per click: enough after a short outage, gentle with Clover. */
const AT_ONCE = 25;
/** One click never waits much longer than this. */
const BUDGET_MS = 10_000;

/** After a refusal or no answer, Clover is left alone for a while, whatever the number of taps. */
const PAUSE_MS = 30_000;
const resting = new Map<string, number>();

// Read again from Clover the linked orders that were never read, or not paid yet (last 30 days). Clover is only read.
export const POST = spoken(async (req: Request) => {
  const c = await requireMerchant(req, 'base', { action: 'deliveries.manage' });
  if (!isCtx(c)) return c;
  const other = staleScreen(req, ((await readJson(req)) as { forMerchant?: unknown } | null)?.forMerchant, c.merchantId);
  if (other) return other;
  const wait = Math.ceil(((resting.get(c.merchantId) ?? 0) - Date.now()) / 1000);
  if (wait > 0) return fail(langOf(req) === 'en' ? `Clover refused or did not answer a moment ago. Nothing was asked again: try in ${wait} s.` : `Clover a refusé ou n’a pas répondu il y a un instant. Rien n’a été redemandé : réessayez dans ${wait} s.`, 429);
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
  if (failed > 0) resting.set(c.merchantId, Date.now() + PAUSE_MS);
  return ok({ read, failed, refused: failed > 0, left: Math.max(0, due.length - read) });
});
