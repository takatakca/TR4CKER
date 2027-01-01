import { unreadable } from '@/lib/domain/plain-values';
import { fail, ok, readJson } from '@/lib/core/http';
import { courierUpdate } from '@/lib/domain/deliveries';

export const dynamic = 'force-dynamic';

// The private courier link is the credential; new deliveries also require the recipient's one-time PIN to complete.
// { token, action: picked_up | arriving | delivered | position | check, lat?, lng?, pin?, courierName? (first name, at pickup),
//   signature?, photo? (data URLs at delivery, VIP) }
export async function POST(req: Request) {
  const b = await readJson(req);
  if (!b || !['picked_up', 'delivered', 'position', 'arriving', 'check'].includes(b.action)) return fail('{ token, action } required');
  // A list or « true » as a courier name would be shown to the business as such.
  if (unreadable(b, ['courierName'])) return fail('This value cannot be read.');
  const r = await courierUpdate(String(b.token ?? ''), b.action, { lat: b.lat, lng: b.lng }, b.pin, { courierName: b.courierName, signature: b.signature, photo: b.photo });
  return r.ok ? ok({ status: r.status }) : fail(r.error, r.status ?? 400);
}
