import { fail, ok, readJson } from '@/lib/core/http';
import { courierUpdate } from '@/lib/domain/deliveries';

export const dynamic = 'force-dynamic';

// The private courier link is the credential; new deliveries also require the recipient's one-time PIN to complete.
export async function POST(req: Request) {
  const b = await readJson(req);
  if (!b || !['picked_up', 'delivered', 'position'].includes(b.action)) return fail('{ token, action } required');
  const r = await courierUpdate(String(b.token ?? ''), b.action, { lat: b.lat, lng: b.lng }, b.pin);
  return r.ok ? ok({ status: r.status }) : fail(r.error, r.status ?? 400);
}
