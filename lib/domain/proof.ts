// VIP — optional proof of handoff: a signature and/or one photo, taken on the courier's page at delivery.
// Personal information (Law 25): kept in its own collection, never in lists or CSV, erased after 30 days.
import { getStore } from '../core/store';

export interface Proof { deliveryId: string; signature: string | null; photo: string | null; at: string }
export const PROOFS = 'proofs';
export const PROOF_KEEP_DAYS = 30;
const MAX_BYTES = 200 * 1024;
const TYPES: Record<string, number[]> = { 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/jpeg': [0xff, 0xd8, 0xff] };

/** A PNG or JPEG data URL of 200 KB at most whose first bytes match its type; null when absent. */
export function parseImage(v: unknown): { ok: true; url: string | null } | { ok: false } {
  if (v === undefined || v === null || v === '') return { ok: true, url: null };
  if (typeof v !== 'string' || v.length > MAX_BYTES * 2) return { ok: false };
  const m = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  if (!m) return { ok: false };
  const bytes = Buffer.from(m[2], 'base64');
  if (bytes.length > MAX_BYTES || !TYPES[m[1]].every((b, i) => bytes[i] === b)) return { ok: false };
  return { ok: true, url: v };
}

export async function saveProof(mid: string, deliveryId: string, signature: string | null, photo: string | null): Promise<void> {
  if (!signature && !photo) return;
  const at = new Date().toISOString();
  await getStore().put<Proof>(PROOFS, deliveryId, mid, { deliveryId, signature, photo, at }, at);
}

export async function getProof(mid: string, deliveryId: string): Promise<Proof | null> {
  const d = await getStore().get<Proof>(PROOFS, deliveryId);
  return d && d.merchantId === mid ? d.data : null;
}

/** Which of these deliveries have a proof. Asked one by one: a list of proofs would load every photo, and be capped. */
export async function proofIds(mid: string, ids: string[]): Promise<Set<string>> {
  const found = await Promise.all(ids.map(async (id) => ((await getStore().get<Proof>(PROOFS, id))?.merchantId === mid ? id : null)));
  return new Set(found.filter((id): id is string => id !== null));
}

export async function sweepProofs(now = Date.now()): Promise<number> {
  const old = await getStore().list<Proof>(PROOFS, { until: new Date(now - PROOF_KEEP_DAYS * 86400_000).toISOString(), limit: 2000 });
  for (const d of old) await getStore().remove(PROOFS, d.id);
  return old.length;
}
