import { spoken } from '@/lib/domain/spoken';
import { staleScreen } from '@/lib/domain/same-business';
import { langOf, say } from '@/lib/domain/errors';
import { isCtx, requireMerchant } from '@/lib/core/guard';
import { fail, ok, readJson } from '@/lib/core/http';
import { saveSettings, saveTipLink } from '@/lib/domain/deliveries';

export const dynamic = 'force-dynamic';

// { googleReviewUrl } — where 4–5 star customers are sent after delivery. { tipUrl } — the business's Clover tip link
// shown on the customer page once delivered. Each is changed only when sent (Premium).
export const PUT = spoken(async (req: Request) => {
  const c = await requireMerchant(req, 'premium', { action: 'deliveries.settings' });
  if (!isCtx(c)) return c;
  const b = await readJson(req);
  if (!b) return fail(say(langOf(req), 'JSON body required'));
  const other = staleScreen(req, b.forMerchant, c.merchantId);
  if (other) return other;
  // The shared form leaves an emptied field out of the body: the form says which link it is about.
  const r = b.which === 'tip' || b.tipUrl !== undefined ? await saveTipLink(c.merchantId, b.tipUrl ? String(b.tipUrl).trim() : null)
    : await saveSettings(c.merchantId, b.googleReviewUrl ? String(b.googleReviewUrl) : null);
  return r.ok ? ok() : fail(say(langOf(req), r.error ?? 'Not saved'));
});
