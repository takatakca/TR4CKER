import { unreadable } from '@/lib/domain/plain-values';
import { fail, ok, readJson } from '@/lib/core/http';
import { leaveFeedback } from '@/lib/domain/deliveries';

export const dynamic = 'force-dynamic';

// The customer's review after delivery (public; tracking link token): { token, rating 1-5, comment? }
export async function POST(req: Request) {
  const b = await readJson(req);
  if (!b) return fail('JSON body required');
  if (unreadable(b, ['comment'])) return fail('This value cannot be read.');
  const r = await leaveFeedback(String(b.token ?? ''), typeof b.rating === 'number' || (typeof b.rating === 'string' && /^[1-5]$/.test(b.rating)) ? Number(b.rating) : NaN, b.comment);
  return r.ok ? ok({ redirect: r.redirect }) : fail(r.error, r.status ?? 400);
}
