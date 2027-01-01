import { describe, expect, it } from 'vitest';
import { unreadOrders } from '../lib/domain/deliveries';

describe('tips that are not counted', () => {
  it('are the delivered ones linked to a Clover order never read', () => {
    expect(unreadOrders([{ orderRef: 'ORDER00000001' }, { orderRef: 'ORDER00000002', clover: { tipCents: 0 } }, { orderRef: 'CMD-7' }, {}])).toBe(1);
  });
});
