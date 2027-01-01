import { langOf, say } from '@/lib/domain/errors';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { fail, ok, readJson } from '@/lib/core/http';
import { setSuiteStatus } from '@/lib/domain/suite-status';

export const dynamic = 'force-dynamic';

// PUT { on: 'yes' | 'no' } — whether delivery statuses are told to the TAKATAK suite.
export async function PUT(req: Request) {
  const c = await requireMerchant(req, 'base', { action: 'deliveries.settings' });
  if (!isCtx(c)) return c;
  const b = await readJson(req);
  if (!b || (b.on !== 'yes' && b.on !== 'no')) return fail(say(langOf(req), 'JSON body required'));
  await setSuiteStatus(c.merchantId, b.on === 'yes');
  return ok();
}
