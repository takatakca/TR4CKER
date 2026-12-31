import { describe, expect, it } from 'vitest';
import { accountingCsv, csvCell } from '../lib/domain/accounting';
import type { Delivery } from '../lib/domain/deliveries';
import { getProof, parseImage, saveProof, sweepProofs } from '../lib/domain/proof';

const png = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2]).toString('base64')}`;

describe('handoff proof', () => {
  it('accepts a small PNG and refuses other content', () => {
    expect(parseImage(png)).toEqual({ ok: true, url: png });
    expect(parseImage(undefined)).toEqual({ ok: true, url: null });
    expect(parseImage('data:image/svg+xml;base64,PHN2Zz4=').ok).toBe(false);
    expect(parseImage(`data:image/png;base64,${Buffer.from('<script>').toString('base64')}`).ok).toBe(false);
    expect(parseImage(`data:image/jpeg;base64,${Buffer.alloc(201 * 1024, 0xff).toString('base64')}`).ok).toBe(false);
  });
  it('is readable by its merchant only and erased after 30 days', async () => {
    await saveProof('MERCHANTAAAAA', 'd1', png, null);
    expect(await getProof('MERCHANTBBBBB', 'd1')).toBeNull();
    expect((await getProof('MERCHANTAAAAA', 'd1'))?.signature).toBe(png);
    expect(await sweepProofs(Date.now() + 31 * 86400_000)).toBe(1);
    expect(await getProof('MERCHANTAAAAA', 'd1')).toBeNull();
  });
});

describe('accounting CSV', () => {
  it('has amounts, no customer data, and neutralises formulas', () => {
    const d = { label: '=1+1', source: 'manual', status: 'delivered', createdAt: '2026-12-31T12:00:00Z', deliveredAt: null, courierName: 'Lou', customerFirstName: 'Sam', address: '1 rue Test', clover: { orderId: 'ORDER00000001', paymentState: 'PAID', totalCents: 2500, paidCents: 2500, tipCents: 400 } } as unknown as Delivery;
    const out = accountingCsv([d]);
    expect(out).toContain("'=1+1,manual,delivered");
    expect(out).toContain('PAID,25.00,25.00,4.00');
    expect(out).not.toMatch(/Sam|rue Test/);
    expect(csvCell('a"b')).toBe('"a""b"');
  });
});
