import { describe, expect, it } from 'vitest';
import { getStore } from '../lib/core/store';
import { createDelivery, listBoard } from '../lib/domain/deliveries';

describe('the working list', () => {
  it('keeps an open delivery past a day or a week, not a finished one', async () => {
    const old = new Date(Date.now() - 10 * 86400_000).toISOString();
    for (const [label, status] of [['ouverte', 'created'], ['finie', 'delivered']]) {
      const made = await createDelivery('BOARD1', { label });
      if (!made.ok) throw new Error(made.error);
      await getStore().put('deliveries', made.delivery.id, 'BOARD1', { ...made.delivery, createdAt: old, status }, old);
    }
    expect((await listBoard('BOARD1')).map((d) => d.label)).toEqual(['ouverte']);
  });
});
