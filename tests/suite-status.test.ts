import { afterEach, describe, expect, it, vi } from 'vitest';
import { announce, setSuiteStatus, suiteLog } from '../lib/domain/suite-status';

const d = { id: 'd1', orderRef: 'ORDER00000001', label: 'Chez Marie', customerFirstName: 'Noa', address: '5 rue X' };

describe('delivery status told to the suite', () => {
  afterEach(() => { vi.unstubAllGlobals(); delete process.env.FOODHUB_URL; delete process.env.FOODHUB_SUITE_SECRET; });
  it('sends nothing unless set up, turned on and linked to a Clover order; never personal details', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', async (_u: string, init: { body: string }) => { calls.push(init.body); return new Response('{}'); });
    await announce('S1', d, 'created');
    process.env.FOODHUB_URL = 'http://127.0.0.1:9'; process.env.FOODHUB_SUITE_SECRET = 'x'.repeat(32);
    await announce('S1', d, 'created'); // still off
    await setSuiteStatus('S1', true);
    await announce('S1', { ...d, orderRef: null }, 'created');
    expect(calls).toEqual([]);
    await announce('S1', d, 'picked_up');
    const sent = JSON.parse(calls[0]);
    expect(sent.type).toBe('tr4cker.delivery_status');
    expect(Object.keys(sent.data).sort()).toEqual(['at', 'cloverMerchantId', 'cloverOrderId', 'status']);
    expect(calls[0]).not.toMatch(/Marie|Noa|rue X/);
    expect(await suiteLog('S1')).toMatchObject([{ status: 'picked_up', sent: true }]);
  });
});
