// What happened to the deliveries, newest first, from the times already kept. No position, name or address.
export type Kind = 'created' | 'picked_up' | 'delivered' | 'cancelled';
export interface Source { id: string; label: string; courierName?: string | null; createdAt: string; pickedUpAt: string | null; deliveredAt: string | null; cancelledAt?: string | null }
export interface Event { id: string; label: string; kind: Kind; at: string; courier: string | null }

export function events(list: Source[], since: number): Event[] {
  const out: Event[] = [];
  for (const d of list) {
    const add = (kind: Kind, at: string | null | undefined) => { if (at && Date.parse(at) >= since) out.push({ id: d.id, label: d.label, kind, at, courier: kind === 'picked_up' || kind === 'delivered' ? d.courierName ?? null : null }); };
    add('created', d.createdAt); add('picked_up', d.pickedUpAt); add('delivered', d.deliveredAt); add('cancelled', d.cancelledAt);
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
