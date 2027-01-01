import { sessionFromRequest } from '@/lib/core/session';
import { screenStamp } from '@/lib/domain/same-business';
import { spoken } from '@/lib/domain/spoken';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { localDate } from '@/lib/core/time';
import { accountingCsv } from '@/lib/domain/accounting';
import { DELIVERIES, type Delivery } from '@/lib/domain/deliveries';
import { listAll } from '@/lib/domain/all';

export const dynamic = 'force-dynamic';

// Existing API callers keep their 1–92 day range and their own session.
export const GET = spoken(async (req: Request) => {
  const days = Math.max(1, Math.min(92, Math.trunc(Number(new URL(req.url).searchParams.get('days') ?? 31)) || 31));
  return download(req, days);
});

// Native form download. Compare the rendered screen with this request, even
// if a different tab switched accounts since the last focus check.
export const POST = spoken(async (req: Request) => {
  const current = screenStamp(sessionFromRequest(req));
  const form = await req.formData().catch(() => null);
  const shown = form?.get('screen');
  const days = form?.get('days');
  if (!current || shown !== current || (days !== '7' && days !== '31' && days !== '92')) {
    return new Response(null, {
      status: 303,
      headers: { Location: '/app/accounting?export=blocked', 'Cache-Control': 'no-store' },
    });
  }
  return download(req, Number(days));
});

async function download(req: Request, days: number) {
  // Only the authenticated merchant determines access and the data selected.
  const c = await requireMerchant(req, 'vip', { action: 'deliveries.export', audit: 'always' });
  if (!isCtx(c)) return c;
  const list = (await listAll<Delivery>(DELIVERIES, { merchantId: c.merchantId, since: new Date(Date.now() - days * 86400_000).toISOString() })).map((d) => d.data);
  return new Response(accountingCsv(list), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="livraisons-${localDate()}.csv"`, 'cache-control': 'no-store' } });
}
