// Off by default — tells the TAKATAK suite (Food Hub) where a delivery linked to a Clover order stands, so that the
// restaurant's website and dashboard can show it. Sent: the Clover order ID, the status and the time. Never a name,
// an address, a position, a link or the typed order label. Uses the shared suite channel as it is.
import { getStore } from '../core/store';
import { emitSuite, suiteConfig } from '../suite';

export type Sent = 'created' | 'picked_up' | 'delivered' | 'cancelled';
export interface Line { orderRef: string; status: Sent; at: string; sent: boolean }
const onKey = (mid: string) => `m:${mid}:tracker:suite-status`;
const logKey = (mid: string) => `m:${mid}:tracker:suite-log`;
const KEEP = 10;

export const suiteStatusOn = async (mid: string) => (await getStore().getKv<boolean>(onKey(mid))) === true;
export const setSuiteStatus = (mid: string, on: boolean) => getStore().setKv(onKey(mid), on);
export const suiteLog = async (mid: string) => (await getStore().getKv<Line[]>(logKey(mid))) ?? [];
export const suiteConnected = () => !!suiteConfig();

// One write of the short log at a time, so two deliveries changing together keep both lines.
let writing: Promise<unknown> = Promise.resolve();

export async function announce(mid: string, d: { id: string; orderRef: string | null }, status: Sent, now = new Date()): Promise<void> {
  if (!d.orderRef || !suiteConfig() || !(await suiteStatusOn(mid))) return;
  const at = now.toISOString();
  const r = await emitSuite('delivery_status', { cloverMerchantId: mid, cloverOrderId: d.orderRef, status, at }, `delivery:${d.id}:${status}`);
  writing = writing.then(async () => getStore().setKv(logKey(mid), [{ orderRef: d.orderRef!, status, at, sent: r.sent }, ...(await suiteLog(mid))].slice(0, KEEP))).catch(() => undefined);
  await writing;
}
