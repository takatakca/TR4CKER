import { spoken } from '@/lib/domain/spoken';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { localDate } from '@/lib/core/time';
import { accountingCsv } from '@/lib/domain/accounting';
import { DELIVERIES, type Delivery } from '@/lib/domain/deliveries';
import { listAll } from '@/lib/domain/all';

export const dynamic = 'force-dynamic';

// VIP: the last 1 to 92 days of deliveries as CSV (?days=31).
export const GET = spoken(async (req: Request) => {
  const c = await requireMerchant(req, 'vip', { action: 'deliveries.export', audit: 'always' });
  if (!isCtx(c)) return c;
  const days = Math.max(1, Math.min(92, Math.trunc(Number(new URL(req.url).searchParams.get('days') ?? 31)) || 31));
  const list = (await listAll<Delivery>(DELIVERIES, { merchantId: c.merchantId, since: new Date(Date.now() - days * 86400_000).toISOString() })).map((d) => d.data);
  return new Response(accountingCsv(list), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="livraisons-${localDate()}.csv"`, 'cache-control': 'no-store' } });
});
