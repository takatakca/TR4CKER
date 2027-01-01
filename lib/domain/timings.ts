// How long deliveries take, from the times already kept: creation → pickup → handoff. No new data, no courier ranking.
export interface Timed { status: string; createdAt: string; pickedUpAt: string | null; deliveredAt: string | null }

const minutes = (a: string | null, b: string | null) => (a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 60_000)) : null);
export const timing = (d: Timed) => ({ wait: minutes(d.createdAt, d.pickedUpAt), road: d.status === 'delivered' ? minutes(d.pickedUpAt, d.deliveredAt) : null, total: d.status === 'delivered' ? minutes(d.createdAt, d.deliveredAt) : null });

/** The middle value: one forgotten button does not distort it as it would an average. */
export function median(values: Array<number | null>): number | null {
  const v = values.filter((x): x is number => x !== null).sort((a, b) => a - b);
  if (!v.length) return null;
  const i = Math.floor(v.length / 2);
  return v.length % 2 ? v[i] : Math.round((v[i - 1] + v[i]) / 2);
}
