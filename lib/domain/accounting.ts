// VIP — deliveries as a CSV for the accountant. No customer name, address or proof in the file.
import type { Delivery } from './deliveries';

export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const money = (cents: number | null | undefined) => (cents === null || cents === undefined ? '' : (cents / 100).toFixed(2));

export function accountingCsv(list: Delivery[]): string {
  const rows: unknown[][] = [['delivery', 'source', 'status', 'created_at', 'delivered_at', 'courier', 'clover_order', 'payment_state', 'total_cad', 'paid_cad', 'tip_cad']];
  for (const d of [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const c = d.clover;
    rows.push([d.label, d.source, d.status, d.createdAt, d.deliveredAt, d.courierName, c?.orderId, c?.paymentState, money(c?.totalCents), money(c ? c.paidCents : null), money(c ? c.tipCents : null)]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
