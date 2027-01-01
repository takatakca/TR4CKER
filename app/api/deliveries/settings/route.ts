import { otherBusiness } from '@/lib/domain/same-business';
import { langOf, say } from '@/lib/domain/errors';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { fail, ok, readJson } from '@/lib/core/http';
import { saveSettings } from '@/lib/domain/deliveries';

export const dynamic = 'force-dynamic';

// { googleReviewUrl } — where 4–5 star customers are sent after delivery (Premium: tip + review page).
export async function PUT(req: Request) {
  const c = await requireMerchant(req, 'premium', { action: 'deliveries.settings' });
  if (!isCtx(c)) return c;
  const b = await readJson(req);
  if (!b) return fail(say(langOf(req), 'JSON body required'));
  const other = otherBusiness(req, b.forMerchant, c.merchantId);
  if (other) return other;
  const r = await saveSettings(c.merchantId, b.googleReviewUrl ? String(b.googleReviewUrl) : null);
  return r.ok ? ok() : fail(say(langOf(req), r.error ?? 'Not saved'));
}
